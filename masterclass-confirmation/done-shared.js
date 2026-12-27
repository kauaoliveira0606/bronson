// Shared body of the confirmed view. Used by /masterclass-confirmation (?done=1) and
// /masterclass-confirmation-purchase, so an edit here changes both pages.
// Only the headline block above this differs between the two.
(function () {
  // Apple Wallet + calendar steps are on hold (2026-12-27). Set to false to bring them back
  // (same switch in /masterclass-prep and /encore-prep; reminders: koconsultings src/lib/wallet/config.ts).
  var WALLET_CALENDAR_PAUSED = true;

  // Masterclass schedule: weekly, day of week (0 = Sunday) at HOUR:00 New York time.
  // MASTERCLASS_DATE (New York date) pins the next session to that day until it starts.
  // Keep in step with the constants in /masterclass/index.html.
  var MASTERCLASS_DATE = '2026-12-10';
  var MASTERCLASS_DAY = 4;
  var MASTERCLASS_HOUR = 19;
  var MASTERCLASS_TIME_LABEL = '7PM EST';
  var MASTERCLASS_MINUTES = 90;
  var EVENT_TITLE = 'Live Masterclass: Subscription Based E-commerce with Bronson';
  var JOIN_URL = 'https://zoom.us/join';
  // Encore sign-ups (/encore) bring their own AEvent join link and start time label.
  try {
    var encJoin = window.sessionStorage.getItem('mc_join');
    var encTime = window.sessionStorage.getItem('mc_time');
    if (encJoin && /^https:\/\/(joinevent\.link|[^/]*aevent\.(online|com))\//.test(encJoin)) JOIN_URL = encJoin;
    if (encTime && /^\d{1,2}(:\d{2})?[AP]M EST$/.test(encTime)) MASTERCLASS_TIME_LABEL = encTime;
  } catch (e) {}
  var EVENT_DETAILS = 'Your personal Zoom link is in your confirmation email. Open it at start time.';

  var ICON = '<svg class="done-step-icon" width="52" height="58" viewBox="0 0 52 58" fill="none" aria-hidden="true">' +
    '<rect x="3" y="8" width="46" height="47" rx="6" stroke="#16a34a" stroke-width="5"/>' +
    '<rect x="3" y="8" width="46" height="13" fill="#16a34a"/>' +
    '<rect x="12" y="1" width="6" height="12" rx="2" fill="#16a34a"/><rect x="34" y="1" width="6" height="12" rx="2" fill="#16a34a"/>' +
    '<g fill="#16a34a"><rect x="12" y="28" width="7" height="6" rx="1"/><rect x="22.5" y="28" width="7" height="6" rx="1"/><rect x="33" y="28" width="7" height="6" rx="1"/>' +
    '<rect x="12" y="39" width="7" height="6" rx="1"/><rect x="22.5" y="39" width="7" height="6" rx="1"/><rect x="33" y="39" width="7" height="6" rx="1"/></g></svg>';

  var html = `
  <p class="done-lead">__LEAD__</p>

  <div class="done-video">
    <vturb-smartplayer id="vid-6ac7b9d6e1c65eaf9183ec88" data-vturb="6ac7b9d6e1c65eaf9183ec88" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer>
  </div>
  __AFTER_VIDEO__
  <svg class="done-arrow" width="26" height="46" viewBox="0 0 26 46" fill="none" aria-hidden="true"><path d="M13 2v40M3 31l10 11 10-11" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>

  __BEFORE_STEP1__
  <div class="done-step" data-step="calendar" style="margin-top:18px;">
    <div class="done-step-pill">STEP 1:</div>
    ${ICON}
    <h2>Add The Date And Time To Your <span>Calendar</span></h2>
    <div class="done-step-card">
      <p>You'll get everything you need in your confirmation email, but put it in your calendar now so life doesn't get in the way.</p>
      <div class="done-when js-done-when"></div>
      <div class="done-cal">
        <button type="button" class="done-btn js-cal-toggle">Add It To My Calendar</button>
        <div class="done-cal-menu js-cal-menu">
          <a class="js-cal-google" target="_blank" rel="noopener">&#128197; Google</a>
          <a class="js-cal-ics">&#127822; Apple</a>
        </div>
      </div>
    </div>
  </div>

  <div class="done-step" data-step="intake">
    <div class="done-step-pill">STEP 2:</div>
    ${ICON}
    <h2>Fill Out This Short Masterclass <span>Intake Form</span></h2>
    <div class="done-step-card">
      <p>Before we go live, I want to know exactly where you're at so I can cover what you actually need. It takes two minutes.</p>
      <div class="done-form" data-tf-live="01M453GA9Q861X9SJ62YMKE8NJ"></div>
    </div>
  </div>

  __BEFORE_EMAIL__
  <div class="done-step" data-step="email">
    <div class="done-step-pill">STEP 3:</div>
    ${ICON}
    <h2>Check Your <span>Email</span></h2>
    <div class="done-step-card">
      <img class="done-email-img" src="/masterclass-confirmation/email-inbox-confirmed.webp" width="762" height="432" alt="Gmail inbox showing the email: [CONFIRMED] Your seat for the masterclass (+ access link)" />
      <p>Find the email from me with your masterclass details. Don't see it in the next few minutes?</p>
      <p>Check promotions or spam, then drag it into your main inbox so you get every reminder.</p>
      <p>I will be sending exclusive pre-training breakdowns. So you get the most out of the masterclass.</p>
      <div class="done-mail">
        <a class="done-btn js-mail-gmail" href="https://mail.google.com/mail/u/0/#search/masterclass+in%3Aanywhere" target="_blank" rel="noopener">Open Gmail</a>
        <a class="done-btn done-btn-alt js-mail-apple" href="message://">Open Apple Mail</a>
      </div>
    </div>
  </div>

  <div class="done-faq">
    __FAQ_STEP__
    <h2>Got <span>Questions?</span></h2>
    <p class="done-faq-sub">We have answers. Check out a couple of the most frequently asked questions.</p>
    <div class="done-bk-grid">
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9bc70a7736cd8a231bf" data-vturb="6ac7b9bc70a7736cd8a231bf" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">The Treadmill Versus The Machine</div>
      </div>
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9acb7192639646ee158" data-vturb="6ac7b9acb7192639646ee158" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">Tokyo Versus The Small City</div>
      </div>
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9b7e95fdc3d8d080d02" data-vturb="6ac7b9b7e95fdc3d8d080d02" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">What 10 Subscribers A Day Actually Looks Like</div>
      </div>
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9b041ecd35dd3f3b353" data-vturb="6ac7b9b041ecd35dd3f3b353" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">"I'm Not Ready Yet"</div>
      </div>
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9a7b98fae02374aa098" data-vturb="6ac7b9a7b98fae02374aa098" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">Why I Don't Record These</div>
      </div>
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9b3b6a475f6154788aa" data-vturb="6ac7b9b3b6a475f6154788aa" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">The Three Numbers That Tell You Everything (Ads Are Simple)</div>
      </div>
      <div class="done-bk">
        <div class="done-bk-player"><vturb-smartplayer id="vid-6ac7b9c1d0f722600e1de0fc" data-vturb="6ac7b9c1d0f722600e1de0fc" style="display: block; margin: 0 auto; width: 100%;"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: 56.25% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer></div>
        <div class="done-bk-title">The Part That Nobody Talks About</div>
      </div>
    </div>
  </div>
`;
  // A page can add its own steps after these (data-extra-steps). When it does, the FAQ
  // becomes Step 4 and the count in the lead line includes the extra steps.
  var STEP_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  document.querySelectorAll('.js-done-shared').forEach(function (el) {
    var extra = +el.getAttribute('data-extra-steps') || 0;
    var steps = (extra ? 4 + extra : 3) - (WALLET_CALENDAR_PAUSED ? 1 : 0);
    // A page can put its own block above Step 1 with <template id="done-before-step1">.
    var tpl = document.getElementById('done-before-step1');
    var before = tpl ? tpl.innerHTML : '';
    // A page can put its own steps above the email step with <template id="done-before-email">.
    var tplEmail = document.getElementById('done-before-email');
    var beforeEmail = tplEmail ? tplEmail.innerHTML : '';
    // A page can set its own lead line with data-lead.
    var lead = el.getAttribute('data-lead') ||
      "Before you close this tab, complete these __STEPS__ steps to make sure you're <b>fully set up for the masterclass</b>";
    // A page can add a line right below the video with data-after-video.
    var afterVideo = el.getAttribute('data-after-video');
    // A page can swap the main video with data-video-id (+ optional data-video-ratio as a
    // padding-top % and data-video-max-width), e.g. a vertical player.
    var videoId = el.getAttribute('data-video-id');
    var pageHtml = html;
    if (videoId) {
      var ratio = el.getAttribute('data-video-ratio') || '56.25';
      var maxW = el.getAttribute('data-video-max-width');
      if (maxW) pageHtml = pageHtml.replace('<div class="done-video">', '<div class="done-video" style="max-width: ' + maxW + '; margin-left: auto; margin-right: auto;">');
      pageHtml = pageHtml.replace(
        /<vturb-smartplayer id="vid-6ac7b9d6e1c65eaf9183ec88"[\s\S]*?<\/vturb-smartplayer>/,
        '<vturb-smartplayer id="vid-' + videoId + '" data-vturb="' + videoId + '" style="display: block; margin: 0 auto; width: 100%;' + (maxW ? ' max-width: ' + maxW + ';' : '') + '"><div class="vturb-player-placeholder" style="position: relative; width: 100%; padding: ' + ratio + '% 0 0; z-index: 0; background-color: black;"></div></vturb-smartplayer>'
      );
    }
    el.innerHTML = pageHtml
      .replace('__LEAD__', lead)
      .replace('__AFTER_VIDEO__', afterVideo ? '<p class="done-after-video">' + afterVideo + '</p>' : '')
      .replace('__BEFORE_STEP1__', before)
      .replace('__BEFORE_EMAIL__', beforeEmail)
      .replace('01M453GA9Q861X9SJ62YMKE8NJ', el.getAttribute('data-form-id') || '01M453GA9Q861X9SJ62YMKE8NJ')
      .replace('__STEPS__', STEP_WORDS[steps] || steps)
      .replace('__FAQ_STEP__', (extra || el.hasAttribute('data-faq-step')) ? '<div class="done-step-pill">STEP 4:</div>' + ICON : '');
    // A page can drop the whole FAQ video block with data-no-faq.
    var faq = el.querySelector('.done-faq');
    if (faq && el.hasAttribute('data-no-faq')) faq.parentNode.removeChild(faq);
    // A page can set its own FAQ headline with data-faq-heading (HTML allowed).
    var faqHeading = el.getAttribute('data-faq-heading');
    if (faqHeading) el.querySelectorAll('.done-faq h2').forEach(function (h) { h.innerHTML = faqHeading; });
    // A page can reorder its steps with data-step-order="key,key,..." (data-step names on each
    // .done-step, template steps included). Listed steps go first in that order, before the FAQ.
    // The Apple Wallet step only shows on iPhone / iPad. Everyone else (Android, desktop) skips it,
    // and data-renumber below closes the gap in the step numbers.
    var ua = navigator.userAgent || '';
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isIOS) {
      el.querySelectorAll('.done-step[data-step="wallet"]').forEach(function (s) { s.parentNode.removeChild(s); });
    }
    if (WALLET_CALENDAR_PAUSED) {
      el.querySelectorAll('.done-step[data-step="wallet"], .done-step[data-step="calendar"]').forEach(function (s) { s.parentNode.removeChild(s); });
    }
    var order = (el.getAttribute('data-step-order') || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
    if (order.length) {
      var first = el.querySelector('.done-step');
      first.style.marginTop = '';
      var cursor = document.createComment('steps');
      first.parentNode.insertBefore(cursor, first);
      order.forEach(function (k) {
        var step = el.querySelector('.done-step[data-step="' + k + '"]');
        if (!step) return;
        cursor.parentNode.insertBefore(step, cursor.nextSibling);
        cursor = step;
      });
      var lead = el.querySelector('.done-step');
      if (lead) lead.style.marginTop = '18px';
    }
    // With data-renumber, step pills are numbered in page order (for pages that add steps).
    if (el.hasAttribute('data-renumber')) {
      el.querySelectorAll('.done-step-pill').forEach(function (p, i) { p.textContent = 'STEP ' + (i + 1) + ':'; });
    }
    // A page can rename FAQ video titles with data-faq-titles='{"Old title":"New title"}'.
    var titles = {};
    try { titles = JSON.parse(el.getAttribute('data-faq-titles') || '{}'); } catch (e) {}
    el.querySelectorAll('.done-bk-title').forEach(function (t) {
      if (titles[t.textContent]) t.textContent = titles[t.textContent];
    });
    // A page can swap the calendar dropdown for Google / Outlook / Yahoo buttons with data-cal-buttons.
    if (el.hasAttribute('data-cal-buttons')) {
      var svg = function (inner) { return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>'; };
      var calIcon = svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>');
      var mailIcon = svg('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>');
      var gridIcon = svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>');
      el.querySelectorAll('.done-cal').forEach(function (c) {
        c.className = 'done-cal-btns';
        c.innerHTML =
          '<a class="done-cal-btn js-cal-google" target="_blank" rel="noopener">' + calIcon + 'Google Calendar</a>' +
          '<a class="done-cal-btn js-cal-outlook" target="_blank" rel="noopener">' + mailIcon + 'Outlook Calendar</a>' +
          '<a class="done-cal-btn js-cal-yahoo" target="_blank" rel="noopener">' + gridIcon + 'Yahoo Calendar</a>';
        var note = el.getAttribute('data-cal-note');
        if (note) {
          var p = document.createElement('p');
          p.className = 'done-cal-note';
          p.textContent = note;
          c.parentNode.insertBefore(p, c.nextSibling);
        }
      });
    }
  });

  // Close the gap the paused steps leave in the step numbers, including a page's own steps
  // (the purchase page's Starter Kit step and the link to it).
  if (WALLET_CALENDAR_PAUSED) {
    document.querySelectorAll('.done-step-pill').forEach(function (p, i) { p.textContent = 'STEP ' + (i + 1) + ':'; });
    var kitPill = document.querySelector('#step-5 .done-step-pill');
    if (kitPill) document.querySelectorAll('.done-sub-link[href="#step-5"]').forEach(function (a) { a.textContent = kitPill.textContent.replace('STEP', 'Step').replace(':', ''); });
  }

  // VTurb videos. Any <vturb-smartplayer data-vturb="PLAYER_ID"> in the markup above gets its
  // player script here (a script tag inside innerHTML would not run). Skipped while the
  // confirmed view is hidden on the offer page, so those loads don't count as video views.
  document.querySelectorAll('vturb-smartplayer[data-vturb]').forEach(function (el) {
    if (el.closest('[hidden]')) return;
    var v = document.createElement('script');
    v.src = 'https://scripts.converteai.net/acd61d31-54ac-4e72-a977-21cc9e8d1153/players/' + el.getAttribute('data-vturb') + '/v4/player.js';
    v.async = true;
    document.head.appendChild(v);
  });

  // Intake form (Typeform). Only load it when the confirmed view is actually showing,
  // so the hidden copy on the offer page doesn't count as a form view.
  var formShowing = Array.prototype.some.call(document.querySelectorAll('.done-form'), function (el) { return !el.closest('[hidden]'); });
  if (formShowing) {
    var tf = document.createElement('script');
    tf.src = 'https://embed.typeform.com/next/embed.js';
    document.body.appendChild(tf);
  }

  /* ---------- Next session (New York time) ---------- */
  function nyParts(date) {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short'
    }).formatToParts(date);
    var out = {};
    parts.forEach(function (p) { out[p.type] = p.value; });
    return out;
  }
  function nyOffset(date) {
    var p = nyParts(date);
    var asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return asUtc - Math.floor(date.getTime() / 1000) * 1000;
  }
  // New York wall-clock time on a YYYY-MM-DD date, as a real instant.
  function nyWall(ymd, hour) {
    var d = ymd.split('-');
    var wallUtc = Date.UTC(+d[0], +d[1] - 1, +d[2], hour, 0, 0);
    var guess = new Date(wallUtc - nyOffset(new Date(wallUtc)));
    return new Date(wallUtc - nyOffset(guess));
  }

  // Midnight New York time at the end of the day a session runs on.
  function nyDayAfter(date) {
    var p = nyParts(date);
    var wallUtc = Date.UTC(+p.year, +p.month - 1, +p.day + 1, 0, 0, 0);
    var guess = new Date(wallUtc - nyOffset(new Date(wallUtc)));
    return new Date(wallUtc - nyOffset(guess));
  }
  function nextSession(now) {
    // A session stays "next" through the whole day it runs, so people who are late still
    // get today's session; it rolls to the following week at midnight New York time.
    // A set date wins until that point; after that the weekly schedule takes over.
    if (MASTERCLASS_DATE) {
      var fixed = nyWall(MASTERCLASS_DATE, MASTERCLASS_HOUR);
      if (nyDayAfter(fixed).getTime() > now.getTime()) return fixed;
    }
    var p = nyParts(now);
    var dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    var days = (MASTERCLASS_DAY - dow + 7) % 7;
    var wallUtc = Date.UTC(+p.year, +p.month - 1, +p.day + days, MASTERCLASS_HOUR, 0, 0);
    var guess = new Date(wallUtc - nyOffset(new Date(wallUtc)));
    return new Date(wallUtc - nyOffset(guess));
  }

  // The masterclass page passes the session they registered for; fall back to the next one.
  var start = null;
  try { start = new Date(window.sessionStorage.getItem('mc_at') || ''); } catch (e) {}
  if (!start || isNaN(start.getTime()) || nyDayAfter(start).getTime() <= Date.now()) start = nextSession(new Date());
  // A session saved before the pinned date (e.g. an earlier sign-up in this tab) is stale.
  if (MASTERCLASS_DATE && start.getTime() < nyWall(MASTERCLASS_DATE, MASTERCLASS_HOUR).getTime()) start = nextSession(new Date());
  var end = new Date(start.getTime() + MASTERCLASS_MINUTES * 60000);
  window.mcStart = start;
  document.dispatchEvent(new Event('mc-start'));

  var dayLabel = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric' }).format(start);
  document.querySelectorAll('.js-done-when').forEach(function (el) { el.textContent = dayLabel + ' @' + MASTERCLASS_TIME_LABEL; });
  // Headline date, e.g. "Thursday, December 10th @ 7:00 PM ET" (any .js-done-date on the page).
  (function () {
    var parts = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
      .formatToParts(start).forEach(function (x) { parts[x.type] = x.value; });
    var d = +parts.day, sfx = (d % 100 >= 11 && d % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[d % 10] || 'th');
    var label = parts.weekday + ', ' + parts.month + ' ' + d + sfx + ' @ ' + parts.hour + ':' + parts.minute + ' ' + parts.dayPeriod + ' ET';
    document.querySelectorAll('.js-done-date').forEach(function (el) { el.textContent = label; });
  })();

  /* ---------- Add to calendar ---------- */
  function stamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  var google = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    '&text=' + encodeURIComponent(EVENT_TITLE) +
    '&dates=' + stamp(start) + '/' + stamp(end) +
    '&details=' + encodeURIComponent(EVENT_DETAILS) +
    '&location=' + encodeURIComponent(JOIN_URL);
  // A real .ics URL (not a data: link) so iPhone Safari opens its Add to Calendar sheet.
  var icsHref = '/api/masterclass-ics?start=' + encodeURIComponent(start.toISOString()) +
    '&end=' + encodeURIComponent(end.toISOString()) +
    (JOIN_URL !== 'https://zoom.us/join' ? '&join=' + encodeURIComponent(JOIN_URL) : '');

  document.querySelectorAll('.js-cal-google').forEach(function (a) { a.href = google; });
  document.querySelectorAll('.js-cal-ics').forEach(function (a) { a.href = icsHref; });
  var outlook = 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent' +
    '&subject=' + encodeURIComponent(EVENT_TITLE) +
    '&startdt=' + encodeURIComponent(start.toISOString()) +
    '&enddt=' + encodeURIComponent(end.toISOString()) +
    '&body=' + encodeURIComponent(EVENT_DETAILS) +
    '&location=' + encodeURIComponent(JOIN_URL);
  var yahoo = 'https://calendar.yahoo.com/?v=60' +
    '&title=' + encodeURIComponent(EVENT_TITLE) +
    '&st=' + stamp(start) + '&et=' + stamp(end) +
    '&desc=' + encodeURIComponent(EVENT_DETAILS) +
    '&in_loc=' + encodeURIComponent(JOIN_URL);
  document.querySelectorAll('.js-cal-outlook').forEach(function (a) { a.href = outlook; });
  document.querySelectorAll('.js-cal-yahoo').forEach(function (a) { a.href = yahoo; });
  /* ---------- Open email buttons ---------- */
  // Phones open the mail app itself; desktop Gmail opens the web inbox searched for the email.
  // Apple Mail (message://) only exists on iPhone, iPad and Mac, so it's hidden elsewhere.
  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var isMac = !isIOS && /Macintosh/.test(ua);
  document.querySelectorAll('.js-mail-gmail').forEach(function (a) {
    if (isIOS) { a.href = 'googlegmail://'; a.removeAttribute('target'); }
    else if (isAndroid) {
      a.href = 'intent://#Intent;package=com.google.android.gm;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=' +
        encodeURIComponent('https://mail.google.com/mail/u/0/#inbox') + ';end';
      a.removeAttribute('target');
    }
  });
  if (!isIOS && !isMac) document.querySelectorAll('.js-mail-apple').forEach(function (a) { a.remove(); });

  document.querySelectorAll('.js-cal-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () { btn.parentNode.querySelector('.js-cal-menu').classList.toggle('open'); });
  });
  /* ---------- Encore sign-ups ---------- */
  // /encore sets mc_encore. Those visitors get the Encore Apple Wallet pass and the Encore prep
  // page (their own schedule and join link). Everyone else (the Monday masterclass) is untouched.
  try {
    if (window.sessionStorage.getItem('mc_encore') === '1') {
      document.querySelectorAll('a.js-wallet-pass').forEach(function (a) {
        a.href = 'https://www.koconsultings.com/wallet/e/enc-5r8k3w?src=encore-confirmation';
      });
      document.querySelectorAll('a[href="/masterclass-prep"]').forEach(function (a) { a.href = '/encore-prep'; });
      document.querySelectorAll('.prep-doc-bar b').forEach(function (b) { b.textContent = 'ad-ventur.com/encore-prep'; });
    }
  } catch (e) {}
})();
