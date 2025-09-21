const path = require('path');
const os = require('os');

// Centralized config for backend with sensible defaults and a convenience
// FORCE_LOCAL_CONFIG toggle which, when set to 'true', makes the deployed
// app behave like a local dev instance (use local data path, relaxed CORS,
// verbose logging). This is intended for troubleshooting parity between
// environments; keep it off for normal production runs.

const NODE_ENV = process.env.NODE_ENV || 'development';
const FORCE_LOCAL = process.env.FORCE_LOCAL_CONFIG === 'true';

const defaultDevPath = path.join(__dirname, '../../data/scaffold.db');
const renderPersistentPath = '/opt/render/project/data/scaffold.db';

const DATABASE_PATH = process.env.DATABASE_PATH
    || (FORCE_LOCAL || NODE_ENV !== 'production' ? defaultDevPath : renderPersistentPath);

const PORT = process.env.PORT || (FORCE_LOCAL ? 3001 : (NODE_ENV === 'production' ? 10000 : 3001));

const ENABLE_EPHEMERAL = process.env.ENABLE_EPHEMERAL === 'true';
const ENABLE_EXPIRED_CLEANUP = process.env.ENABLE_EXPIRED_CLEANUP === 'true';
const ENABLE_PROD_SEED = process.env.ENABLE_PROD_SEED === 'true';
const ENABLE_SQLITE_BACKUP = process.env.ENABLE_SQLITE_BACKUP === 'true';

const SQLITE_BACKUP_DIR = process.env.SQLITE_BACKUP_DIR || (FORCE_LOCAL ? path.join(os.homedir(), 'scaffold_backups') : path.dirname(DATABASE_PATH));

// CORS origins default — keep localhost allowed in FORCE_LOCAL mode for parity
const DEFAULT_ORIGINS = [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174'
];

const PRODUCTION_ORIGINS = [
    'https://scaffold-xl6p.onrender.com',
    'https://scaffold-frontend.onrender.com',
    'https://scaffold-backend-n879.onrender.com'
];

const ALLOWED_ORIGINS = FORCE_LOCAL ? DEFAULT_ORIGINS : (process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : PRODUCTION_ORIGINS.concat(DEFAULT_ORIGINS));

module.exports = {
    NODE_ENV,
    FORCE_LOCAL,
    DATABASE_PATH,
    PORT,
    ENABLE_EPHEMERAL,
    ENABLE_EXPIRED_CLEANUP,
    ENABLE_PROD_SEED,
    ENABLE_SQLITE_BACKUP,
    SQLITE_BACKUP_DIR,
    ALLOWED_ORIGINS
};
