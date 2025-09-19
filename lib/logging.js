function nowIso() {
  return new Date().toISOString();
}

export function log(level, msg, meta = {}) {
  const entry = { ts: nowIso(), level, msg, ...meta };
  // eslint-disable-next-line no-console
  console[level === 'error' ? 'error' : 'log'](JSON.stringify(entry));
}

export const logger = {
  info: (msg, meta) => log('info', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
};


