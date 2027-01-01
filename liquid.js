// خلفية السائل: محاكاة موجات على الـ GPU + انكسار وإضاءة
import * as T from './vendor/three.module.min.js';

const force = new URLSearchParams(location.search).get('liquid') === 'force';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 4;
if (!still && (force || !weak)) try { start(); } catch (e) { console.warn('liquid:', e.message); document.getElementById('liquid')?.remove(); }

function start() {
  const mobile = matchMedia('(pointer: coarse), (max-width: 700px)').matches;
  const cv = document.createElement('canvas');
  cv.id = 'liquid';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-3;pointer-events:none';
  if (!cv.getContext('webgl2')) return;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  if (!r.extensions.has('EXT_color_buffer_float')) { r.dispose(); return; }
  document.body.prepend(cv);
  r.setPixelRatio(mobile ? .75 : Math.min(devicePixelRatio, 1.25));

  const cam = new T.Camera(), scene = new T.Scene();
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u });

  const sim = mat(`
    varying vec2 v; uniform sampler2D t; uniform vec2 px,a,b; uniform float f,asp;
    void main(){
      vec2 c=texture2D(t,v).rg;
      float n=(texture2D(t,v-vec2(px.x,0.)).r+texture2D(t,v+vec2(px.x,0.)).r
              +texture2D(t,v-vec2(0.,px.y)).r+texture2D(t,v+vec2(0.,px.y)).r)*.5-c.g;
      n*=.975;
      vec2 s=vec2(asp,1.), p=v*s, A=a*s, B=b*s, d=B-A;
      float h=clamp(dot(p-A,d)/max(dot(d,d),1e-6),0.,1.);
      n+=f*smoothstep(.028,0.,length(p-A-d*h));
      gl_FragColor=vec4(n,c.r,0.,1.);
    }`, { t: { value: null }, px: { value: new T.Vector2() }, a: { value: new T.Vector2() }, b: { value: new T.Vector2() }, f: { value: 0 }, asp: { value: 1 } });

  const view = mat(`
    varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float time,asp,bub;
    void main(){
      float dx=texture2D(t,v+vec2(px.x,0.)).r-texture2D(t,v-vec2(px.x,0.)).r;
      float dy=texture2D(t,v+vec2(0.,px.y)).r-texture2D(t,v-vec2(0.,px.y)).r;
      vec2 q=(v+vec2(dx,dy)*.35)*vec2(asp,1.);
      float w=sin(q.x*3.+time*.15+sin(q.y*4.-time*.1))*sin(q.y*3.5-time*.12+sin(q.x*2.5));
      vec3 col=vec3(.012,.012,.02)+vec3(.09,.025,.19)*pow(max(w,0.),3.);
      vec3 N=normalize(vec3(-dx*7.,-dy*7.,1.));
      float spec=pow(max(dot(N,normalize(vec3(-.4,.6,.7))),0.),24.);
      float slope=clamp(length(vec2(dx,dy))*5.,0.,1.);
      col+=vec3(.55,.21,1.)*slope*.75+vec3(.8,.65,1.)*spec*slope*.8;
      for(int i=0;i<12;i++){ if(bub<.5)break;
        float k=float(i), s=fract(sin(k*91.7)*437.5);
        vec2 c=vec2(fract(s*7.3)*asp+sin(time*.4+k)*.02, fract(s*3.1+time*(.012+s*.018))*1.2-.1);
        float rad=.006+s*.014, d=length(q-c);
        col+=vec3(.35,.2,.6)*(smoothstep(.003,0.,abs(d-rad))*.5+smoothstep(rad*.3,0.,length(q-c-rad*vec2(-.35,.35)))*.6);
      }
      gl_FragColor=vec4(col,1.);
    }`, { t: { value: null }, px: sim.uniforms.px, time: { value: 0 }, asp: sim.uniforms.asp, bub: { value: mobile ? 0 : 1 } });

  let A, B;
  function size() {
    r.setSize(innerWidth, innerHeight, false);
    const asp = innerWidth / innerHeight, base = mobile ? 128 : 256;
    const w = Math.round(asp >= 1 ? base * asp : base), h = Math.round(asp >= 1 ? base : base / asp);
    A?.dispose(); B?.dispose();
    const o = { type: T.HalfFloatType, depthBuffer: false };
    A = new T.WebGLRenderTarget(w, h, o); B = new T.WebGLRenderTarget(w, h, o);
    sim.uniforms.px.value.set(1 / w, 1 / h); sim.uniforms.asp.value = asp;
  }
  size();

  let last = null, to = null, power = 0, lastT = 0, active = performance.now(), id = 0;
  let frames = 0, spent = 0;
  const uv = e => new T.Vector2(e.clientX / innerWidth, 1 - e.clientY / innerHeight);
  function move(e) {
    const p = uv(e), now = performance.now();
    const speed = last ? p.distanceTo(last) / Math.max(now - lastT, 8) * 1000 : 0;
    if (!last || now - lastT > 150) last = p.clone();
    to = p; lastT = now; power = Math.max(power, Math.min(.03 + speed * .09, .22)); wake();
  }
  function down(e) { last = uv(e); to = last.clone(); lastT = performance.now(); power = .35; wake(); }

  function frame(now) {
    id = 0;
    const u = sim.uniforms;
    u.f.value = power;
    if (to) { u.a.value.copy(last); u.b.value.copy(to); last.copy(to); }
    u.t.value = A.texture; quad.material = sim; r.setRenderTarget(B); r.render(scene, cam);
    [A, B] = [B, A]; power = 0;
    view.uniforms.t.value = A.texture; view.uniforms.time.value = now / 1000;
    quad.material = view; r.setRenderTarget(null); r.render(scene, cam);
    // على الموبايل نوقف الرندر بعد ما الموجات تهدى
    if (!mobile || now - active < 4000) wake(false);
  }
  // مراقبة الأداء: لو أول 90 فريم أبطأ من ~24fps نشيل الشيدر
  let prev = 0;
  function loop(now) {
    if (!force && frames < 90 && prev && now - prev < 500) { spent += now - prev; if (++frames === 90 && spent > 3700) return stop(); }
    prev = now; frame(now);
  }
  function wake(touch = true) { if (touch) active = performance.now(); if (!id && !document.hidden && cv.isConnected) id = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(id); id = 0; A.dispose(); B.dispose(); r.dispose(); cv.remove(); }

  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', down, { passive: true });
  addEventListener('resize', () => { size(); wake(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(id); id = 0; prev = 0; } else wake(); });
  cv.addEventListener('webglcontextlost', stop);
  wake();
}
