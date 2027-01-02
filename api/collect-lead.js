/* Link parameters an /ai lead arrived with: the utm values saved on landing plus whatever is still in the address. */
function linkParams(body) {
  const out = {};
  try { new URL(body.pageUrl).searchParams.forEach((v, k) => { out[k.toLowerCase()] = String(v).slice(0, 200); }); } catch (e) { /* no usable address */ }
  const utm = body.utm && typeof body.utm === 'object' ? body.utm : {};
  Object.keys(utm).slice(0, 20).forEach((k) => { out[k.toLowerCase()] = String(utm[k]).slice(0, 200); });
  return out;
}

/* True when a Meta ad brought them: n8n then adds the "Meta Ads" tag in GHL, which splits the connection rate.
   fbclid alone is not enough, Facebook and Instagram add it to bio and post links too. */
function fromMetaAd(body) {
  const p = linkParams(body);
  const where = ((p.utm_source || '') + ' ' + (p.utm_medium || '')).toLowerCase();
  if (/\b(bio|organic|story|stories|tiktok|youtube|email)\b/.test(where)) return false;
  if (Object.values(p).some((v) => /^120\d{12,}$/.test(v))) return true; // a Meta campaign, ad set or ad id
  const meta = !!p.fbclid || /facebook|instagram|meta|\b(fb|ig)\b/.test(where);
  return meta && !!(p.utm_campaign || /paid|cpc|\bads?\b/.test(where));
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') return res.status(405).end();

  const body = req.body || {};
  const { name, email, phone, webhook } = body;
  console.log('collect-lead:', JSON.stringify({ name, email, phone, webhook }));

  // Masterclass form only: phone is optional, and a partial (filled in but never
  // submitted) capture just needs an email.
  const partial = webhook === 'masterclass' && body.partial === true;
  if (!email || (!name && !partial) || (!phone && webhook !== 'masterclass')) {
    console.log('Rejected: missing required fields');
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const urls = {
    lt:   'https://kauaoliveira06.app.n8n.cloud/webhook/free-course-lt-optin',
    paid: 'https://kauaoliveira06.app.n8n.cloud/webhook/free-course-paid-optin',
    masterclass: 'https://kauaoliveira06.app.n8n.cloud/webhook/masterclass-optin',
    // Encore sessions (AEvent). n8n HiYBMTsmhwFh0tRb registers them in AEvent, then GHL + Discord.
    encore: 'https://kauaoliveira06.app.n8n.cloud/webhook/encore-optin',
  };

  const url = urls[webhook];
  if (!url) {
    console.log('Unknown webhook:', webhook);
    return res.status(400).json({ error: 'Unknown webhook' });
  }

  const payload = webhook === 'encore'
    ? {
        name, email, phone: phone || '',
        masterclassDate: body.masterclassDate, masterclassLabel: body.masterclassLabel, pageUrl: body.pageUrl, source: 'encore',
        utm_source: body.utm_source, utm_medium: body.utm_medium, utm_campaign: body.utm_campaign, utm_term: body.utm_term, utm_content: body.utm_content,
      }
    : webhook === 'masterclass'
    ? {
        name: name || '', email, phone: phone || '',
        capital: body.capital || '',
        partial,
        smsMarketingConsent: !partial && !!body.smsMarketingConsent,
        smsTransactionalConsent: !partial && !!body.smsTransactionalConsent,
        masterclassDate: body.masterclassDate, masterclassLabel: body.masterclassLabel, pageUrl: body.pageUrl, source: 'masterclass',
      }
    : { name, email, phone, ...(body.source === 'ai-quiz' ? { source: 'ai-quiz', metaAd: fromMetaAd(body), link: linkParams(body) } : {}) }; // n8n keeps /ai leads out of the free course emails

  // Encore: n8n answers right after AEvent registers them, with their personal join link.
  if (webhook === 'encore') {
    try {
      const nRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25000),
      });
      const data = await nRes.json().catch(() => ({}));
      if (!nRes.ok) return res.status(502).json({ error: 'register_failed' });
      return res.status(200).json({ ok: true, joinURL: typeof data.joinURL === 'string' ? data.joinURL : '' });
    } catch (e) {
      console.error('Encore n8n call failed:', e);
      return res.status(502).json({ error: 'register_failed' });
    }
  }

  // AI funnel opt-ins (/ai) also go to Discord #ai-optins-buyers (n8n dAtSWtzmaTK4Wh8o).
  const posted = body.source === 'ai-quiz'
    ? fetch('https://kauaoliveira06.app.n8n.cloud/webhook/ai-funnel-b6d94a3c6d0d5946329744c0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'optin', name, email, phone, product: body.product, brand: body.brand, answers: body.answers }),
        signal: AbortSignal.timeout(5000),
      }).catch((e) => console.error('AI funnel Discord post failed:', e.message))
    : null;

  // ...and to the open cart texts (koconsultings /api/open-cart), which text the ones who don't buy. Off until OPEN_CART_KEY is set.
  const carted = body.source === 'ai-quiz' && process.env.OPEN_CART_KEY
    ? fetch('https://www.koconsultings.com/api/open-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-open-cart-key': process.env.OPEN_CART_KEY },
        body: JSON.stringify({ type: 'optin', name, email, phone, product: body.product, brand: body.brand, answers: body.answers }),
        signal: AbortSignal.timeout(5000),
      }).then((r) => { if (!r.ok) console.error('Open cart opt-in failed:', r.status); }, (e) => console.error('Open cart opt-in failed:', e.message))
    : null;

  let saved = false;
  try {
    const zRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    saved = zRes.ok;
    console.log('Zapier response:', zRes.status, url);
  } catch (e) {
    console.error('Zapier call failed:', e);
  }
  await posted;
  await carted;

  // Opt-in (/mrr-paid): report a failed n8n save so the page doesn't count a Whop lead.
  // Other pages still get 200: /quiz-activate blocks the visitor and /ai resends on an error.
  if (!saved && body.confirmSave === true) return res.status(502).json({ error: 'save_failed' });

  res.status(200).json({ ok: true });
};
