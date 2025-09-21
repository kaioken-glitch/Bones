/**
 * Utilities for normalizing SQLite DATETIME strings to ISO-8601 UTC
 * SQLite DEFAULT CURRENT_TIMESTAMP yields strings like "YYYY-MM-DD HH:MM:SS"
 * which can be parsed inconsistently by browsers. Convert them to
 * "YYYY-MM-DDTHH:MM:SSZ" so clients treat them as UTC.
 */

function toIsoUtc(sqliteDatetime) {
    if (!sqliteDatetime) return null;
    // If it already looks like an ISO string or contains timezone info, leave it
    if (typeof sqliteDatetime === 'string' && sqliteDatetime.includes('T')) return sqliteDatetime;
    // Common SQLite format: "YYYY-MM-DD HH:MM:SS" -> convert to "YYYY-MM-DDTHH:MM:SSZ"
    if (typeof sqliteDatetime === 'string') {
        return sqliteDatetime.replace(' ', 'T') + 'Z';
    }
    // If it's already a Date object, return ISO
    if (sqliteDatetime instanceof Date) return sqliteDatetime.toISOString();
    return null;
}

function normalizeTimestampsOnObject(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    const fields = ['created_at', 'updated_at', 'expires_at'];
    fields.forEach(f => {
        if (obj[f]) {
            obj[f] = toIsoUtc(obj[f]);
        }
    });
    return obj;
}

function normalizeTimestampsOnArray(arr) {
    if (!Array.isArray(arr)) return arr;
    return arr.map(item => normalizeTimestampsOnObject(item));
}

module.exports = {
    toIsoUtc,
    normalizeTimestampsOnObject,
    normalizeTimestampsOnArray
};
