export function sendJson(res, status, payload) {
  res.status(status).json(payload);
}

export function requireMethod(req, res, method) {
  if (req.method !== method) {
    sendJson(res, 405, { ok: false, error: `Method ${req.method} not allowed` });
    return false;
  }
  return true;
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const raw = await readRawBody(req);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Request body must be valid JSON');
  }
}

export async function readRawBody(req) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (!req || typeof req.on !== 'function') return '';

  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function requestOrigin(req) {
  if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL.replace(/\/$/, '');
  const protocol = String(req.headers?.['x-forwarded-proto'] || 'https').split(',')[0];
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').split(',')[0];
  return host ? `${protocol}://${host}` : '';
}
