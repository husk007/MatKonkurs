// Classify only known provider/transport status codes. Never propagate an
// upstream exception, message, URL, stack, headers or credentials to clients.
const RETRYABLE_RATE = new Set(['429', '8', 'RESOURCE_EXHAUSTED']);
const RETRYABLE_TEMPORARY = new Set([
  '4', '14', '408', '500', '502', '503', '504',
  'UNAVAILABLE', 'DEADLINE_EXCEEDED', 'ETIMEDOUT', 'ECONNRESET',
  'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'ECONNREFUSED',
  'UND_ERR_CONNECT_TIMEOUT'
]);
const PERMANENT = new Set([
  '3', '7', '16', '400', '401', '403', '404', '422',
  'INVALID_ARGUMENT', 'PERMISSION_DENIED', 'UNAUTHENTICATED'
]);

const inspect = value => {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (typeof value === 'number' && !Number.isSafeInteger(value)) return null;
  const code = String(value).trim().toUpperCase();
  return code.length > 0 && code.length <= 64 ? code : null;
};

// A fetch/SDK failure can be wrapped (for example TypeError('fetch failed')
// with cause.code=ETIMEDOUT). Inspect a bounded cause chain only; a parent
// explicit status takes precedence over all deeper diagnostics. In particular,
// an HTTP 401/403 must never become retryable due to an unrelated cause.
export function classifyProviderFailure(error) {
  const visited = new Set();
  let current = error;
  for (let depth = 0; depth < 4; depth++) {
    if (current === null || typeof current !== 'object' || visited.has(current)) break;
    visited.add(current);
    // Provider SDK errors are untrusted objects: accessors (or Proxy traps)
    // can throw while reading status, code or cause. Never rethrow those
    // diagnostics; if inspection is incomplete, reject retry classification.
    try {
      const codes = [current.status, current.statusCode, current.code]
        .map(inspect).filter(Boolean);
      if (codes.some(code => PERMANENT.has(code))) return null;
      if (codes.some(code => RETRYABLE_RATE.has(code))) return 'RATE_LIMITED';
      if (codes.some(code => RETRYABLE_TEMPORARY.has(code))) return 'TEMPORARILY_UNAVAILABLE';
      current = current.cause;
    } catch {
      return null;
    }
  }
  return null;
}

export function sanitizeProviderFailure(error) {
  const code = classifyProviderFailure(error);
  if (code !== null) {
    const sanitized = new Error('Model provider temporarily unavailable');
    sanitized.code = code;
    return sanitized;
  }
  return new TypeError('Model request failed');
}


// The trusted generator also handles errors from injected model ports. Never
// dereference an SDK error's code in an unguarded catch block: getters and
// revoked Proxies can themselves throw, bypassing the safe protocol response.
// Read only this one primitive exactly once; do not inspect diagnostics.
export function readTransientGeneratorCode(error) {
  try {
    if (error === null || typeof error !== 'object') return null;
    const code = error.code;
    return code === 'RATE_LIMITED' || code === 'TEMPORARILY_UNAVAILABLE'
      ? code : null;
  } catch {
    return null;
  }
}
