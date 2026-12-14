const { Form, FormField, FormResponse } = require('../models');
const {
  parseAnswersSafely,
  maskAnswersObject,
  parseResponseFilters,
  doesResponseMatchFilters,
  buildExportFilename,
  streamResponsesWorkbook,
} = require('../utils/excelExportService');
const { attachSignedFileUrls } = require('../utils/fileAccess');

// GET /api/forms/:formId/responses - Get all responses for a form belonging to the creator
const getFormResponses = async (req, res) => {
  try {
    const { formId } = req.params;

    // 1. Verify form ownership
    const form = await Form.findOne({
      where: {
        id: formId,
        userId: req.user.id,
      },
      include: [
        {
          model: FormField,
          as: 'fields',
          attributes: ['id', 'label', 'type', 'placeholder', 'options', 'sortOrder'],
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

    // Optional filtering parity with Responses UI
    const filterCheck = parseResponseFilters(req.query);
    if (!filterCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_FILTER_PARAMETERS',
        message: filterCheck.error,
      });
    }

    // 2. Fetch all responses belonging to this form, newest first
    const responses = await FormResponse.findAll({
      where: { formId: form.id },
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });

    const parsedResponses = responses
      .map((r) => {
        const answersObj = parseAnswersSafely(r.answers);
        const maskedAnswers = attachSignedFileUrls(maskAnswersObject(answersObj, form.fields));
        return {
          id: r.id,
          formId: r.formId,
          answers: maskedAnswers,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        };
      })
      .filter((r) => doesResponseMatchFilters(r, r.answers, filterCheck));

    return res.status(200).json({
      data: {
        form: {
          id: form.id,
          title: form.title,
          description: form.description,
          status: form.status,
          slug: form.slug,
          fields: form.fields || [],
        },
        responses: parsedResponses,
        totalCount: parsedResponses.length,
      },
      message: 'Responses retrieved successfully',
    });
  } catch (error) {
    console.error('Get form responses error:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching form responses',
    });
  }
};

// GET /api/forms/:formId/responses/:responseId - Get a single response
const getSingleResponse = async (req, res) => {
  try {
    const { formId, responseId } = req.params;

    // 1. Verify form ownership
    const form = await Form.findOne({
      where: {
        id: formId,
        userId: req.user.id,
      },
      include: [
        {
          model: FormField,
          as: 'fields',
          attributes: ['id', 'label', 'type', 'placeholder', 'options', 'sortOrder'],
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

    // 2. Verify response belongs to this form
    const response = await FormResponse.findOne({
      where: {
        id: responseId,
        formId: form.id,
      },
    });

    if (!response) {
      return res.status(404).json({
        data: null,
        message: 'Response not found',
      });
    }

    const answersObj = parseAnswersSafely(response.answers);
    const maskedAnswers = maskAnswersObject(answersObj, form.fields);

    return res.status(200).json({
      data: {
        form: {
          id: form.id,
          title: form.title,
          description: form.description,
          fields: form.fields || [],
        },
        response: {
          id: response.id,
          formId: response.formId,
          answers: maskedAnswers,
          createdAt: response.createdAt,
          updatedAt: response.updatedAt,
        },
      },
      message: 'Response retrieved successfully',
    });
  } catch (error) {
    console.error('Get single response error:', error);
    return res.status(500).json({
      data: null,
      message: 'An error occurred while fetching the response',
    });
  }
};

// GET /api/forms/:formId/responses/export - Stream sanitized .xlsx export for form owner
const exportFormResponses = async (req, res) => {
  try {
    const rawFormId = String(req.params.formId || '').trim();
    if (!/^\d+$/.test(rawFormId)) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_FORM_ID',
        message: 'Invalid form ID parameter. Expected a positive numeric form ID.',
      });
    }
    const numericFormId = parseInt(rawFormId, 10);

    const filterCheck = parseResponseFilters(req.query);
    if (!filterCheck.valid) {
      return res.status(400).json({
        data: null,
        error: 'INVALID_FILTER_PARAMETERS',
        message: filterCheck.error,
      });
    }

    // Ownership verification strictly scoped to authenticated creator
    const form = await Form.findOne({
      where: {
        id: numericFormId,
        userId: req.user.id,
      },
      include: [
        {
          model: FormField,
          as: 'fields',
          attributes: ['id', 'label', 'type', 'placeholder', 'options', 'sortOrder'],
        },
      ],
      order: [
        [{ model: FormField, as: 'fields' }, 'sortOrder', 'ASC'],
        [{ model: FormField, as: 'fields' }, 'id', 'ASC'],
      ],
    });

    if (!form) {
      return res.status(404).json({
        data: null,
        error: 'FORM_NOT_FOUND',
        message: 'Form not found',
      });
    }

    const { asciiFilename, utf8Filename } = buildExportFilename(form.title, form.slug);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(utf8Filename)}`
    );
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    await streamResponsesWorkbook({
      form,
      fields: form.fields || [],
      filters: filterCheck,
      batchSize: 500,
      outputStream: res,
      fetchBatch: async (limit, offset) =>
        FormResponse.findAll({
          where: { formId: form.id },
          attributes: ['id', 'formId', 'answers', 'createdAt'],
          order: [['createdAt', 'DESC'], ['id', 'DESC']],
          limit,
          offset,
        }),
    });

    return undefined;
  } catch (error) {
    console.error('Export form responses error:', error.message);
    if (!res.headersSent) {
      return res.status(500).json({
        data: null,
        error: 'INTERNAL_ERROR',
        message: 'An error occurred while exporting responses to Excel',
      });
    }
    res.end();
    return undefined;
  }
};

module.exports = {
  getFormResponses,
  getSingleResponse,
  exportFormResponses,
};
