// Aarambh Names: ad configuration + loader (shared by the app and the static SEO pages).
//
// HOW TO TURN ADS ON
//   1. Set enabled: true and paste your AdSense publisher id into `client` (ca-pub-…).
//   2. Paste an ad-unit id for each slot below (leave '' to keep that slot hidden).
//   3. Re-deploy. Slots reserve their height in CSS before the ad loads, so the page never jumps (no CLS).
//
// PREVIEW: on localhost, or with ?ads=preview in the URL, empty labelled placeholders show where ads will appear.
window.AARAMBH_ADS = {
    enabled: false,
    client: '',              // e.g. 'ca-pub-1234567890123456'
    slots: {
        'home-top': '',      // below the hero on the home page (leaderboard)
        'results-bottom': '',// after the name grid (leaderboard)
        'page-top': '',      // static SEO pages, under the heading (leaderboard)
        'page-inlist': '',   // static SEO pages, inside the name list (in-feed)
        'page-bottom': ''    // static SEO pages, before the directory (rectangle)
    }
};

(function () {
    var cfg = window.AARAMBH_ADS;
    var live = !!(cfg.enabled && cfg.client);
    var preview = /[?&]ads=preview\b/.test(location.search) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    // Set the class before first paint so slots reserve their space immediately.
    if (live) document.documentElement.classList.add('ads-on');
    else if (preview) document.documentElement.classList.add('ads-preview');

    if (!live) return;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.client);
    document.head.appendChild(s);

    function fill() {
        document.querySelectorAll('.ad-slot[data-slot]').forEach(function (slot) {
            var unit = cfg.slots[slot.getAttribute('data-slot')];
            if (!unit || slot.getAttribute('data-filled')) { if (!unit) slot.classList.add('ad-slot--empty'); return; }
            var ins = document.createElement('ins');
            ins.className = 'adsbygoogle';
            ins.style.cssText = 'display:block;width:100%;height:100%';
            ins.setAttribute('data-ad-client', cfg.client);
            ins.setAttribute('data-ad-slot', unit);
            ins.setAttribute('data-ad-format', slot.getAttribute('data-format') || 'horizontal');
            slot.appendChild(ins);
            slot.setAttribute('data-filled', '1');
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
    else fill();
})();
