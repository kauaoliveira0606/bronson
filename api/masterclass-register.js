// Masterclass lead step for /masterclass and /masterclass-paid. The masterclass is free. This saves the
// lead (name, email, phone) and the page's UTMs, then the page sends them to the confirmation page.
// Free signup: the lead goes to the opt-in workflow (GHL, Discord, Kit) and to n8n WT6oZO7atV7Rnpo3, which
// registers them in the next Zoom session and saves the join link to GHL and Kit.
// UTMs go to Airtable by email first, so the lead can later be marked Paid or Organic.

const UTM_TABLE = 'https://api.airtable.com/v0/appiMw8gpaLv2WITA/Masterclass%20Form%20UTMs';
const ZOOM_WEBHOOK = 'https://kauaoliveira06.app.n8n.cloud/webhook/masterclass-free-register';
const LEAD_WEBHOOK = 'https://kauaoliveira06.app.n8n.cloud/webhook/masterclass-optin';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

// Calling code per country, for numbers typed without a + (Vercel tells us the visitor's country).
const CALLING_CODES = {
  US: '1', CA: '1', GB: '44', AU: '61', NZ: '64', IE: '353', ZA: '27', NG: '234', KE: '254', GH: '233', UG: '256', TZ: '255',
  EG: '20', MA: '212', DZ: '213', TN: '216', ET: '251', ZM: '260', ZW: '263', IN: '91', PK: '92', BD: '880', LK: '94', NP: '977',
  PH: '63', MY: '60', SG: '65', ID: '62', TH: '66', VN: '84', HK: '852', TW: '886', CN: '86', JP: '81', KR: '82',
  AE: '971', SA: '966', QA: '974', KW: '965', BH: '973', OM: '968', JO: '962', LB: '961', IQ: '964', IL: '972', TR: '90',
  DE: '49', FR: '33', ES: '34', IT: '39', PT: '351', NL: '31', BE: '32', CH: '41', AT: '43', SE: '46', NO: '47', DK: '45', FI: '358',
  PL: '48', CZ: '420', SK: '421', HU: '36', RO: '40', BG: '359', GR: '30', HR: '385', RS: '381', SI: '386', UA: '380', RU: '7',
  LT: '370', LV: '371', EE: '372', CY: '357', MT: '356', LU: '352', IS: '354', AL: '355',
  MX: '52', BR: '55', AR: '54', CL: '56', CO: '57', PE: '51', VE: '58', EC: '593', BO: '591', PY: '595', UY: '598',
  DO: '1', PR: '1', JM: '1', TT: '1', BS: '1', CR: '506', PA: '507', GT: '502', HN: '504', SV: '503', NI: '505',
};
const OTHER_CODES = '93 98 95 211 218 220 221 222 223 224 225 226 227 228 229 230 231 232 235 236 237 238 239 240 241 242 243 244 245 246 248 249 250 252 257 258 261 262 264 265 266 267 268 269 290 291 297 298 299 350 373 374 375 376 377 378 379 382 383 387 389 423 500 501 508 509 590 592 594 596 597 599 670 672 673 674 675 676 677 678 679 680 681 682 683 685 686 687 688 689 690 691 692 850 853 855 856 870 960 963 967 970 975 976 992 993 994 995 996 998'.split(' ');
const ALL_CODES = new Set([...Object.values(CALLING_CODES), ...OTHER_CODES]);

// Returns the number in E.164 ("+15551234567"), or null when it can't be a real one.
// "+44 7911..." is read as typed; without a +, the visitor's country decides the code.
function parsePhone(raw, country) {
  const typed = String(raw || '').trim();
  let digits = typed.replace(/\D/g, '');
  let code = '';
  if (typed[0] === '+' || typed.startsWith('00')) {
    digits = digits.replace(/^0+/, '');
    code = [3, 2, 1].map((n) => digits.slice(0, n)).find((c) => ALL_CODES.has(c));
    if (!code) return null;
    digits = digits.slice(code.length);
  } else {
    code = country ? CALLING_CODES[country] : '1';
    if (!code) return null;
    if (digits.length >= code.length + 10 && digits.startsWith(code)) digits = digits.slice(code.length);
  }
  if (code !== '1') digits = digits.replace(/^0+/, '');
  if (new Set(digits).size < 3) return null;
  const valid = code === '1' ? /^[2-9]\d{9}$/.test(digits) : digits.length >= 6 && digits.length <= 14;
  return valid ? '+' + code + digits : null;
}

async function post(url, headers, body) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
      if (r.ok) return true;
    } catch (err) { /* retry */ }
    await new Promise((resolve) => { setTimeout(resolve, 400 * (i + 1)); });
  }
  return false;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  const body = req.body || {};
  const firstName = String(body.fname || '').trim().slice(0, 80);
  const email = String(body.email || '').trim().slice(0, 200);
  if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'missing_details' });
  }
  const phone = parsePhone(body.phone, String(req.headers['x-vercel-ip-country'] || '').toUpperCase());
  if (!phone) return res.status(400).json({ ok: false, error: 'bad_phone' });
  const page = String(body.page || '').slice(0, 60);

  const utms = {};
  UTM_KEYS.forEach((k) => { if (body[k]) utms[k] = String(body[k]).slice(0, 500); });

  // The lead moves on to the confirmation page whether or not these saves work.
  if (Object.keys(utms).length) {
    const saved = await post(UTM_TABLE, { Authorization: 'Bearer ' + process.env.AIRTABLE_TOKEN, 'Content-Type': 'application/json' }, {
      records: [{ fields: { Email: email.toLowerCase(), ...utms, Page: page, 'Created At': new Date().toISOString() } }],
    });
    if (!saved) console.error('Masterclass UTMs not saved', email);
  }
  const sent = await post(LEAD_WEBHOOK, { 'Content-Type': 'application/json' }, {
    name: firstName, email, phone, capital: '', partial: false,
    masterclassDate: body.masterclassDate, masterclassLabel: body.masterclassLabel, pageUrl: body.pageUrl, source: 'masterclass',
  });
  if (!sent) console.error('Masterclass lead not sent to n8n', email);
  const zoom = await post(ZOOM_WEBHOOK, { 'Content-Type': 'application/json' }, { name: firstName, email, phone });
  if (!zoom) console.error('Masterclass Zoom registration not sent to n8n', email);
  return res.status(200).json({ ok: true, phone });
}
