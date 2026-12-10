const { Form, FormField, sequelize } = require('../models');
const { generateUniqueSlug } = require('../utils/generateSlug');
const { checkFormCreationQuota, recordFormCreation, recordFormDeletion } = require('../utils/subscriptionService');

// POST /api/forms - Create a new form
const createForm = async (req, res) => {
  const { title, description } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      data: null,
      message: 'Title is required',
    });
  }

  // Use a Sequelize transaction with concurrency control
  const transactionOptions = {};
  if (sequelize.getDialect() === 'sqlite') {
    transactionOptions.type = sequelize.Sequelize.Transaction.TYPES.IMMEDIATE;
  }
  const t = await sequelize.transaction(transactionOptions);
  try {
    // 1. Check form creation quota with row lock
    const quota = await checkFormCreationQuota(req.user.id, { transaction: t, lock: true });

    if (!quota.allowed) {
      await t.rollback();
      return res.status(403).json({
        data: {
          limit: quota.plan.formLimit,
          lifetimeFormsCreated: quota.usage.lifetimeFormsCreated,
          activeFormsCount: quota.usage.activeFormsCount,
          upgradeRequired: true,
        },
        message: `You have reached your ${quota.plan.formLimit}-form lifetime limit on the Free plan. Please upgrade to CloudForms Pro to create more forms.`,
      });
    }

    // 2. Create the form
    const form = await Form.create(
      {
        title: title.trim(),
        description: description ? description.trim() : null,
        userId: req.user.id,
      },
      { transaction: t }
    );

    // 3. Atomically update usage counters
    await recordFormCreation(req.user.id, form.id, { transaction: t });

    // 4. Commit transaction
    await t.commit();

    return res.status(201).json({
      data: form,
      message: 'Form created successfully',
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        data: null,
        message: error.errors[0]?.message || 'Validation failed',
      });
    }

    console.error('Error creating form:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while creating the form',
    });
  }
};

// GET /api/forms - Get all forms for the authenticated user
const getAllForms = async (req, res) => {
  try {
    const forms = await Form.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']],
    });

    const formIds = forms.map((f) => f.id);
    const responseStatsByForm = {};

    if (formIds.length > 0) {
      const { FormResponse } = require('../models');
      const stats = await FormResponse.findAll({
        where: { formId: formIds },
        attributes: [
          'formId',
          [sequelize.fn('COUNT', sequelize.col('id')), 'responseCount'],
          [sequelize.fn('MAX', sequelize.col('createdAt')), 'lastResponseAt'],
        ],
        group: ['formId'],
        raw: true,
      });

      for (const row of stats) {
        responseStatsByForm[row.formId] = {
          responseCount: Number(row.responseCount) || 0,
          lastResponseAt: row.lastResponseAt || null,
        };
      }
    }

    const enrichedForms = forms.map((form) => {
      const plain = form.toJSON();
      const stat = responseStatsByForm[form.id] || { responseCount: 0, lastResponseAt: null };
      return {
        ...plain,
        responseCount: stat.responseCount,
        lastResponseAt: stat.lastResponseAt,
      };
    });

    return res.status(200).json({
      data: enrichedForms,
      message: 'Forms retrieved successfully',
    });
  } catch (error) {
    return res.status(500).json({
      data: null,
      message: 'An error occurred while retrieving forms',
    });
  }
};

// GET /api/forms/:id - Get one form belonging to the authenticated user
const getFormById = async (req, res) => {
  try {
    const form = await Form.findOne({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    return res.status(200).json({
      data: form,
      message: 'Form retrieved successfully',
    });
  } catch (error) {
    return res.status(500).json({
      data: null,
      message: 'An error occurred while retrieving the form',
    });
  }
};

// PUT /api/forms/:id - Update a form belonging to the authenticated user
const updateForm = async (req, res) => {
  try {
    const form = await Form.findOne({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    const { title, description } = req.body;

    if (title !== undefined) {
      if (!title || !title.trim()) {
        return res.status(400).json({
          data: null,
          message: 'Title cannot be empty',
        });
      }
      form.title = title.trim();
    }

    if (description !== undefined) {
      form.description = description ? description.trim() : null;
    }

    if (req.body.theme !== undefined && typeof req.body.theme === 'object') {
      const incomingTheme = req.body.theme;
      form.theme = incomingTheme ? {
        ...incomingTheme,
        headerImage:
          incomingTheme.headerImage && typeof incomingTheme.headerImage === 'object' && !String(incomingTheme.headerImage.url || '').startsWith('blob:')
            ? incomingTheme.headerImage
            : null,
      } : null;
    }

    await form.save();

    return res.status(200).json({
      data: form,
      message: 'Form updated successfully',
    });
  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        data: null,
        message: error.errors[0]?.message || 'Validation failed',
      });
    }

    return res.status(500).json({
      data: null,
      message: 'An error occurred while updating the form',
    });
  }
};

// DELETE /api/forms/:id - Delete a form belonging to the authenticated user
const deleteForm = async (req, res) => {
  const transactionOptions = {};
  if (sequelize.getDialect() === 'sqlite') {
    transactionOptions.type = sequelize.Sequelize.Transaction.TYPES.IMMEDIATE;
  }
  const t = await sequelize.transaction(transactionOptions);
  try {
    const form = await Form.findOne({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      transaction: t,
    });

    if (!form) {
      await t.rollback();
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    // 1. Destroy form record
    await form.destroy({ transaction: t });

    // 2. Decrement activeFormsCount (min 0), keep lifetimeFormsCreated untouched
    await recordFormDeletion(req.user.id, { transaction: t });

    await t.commit();

    return res.status(200).json({
      data: null,
      message: 'Form deleted successfully',
    });
  } catch (error) {
    if (t && !t.finished) {
      await t.rollback();
    }

    console.error('Error deleting form:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while deleting the form',
    });
  }
};

// POST /api/forms/:id/test-submit - Test Mode submission validation without saving FormResponse
const testSubmit = async (req, res) => {
  try {
    const form = await Form.findOne({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      include: [
        {
          model: FormField,
          as: 'fields',
        },
      ],
      order: [[{ model: FormField, as: 'fields' }, 'sortOrder', 'ASC']],
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    const { answers } = req.body || {};
    const errors = {};
    const fields = form.fields || [];

    for (const field of fields) {
      const val = answers ? answers[field.id] : undefined;

      // Required validation
      if (field.required) {
        if (
          val === undefined ||
          val === null ||
          val === '' ||
          (Array.isArray(val) && val.length === 0)
        ) {
          errors[field.id] = `"${field.label}" is required.`;
          continue;
        }
      }

      // Format validations
      if (val !== undefined && val !== null && val !== '') {
        if (field.type === 'email') {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(String(val).trim())) {
            errors[field.id] = 'Please enter a valid email address.';
          }
        } else if (field.type === 'number') {
          const strVal = String(val).trim();
          const num = Number(val);
          if (strVal === '' || isNaN(num) || !isFinite(num)) {
            errors[field.id] = `Please enter a valid numeric value for "${field.label}".`;
          }
        } else if (field.type === 'date') {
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
            }
          }
        } else if (['select', 'radio'].includes(field.type)) {
          const strVal = String(val).trim();
          const validOptions = Array.isArray(field.options) ? field.options.map(String) : [];
          if (validOptions.length > 0 && !validOptions.includes(strVal)) {
            errors[field.id] = `Selected option "${strVal}" for "${field.label}" is not a valid choice.`;
          }
        } else if (field.type === 'checkbox') {
          let selected = Array.isArray(val) ? val : [val];
          selected = selected.map(String);
          const validOptions = Array.isArray(field.options) ? field.options.map(String) : [];
          if (validOptions.length > 0) {
            const invalidChoices = selected.filter((s) => !validOptions.includes(s));
            if (invalidChoices.length > 0) {
              errors[field.id] = `Invalid selection [${invalidChoices.join(', ')}] for "${field.label}".`;
            }
          }
        } else if (field.type === 'pan') {
          const strVal = String(val).trim().toUpperCase();
          const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
          if (!panRegex.test(strVal)) {
            errors[field.id] = `Please enter a valid 10-character PAN Card number (e.g. ABCDE1234F) for "${field.label}".`;
          }
        } else if (field.type === 'aadhaar') {
          const digits = String(val).replace(/\s+/g, '').trim();
          const aadhaarRegex = /^[2-9][0-9]{11}$/;
          if (!aadhaarRegex.test(digits)) {
            errors[field.id] = `Please enter a valid 12-digit Aadhaar number (cannot start with 0 or 1) for "${field.label}".`;
          }
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        data: { errors },
        message: 'Validation failed. Please correct the highlighted errors.',
      });
    }

    return res.status(200).json({
      data: {
        formId: form.id,
        fieldCount: fields.length,
        answers: answers || {},
        testedAt: new Date().toISOString(),
      },
      message: 'Test submission passed! All questions satisfied validations and no database submission record was created.',
    });
  } catch (error) {
    console.error('Test submit error:', error);
    return res.status(500).json({
      data: null,
      message: 'Server error during test submission',
    });
  }
};

// POST /api/forms/:id/publish - Publish a form
const publishForm = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Find the form belonging to the authenticated user
    const form = await Form.findOne({
      where: {
        id,
        userId: req.user.id,
      },
      include: [
        {
          model: FormField,
          as: 'fields',
        },
      ],
    });

    // 2. Return 404 if form not found or doesn't belong to the user
    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    // 3. Check that the form contains at least one FormField
    if (!form.fields || form.fields.length === 0) {
      return res.status(400).json({
        data: null,
        message: 'Cannot publish an empty form. Please add at least one field before publishing.',
      });
    }

    // 4. Preserve existing slug if already assigned, otherwise generate a unique slug
    let slug = form.slug;
    if (!slug) {
      slug = await generateUniqueSlug(form.title, Form, form.id);
    }

    // 5. Update form status, slug, and publishedAt
    form.status = 'published';
    form.slug = slug;
    form.publishedAt = new Date();
    await form.save();

    const publishedPayload = form.toJSON();
    publishedPayload.publicPath = `/public/forms/${slug}`;

    return res.status(200).json({
      data: publishedPayload,
      message: 'Form published successfully',
    });
  } catch (error) {
    console.error('Publish form error:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while publishing the form',
    });
  }
};

// PUT /api/forms/:id/theme - Save/update theme configuration for a form
const updateFormTheme = async (req, res) => {
  try {
    const { id } = req.params;
    const form = await Form.findOne({
      where: {
        id,
        userId: req.user.id,
      },
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        message: 'Form not found',
      });
    }

    const { theme } = req.body;

    if (!theme || typeof theme !== 'object') {
      return res.status(400).json({
        data: null,
        message: 'A valid theme configuration object is required',
      });
    }

    // Sanitize theme: ensure only valid schema keys are saved and prevent saving temporary blob URLs
    const sanitizedTheme = {
      preset: typeof theme.preset === 'string' ? theme.preset.trim() : 'custom',
      primaryColor: typeof theme.primaryColor === 'string' ? theme.primaryColor.trim() : '#2563EB',
      backgroundColor: typeof theme.backgroundColor === 'string' ? theme.backgroundColor.trim() : '#F8FAFC',
      cardColor: typeof theme.cardColor === 'string' ? theme.cardColor.trim() : '#FFFFFF',
      textColor: typeof theme.textColor === 'string' ? theme.textColor.trim() : '#0F172A',
      fontFamily: typeof theme.fontFamily === 'string' ? theme.fontFamily.trim() : "'Inter', sans-serif",
      headerFontSize: typeof theme.headerFontSize === 'string' ? theme.headerFontSize.trim() : '28px',
      questionFontSize: typeof theme.questionFontSize === 'string' ? theme.questionFontSize.trim() : '14px',
      descriptionFontSize: typeof theme.descriptionFontSize === 'string' ? theme.descriptionFontSize.trim() : '13px',
      cardRadius: typeof theme.cardRadius === 'string' ? theme.cardRadius.trim() : (theme.borderRadius || '12px'),
      cardShadow: typeof theme.cardShadow === 'string' ? theme.cardShadow.trim() : (theme.shadow || 'sm'),
      buttonStyle: typeof theme.buttonStyle === 'string' ? theme.buttonStyle.trim() : 'solid',
      // Header Image Rule: Do not save temporary blob URLs as permanent image references
      headerImage:
        theme.headerImage && typeof theme.headerImage === 'object' && !String(theme.headerImage.url || '').startsWith('blob:')
          ? theme.headerImage
          : null,
    };

    form.theme = sanitizedTheme;
    await form.save();

    return res.status(200).json({
      data: {
        id: form.id,
        theme: form.theme,
      },
      message: 'Theme saved successfully',
    });
  } catch (error) {
    console.error('Update form theme error:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while saving the theme',
    });
  }
};

module.exports = {
  createForm,
  getAllForms,
  getFormById,
  updateForm,
  deleteForm,
  testSubmit,
  publishForm,
  updateFormTheme,
};
