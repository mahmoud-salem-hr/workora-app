// WORKORA legacy rescue: same-origin transition only.
// Waits for the real app to boot, uploads the local offline queue, waits
// for Firestore pending writes, then redirects to the official link.
// If anything remains pending, it stays here and explains why.
(function () {
  'use strict';
  var OFFICIAL_URL = 'https://attendance-app-ba9aa.web.app/';
  var QUEUE_PREFIX = 'attendance-offline-queue:';
  var startedAt = Date.now();
  var checking = false;
  var redirected = false;

  function scanQueues() {
    var items = 0, malformed = 0, keys = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key || key.indexOf(QUEUE_PREFIX) !== 0) continue;
        keys.push(key);
        try {
          var value = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(value)) items += value.length;
          else malformed++;
        } catch (e) { malformed++; }
      }
    } catch (e) { malformed++; }
    return { keys: keys, items: items, malformed: malformed, pending: items > 0 || malformed > 0 };
  }

  function banner() {
    var el = document.getElementById('workoraOneLinkBanner');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'workoraOneLinkBanner';
    el.setAttribute('dir', 'rtl');
    el.style.cssText = 'position:fixed;z-index:9999;top:0;right:0;left:0;padding:12px 16px;' +
      'background:#101C33;color:#fff;font:700 15px/1.7 system-ui,sans-serif;text-align:center;' +
      'box-shadow:0 8px 24px rgba(16,28,51,.3)';
    document.body.appendChild(el);
    return el;
  }

  function say(text) { banner().textContent = text; }

  function appGlobals() {
    // app.js is a classic script; its top-level let/function bindings are
    // visible to this later classic script. Guarded for boot failures.
    try {
      return {
        auth: auth, db: db, me: me, myProfile: myProfile,
        currentScreen: currentScreen, syncOfflineQueue: syncOfflineQueue
      };
    } catch (e) { return null; }
  }

  function safeHash() {
    return /^#[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(location.hash || '') ? location.hash : '';
  }

  function redirectOfficial() {
    if (redirected) return;
    redirected = true;
    say('تمام، كل التسجيلات اترفعت. بنفتح اللينك الرسمي…');
    setTimeout(function () { location.replace(OFFICIAL_URL + safeHash()); }, 350);
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error('timeout')); }, ms);
      })
    ]);
  }

  async function check() {
    if (checking || redirected) return;
    checking = true;
    try {
      var scan = scanQueues();
      if (navigator.onLine === false) {
        say(scan.pending
          ? 'فيه تسجيلات محفوظة ومستنية الرفع. وصّل النت وسيب الصفحة مفتوحة؛ ما تمسحش بيانات المتصفح.'
          : 'محتاجين نت عشان نكمل النقل للينك الرسمي.');
        return;
      }

      var g = appGlobals();
      if (!g || !g.db || !g.auth) {
        say('بنجهز النقل للينك الرسمي… ما تقفلش الصفحة.');
        return;
      }

      var authSettled = !!g.me || (g.currentScreen && g.currentScreen.kind === 'auth');
      if (!authSettled) {
        say('بنراجع تسجيل الدخول والتسجيلات المستنية الرفع…');
        return;
      }

      if (!g.me) {
        if (scan.pending) {
          say('فيه تسجيلات مستنية الرفع على الموبايل ده. سجّل دخول بنفس الحساب هنا عشان تترفع، وبعدين هننقلك للينك الرسمي.');
          return;
        }
        // No signed-in user and no local queue. Still wait for any
        // Firestore pending writes that can be observed, then leave.
        await withTimeout(g.db.waitForPendingWrites(), 15000);
        if (!scanQueues().pending) redirectOfficial();
        return;
      }

      if (!g.myProfile) {
        say('بنحمّل حسابك ونراجع التسجيلات المستنية الرفع…');
        return;
      }

      say(scan.pending
        ? 'بنرفع التسجيلات المحفوظة… ما تقفلش الصفحة.'
        : 'بنراجع أي تسجيلات مستنية الرفع قبل النقل…');

      if (typeof g.syncOfflineQueue === 'function') {
        await withTimeout(Promise.resolve(g.syncOfflineQueue(true)), 30000);
      }
      await withTimeout(g.db.waitForPendingWrites(), 30000);

      scan = scanQueues();
      if (!scan.pending) {
        redirectOfficial();
      } else if (scan.malformed) {
        say('فيه بيانات تسجيل محفوظة مش قادرين نقراها. ما تمسحش بيانات المتصفح، وكلّم المدير قبل ما تقفل الصفحة.');
      } else {
        say('لسه فيه ' + scan.items + ' تسجيل مستني الرفع. سيب الصفحة مفتوحة واتأكد من النت؛ هنحاول تاني تلقائيًا.');
      }
    } catch (e) {
      // Timeout/offline/write failure: stay in rescue. Records remain queued.
      say('الرفع لسه ما كملش. سيب الصفحة مفتوحة واتأكد من النت؛ هنحاول تاني تلقائيًا.');
    } finally {
      checking = false;
    }
  }

  say('بننقلك للينك الرسمي… بنراجع أي تسجيلات مستنية الرفع الأول.');
  addEventListener('online', check);
  addEventListener('focus', check);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') check();
  });
  setInterval(check, 3000);
  // Give Firebase Auth persistence time to settle before first decision.
  setTimeout(check, Math.max(0, 1200 - (Date.now() - startedAt)));
})();
