import { getAdminServices, requireFirebaseUser } from '../_lib/firebaseAdmin.js';
import { readJsonBody, requestOrigin, requireMethod, sendJson } from '../_lib/http.js';

const OXAPAY_ENDPOINT = 'https://api.oxapay.com/merchants/request';

export default async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;

  try {
    const user = await requireFirebaseUser(req);
    const body = await readJsonBody(req);
    const amount = Number(body.amount);
    const currency = String(body.currency || 'USDT').toUpperCase();
    const description = String(body.description || 'Live room support').slice(0, 160);
    const merchant = process.env.OXAPAY_MERCHANT_API_KEY;

    if (!merchant) return sendJson(res, 503, { ok: false, error: 'OxaPay is not configured in Vercel yet' });
    if (!Number.isFinite(amount) || amount < 1 || amount > 10000) {
      return sendJson(res, 400, { ok: false, error: 'Amount must be between 1 and 10,000' });
    }
    if (!/^[A-Z0-9]{2,10}$/.test(currency)) {
      return sendJson(res, 400, { ok: false, error: 'Currency is invalid' });
    }

    const origin = requestOrigin(req);
    const orderId = `support_${user.uid.slice(0, 12)}_${Date.now()}`;
    const callbackUrl = process.env.OXAPAY_CALLBACK_URL || `${origin}/api/payments/webhook`;
    const returnUrl = String(body.returnUrl || `${origin}/#mvp`).slice(0, 500);
    const requestBody = {
      merchant,
      amount: Number(amount.toFixed(2)),
      currency,
      lifeTime: 60,
      feePaidByPayer: 1,
      underPaidCover: 0,
      callbackUrl,
      returnUrl,
      description,
      orderId,
    };

    const response = await fetch(OXAPAY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.result !== 100 || !data.payLink) {
      return sendJson(res, 502, { ok: false, error: data.message || 'OxaPay invoice creation failed' });
    }

    const { db } = getAdminServices();
    await db.collection('payments').doc(orderId).set({
      orderId,
      userId: user.uid,
      amount: requestBody.amount,
      currency,
      description,
      trackId: data.trackId || null,
      status: 'Pending',
      provider: 'oxapay',
      createdAt: new Date(),
    });

    return sendJson(res, 200, {
      ok: true,
      orderId,
      trackId: data.trackId || null,
      payLink: data.payLink,
      expiresAt: data.expiredAt || null,
    });
  } catch (error) {
    const status = error.code === 'AUTH_REQUIRED' || error.code?.startsWith?.('auth/') ? 401 : 500;
    return sendJson(res, status, { ok: false, error: status === 401 ? 'Sign in is required' : error.message });
  }
}
