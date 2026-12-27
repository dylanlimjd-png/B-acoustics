/* B-Acoustics lead-source tracking. Stores where a visitor came from (no personal data) in localStorage
   for 90 days, adds it to enquiry-form messages and adds a short ref code to WhatsApp links. */
(function () {
  try {
    var K = 'ba_attr', DAY = 864e5, now = Date.now();
    var p = new URLSearchParams(location.search);
    var us = (p.get('utm_source') || '').toLowerCase(), um = (p.get('utm_medium') || '').toLowerCase();
    var camp = p.get('utm_campaign') || '';
    var rh = '';
    try { rh = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    if (rh && rh === location.hostname.replace(/^www\./, '')) rh = '';
    var social = /facebook|instagram|meta|^fb$|^ig$|linkedin|tiktok|youtube|twitter|^x$|whatsapp/;
    var paid = /cpc|ppc|paid|ads?$|display|social_paid/;
    var ch = null;
    if (p.get('gclid') || p.get('gbraid') || p.get('wbraid') || (us === 'google' && paid.test(um))) ch = 'Google Ads';
    else if ((us && social.test(us) && paid.test(um)) || (p.get('fbclid') && paid.test(um))) ch = 'Social media ad';
    else if (us) ch = social.test(us) ? 'Social media' : 'Campaign (' + us + ')';
    else if (p.get('fbclid')) ch = 'Social media';
    else if (rh) {
      if (/google\.|bing\.|yahoo\.|duckduckgo\.|ecosia\.|baidu\.|yandex\./.test(rh)) ch = 'Organic search';
      else if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot/.test(rh)) ch = 'AI assistant';
      else if (/facebook|instagram|linkedin|t\.co$|twitter|x\.com|tiktok|youtube|whatsapp|wa\.me/.test(rh)) ch = 'Social media';
      else ch = 'Referral site (' + rh + ')';
    }
    var touch = { ch: ch || 'Direct', land: location.pathname, camp: camp, t: now };
    var read = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    var first = read(K);
    if (!first || now - first.t > 90 * DAY || (first.ch === 'Direct' && ch)) { first = touch; localStorage.setItem(K, JSON.stringify(first)); }
    var last = read(K + '_last');
    if (ch || !last || now - last.t > 90 * DAY) { last = touch; localStorage.setItem(K + '_last', JSON.stringify(last)); }
    var paidTouch = read(K + '_paid');
    if (ch === 'Google Ads' || ch === 'Social media ad') { paidTouch = touch; localStorage.setItem(K + '_paid', JSON.stringify(touch)); }
    if (paidTouch && now - paidTouch.t > 90 * DAY) paidTouch = null;

    // Main source: a paid ad click wins (it is what we pay for), then the latest non-direct visit, then the first visit.
    var main = paidTouch || (last && last.ch !== 'Direct' ? last : first);
    var fmt = function (x) { return x.ch + ' · landed on ' + x.land + (x.camp ? ' · campaign ' + x.camp : ''); };
    var codes = { 'Google Ads': 'GA', 'Social media ad': 'SA', 'Social media': 'SM', 'Organic search': 'SE', 'AI assistant': 'AI', 'Direct': 'DI' };
    var pages = [[/party-wall/, 'PW'], [/office/, 'OF'], [/acoustic-panels/, 'AP'], [/industrial|nea-boundary/, 'IN'], [/home-theatre/, 'HT'], [/hdb-vs-condo|neighbour/, 'HM'], [/^\/blog/, 'BL']];
    var pageCode = function (path) { for (var i = 0; i < pages.length; i++) if (pages[i][0].test(path)) return pages[i][1]; return 'HP'; };
    var ref = pageCode(main.land) + '-' + (codes[main.ch] || (/^Referral/.test(main.ch) ? 'RF' : 'CP'));

    window.baAttr = {
      ref: ref,
      summary: function () {
        var s = 'Tracked source: ' + fmt(main);
        if (first && (first.ch !== main.ch || first.land !== main.land)) s += '\nFirst visit: ' + fmt(first) + ' (' + new Date(first.t).toISOString().slice(0, 10) + ')';
        return s + '\nRef: ' + ref;
      }
    };

    var GREET = "Hi B-Acoustics, I'd like to enquire about a noise / soundproofing issue.";
    var tag = function () {
      var links = document.querySelectorAll('a[href*="wa.me/"]');
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        try {
          var u = new URL(a.href);
          var txt = u.searchParams.get('text') || GREET;
          if (txt.indexOf('(ref: ') === -1) txt += ' (ref: ' + ref + ')';
          u.searchParams.delete('text');
          var q = u.searchParams.toString();
          a.href = u.origin + u.pathname + '?' + (q ? q + '&' : '') + 'text=' + encodeURIComponent(txt);
        } catch (e) {}
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tag); else tag();
  } catch (e) { /* tracking must never break the page */ }
})();
