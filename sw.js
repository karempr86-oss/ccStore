// غيّر الرقم ده مع كل تحديث للأيقونات أو الملفات الثابتة
const VERSION = 'v16';
const CACHE = 'cs-store-' + VERSION;

const LOCAL = ['/', '/offline.html', '/manifest.json', '/admin.html', '/admin-manifest.json', '/pwa.js', '/liquid.js', '/cards.js', '/shop.js', '/showcase.js', '/showcase/laptop.webp', '/showcase/pc.webp', '/showcase/mouse.webp', '/pc.js', '/redesign.css', '/models/pc.glb', '/vendor/GLTFLoader.js', '/vendor/BufferGeometryUtils.js', '/vendor/RoomEnvironment.js', '/vendor/three.module.min.js', '/logo.jpg', '/logo-sm.jpg',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png'];
// ملفات خارجية ثابتة فقط (مش بيانات)
const CDN = ['https://cdn.jsdelivr.net/npm/firebase@10.12.2/firebase-app-compat.js',
  'https://cdn.jsdelivr.net/npm/firebase@10.12.2/firebase-auth-compat.js',
  'https://cdn.jsdelivr.net/npm/firebase@10.12.2/firebase-database-compat.js'];
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(LOCAL.map(u => new Request(u, { cache: 'reload' })));
    await Promise.allSettled(CDN.map(u => c.add(u)));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('cs-store-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(key, res) {
  if (res.status === 200) await (await caches.open(CACHE)).put(key, res.clone());
  return res;
}

// الصفحة الرئيسية والأدمن: من النت الأول، ولو فشل أو اتأخر 4 ثواني من الكاش
async function page(e, url) {
  const p = url.pathname;
  const key = p === '/' || p === '/index.html' ? '/' : p === '/admin.html' || p === '/admin' ? '/admin.html' : null;
  const net = fetch(e.request).then(r => key ? save(key, r) : r);
  e.waitUntil(net.catch(() => {}));
  const cached = key ? await caches.match(key) : null;
  try {
    if (!cached) return await net;
    return await Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]);
  } catch {
    return cached || caches.match('/offline.html');
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  const local = url.origin === location.origin;

  if (req.mode === 'navigate') {
    if (local) e.respondWith(page(e, url));
  } else if (local && LOCAL.includes(url.pathname)) {
    e.respondWith(fetch(req).then(r => save(url.pathname, r)).catch(() => caches.match(url.pathname)));
  } else if (CDN.includes(req.url) || FONTS.includes(url.hostname)) {
    e.respondWith(caches.match(req.url).then(hit => hit ||
      fetch(req.url, { mode: 'cors' }).then(r => save(req.url, r)).catch(() => fetch(req))));
  }
  // أي حاجة تانية (Firebase، رفع الصور، صور المنتجات، الفيديو) بتروح للنت مباشرة
});
