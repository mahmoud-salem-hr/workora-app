// WORKORA one-link shim: replaces the former mirror app entry.
// An old cached index.html may still load this file. Route it through
// same-origin legacy rescue; never clear queues or browser storage.
(function () {
  'use strict';
  var target = '/workora-app/legacy/?migrate=one-link' +
    (/^#[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(location.hash || '') ? location.hash : '');
  function go() {
    if (navigator.onLine === false) {
      document.body.innerHTML = '<main style="font-family:system-ui;padding:32px;text-align:center" dir="rtl">' +
        '<h1>محتاجين نت عشان نكمل النقل</h1>' +
        '<p>وصّل النت وسيب الصفحة مفتوحة. ما تمسحش بيانات المتصفح عشان أي تسجيلات مستنية الرفع ما تضيعش.</p></main>';
      return;
    }
    location.replace(target);
  }
  addEventListener('online', go);
  go();
})();
