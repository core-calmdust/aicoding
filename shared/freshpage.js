// FreshPage — a page that is older than its scripts reloads itself (2026-12-11 ユーザー「問題に入った時、時々戻るボタンとかタイトルを
// クリックしても無反応になる」「キャッシュの影響もあるかも」).
// GitHub Pages lets the browser keep every file for 10 minutes and ignores the ?v= of an address: a page taken from the browser's copy
// (a tab brought back by Chrome's memory saver, a restored window, a reload soon after a deploy) can ask for app.js?v=35 and get today's
// app.js. Old HTML + new script does not fit together: the script stops on an element the old page lacks, and every button it would
// have wired after that point (‹, the title …) does nothing.
// After the page has loaded, its HTML is asked for again (revalidated: a 304 when unchanged). When the files it names with ?v= are not
// the ones this page loaded, the page is out of date, and it reloads:
//   • at once, when nobody has touched the page yet, or when one of this site's scripts has failed since it opened;
//   • else at the first failure of one of this site's scripts (a dead button).
// A page that has not changed never reloads; one reload per page a minute at most (a server copy still old can't loop).
// Load it first in <head>: <script src="../shared/freshpage.js?v=1"></script>
(function () {
  'use strict';
  if (window.FreshPage || !window.fetch || !window.Set) return;
  const KEY = 'freshpage:' + location.pathname, T0 = Date.now();
  let touched = false, failed = false, stale = null, staleT = 0, checking = null, gone = false;
  const own = u => { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } };
  const abs = u => { try { const x = new URL(String(u).replace(/&amp;/g, '&'), location.href); return x.origin === location.origin && /[?&]v=/.test(x.search) ? x.href : ''; } catch (e) { return ''; } };
  // the scripts and style sheets a page's HTML names with a ?v=, as full addresses (only <script src> and <link rel=stylesheet href>
  // tags: an image or a template inside a script may never be loaded)
  const named = html => { const s = new Set(), re = /<(script|link)\b[^>]*>/gi; let m;
    html = html.replace(/<!--[\s\S]*?-->|<noscript\b[\s\S]*?<\/noscript>|<template\b[\s\S]*?<\/template>/gi, '');
    while ((m = re.exec(html))) { const tag = m[0];
      if (m[1].toLowerCase() === 'link' && !/\brel\s*=\s*["']?stylesheet\b/i.test(tag)) continue;
      const a = /\s(?:src|href)\s*=\s*["']([^"'<>\s]+)["']/i.exec(tag); const u = a && abs(a[1]); if (u) s.add(u); }
    return s; };
  // what this page loaded: the tags seen while it was being read (before any script could change them), the tags now, and the
  // browser's list of the files it fetched
  const rs0 = mo => { try { mo.takeRecords().forEach(r => r.addedNodes.forEach(note)); } catch (e) {} };
  const seen = new Set(), note = e => { if (e && e.nodeType === 1 && (e.tagName === 'SCRIPT' || e.tagName === 'LINK')) { const u = abs(e.getAttribute('src') || e.getAttribute('href') || ''); if (u) seen.add(u); } };
  try { const mo = new MutationObserver(rs => rs.forEach(r => r.addedNodes.forEach(note))); mo.observe(document.documentElement, { childList: true, subtree: true });
    addEventListener('load', () => { rs0(mo); mo.disconnect(); }); } catch (e) {}
  const mine = () => { const s = new Set(seen); document.querySelectorAll('script[src], link[href]').forEach(e => { const u = abs(e.src || e.href); if (u) s.add(u); });
    try { performance.getEntriesByType('resource').forEach(r => { const u = abs(r.name); if (u) s.add(u); }); } catch (e) {} return s; };
  function check() {
    if (stale !== null && (stale || Date.now() - staleT < 300000)) return Promise.resolve(stale);   // (a page found current is asked again after 5 minutes)
    if (checking) return checking;
    return (checking = fetch(location.pathname + location.search, { cache: 'no-cache', credentials: 'same-origin' })
      .then(r => r.ok && r.type === 'basic' ? r.text() : null)
      .then(t => { if (t == null) return false; const now = named(t), have = mine(); if (!now.size) return false;
        staleT = Date.now(); for (const u of now) if (!have.has(u)) return (stale = true); return (stale = false); })
      .catch(() => false).then(v => { checking = null; return v; }));
  }
  function reload(why) {
    if (gone) return; let last = 0; try { last = +sessionStorage.getItem(KEY) || 0; } catch (e) {}
    if (Date.now() - last < 60000) return;
    gone = true; try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    try { console.info('[freshpage] reload: ' + why); } catch (e) {}
    location.reload();
  }
  const fail = () => { failed = true; check().then(s => { if (s) reload('a script failed on an old page'); }); };
  addEventListener('error', e => { if (e && e.filename && own(e.filename)) fail(); }, true);
  addEventListener('unhandledrejection', e => { const s = e && e.reason && e.reason.stack; if (s && s.indexOf(location.origin) >= 0) fail(); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(k => addEventListener(k, () => { touched = true; }, { capture: true, passive: true }));
  const later = () => setTimeout(() => check().then(s => { if (s && (!touched || failed)) reload('the page is older than its files'); }), 300);
  if (document.readyState === 'complete') later(); else addEventListener('load', later);
  window.FreshPage = { check, get stale() { return stale; }, T0 };
})();
