// One-click upsell charge for ecom-mba.com/ai (oto-1 and oto-2).
// The buyer already paid the $20 AI Store Unlock in the embedded Whop checkout,
// which leaves their card saved on their Whop member. This charges that saved
// card for the upsell, with the buyer present (off_session false), so a bank
// that wants 3D Secure sends them to confirm and back to return_url.
//
// Needs the WHOP_API_KEY environment variable in Vercel (never in code).
// Anything unexpected answers { fallback: true } and the page opens the normal
// embedded checkout instead, so a buyer is never charged twice or by surprise.

const API = 'https://api.whop.com/api/v1';
const ACCOUNT = 'biz_kIZ766rWDuENXY';
const UNLOCK_PLAN = 'plan_Z3Vz2eZg9n6hR';
const ORIGIN = 'https://www.ecom-mba.com';
const MAX_AGE_MS = 3 * 60 * 60 * 1000; // the unlock payment must be under 3 hours old

const OFFERS = {
  oto1: { plan: 'plan_fX9NCkLaJdXTY', price: 29, next: '/ai/oto-2?u1=1' },  // Email Template Vault
  oto2kit: { plan: 'plan_lfX6LznpAzao6', price: 97, next: '/ai/confirmed?u2=1' }, // Your First 10 Ads
  // The old $49 Ads A-Z. Kept so a page opened before the change still charges the $49 it shows.
  oto2: { plan: 'plan_ZOzQZq5lj5WCJ', price: 49, next: '/ai/confirmed?u2=1' },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function whop(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: {
      Authorization: 'Bearer ' + process.env.WHOP_API_KEY,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const fallback = (reason, code = 200) => { console.log('ai-oneclick fallback:', reason); return res.status(code).json({ fallback: true, reason }); };

  if (!process.env.WHOP_API_KEY) return fallback('no_api_key');
  const { payment, offer } = req.body || {};
  const o = OFFERS[offer];
  if (!o) return res.status(400).json({ error: 'unknown offer' });
  if (typeof payment !== 'string' || !/^pay_[A-Za-z0-9]{6,40}$/.test(payment)) return fallback('no_payment');

  try {
    // 1. The unlock payment proves who the buyer is and which card they used.
    const p = await whop('/payments/' + payment);
    if (!p.ok) return fallback('payment_lookup_' + p.status);
    const pay = p.data;
    const plans = [pay.variant_id].concat((pay.line_items || []).map((li) => li && (li.variant_id || (li.variant && li.variant.id))));
    if (pay.account_id !== ACCOUNT) return fallback('wrong_account');
    if (pay.status !== 'paid') return fallback('unlock_not_paid');
    if (!plans.includes(UNLOCK_PLAN)) return fallback('not_unlock_payment');
    if (Date.now() - Date.parse(pay.paid_at || pay.created_at) > MAX_AGE_MS) return fallback('unlock_too_old');
    if (!pay.member_id || !pay.payment_method_id) return fallback('no_saved_method');

    // 2. Never charge a price the page did not show.
    const pl = await whop('/plans/' + o.plan);
    if (!pl.ok) return fallback('plan_lookup_' + pl.status);
    if (Number(pl.data.initial_price) !== o.price) return fallback('price_mismatch');

    // 3. Charge the saved card. The idempotency key stops a double click or retry from charging twice.
    const c = await whop('/payments', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'ai-' + offer + '-' + payment },
      body: JSON.stringify({
        account_id: ACCOUNT,
        variant_id: o.plan,
        member_id: pay.member_id,
        payment_method_id: pay.payment_method_id,
        off_session: false,
        return_url: ORIGIN + o.next,
        metadata: { source: 'ai-oneclick', offer, unlock_payment: payment },
      }),
    });
    if (!c.ok) return fallback('charge_' + c.status + '_' + ((c.data.error && c.data.error.type) || ''));
    const id = c.data.id;

    // 4. Wait briefly for the outcome.
    for (let i = 0; i < 8; i++) {
      const s = await whop('/payments/' + id + '/status');
      const st = s.data && s.data.status;
      if (st === 'succeeded') return res.status(200).json({ ok: true, payment: id });
      if (st === 'requires_action') {
        const na = s.data.next_action;
        if (na && na.type === 'redirect' && na.data && na.data.url) return res.status(200).json({ action: na.data.url, payment: id });
        return fallback('action_' + (na && na.type));
      }
      if (st === 'canceled' || (st === 'requires_confirmation' && s.data.last_payment_error)) return fallback('declined');
      await sleep(1000);
    }
    // Still processing: treat as accepted; Whop finishes it and emails the receipt.
    return res.status(200).json({ ok: true, pending: true, payment: id });
  } catch (err) {
    console.log('ai-oneclick error:', err && err.message);
    return fallback('error');
  }
};
