// Whop purchase -> Kit tag, for the ecom-mba.com/ai funnel.
// Whop sends a payment webhook here. We don't trust the webhook body: we look the
// payment up in Whop with WHOP_API_KEY, confirm it is paid and which product it
// is, then add the buyer to Kit and tag them. Each tag starts its own Kit
// automation that sends that product's access email.
//
// Env (set in Vercel, never in code): WHOP_API_KEY, KIT_API_KEY (Kit v4 API key).
// Whop webhook: event payment.succeeded -> https://www.ecom-mba.com/api/whop-kit

const WHOP = 'https://api.whop.com/api/v1';
const KIT = 'https://api.kit.com/v4';
const ACCOUNT = 'biz_kIZ766rWDuENXY';

// Whop plan -> Kit tag name. Tags are created in Kit automatically on first use.
const TAGS = {
  plan_Z3Vz2eZg9n6hR: 'AI Store Unlock - buyer',       // $20
  plan_fX9NCkLaJdXTY: 'Email Template Vault - buyer',  // $29 upsell 1
  plan_ZOzQZq5lj5WCJ: 'Ads A-Z - buyer',               // $49 upsell 2
};

async function call(base, path, headers, opts = {}) {
  const res = await fetch(base + path, {
    ...opts,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
const whop = (path, opts) => call(WHOP, path, { Authorization: 'Bearer ' + process.env.WHOP_API_KEY }, opts);
const kit = (path, opts) => call(KIT, path, { 'X-Kit-Api-Key': process.env.KIT_API_KEY }, opts);

async function kitTagId(name) {
  const list = await kit('/tags?per_page=1000');
  const found = ((list.data && list.data.tags) || []).find((t) => t.name === name);
  if (found) return found.id;
  const made = await kit('/tags', { method: 'POST', body: JSON.stringify({ name }) });
  return made.data && made.data.tag && made.data.tag.id;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = req.body || {};
  const event = body.type || body.action || '';
  const id = body.data && body.data.id;
  const done = (msg) => { console.log('whop-kit:', event, id, msg); return res.status(200).json({ ok: true, msg }); };

  if (event && !/payment\.succeeded|payment_succeeded/.test(event)) return done('ignored event');
  if (typeof id !== 'string' || !/^pay_[A-Za-z0-9]{6,40}$/.test(id)) return done('no payment id');
  if (!process.env.WHOP_API_KEY || !process.env.KIT_API_KEY) return done('missing env');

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
    const first = String(user.name || '').trim().split(/\s+/)[0] || '';

    const sub = await kit('/subscribers', { method: 'POST', body: JSON.stringify({ email_address: email, first_name: first, state: 'active' }) });
    if (!sub.ok) return done('kit subscriber ' + sub.status);

    for (const name of tags) {
      const tagId = await kitTagId(name);
      if (!tagId) { console.log('whop-kit: could not get tag', name); continue; }
      const t = await kit('/tags/' + tagId + '/subscribers', { method: 'POST', body: JSON.stringify({ email_address: email }) });
      console.log('whop-kit: tagged', name, t.status);
    }
    return done('tagged ' + tags.join(', '));
  } catch (err) {
    return done('error ' + (err && err.message));
  }
};
