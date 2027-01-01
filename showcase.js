// عرض مستمر: لابتوب ثم PC ثم ماوس، مع تقريب على كل جزء
(function () {
  var box = document.getElementById('show');
  if (!box) return;
  var DATA = [
    ['لابتوب', 'laptop', 2.2, [['الشاشة', .5, .415], ['الكيبورد', .52, .511], ['التاتش باد', .46, .553]]],
    ['PC', 'pc', 2.1, [['مروحة التبريد', .257, .32], ['مبرد المعالج', .387, .3], ['الرامات', .51, .32], ['كارت الشاشة', .395, .53], ['اللوحة الأم', .39, .62], ['غطا الباور', .425, .8]]],
    ['ماوس', 'mouse', 2, [['بكرة السكرول', .376, .44], ['الأزرار الجانبية', .399, .62], ['هيكل خفيف مخرم', .657, .55], ['إضاءة RGB', .662, .79]]]
  ];
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.innerHTML = '<div class="sw-stage"><div class="sw-cam"><img alt="" width="1500" height="1000"><i class="sw-dot"></i></div><b class="sw-label" aria-live="off"></b></div>' +
    '<div class="sw-tabs">' + DATA.map(function (d, i) { return '<button type="button" data-i="' + i + '">' + d[0] + '</button>'; }).join('') + '</div>';
  var cam = box.querySelector('.sw-cam'), img = cam.querySelector('img'), dot = cam.querySelector('.sw-dot');
  var label = box.querySelector('.sw-label'), tabs = box.querySelectorAll('button');
  var dev = 0, step = -1, timer = 0, seen = false;
  function clamp(v, z) { return Math.min(0, Math.max(1 - z, v)) * 100; }
  function show() {
    var d = DATA[dev], part = d[3][step], z = part ? d[2] : 1;
    var src = 'showcase/' + d[1] + '.webp';
    if (img.getAttribute('src') !== src) {
      img.src = src; img.alt = d[0];
      if (!still) img.animate([{ opacity: 0 }, { opacity: 1 }], 700);
    }
    cam.style.transform = part ? 'translate(' + clamp(.5 - part[1] * z, z) + '%,' + clamp(.5 - part[2] * z, z) + '%) scale(' + z + ')' : 'none';
    dot.hidden = !part;
    if (part) { dot.style.left = part[1] * 100 + '%'; dot.style.top = part[2] * 100 + '%'; dot.style.scale = 1 / z; }
    label.textContent = part ? part[0] : d[0];
    tabs.forEach(function (t, i) { t.setAttribute('aria-pressed', i === dev); });
  }
  function next() {
    if (++step >= DATA[dev][3].length) { step = -1; dev = (dev + 1) % DATA.length; }
    show(); plan();
  }
  function plan() {
    clearTimeout(timer);
    if (seen && !still && !document.hidden) timer = setTimeout(next, 2600);
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { dev = +t.dataset.i; step = -1; show(); plan(); }); });
  new IntersectionObserver(function (es) {
    var was = seen; seen = es[0].isIntersecting;
    if (seen && !was) { show(); plan(); } else if (!seen) clearTimeout(timer);
  }, { rootMargin: '150px' }).observe(box);
  document.addEventListener('visibilitychange', plan);
})();
