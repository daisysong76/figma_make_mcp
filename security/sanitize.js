/**
 * Basic input sanitization to remove control chars and limit length.
 * This is not HTML escaping; it is general-purpose for logs/automation.
 */
export function sanitizeString(input, maxLen = 5000) {
  if (typeof input !== 'string') return '';
  const stripped = input.replace(/[\0-\x08\x0B\x0C\x0E-\x1F]/g, '');
  return stripped.slice(0, maxLen);
}

export function sanitizeObject(obj) {
  try {
    return JSON.parse(sanitizeString(JSON.stringify(obj)));
  } catch {
    return {};
  }
}


