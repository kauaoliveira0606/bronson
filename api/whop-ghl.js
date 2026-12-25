// Whop purchase -> GoHighLevel tag, for the ecom-mba.com/ai funnel.
// Whop sends a payment webhook here. We don't trust the webhook body: we look the
// payment up in Whop with WHOP_API_KEY, confirm it is paid and which product it
// is, then upsert the buyer in GHL and add that product's tag. Each tag starts a
// GHL workflow that sends that product's access email.
//
// Env (Vercel, never in code): WHOP_API_KEY, GHL_API_KEY, GHL_LOCATION_ID (already used by other functions).
// Whop webhook: event payment.succeeded -> https://www.ecom-mba.com/api/whop-ghl

const WHOP = 'https://api.whop.com/api/v1';
const GHL = 'https://services.leadconnectorhq.com';
const ACCOUNT = 'biz_kIZ766rWDuENXY';

// Whop plan -> GHL tag. Build one GHL workflow per tag ("Contact Tag added").
const TAGS = {
  plan_Z3Vz2eZg9n6hR: 'ai-store-unlock-buyer',       // $20
  plan_fX9NCkLaJdXTY: 'email-template-vault-buyer',  // $29 upsell 1
  plan_ZOzQZq5lj5WCJ: 'ads-a-z-buyer',               // $49 upsell 2
};

async function call(url, headers, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
const whop = (path, opts) => call(WHOP + path, { Authorization: 'Bearer ' + process.env.WHOP_API_KEY }, opts);
const ghl = (path, opts) => call(GHL + path, { Authorization: 'Bearer ' + process.env.GHL_API_KEY, Version: '2021-07-28' }, opts);

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = req.body || {};
  const event = body.type || body.action || '';
  const id = body.data && body.data.id;
  const done = (msg) => { console.log('whop-ghl:', event, id, msg); return res.status(200).json({ ok: true, msg }); };

  if (event && !/payment\.succeeded|payment_succeeded/.test(event)) return done('ignored event');
  if (typeof id !== 'string' || !/^pay_[A-Za-z0-9]{6,40}$/.test(id)) return done('no payment id');
  if (!process.env.WHOP_API_KEY || !process.env.GHL_API_KEY || !process.env.GHL_LOCATION_ID) return done('missing env');

  try {
    const p = await whop('/payments/' + id);
    if (!p.ok) return done('payment lookup ' + p.status);
    const pay = p.data;
    if (pay.account_id !== ACCOUNT || pay.status !== 'paid') return done('not a paid Ecom MBA payment');

    const plans = [pay.variant_id].concat((pay.line_items || []).map((li) => li && (li.variant_id || (li.variant && li.variant.id))));
    const tags = [...new Set(plans.map((pl) => TAGS[pl]).filter(Boolean))];
    if (!tags.length) return done('not an AI funnel product');

    const user = pay.user || {};
    const email = pay.customer_email || user.email;
    if (!email) return done('no email on payment');
    const parts = String(user.name || '').trim().split(/\s+/).filter(Boolean);

    // Upsert without tags (so existing tags are kept), then add the product tag.
    const up = await ghl('/contacts/upsert', {
      method: 'POST',
      body: JSON.stringify({
        locationId: process.env.GHL_LOCATION_ID,
        email,
        firstName: parts[0] || undefined,
        lastName: parts.slice(1).join(' ') || undefined,
        phone: pay.customer_phone || undefined,
        source: 'ai-quiz (Whop)',
      }),
    });
    const contactId = up.data && up.data.contact && up.data.contact.id;
    if (!contactId) return done('ghl upsert ' + up.status);

    const t = await ghl('/contacts/' + contactId + '/tags', { method: 'POST', body: JSON.stringify({ tags }) });
    return done('tagged ' + tags.join(', ') + ' (' + t.status + ')');
  } catch (err) {
    return done('error ' + (err && err.message));
  }
};
