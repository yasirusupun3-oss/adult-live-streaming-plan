import crypto from 'node:crypto';
import { getAdminServices } from '../_lib/firebaseAdmin.js';
import { readRawBody, requireMethod, sendJson } from '../_lib/http.js';

export const config = { api: { bodyParser: false } };

function safeEqualHex(left, right) {
  const a = Buffer.from(String(left || '').trim().toLowerCase(), 'hex');
  const b = Buffer.from(String(right || '').trim().toLowerCase(), 'hex');
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;

  try {
    const rawBody = await readRawBody(req);
    const merchantKey = process.env.OXAPAY_MERCHANT_API_KEY;
    const signature = req.headers?.hmac || req.headers?.['x-hmac'] || req.headers?.['oxapay-signature'];
    if (!merchantKey || !signature) return sendJson(res, 401, { ok: false, error: 'Webhook signature is missing' });

    const expected = crypto.createHmac('sha512', merchantKey).update(rawBody).digest('hex');
    if (!safeEqualHex(signature, expected)) {
      return sendJson(res, 401, { ok: false, error: 'Webhook signature is invalid' });
    }

    const payload = JSON.parse(rawBody || '{}');
    const orderId = String(payload.orderId || '').trim();
    if (!orderId) return sendJson(res, 400, { ok: false, error: 'orderId is missing' });

    const { db } = getAdminServices();
    await db.collection('payments').doc(orderId).set({
      orderId,
      trackId: payload.trackId || null,
      status: payload.status || 'Unknown',
      amount: Number(payload.amount || 0),
      payAmount: Number(payload.payAmount || 0),
      fee: Number(payload.fee || 0),
      currency: payload.currency || null,
      provider: 'oxapay',
      lastWebhookAt: new Date(),
      ...(payload.status === 'Paid' ? { paidAt: new Date() } : {}),
    }, { merge: true });

    return sendJson(res, 200, { ok: true });
  } catch (error) {
    return sendJson(res, 400, { ok: false, error: error.message || 'Invalid webhook payload' });
  }
}
