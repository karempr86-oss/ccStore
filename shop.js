// سلة الطلبات + أقسام الضمان والشحن والأسئلة
(function () {
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem('cs-cart')) || []; } catch (e) {}
  var fab = document.getElementById('cartBtn'), dlg = document.getElementById('cart');
  var list = document.getElementById('cartList'), send = document.getElementById('cartSend');
  function live(it) { var p = products.find(function (p) { return p.name === it.name; }); return Number(p ? p.price : it.price) || 0; }
  function draw() {
    try { localStorage.setItem('cs-cart', JSON.stringify(cart)); } catch (e) {}
    var count = 0, total = 0;
    cart.forEach(function (it) { count += it.qty; total += it.qty * live(it); });
    fab.querySelector('b').textContent = count;
    fab.hidden = !count;
    list.innerHTML = cart.map(function (it, i) {
      return '<li><span>' + esc(it.name) + '<small>' + live(it) + ' ج.م</small></span><button data-q="-1" data-i="' + i + '" aria-label="قلل">−</button><b>' + it.qty + '</b><button data-q="1" data-i="' + i + '" aria-label="زود">+</button></li>';
    }).join('') || '<li>السلة فاضية</li>';
    document.getElementById('cartTotal').textContent = total + ' ج.م';
    send.hidden = !cart.length;
    var n = phone.replace(/\D/g, ''); if (n.charAt(0) === '0') n = '2' + n;
    send.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent('أريد طلب:\n' + cart.map(function (it) { return '• ' + it.name + ' × ' + it.qty + ' = ' + it.qty * live(it) + ' ج.م'; }).join('\n') + '\nالإجمالي: ' + total + ' ج.م');
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      var p = products[add.dataset.add]; if (!p) return;
      var it = cart.find(function (c) { return c.name === p.name; });
      if (it) it.qty++; else cart.push({ name: p.name, price: p.price, qty: 1 });
      draw();
      fab.animate([{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], 300);
      return;
    }
    var q = e.target.closest('[data-q]');
    if (q) {
      var row = cart[q.dataset.i]; row.qty += +q.dataset.q;
      if (row.qty < 1) cart.splice(q.dataset.i, 1);
      draw();
    }
  });
  fab.addEventListener('click', function () { draw(); dlg.showModal(); });
  document.getElementById('cartClose').addEventListener('click', function () { dlg.close(); });
  document.addEventListener('DOMContentLoaded', draw);

  window.showInfo = function (s) {
    var html = '';
    [['الضمان والاسترجاع', s.warrantyText], ['الشحن والتوصيل', s.shippingText]].forEach(function (x) {
      if (x[1]) html += '<article><h3>' + x[0] + '</h3><p>' + esc(x[1]) + '</p></article>';
    });
    var faq = String(s.faqText || '').split('\n').map(function (l) { return l.split('|'); }).filter(function (a) { return a[1]; });
    if (faq.length) html += '<article><h3>أسئلة شائعة</h3>' + faq.map(function (a) { return '<details><summary>' + esc(a[0]) + '</summary><p>' + esc(a.slice(1).join('|')) + '</p></details>'; }).join('') + '</article>';
    document.getElementById('infoBody').innerHTML = html;
    document.getElementById('info').hidden = !html;
  };
})();
