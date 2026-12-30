// WORKORA one-link migration (2026-12-30).
// The GitHub Pages mirror is no longer an app entry point. It only routes
// existing installs through same-origin legacy rescue so origin-bound
// offline queues / Firestore pending writes can sync before redirecting
// to the single official Firebase link. It never clears local storage.
(function (global) {
  'use strict';
  var OFFICIAL_URL = 'https://attendance-app-ba9aa.web.app/';
  var MIRROR_BASE = '/workora-app/';
  var QUEUE_PREFIX = 'attendance-offline-queue:';

  function scanOfflineQueues(storage) {
    var result = { keys: [], items: 0, malformed: 0, pending: false };
    if (!storage) return result;
    for (var i = 0; i < storage.length; i++) {
      var key = storage.key(i);
      if (!key || key.indexOf(QUEUE_PREFIX) !== 0) continue;
      result.keys.push(key);
      try {
        var value = JSON.parse(storage.getItem(key) || '[]');
        if (!Array.isArray(value)) result.malformed++;
        else result.items += value.length;
      } catch (e) {
        result.malformed++;
      }
    }
    result.pending = result.items > 0 || result.malformed > 0;
    return result;
  }

  function safeHash(hash) {
    return /^#[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(hash || '') ? hash : '';
  }

  function legacyUrl(hash) {
    return MIRROR_BASE + 'legacy/?migrate=one-link' + safeHash(hash);
  }

  function officialUrl(hash) {
    return OFFICIAL_URL + safeHash(hash);
  }

  function routeDecision(input) {
    // Always pass through legacy rescue when online: localStorage queue
    // emptiness alone cannot prove Firestore SDK pending writes are done.
    if (!input.online) return { action: 'wait-online', pending: !!input.pending };
    return { action: 'legacy-rescue', url: legacyUrl(input.hash), pending: !!input.pending };
  }

  function registerMigrationWorker(nav) {
    if (!nav || !('serviceWorker' in nav)) return Promise.resolve(null);
    return nav.serviceWorker.register(MIRROR_BASE + 'sw.js?v=one-link-1', {
      scope: MIRROR_BASE,
      updateViaCache: 'none'
    }).catch(function () { return null; });
  }

  function bootRoot(win) {
    win = win || global;
    var doc = win.document;
    var status = doc && doc.getElementById('migrationStatus');
    var detail = doc && doc.getElementById('migrationDetail');
    var official = doc && doc.getElementById('officialLink');
    var rescue = doc && doc.getElementById('rescueLink');
    var scan = scanOfflineQueues(win.localStorage);
    var hash = win.location && win.location.hash;
    if (official) official.href = officialUrl(hash);
    if (rescue) rescue.href = legacyUrl(hash);
    registerMigrationWorker(win.navigator);

    function go() {
      var decision = routeDecision({
        online: !win.navigator || win.navigator.onLine !== false,
        pending: scanOfflineQueues(win.localStorage).pending,
        hash: hash
      });
      if (decision.action === 'legacy-rescue') {
        if (status) status.textContent = 'بننقلك للينك الرسمي…';
        if (detail) detail.textContent = decision.pending
          ? 'فيه تسجيلات مستنية الرفع على الموبايل ده. ما تقفلش الصفحة لحد ما تترفع.'
          : 'هنراجع أي تسجيلات مستنية الرفع وبعدين نفتح اللينك الرسمي.';
        win.location.replace(decision.url);
        return;
      }
      if (status) status.textContent = 'محتاجين نت عشان نكمل النقل';
      if (detail) detail.textContent = scan.pending
        ? 'فيه تسجيلات محفوظة على الموبايل ده ومستنية الرفع. وصّل النت وسيب الصفحة مفتوحة؛ ما تمسحش بيانات المتصفح.'
        : 'وصّل النت وسيب الصفحة مفتوحة، وهننقلك تلقائيًا للينك الرسمي.';
    }

    if (win.addEventListener) win.addEventListener('online', go);
    go();
  }

  global.WorkoraOneLink = {
    OFFICIAL_URL: OFFICIAL_URL,
    MIRROR_BASE: MIRROR_BASE,
    QUEUE_PREFIX: QUEUE_PREFIX,
    scanOfflineQueues: scanOfflineQueues,
    safeHash: safeHash,
    legacyUrl: legacyUrl,
    officialUrl: officialUrl,
    routeDecision: routeDecision,
    bootRoot: bootRoot
  };
})(typeof window !== 'undefined' ? window : globalThis);
