/**
 * Centralized Dual-Database Environment Resolver & Validator (SQLite + MySQL)
 *
 * Enforces strict environment selection:
 * - Production (NODE_ENV=production) strictly requires MySQL and NEVER falls back to SQLite.
 * - Unsupported DB_DIALECT values fail immediately with clear errors.
 * - Development/Test uses SQLite by default unless DB_DIALECT=mysql or MySQL env vars are provided.
 * - Never exposes passwords or full connection strings in error messages or logs.
 */

const fs = require('fs');
const path = require('path');

const SUPPORTED_DIALECTS = ['sqlite', 'mysql'];

function sanitizeStr(val) {
  if (val === undefined || val === null) return '';
  return String(val).trim().replace(/^["']|["']$/g, '');
}

/**
 * Redacts credentials and full connection URIs from database errors/logs.
 */
function sanitizeDatabaseErrorMessage(message) {
  if (!message) return 'Unknown database error';
  return String(message)
    .replace(/([a-zA-Z0-9+.-]+:\/\/)([^:@\s]+):([^@\s]+)@/g, '$1***:***@')
    .replace(/([a-zA-Z0-9+.-]+:\/\/)(?!\*\*\*:\*\*\*@)([^@\s]+)@/g, '$1***@')
    .replace(/(password|passwd|pwd|secret)\s*[:=]\s*(['"]?)[^\s,'";]+\2/gi, '$1=[REDACTED]');
}

function parseMysqlUrl(connUrl) {
  let parsed;
  try {
    parsed = new URL(connUrl);
  } catch (_) {
    throw new Error('Configuration Error: Invalid MySQL connection URL format in DATABASE_URL / MYSQL_URL.');
  }

  const proto = String(parsed.protocol || '').toLowerCase();
  if (proto !== 'mysql:' && proto !== 'mysql2:') {
    throw new Error(`Configuration Error: Unsupported MySQL URL protocol "${proto}". Expected mysql:// or mysql2://.`);
  }

  if (!parsed.hostname) {
    throw new Error('Configuration Error: MySQL connection URL is missing hostname.');
  }

  const dbName = (parsed.pathname || '').replace(/^\//, '').trim();
  if (!dbName) {
    throw new Error('Configuration Error: MySQL connection URL is missing target database name.');
  }

  return {
    hostname: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    database: dbName,
    hasUsername: Boolean(parsed.username),
    hasPassword: Boolean(parsed.password),
  };
}

function resolveSslOptions(env, { isConnectionUrl, isProduction }) {
  const rawSsl = sanitizeStr(env.DB_SSL).toLowerCase();
  const sslEnabled =
    rawSsl === 'true'
      ? true
      : rawSsl === 'false'
        ? false
        : isProduction || isConnectionUrl;

  if (!sslEnabled) {
    return {};
  }

  const sslConfig = {
    require: true,
    rejectUnauthorized: sanitizeStr(env.DB_SSL_REJECT_UNAUTHORIZED).toLowerCase() === 'true',
  };

  const sslCa = sanitizeStr(env.DB_SSL_CA);
  if (sslCa) {
    if (sslCa.includes('BEGIN CERTIFICATE')) {
      sslConfig.ca = sslCa.replace(/\\n/g, '\n');
    } else if (fs.existsSync(sslCa)) {
      sslConfig.ca = fs.readFileSync(sslCa, 'utf8');
    }
    if (sanitizeStr(env.DB_SSL_REJECT_UNAUTHORIZED).toLowerCase() !== 'false') {
      sslConfig.rejectUnauthorized = true;
    }
  }

  return { ssl: sslConfig };
}

/**
 * Resolves and validates database configuration strictly from environment variables.
 * Throws clear Configuration Error objects whenever invalid or unsafe for production.
 */
function resolveDatabaseConfig(env = process.env, options = {}) {
  const backendRoot = options.backendRoot || path.resolve(__dirname, '../..');
  const nodeEnv = sanitizeStr(env.NODE_ENV || 'development').toLowerCase();
  const isProduction = nodeEnv === 'production';
  const explicitDialect = sanitizeStr(env.DB_DIALECT).toLowerCase();

  if (explicitDialect && !SUPPORTED_DIALECTS.includes(explicitDialect)) {
    throw new Error(
      `Configuration Error: Unsupported DB_DIALECT "${explicitDialect}". Supported values: ${SUPPORTED_DIALECTS.join(', ')}.`
    );
  }

  const connUrl = sanitizeStr(env.DATABASE_URL || env.MYSQL_URL);
  const dbHost = sanitizeStr(env.DB_HOST);
  const dbPortRaw = sanitizeStr(env.DB_PORT);
  const dbName = sanitizeStr(env.DB_NAME);
  const dbUser = sanitizeStr(env.DB_USER);
  const dbPassword = env.DB_PASSWORD !== undefined ? sanitizeStr(env.DB_PASSWORD) : '';
  const hasAnyMysqlVar = Boolean(connUrl || dbHost || dbName || dbUser);

  // Precedence:
  // 1. In production: ALWAYS require MySQL; explicitly reject SQLite.
  // 2. Outside production: explicit DB_DIALECT wins; otherwise use MySQL if MySQL env vars exist, else SQLite.
  let dialect;
  if (isProduction) {
    if (explicitDialect === 'sqlite') {
      throw new Error(
        'Configuration Error: DB_DIALECT=sqlite is forbidden when NODE_ENV=production. Production requires MySQL (DATABASE_URL/MYSQL_URL or DB_HOST, DB_NAME, DB_USER).'
      );
    }
    dialect = 'mysql';
  } else if (explicitDialect) {
    dialect = explicitDialect;
  } else if (hasAnyMysqlVar) {
    dialect = 'mysql';
  } else {
    dialect = 'sqlite';
  }

  const logging = sanitizeStr(env.DB_LOGGING).toLowerCase() === 'true' ? console.log : false;

  if (dialect === 'mysql') {
    if (connUrl) {
      const urlMeta = parseMysqlUrl(connUrl);
      if (isProduction && (!urlMeta.hasUsername || !urlMeta.hasPassword)) {
        throw new Error(
          'Configuration Error: Production MySQL connection URL must include username and password.'
        );
      }
      const sslDialectOptions = resolveSslOptions(env, { isConnectionUrl: true, isProduction });
      return {
        dialect: 'mysql',
        nodeEnv,
        isProduction,
        source: env.DATABASE_URL ? 'DATABASE_URL' : 'MYSQL_URL',
        connectionUrl: connUrl,
        sequelizeOptions: {
          dialect: 'mysql',
          logging,
          timezone: '+00:00',
          dialectOptions: {
            ...sslDialectOptions,
            charset: 'utf8mb4',
            decimalNumbers: true,
          },
          pool: {
            max: 10,
            min: 0,
            acquire: 30000,
            idle: 10000,
          },
        },
        safeSummary: {
          dialect: 'mysql',
          source: env.DATABASE_URL ? 'DATABASE_URL' : 'MYSQL_URL',
          host: urlMeta.hostname,
          port: urlMeta.port,
          database: urlMeta.database,
          sslEnabled: Boolean(sslDialectOptions.ssl),
        },
      };
    }

    if (!dbHost || !dbName || !dbUser) {
      const missing = [
        !dbHost && 'DB_HOST',
        !dbName && 'DB_NAME',
        !dbUser && 'DB_USER',
      ].filter(Boolean);
      throw new Error(
        `Configuration Error: MySQL selected (${isProduction ? 'NODE_ENV=production' : 'DB_DIALECT=mysql'}), but required configuration is incomplete (missing: ${missing.join(', ')} or DATABASE_URL).`
      );
    }

    if (isProduction && !dbPassword) {
      throw new Error(
        'Configuration Error: Production MySQL requires a non-empty DB_PASSWORD (or complete DATABASE_URL).'
      );
    }

    const parsedPort = dbPortRaw ? Number(dbPortRaw) : 3306;
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      throw new Error(`Configuration Error: Invalid DB_PORT "${dbPortRaw}". Expected integer 1..65535.`);
    }

    const sslDialectOptions = resolveSslOptions(env, { isConnectionUrl: false, isProduction });

    return {
      dialect: 'mysql',
      nodeEnv,
      isProduction,
      source: 'DB_PARAMS',
      mysqlParams: {
        database: dbName,
        username: dbUser,
        password: dbPassword,
      },
      sequelizeOptions: {
        host: dbHost,
        port: parsedPort,
        dialect: 'mysql',
        logging,
        timezone: '+00:00',
        dialectOptions: {
          ...sslDialectOptions,
          charset: 'utf8mb4',
          decimalNumbers: true,
        },
        pool: {
          max: 10,
          min: 0,
          acquire: 30000,
          idle: 10000,
        },
      },
      safeSummary: {
        dialect: 'mysql',
        source: 'DB_PARAMS',
        host: dbHost,
        port: parsedPort,
        database: dbName,
        sslEnabled: Boolean(sslDialectOptions.ssl),
      },
    };
  }

  // SQLite configuration (non-production only)
  const dbStorage = sanitizeStr(env.DB_STORAGE) || './database.sqlite';
  const resolvedDbPath = env.VERCEL
    ? path.join('/tmp', 'database.sqlite')
    : path.isAbsolute(dbStorage)
      ? dbStorage
      : path.resolve(backendRoot, dbStorage);

  const dbDir = path.dirname(resolvedDbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  return {
    dialect: 'sqlite',
    nodeEnv,
    isProduction,
    source: 'DB_STORAGE',
    storagePath: resolvedDbPath,
    sequelizeOptions: {
      dialect: 'sqlite',
      storage: resolvedDbPath,
      logging,
      pool: {
        max: 1,
        min: 1,
        acquire: 30000,
        idle: 10000,
      },
    },
    safeSummary: {
      dialect: 'sqlite',
      source: 'DB_STORAGE',
      storage: path.basename(resolvedDbPath),
      sslEnabled: false,
    },
  };
}

/**
 * Instantiates a Sequelize instance from validated config.
 */
function instantiateSequelize(SequelizeCtor, config) {
  if (config.dialect === 'mysql') {
    if (config.connectionUrl) {
      return new SequelizeCtor(config.connectionUrl, config.sequelizeOptions);
    }
    return new SequelizeCtor(
      config.mysqlParams.database,
      config.mysqlParams.username,
      config.mysqlParams.password,
      config.sequelizeOptions
    );
  }
  return new SequelizeCtor(config.sequelizeOptions);
}

module.exports = {
  SUPPORTED_DIALECTS,
  sanitizeDatabaseErrorMessage,
  resolveDatabaseConfig,
  instantiateSequelize,
};
