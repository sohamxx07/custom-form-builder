const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const { uploadsDir } = require('../middleware/uploadMiddleware');
const { verifyFileToken } = require('../utils/fileAccess');
const { User, Form, FormResponse } = require('../models');

const SAFE_INLINE_IMAGES = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
const MIME_BY_EXT = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

/**
 * Securely serves uploaded files with:
 * - Path traversal protection
 * - Access control (valid signed file token OR authenticated Form Owner / Super Admin)
 * - Safe MIME & Content-Disposition headers (no inline SVG/HTML/JS execution)
 */
const serveProtectedUpload = async (req, res) => {
  try {
    const rawParam = req.params.filename || '';
    const safeFilename = path.basename(rawParam);

    // Reject traversal attempts, hidden dotfiles, or mismatched basenames
    if (
      !safeFilename ||
      safeFilename !== rawParam ||
      safeFilename.includes('..') ||
      safeFilename.startsWith('.')
    ) {
      return res.status(400).json({
        data: null,
        message: 'Invalid file reference.',
      });
    }

    const baseDir = path.resolve(uploadsDir);
    const resolvedPath = path.resolve(baseDir, safeFilename);
    if (!resolvedPath.startsWith(baseDir + path.sep)) {
      return res.status(400).json({
        data: null,
        message: 'Invalid file path.',
      });
    }

    // 1. Authorization check: either signed preview/download token (?ft=) OR Bearer JWT
    const fileToken = req.query?.ft;
    let authorized = false;

    if (fileToken && verifyFileToken(safeFilename, String(fileToken))) {
      authorized = true;
    } else {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          data: null,
          message: 'Authentication required to access uploaded files.',
        });
      }

      const token = authHeader.split(' ')[1];
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (_) {
        return res.status(401).json({
          data: null,
          message: 'Invalid or expired token.',
        });
      }

      const user = await User.findByPk(decoded.id, { attributes: ['id', 'role'] });
      if (!user) {
        return res.status(401).json({
          data: null,
          message: 'Account not found.',
        });
      }

      if (user.role === 'superadmin') {
        authorized = true;
      } else if (user.role === 'user') {
        // Verify this creator owns a form whose response references this filename
        const creatorForms = await Form.findAll({
          where: { userId: user.id },
          attributes: ['id'],
        });
        const formIds = creatorForms.map((f) => f.id);

        if (formIds.length > 0) {
          const responses = await FormResponse.findAll({
            where: { formId: formIds },
            attributes: ['id', 'answers'],
          });
          authorized = responses.some((r) => {
            const rawAnswers =
              typeof r.answers === 'string' ? r.answers : JSON.stringify(r.answers || {});
            return rawAnswers.includes(safeFilename);
          });
        }
      }
    }

    if (!authorized) {
      return res.status(403).json({
        data: null,
        message: 'You do not have permission to access this file.',
      });
    }

    if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
      return res.status(404).json({
        data: null,
        message: 'Requested file was not found.',
      });
    }

    const ext = path.extname(safeFilename).slice(1).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
    const forceDownload = req.query?.download === '1' || req.query?.download === 'true';
    const dispositionType =
      !forceDownload && SAFE_INLINE_IMAGES.has(ext) ? 'inline' : 'attachment';

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `${dispositionType}; filename="${safeFilename.replace(/"/g, '')}"`
    );

    return res.sendFile(resolvedPath);
  } catch (error) {
    console.error('Protected file serve error:', error.message);
    return res.status(500).json({
      data: null,
      message: 'Failed to serve requested file.',
    });
  }
};

module.exports = { serveProtectedUpload };
