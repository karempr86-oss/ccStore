// PWA: تسجيل الـ Service Worker + زرار التثبيت + رسالة الأوفلاين
(function () {
  var promptEvent = null;
  var installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function btn() { return document.getElementById('installBtn'); }
  var timer = null;
  function show(on) {
    var b = btn();
    if (!b) return;
    b.hidden = !on;
    clearTimeout(timer);
    if (on) timer = setTimeout(function () { show(false); }, 10000); // يختفي بعد 10 ثواني
    document.body.classList.toggle('can-install', on);
  }
  // الحدث ممكن يحصل قبل ما الصفحة تخلص تحميل، عشان كده بنسمعه بدري
  addEventListener('beforeinstallprompt', function (e) {
    if (installed) return;
    e.preventDefault();
    promptEvent = e;
    show(true);
  });
  addEventListener('appinstalled', function () {
    installed = true;
    promptEvent = null;
    show(false);
  });
  addEventListener('DOMContentLoaded', function () {
    btn().addEventListener('click', function () {
      if (!promptEvent) return;
      promptEvent.prompt();
      promptEvent = null; // الحدث بيتستخدم مرة واحدة
      show(false);
    });
    if (promptEvent) show(true);
    function net() { document.getElementById('offlineNote').hidden = navigator.onLine; }
    addEventListener('online', net);
    addEventListener('offline', net);
    net();
  });
  if ('serviceWorker' in navigator) {
    addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function (err) { console.warn('SW:', err); });
    });
  }
})();
