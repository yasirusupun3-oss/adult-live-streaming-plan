import { AccessToken } from 'livekit-server-sdk';
import { requireFirebaseUser } from '../_lib/firebaseAdmin.js';
import { readJsonBody, requireMethod, sendJson } from '../_lib/http.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;

  try {
    const user = await requireFirebaseUser(req);
    const body = await readJsonBody(req);
    const room = String(body.room || '').trim();
    const role = body.role === 'performer' ? 'performer' : 'viewer';
    const livekitUrl = process.env.VITE_LIVEKIT_URL;

    if (!livekitUrl || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
      return sendJson(res, 503, { ok: false, error: 'LiveKit is not configured in Vercel yet' });
    }
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,80}$/.test(room)) {
      return sendJson(res, 400, { ok: false, error: 'Room name is invalid' });
    }

    const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
      identity: user.uid,
      name: user.name || user.email || user.uid,
      ttl: '1h',
    });
    token.addGrant({
      roomJoin: true,
      room,
      canSubscribe: true,
      canPublish: role === 'performer',
      canPublishData: true,
    });

    return sendJson(res, 200, {
      ok: true,
      room,
      role,
      url: livekitUrl,
      token: await token.toJwt(),
    });
  } catch (error) {
    const status = error.code === 'AUTH_REQUIRED' || error.code?.startsWith?.('auth/') ? 401 : 500;
    return sendJson(res, status, { ok: false, error: status === 401 ? 'Sign in is required' : error.message });
  }
}
