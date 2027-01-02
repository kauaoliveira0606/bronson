// Whop purchase -> GoHighLevel, for the ecom-mba.com/ai funnel.
// Whop sends a payment webhook here. We don't trust the webhook body: we look the
// payment up in Whop with WHOP_API_KEY, confirm it is paid and which product it
// is, then in GHL:
//   1. upsert the buyer and add that product's tag (each tag starts a GHL workflow
//      that sends that product's access email);
//   2. put the buyer's opportunity in Affiliate pipeline > "AI Store Buyer" and add
//      what they paid to its value, so the sales team sees buyers and totals.
//   3. tell n8n, which posts the buyer in Discord #ai-optins-buyers for the reps.
// A purchase whose tag the contact already has is skipped, so Whop retrying a
// webhook never double-counts value.
//
// Test mode (no real purchase): POST with header x-test-token = sha256 hex of
// WHOP_API_KEY and body {"test":{"email","name","phone","plans":[plan ids],"amount"}}.
// It runs the same GHL steps with that fake buyer.
//
// Env (Vercel, never in code): WHOP_API_KEY, GHL_API_KEY, GHL_LOCATION_ID.
// Whop webhook: event payment.succeeded -> https://www.ecom-mba.com/api/whop-ghl

const crypto = require('crypto');

const WHOP = 'https://api.whop.com/api/v1';
const GHL = 'https://services.leadconnectorhq.com';
const ACCOUNT = 'biz_kIZ766rWDuENXY';

// Whop plan -> GHL tag + list price. One GHL workflow per tag ("Contact Tag added").
const PLANS = {
  plan_Z3Vz2eZg9n6hR: { name: 'AI Store Unlock', tag: 'ai-store-unlock-buyer', price: 20 },           // front end
  plan_fX9NCkLaJdXTY: { name: 'Email Template Vault', tag: 'email-template-vault-buyer', price: 29 }, // upsell 1
  // upsell 2. Comes with Ads A-Z, so it adds that tag too (`also`): it opens the guide and sends its access email.
  plan_lfX6LznpAzao6: { name: 'Your First 10 Ads', tag: 'first-10-ads-buyer', also: 'ads-a-z-buyer', price: 97 },
  plan_ZOzQZq5lj5WCJ: { name: 'Ads A-Z', tag: 'ads-a-z-buyer', price: 49 },                           // upsell 2 until 2027-01-02
};
// n8n dAtSWtzmaTK4Wh8o -> Discord #ai-optins-buyers
const DISCORD_HOOK = 'https://kauaoliveira06.app.n8n.cloud/webhook/ai-funnel-b6d94a3c6d0d5946329744c0';
const UNLOCK_PLAN = 'plan_Z3Vz2eZg9n6hR';

// Affiliate pipeline and its "AI Store Buyer" stage.
const PIPELINE = 'fV02CzJidh5FBHJ4HFoM';
const BUYER_STAGE = '020558b1-d94e-42c7-a8d4-79138528adca';
// Stages further along than "bought the $20": never move an opportunity out of these.
const KEEP_STAGES = new Set([
  '0ad0cb36-eb34-4a14-b119-bf95d15b6016', // Affiliate Closed
  'deb3ae52-df38-459d-9f50-970e8d69d772', // Applied for HT
  '2ffa8859-78b2-4db2-a2a3-6fc7fcf91797', // Booked High Ticket
  '12328bd9-d806-4e7f-b363-09fff85047e7', // No show High Ticket
  '10ecabaa-b220-4f21-bd23-f87db83ef25e', // No Close High Ticket
  '0e518f40-87ad-4d71-8e2a-31105082bccb', // Closed High Ticket
]);

async function call(url, headers, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
    signal: opts.signal || AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}
const whop = (path, opts) => call(WHOP + path, { Authorization: 'Bearer ' + process.env.WHOP_API_KEY }, opts);
const ghl = (path, opts) => call(GHL + path, { Authorization: 'Bearer ' + process.env.GHL_API_KEY, Version: '2021-07-28' }, opts);

function isTest(req) {
  const got = String(req.headers['x-test-token'] || '');
  if (!got || !process.env.WHOP_API_KEY) return false;
  const want = crypto.createHash('sha256').update(process.env.WHOP_API_KEY).digest('hex');
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

// buyer: {email, name, phone}; plans: Whop plan ids in this purchase; paid: amount charged (USD) or null.
async function applyPurchase(buyer, plans, paid, log) {
  const ids = [...new Set(plans)].filter((pl) => PLANS[pl]);
  if (!ids.length) return 'not an AI funnel product';
  if (!buyer.email) return 'no email on payment';
  const parts = String(buyer.name || '').trim().split(/\s+/).filter(Boolean);
  const loc = process.env.GHL_LOCATION_ID;

  // 1. Contact. Upsert without tags so existing tags are kept.
  const up = await ghl('/contacts/upsert', {
    method: 'POST',
    body: JSON.stringify({
      locationId: loc,
      email: buyer.email,
      firstName: parts[0] || undefined,
      lastName: parts.slice(1).join(' ') || undefined,
      phone: buyer.phone || undefined,
      source: 'ai-quiz (Whop)',
    }),
  });
  const contactId = up.data && up.data.contact && up.data.contact.id;
  log.push('upsert ' + up.status);
  if (!contactId) return 'ghl upsert failed ' + up.status;

  const c = await ghl('/contacts/' + contactId);
  const had = new Set(((c.data && c.data.contact && c.data.contact.tags) || []).map((t) => String(t).toLowerCase()));
  const fresh = ids.filter((pl) => !had.has(PLANS[pl].tag));
  if (!fresh.length) return 'already processed (contact has the tag)';

  // 2. Tags -> GHL workflows send the access emails.
  const t = await ghl('/contacts/' + contactId + '/tags', {
    method: 'POST',
    body: JSON.stringify({ tags: fresh.flatMap((pl) => [PLANS[pl].tag, PLANS[pl].also].filter(Boolean)) }),
  });
  log.push('tags ' + t.status);
  if (!t.ok) return 'ghl tag failed ' + t.status;

  // Discord post for the reps. A failure here never affects the purchase.
  const item = (pl) => ({ name: PLANS[pl].name, price: PLANS[pl].price });
  // The guide inside the 10 ads is not a purchase of its own.
  const inside = new Set(Object.values(PLANS).filter((x) => x.also && had.has(x.tag)).map((x) => x.also));
  const owned = Object.keys(PLANS).filter((pl) => had.has(PLANS[pl].tag) && !inside.has(PLANS[pl].tag));
  const gc = (c.data && c.data.contact) || {};
  const posted = call(DISCORD_HOOK, {}, {
    method: 'POST',
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({
      type: 'purchase', first: !owned.length, contactId, email: buyer.email,
      name: buyer.name || [gc.firstName, gc.lastName].filter(Boolean).join(' '),
      phone: buyer.phone || gc.phone || '',
      items: fresh.map(item), all: owned.concat(fresh).map(item),
    }),
  }).then((r) => log.push('discord ' + r.status), (e) => log.push('discord failed ' + e.message));

  // 3. Opportunity in Affiliate > AI Store Buyer, value += what they paid.
  const add = fresh.length === ids.length && paid > 0 ? paid : fresh.reduce((s, pl) => s + PLANS[pl].price, 0);

  // Ends their open cart texts and, for the $20, texts them that a coach will call (`welcome`). A failure here never affects the purchase: the texts also check GHL for the buyer tag.
  const carted = process.env.OPEN_CART_KEY
    ? call('https://www.koconsultings.com/api/open-cart', { 'x-open-cart-key': process.env.OPEN_CART_KEY }, {
        method: 'POST', signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ type: 'purchase', email: buyer.email, amount: add, welcome: fresh.includes(UNLOCK_PLAN) ? contactId : undefined }),
      }).then((r) => log.push('open cart ' + r.status), (e) => log.push('open cart failed ' + e.message))
    : null;
  const s = await ghl('/opportunities/search?location_id=' + loc + '&pipeline_id=' + PIPELINE + '&contact_id=' + contactId + '&limit=1');
  let opp = s.data && s.data.opportunities && s.data.opportunities[0];
  log.push('opp search ' + s.status + (opp ? ' found' : ' none'));
  // Search is an index that lags a few seconds behind updates; upsells land seconds
  // apart, so re-read the opportunity itself for its current value and stage.
  if (opp) {
    const g = await ghl('/opportunities/' + opp.id);
    const cur = g.data && (g.data.opportunity || g.data);
    if (g.ok && cur && cur.id) opp = cur;
    log.push('opp get ' + g.status + ' value ' + opp.monetaryValue);
  }

  let o;
  if (opp) {
    const move = fresh.includes(UNLOCK_PLAN) && !KEEP_STAGES.has(opp.pipelineStageId);
    o = await ghl('/opportunities/' + opp.id, {
      method: 'PUT',
      body: JSON.stringify({
        monetaryValue: Math.round(((Number(opp.monetaryValue) || 0) + add) * 100) / 100,
        ...(move ? { pipelineId: PIPELINE, pipelineStageId: BUYER_STAGE, status: 'open' } : {}),
      }),
    });
    log.push('opp update ' + o.status + (move ? ' moved' : ''));
  } else {
    o = await ghl('/opportunities/', {
      method: 'POST',
      body: JSON.stringify({
        locationId: loc,
        pipelineId: PIPELINE,
        pipelineStageId: BUYER_STAGE,
        contactId,
        name: (buyer.name || buyer.email) + ' - AI Store',
        status: 'open',
        monetaryValue: add,
        source: 'ai-quiz (Whop)',
      }),
    });
    log.push('opp create ' + o.status);
  }
  await posted;
  await carted;
  if (!o.ok) log.push('opp error ' + JSON.stringify(o.data).slice(0, 200));

  return 'tagged ' + fresh.map((pl) => PLANS[pl].tag).join(', ') + '; value +' + add + (o.ok ? '' : ' (opportunity FAILED)');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = req.body || {};
  const log = [];
  const event = body.type || body.action || '';
  const id = body.data && body.data.id;
  const done = (msg) => {
    console.log('whop-ghl:', event || (body.test ? 'test' : ''), id || '', msg, log.join(' | '));
    return res.status(200).json({ ok: true, msg, log });
  };
  if (!process.env.WHOP_API_KEY || !process.env.GHL_API_KEY || !process.env.GHL_LOCATION_ID) return done('missing env');

  try {
    if (body.test) {
      if (!isTest(req)) return res.status(401).json({ ok: false });
      const tb = body.test;
      return done(await applyPurchase(
        { email: tb.email, name: tb.name, phone: tb.phone },
        Array.isArray(tb.plans) ? tb.plans : [],
        Number(tb.amount) || null,
        log
      ));
    }

    if (event && !/payment\.succeeded|payment_succeeded/.test(event)) return done('ignored event');
    if (typeof id !== 'string' || !/^pay_[A-Za-z0-9]{6,40}$/.test(id)) return done('no payment id');

    const p = await whop('/payments/' + id);
    if (!p.ok) return done('payment lookup ' + p.status);
    const pay = p.data;
    if (pay.account_id !== ACCOUNT || pay.status !== 'paid') return done('not a paid Ecom MBA payment');

    const plans = [pay.variant_id].concat((pay.line_items || []).map((li) => li && li.variant_id));
    const user = pay.user || {};
    const total = Number((pay.usd_total && pay.usd_total.amount) || (pay.total && pay.total.amount)) || null;
    return done(await applyPurchase(
      {
        email: pay.customer_email || user.email,
        name: user.name || (pay.billing_address && pay.billing_address.name),
        phone: pay.customer_phone,
      },
      plans,
      total,
      log
    ));
  } catch (err) {
    return done('error ' + (err && err.message));
  }
};
