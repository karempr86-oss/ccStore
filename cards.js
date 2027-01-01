// كروت سائلة: إضاءة وعمق مع الماوس، وموجة من نقطة الخروج
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var grid = document.getElementById('grid');
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var uid = 0, NS = 'http://www.w3.org/2000/svg';

  // تشويه بنفسجي للصورة (فلتر مستقل لكل كارت)
  function distort(card) {
    var img = card.querySelector('.im img');
    if (!img) return function () {};
    var svg = document.createElementNS(NS, 'svg'), id = 'liq' + (++uid);
    svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.015 0.05" numOctaves="1"/><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    card.appendChild(svg);
    img.style.filter = 'url(#' + id + ')';
    var map = svg.querySelector('feDisplacementMap');
    return function (t) {
      if (t < 1) map.setAttribute('scale', 22 * Math.sin(Math.PI * t));
      else { img.style.filter = ''; svg.remove(); }
    };
  }

  function ripple(card, x, y, dx, dy, light) {
    if (card._stop) card._stop();
    var w = card.offsetWidth, h = card.offsetHeight, ratio = Math.min(devicePixelRatio, 1.5);
    var cv = document.createElement('canvas');
    cv.className = 'liq'; cv.width = w * ratio; cv.height = h * ratio;
    card.appendChild(cv);
    var g = cv.getContext('2d'); g.scale(ratio, ratio);
    var warp = light ? function () {} : distort(card);
    var drops = [];
    for (var i = 0; i < (light ? 6 : 18); i++) drops.push({
      vx: -dx * (30 + Math.random() * 90) + (Math.random() - .5) * 90,
      vy: -dy * (30 + Math.random() * 90) + (Math.random() - .5) * 90,
      r: 2 + Math.random() * 6
    });
    var start = performance.now(), id, max = Math.hypot(w, h) * .85;
    function end() { cancelAnimationFrame(id); warp(1); cv.remove(); card._stop = null; }
    card._stop = end;
    (function draw(now) {
      var t = Math.min(((now || start) - start) / 1100, 1);
      if (t >= 1) return end();
      g.clearRect(0, 0, w, h);
      for (var k = 0; k < 3; k++) {
        var p = t * 1.4 - k * .18;
        if (p <= 0 || p >= 1) continue;
        g.beginPath(); g.arc(x, y, p * max, 0, 7);
        g.lineWidth = 14 * (1 - p); g.strokeStyle = 'rgba(139,53,255,' + .5 * (1 - p) + ')'; g.stroke();
        g.lineWidth = 1.5; g.strokeStyle = 'rgba(225,205,255,' + .7 * (1 - p) + ')'; g.stroke();
      }
      var e = 1 - Math.pow(1 - t, 3);
      drops.forEach(function (d) {
        var bx = x + d.vx * e, by = y + d.vy * e - 25 * t * t;
        g.beginPath(); g.arc(bx, by, d.r * (1 - t * .5), 0, 7);
        g.fillStyle = 'rgba(168,85,247,' + .18 * (1 - t) + ')'; g.fill();
        g.lineWidth = 1; g.strokeStyle = 'rgba(235,220,255,' + .8 * (1 - t) + ')'; g.stroke();
      });
      warp(t);
      id = requestAnimationFrame(draw);
    })();
  }

  function local(card, e) {
    var r = card.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }

  if (fine) {
    grid.addEventListener('pointermove', function (e) {
      var c = e.target.closest('.card'); if (!c) return;
      var p = local(c, e);
      c.style.setProperty('--mx', p.x / p.w - .5);
      c.style.setProperty('--my', p.y / p.h - .5);
    }, { passive: true });
    grid.addEventListener('pointerout', function (e) {
      var c = e.target.closest('.card'); if (!c || c.contains(e.relatedTarget)) return;
      var p = local(c, e);
      // أقرب حافة = اتجاه الخروج
      var sides = [[p.x, 0, p.y, -1, 0], [p.w - p.x, p.w, p.y, 1, 0], [p.y, p.x, 0, 0, -1], [p.h - p.y, p.x, p.h, 0, 1]];
      var s = sides.sort(function (a, b) { return a[0] - b[0]; })[0];
      ripple(c, Math.max(0, Math.min(p.w, s[1])), Math.max(0, Math.min(p.h, s[2])), s[3], s[4], false);
    });
  } else {
    grid.addEventListener('click', function (e) {
      var c = e.target.closest('.card'); if (!c) return;
      var p = local(c, e);
      ripple(c, p.x, p.y, 0, 0, true);
    });
  }
})();
