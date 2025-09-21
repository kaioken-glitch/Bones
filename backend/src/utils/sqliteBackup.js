const fs = require('fs');
const path = require('path');

const config = require('../config');
const DEFAULT_BACKUP_DIR = process.env.SQLITE_BACKUP_DIR || config.SQLITE_BACKUP_DIR || '/opt/render/project/backup';

function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        try {
            fs.mkdirSync(dir, { recursive: true });
        } catch (err) {
            console.error('Failed to create backup directory:', dir, err);
        }
    }
}

function backupSqlite(dbPath) {
    if (!dbPath) {
        console.warn('No dbPath provided for backup');
        return;
    }

    const backupDir = DEFAULT_BACKUP_DIR;
    ensureDir(backupDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const baseName = path.basename(dbPath, path.extname(dbPath));
    const dest = path.join(backupDir, `${baseName}-${timestamp}.db`);

    try {
        fs.copyFileSync(dbPath, dest);
        console.log(`✅ SQLite DB backed up to: ${dest}`);
        return dest;
    } catch (err) {
        console.error('❌ Failed to backup SQLite DB:', err);
    }
}

module.exports = { backupSqlite };
