import { put } from '@vercel/blob';
import { requireFirebaseUser } from '../_lib/firebaseAdmin.js';
import { readJsonBody, requireMethod, sendJson } from '../_lib/http.js';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;

  try {
    const user = await requireFirebaseUser(req);
    const body = await readJsonBody(req);
    const contentType = String(body.contentType || '');
    const data = String(body.data || '');
    const kind = body.kind === 'private' ? 'private' : 'avatar';

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return sendJson(res, 503, { ok: false, error: 'Vercel Blob is not configured in Vercel yet' });
    }
    if (!ALLOWED_TYPES.has(contentType)) {
      return sendJson(res, 400, { ok: false, error: 'Only JPEG, PNG, and WebP images are accepted' });
    }

    const base64 = data.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(base64, 'base64');
    if (!buffer.length || buffer.length > MAX_BYTES) {
      return sendJson(res, 400, { ok: false, error: 'Image must be smaller than 5 MB' });
    }

    const extension = contentType.split('/')[1].replace('jpeg', 'jpg');
    const pathname = `${kind === 'private' ? 'private' : 'avatars'}/${user.uid}/${cryptoSafeName()}.${extension}`;
    const blob = await put(pathname, buffer, {
      access: kind === 'private' ? 'private' : 'public',
      contentType,
      addRandomSuffix: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });

    return sendJson(res, 200, { ok: true, url: blob.url, downloadUrl: blob.downloadUrl || null, pathname, access: kind });
  } catch (error) {
    const status = error.code === 'AUTH_REQUIRED' || error.code?.startsWith?.('auth/') ? 401 : 500;
    return sendJson(res, status, { ok: false, error: status === 401 ? 'Sign in is required' : error.message });
  }
}

function cryptoSafeName() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
