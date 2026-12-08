/**
 * Recursively strips MongoDB operator keys ($...) and dotted keys to prevent NoSQL injection.
 */
const sanitizeValue = (val) => {
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    const cleaned = {};
    for (const [key, value] of Object.entries(val)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleaned[key] = sanitizeValue(value);
    }
    return cleaned;
  }
  if (typeof val === 'string') {
    return val.replace(/\0/g, '').trim();
  }
  return val;
};

export const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
};
