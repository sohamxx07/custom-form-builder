const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const sequelize = require('./config/db');
const { serveProtectedUpload } = require('./controllers/fileController');

const authRoutes = require('./routes/authRoutes');
const planRoutes = require('./routes/planRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const formRoutes = require('./routes/formRoutes');
const formFieldRoutes = require('./routes/formFieldRoutes');
const responseRoutes = require('./routes/responseRoutes');
const publicRoutes = require('./routes/publicRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorMiddleware = require('./middleware/errorMiddleware');

const app = express();

// Security headers (CSP disabled on API server so Google Sign-In, reCAPTCHA, and Razorpay work cleanly on frontend)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);

// Trust proxy configuration for environments behind reverse proxies (Nginx, Cloudflare, etc.)
// Disabled by default to prevent client IP spoofing via arbitrary X-Forwarded-For headers
if (process.env.TRUST_PROXY) {
  const trustProxyVal = process.env.TRUST_PROXY === 'true'
    ? true
    : process.env.TRUST_PROXY === 'false'
    ? false
    : !isNaN(Number(process.env.TRUST_PROXY))
    ? Number(process.env.TRUST_PROXY)
    : process.env.TRUST_PROXY;
  app.set('trust proxy', trustProxyVal);
}

// Middlewares
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin requests, server-to-server webhooks, and local/dev requests when CORS_ORIGIN is unset
      if (!origin || allowedOrigins.length === 0) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error('Origin not allowed by CORS');
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-recaptcha-token', 'x-razorpay-signature', 'x-razorpay-event-id'],
    exposedHeaders: ['Content-Disposition'],
  })
);
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files with ownership/token access control and safe headers
app.get('/uploads/:filename', serveProtectedUpload);

async function handleHealthCheck(req, res) {
  const dialect = sequelize.getDialect();
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      data: {
        status: 'ok',
        database: {
          status: 'connected',
          dialect,
        },
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
      message: 'Backend server is running smoothly',
    });
  } catch (_) {
    return res.status(503).json({
      data: {
        status: 'degraded',
        database: {
          status: 'disconnected',
          dialect,
        },
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
      message: 'Database connectivity check failed',
    });
  }
}

// Health-check endpoint
app.get('/api/health', handleHealthCheck);

// Shortcut alias for health-check
app.get('/health', handleHealthCheck);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/forms', formFieldRoutes);
app.use('/api/forms', responseRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);

// Serve built React frontend assets from backend/public on /
const publicDir = path.resolve(__dirname, '..', 'public');
const publicIndexPath = path.join(publicDir, 'index.html');

app.use(express.static(publicDir));

// SPA fallback for client-side React Router routes (excluding API and uploads routes)
app.use((req, res, next) => {
  if (
    (req.method === 'GET' || req.method === 'HEAD') &&
    !req.path.startsWith('/api') &&
    !req.path.startsWith('/uploads') &&
    fs.existsSync(publicIndexPath)
  ) {
    return res.sendFile(publicIndexPath);
  }
  return next();
});

// 404 fallback handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    data: null,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// Global error handling middleware
app.use(errorMiddleware);

module.exports = app;
