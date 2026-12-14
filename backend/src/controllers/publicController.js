const fs = require('fs');
const path = require('path');
const { Form, FormField, FormResponse } = require('../models');
const { encryptValue, getMaskedValue, maskPan, maskAadhaar } = require('../utils/crypto');
const { signFileToken } = require('../utils/fileAccess');

// Global safe extension whitelist & expected MIME prefixes for public uploads
const SAFE_UPLOAD_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx', 'xls', 'xlsx'];
const SAFE_EXTENSION_MIMES = {
  pdf: ['application/pdf', 'application/octet-stream'],
  jpg: ['image/jpeg', 'image/pjpeg'],
  jpeg: ['image/jpeg', 'image/pjpeg'],
  png: ['image/png'],
  webp: ['image/webp'],
  doc: ['application/msword', 'application/octet-stream'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'],
  xls: ['application/vnd.ms-excel', 'application/octet-stream'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip', 'application/octet-stream'],
};

// GET /api/public/forms/:slug - Fetch a published form for respondents
const getPublicFormBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug || !slug.trim()) {
      return res.status(400).json({
        data: null,
        message: 'Slug parameter is required',
      });
    }

    // 1. Find published form matching the slug
    const form = await Form.findOne({
      where: {
        slug: slug.trim(),
        status: 'published',
      },
      attributes: ['id', 'title', 'description', 'slug', 'publishedAt', 'theme'],
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found or is currently unpublished',
      });
    }

    // 2. Fetch associated form fields in sorted order
    const fields = await FormField.findAll({
      where: { formId: form.id },
      attributes: ['id', 'label', 'type', 'placeholder', 'required', 'options', 'sortOrder'],
      order: [
        ['sortOrder', 'ASC'],
        ['createdAt', 'ASC'],
      ],
    });

    // 3. Return sanitized public form details
    return res.status(200).json({
      data: {
        id: form.id,
        title: form.title,
        description: form.description,
        slug: form.slug,
        publishedAt: form.publishedAt,
        theme: form.theme || null,
        fields,
      },
      message: 'Public form fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching public form:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching the form',
    });
  }
};

// POST /api/public/forms/:slug/upload - Upload an actual image or file for a field
const uploadPublicFile = async (req, res) => {
  try {
    const { slug } = req.params;
    const { fieldId } = req.body || {};

    if (!req.file) {
      return res.status(400).json({
        data: null,
        message: 'No file was provided for upload',
      });
    }

    // Helper to cleanup temporary file immediately upon any validation failure
    const cleanupFile = () => {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (e) {}
      }
    };

    // 1. Strictly require fieldId to prevent unrestricted arbitrary file upload
    if (!fieldId) {
      cleanupFile();
      return res.status(400).json({
        data: null,
        message: 'fieldId is required to associate and validate the uploaded file.',
      });
    }

    const form = await Form.findOne({
      where: {
        slug: slug.trim(),
        status: 'published',
      },
    });

    if (!form) {
      cleanupFile();
      return res.status(404).json({
        data: null,
        message: 'Form not found or is currently unpublished.',
      });
    }

    // 2. Locate field and verify it belongs to this published form and is configured for uploads
    const field = await FormField.findOne({
      where: {
        id: fieldId,
        formId: form.id,
      },
    });

    if (!field || field.type !== 'file') {
      cleanupFile();
      return res.status(400).json({
        data: null,
        message: 'Invalid field specified. The target question must exist on this form and accept file uploads.',
      });
    }

    const file = req.file;
    const originalName = file.originalname || '';
    const ext = originalName.split('.').pop().toLowerCase();

    // 3. Reject any extension not in the global safe list
    if (!SAFE_UPLOAD_EXTENSIONS.includes(ext)) {
      cleanupFile();
      return res.status(400).json({
        data: null,
        message: `File extension .${ext} is not allowed for security reasons. Allowed: ${SAFE_UPLOAD_EXTENSIONS.join(', ')}`,
      });
    }

    // 3b. Reject obviously dangerous / mismatched MIME types (e.g., HTML/JS disguised as PDF/JPG)
    const normalizedMime = (file.mimetype || '').toLowerCase().split(';')[0].trim();
    const expectedMimes = SAFE_EXTENSION_MIMES[ext] || [];
    if (normalizedMime && expectedMimes.length > 0 && !expectedMimes.includes(normalizedMime)) {
      cleanupFile();
      return res.status(400).json({
        data: null,
        message: `Uploaded file MIME type (${normalizedMime}) does not match extension .${ext}.`,
      });
    }

    const isImage =
      ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ||
      (file.mimetype && file.mimetype.toLowerCase().startsWith('image/'));

    // 4. Validate against configured field options
    const fieldOpts = field.options || {};
    const allowedExts = fieldOpts.allowedExtensions || [];
    const maxMB = fieldOpts.maxFileSizeMB || 10;

    if (Array.isArray(allowedExts) && allowedExts.length > 0) {
      const lowerAllowed = allowedExts.map((e) => String(e).toLowerCase().replace(/^\./, ''));
      if (!lowerAllowed.includes(ext)) {
        cleanupFile();
        return res.status(400).json({
          data: null,
          message: `File extension .${ext} is not permitted for "${field.label}". Allowed: ${allowedExts.join(', ')}.`,
        });
      }
    }

    if (maxMB && file.size > maxMB * 1024 * 1024) {
      cleanupFile();
      return res.status(400).json({
        data: null,
        message: `File size exceeds the maximum limit of ${maxMB} MB.`,
      });
    }

    // Return stored file path & relative URL + short-lived signed previewUrl
    const filePayload = {
      fileName: file.originalname,
      originalName: file.originalname,
      storedName: file.filename,
      path: `/uploads/${file.filename}`,
      url: `/uploads/${file.filename}`,
      previewUrl: `/uploads/${file.filename}?ft=${encodeURIComponent(signFileToken(file.filename))}`,
      size: file.size,
      mimetype: file.mimetype,
      isImage,
    };

    return res.status(200).json({
      data: filePayload,
      message: `${isImage ? 'Image' : 'File'} uploaded and saved successfully`,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {}
    }
    console.error('Error uploading public file:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while uploading the file.',
    });
  }
};

// POST /api/public/forms/:slug/submit - Submit answers to a published form
const submitPublicForm = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug || !slug.trim()) {
      return res.status(400).json({
        data: null,
        message: 'Slug parameter is required',
      });
    }

    // 1. Find form using its slug
    const form = await Form.findOne({
      where: {
        slug: slug.trim(),
      },
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    // 2. Accept submissions only when the form status is published
    if (form.status !== 'published') {
      return res.status(400).json({
        data: null,
        message: 'This form is currently unpublished and is not accepting submissions.',
      });
    }

    // 3. Fetch all form fields configured for this form
    const fields = await FormField.findAll({
      where: { formId: form.id },
      order: [
        ['sortOrder', 'ASC'],
        ['createdAt', 'ASC'],
      ],
    });

    // Parse submitted answers (handle JSON body or multipart form fields)
    let submittedAnswers = {};
    if (req.body?.answers) {
      if (typeof req.body.answers === 'string') {
        try {
          submittedAnswers = JSON.parse(req.body.answers);
        } catch (e) {
          submittedAnswers = {};
        }
      } else if (typeof req.body.answers === 'object') {
        submittedAnswers = { ...req.body.answers };
      }
    }

    // If files were directly included in a multipart submission:
    if (Array.isArray(req.files) && req.files.length > 0) {
      const cleanupMultipartFiles = () => {
        req.files.forEach((f) => {
          if (f.path && fs.existsSync(f.path)) {
            try {
              fs.unlinkSync(f.path);
            } catch (_) {}
          }
        });
      };

      for (const file of req.files) {
        const match = file.fieldname.match(/^(?:field_|file_)?(\d+)$/);
        const fieldId = match ? match[1] : file.fieldname;
        const ext = (file.originalname || '').split('.').pop().toLowerCase();

        if (!SAFE_UPLOAD_EXTENSIONS.includes(ext)) {
          cleanupMultipartFiles();
          return res.status(400).json({
            data: null,
            message: `File extension .${ext} is not allowed for security reasons. Allowed: ${SAFE_UPLOAD_EXTENSIONS.join(', ')}`,
          });
        }

        const normalizedMime = (file.mimetype || '').toLowerCase().split(';')[0].trim();
        const expectedMimes = SAFE_EXTENSION_MIMES[ext] || [];
        if (normalizedMime && expectedMimes.length > 0 && !expectedMimes.includes(normalizedMime)) {
          cleanupMultipartFiles();
          return res.status(400).json({
            data: null,
            message: `Uploaded file MIME type (${normalizedMime}) does not match extension .${ext}.`,
          });
        }

        const isImage =
          ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ||
          (file.mimetype && file.mimetype.toLowerCase().startsWith('image/') && ext !== 'svg');

        submittedAnswers[fieldId] = {
          fileName: file.originalname,
          originalName: file.originalname,
          storedName: file.filename,
          path: `/uploads/${file.filename}`,
          url: `/uploads/${file.filename}`,
          size: file.size,
          mimetype: file.mimetype,
          isImage,
        };
      }
    }

    // 4. Validate submitted field IDs and ensure they belong to this form
    const validFieldMap = new Map();
    fields.forEach((f) => {
      validFieldMap.set(String(f.id), f);
    });

    for (const submittedKey of Object.keys(submittedAnswers)) {
      if (!validFieldMap.has(String(submittedKey))) {
        return res.status(400).json({
          data: null,
          message: `Invalid field submitted: Field ID ${submittedKey} does not belong to this form.`,
        });
      }
    }

    // 5. Validate required fields and field types / options
    const errors = {};
    const sanitizedAnswers = {};

    for (const field of fields) {
      const fieldKey = String(field.id);
      const rawVal =
        submittedAnswers[fieldKey] !== undefined
          ? submittedAnswers[fieldKey]
          : submittedAnswers[field.id];

      const isMissing =
        rawVal === undefined ||
        rawVal === null ||
        rawVal === '' ||
        (Array.isArray(rawVal) && rawVal.length === 0);

      // Validate required fields
      if (field.required && isMissing) {
        errors[field.id] = `"${field.label}" is required.`;
        continue;
      }

      if (isMissing) {
        sanitizedAnswers[field.id] = null;
        continue;
      }

      // Format & option validations based on field type
      const val = rawVal;

      switch (field.type) {
        case 'text':
        case 'textarea': {
          sanitizedAnswers[field.id] = typeof val === 'string' ? val.trim() : String(val);
          break;
        }

        case 'email': {
          const strVal = String(val).trim();
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(strVal)) {
            errors[field.id] = `Please enter a valid email address for "${field.label}".`;
          } else {
            sanitizedAnswers[field.id] = strVal;
          }
          break;
        }

        case 'number': {
          const strVal = String(val).trim();
          const num = Number(val);
          if (strVal === '' || isNaN(num) || !isFinite(num)) {
            errors[field.id] = `Please enter a valid numeric value for "${field.label}".`;
          } else {
            sanitizedAnswers[field.id] = num;
          }
          break;
        }

        case 'date': {
          const strVal = String(val).trim();
          const dateRegex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
          if (!dateRegex.test(strVal)) {
            errors[field.id] = `Please enter a valid date (YYYY-MM-DD) for "${field.label}".`;
          } else {
            const [year, month, day] = strVal.split('-').map(Number);
            const dateObj = new Date(year, month - 1, day);
            if (
              dateObj.getFullYear() !== year ||
              dateObj.getMonth() !== month - 1 ||
              dateObj.getDate() !== day
            ) {
              errors[field.id] = `Please enter a valid calendar date for "${field.label}".`;
            } else {
              sanitizedAnswers[field.id] = strVal;
            }
          }
          break;
        }

        case 'select':
        case 'radio': {
          const strVal = String(val).trim();
          const validOptions = Array.isArray(field.options) ? field.options.map(String) : [];
          if (validOptions.length > 0 && !validOptions.includes(strVal)) {
            errors[field.id] = `Selected option "${strVal}" for "${field.label}" is not a valid choice.`;
          } else {
            sanitizedAnswers[field.id] = strVal;
          }
          break;
        }

        case 'checkbox': {
          let selected = Array.isArray(val) ? val : [val];
          selected = selected.map(String);
          const validOptions = Array.isArray(field.options) ? field.options.map(String) : [];
          if (validOptions.length > 0) {
            const invalidChoices = selected.filter((s) => !validOptions.includes(s));
            if (invalidChoices.length > 0) {
              errors[field.id] = `Invalid selection [${invalidChoices.join(', ')}] for "${field.label}".`;
            } else {
              sanitizedAnswers[field.id] = selected;
            }
          } else {
            sanitizedAnswers[field.id] = selected;
          }
          break;
        }

        case 'file': {
          let fileMeta = val;
          const fileName =
            typeof val === 'object' && val !== null
              ? val.fileName || val.originalName || val.name
              : String(val).trim();

          const fileOpts = field.options || {};
          const allowedExts = fileOpts.allowedExtensions || [];
          const maxMB = fileOpts.maxFileSizeMB;

          if (fileName && Array.isArray(allowedExts) && allowedExts.length > 0) {
            const ext = fileName.split('.').pop().toLowerCase();
            const lowerAllowed = allowedExts.map((e) => String(e).toLowerCase().replace(/^\./, ''));
            if (!lowerAllowed.includes(ext)) {
              errors[field.id] = `File extension .${ext} is not permitted for "${field.label}". Allowed: ${allowedExts.join(', ')}.`;
            }
          }

          if (typeof val === 'object' && val !== null && val.size && maxMB) {
            const maxBytes = maxMB * 1024 * 1024;
            if (val.size > maxBytes) {
              errors[field.id] = `File size exceeds the maximum limit of ${maxMB} MB.`;
            }
          }

          // Ensure isImage is accurately flagged
          if (typeof val === 'object' && val !== null) {
            const ext = (fileName || '').split('.').pop().toLowerCase();
            const isImage =
              ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) ||
              (val.mimetype && val.mimetype.toLowerCase().startsWith('image/') && ext !== 'svg');

            fileMeta = {
              ...val,
              isImage: isImage || Boolean(val.isImage),
            };
          }

          sanitizedAnswers[field.id] = fileMeta;
          break;
        }

        case 'pan': {
          const strVal = String(val).trim().toUpperCase();
          const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
          if (!panRegex.test(strVal)) {
            errors[field.id] = `Please enter a valid 10-character PAN Card number (e.g. ABCDE1234F) for "${field.label}".`;
          } else {
            try {
              sanitizedAnswers[field.id] = encryptValue(strVal, 'pan');
            } catch (encErr) {
              console.error('PAN encryption error:', encErr);
              throw new Error('Secure data encryption failed. Your submission was not saved.');
            }
          }
          break;
        }

        case 'aadhaar': {
          const digits = String(val).replace(/\s+/g, '').trim();
          const aadhaarRegex = /^[2-9][0-9]{11}$/;
          if (!aadhaarRegex.test(digits)) {
            errors[field.id] = `Please enter a valid 12-digit Aadhaar number (cannot start with 0 or 1) for "${field.label}".`;
          } else {
            try {
              sanitizedAnswers[field.id] = encryptValue(digits, 'aadhaar');
            } catch (encErr) {
              console.error('Aadhaar encryption error:', encErr);
              throw new Error('Secure data encryption failed. Your submission was not saved.');
            }
          }
          break;
        }

        default:
          sanitizedAnswers[field.id] = val;
          break;
      }
    }

    if (Object.keys(errors).length > 0) {
      // Clean up any uploaded multipart files so disk space is not leaked
      if (Array.isArray(req.files) && req.files.length > 0) {
        req.files.forEach((file) => {
          if (file.path && fs.existsSync(file.path)) {
            try {
              fs.unlinkSync(file.path);
            } catch (e) {}
          }
        });
      }
      return res.status(400).json({
        data: { errors },
        message: 'Validation failed. Please correct the highlighted errors.',
      });
    }

    // 6. Save response in database (saving JSON answers, NOT binary data)
    const formResponse = await FormResponse.create({
      formId: form.id,
      answers: sanitizedAnswers,
    });

    // Mask sensitive identity values in API response payload
    const maskedAnswersForResponse = {};
    for (const f of fields) {
      const ans = sanitizedAnswers[f.id];
      if (ans === undefined || ans === null) {
        maskedAnswersForResponse[f.id] = ans;
      } else {
        maskedAnswersForResponse[f.id] = getMaskedValue(ans, f.type);
      }
    }

    return res.status(201).json({
      data: {
        id: formResponse.id,
        formId: formResponse.formId,
        answers: maskedAnswersForResponse,
        submittedAt: formResponse.createdAt,
      },
      message: 'Response submitted successfully! Thank you for your feedback.',
    });
  } catch (error) {
    if (Array.isArray(req.files) && req.files.length > 0) {
      req.files.forEach((file) => {
        if (file.path && fs.existsSync(file.path)) {
          try {
            fs.unlinkSync(file.path);
          } catch (e) {}
        }
      });
    }
    console.error('Error submitting public form:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while submitting your response. Please try again.',
    });
  }
};

module.exports = {
  getPublicFormBySlug,
  uploadPublicFile,
  submitPublicForm,
};
