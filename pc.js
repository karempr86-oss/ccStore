// المرحلة 4: كمبيوتر 3D بيتفكك مع السكرول
import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const hero = document.getElementById('home'), cv = document.getElementById('pc');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// إزاحة كل قطعة (وحدات الموديل، Y لفوق) وبداية حركتها. الاسم من غير "gaming-pc_"
const MOVE = {
  side_panel: [.34, 0, 0, 0], front_glass: [0, 0, .24, .06],
  fan_1_rotor: [.05, .11, .06, .15], fan_2_rotor: [.05, .14, 0, .2], fan_3_rotor: [.05, .11, -.06, .25],
  fan_4_rotor: [.24, 0, .07, .3], fan_5_rotor: [.28, 0, 0, .35], fan_6_rotor: [.24, 0, -.07, .4],
  fan_7_rotor: [0, .03, -.22, .45], glow_rgb: [.14, 0, 0, .5]
};

try { start(); } catch (e) { console.warn('pc:', e.message); hero.classList.add('no3d'); }

function start() {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  const mobile = matchMedia('(max-width: 800px)').matches;
  r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
  r.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 50);
  scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5);
  const rim = new T.PointLight(0x8b35ff, 30); rim.position.set(-3, 1, -1.5);
  scene.add(key, rim);
  const rig = new T.Group(); scene.add(rig);
  const parts = [];
  let visible = true, p = 0, id = 0, mx = 0;

  new GLTFLoader().load('models/pc.glb', gltf => {
    const m = gltf.scene;
    m.scale.setScalar(6.4); m.position.y = -1.6; rig.add(m);
    for (const name in MOVE) {
      const o = m.getObjectByName('gaming-pc_' + name);
      if (o) parts.push({ o, home: o.position.clone(), d: MOVE[name], spin: name.startsWith('fan') ? (name === 'fan_7_rotor' ? 'z' : 'y') : null });
    }
    hero.classList.add('ready'); wake();
  }, undefined, e => { console.warn('pc model:', e.message); hero.classList.add('no3d'); });

  function target() {
    if (still) return 0;
    const b = hero.getBoundingClientRect();
    return Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - innerHeight)));
  }
  function frame(t) {
    id = 0;
    const goal = target();
    p += (goal - p) * (still ? 1 : .12);
    for (const { o, home, d, spin } of parts) {
      if (spin && !still) o.rotation[spin] += .12;
      let k = Math.min(1, Math.max(0, (p - d[3] * .8) / .55));
      k = k * k * (3 - 2 * k);
      o.position.set(home.x + d[0] * k, home.y + d[1] * k, home.z + d[2] * k);
    }
    rig.rotation.y = -1.15 + p * .55 + mx * .25 + (still ? 0 : Math.sin(t / 2600) * .05);
    const fit = Math.max(1, 1.05 / cam.aspect);
    cam.position.set(0, .5 + p * .7, (6.9 + p * 2.6) * fit);
    cam.lookAt(0, 0, 0);
    r.render(scene, cam);
    if (!still) wake();
  }
  function wake() { if (!id && visible && !document.hidden) id = requestAnimationFrame(frame); }
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake();
  }
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; wake(); }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  if (!still) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mx = e.clientX / innerWidth - .5; }, { passive: true });
}
