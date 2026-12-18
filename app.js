/* Field Ops v2 - landscape AR shooter. Auth/coins abhi localStorage mein (demo); Phase 4 mein Firebase. */
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const db = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const WEAPONS = [
  { id: 'pulse', name: 'Viper Pistol', dmg: 20, rate: 350, mag: 17, price: 0, c: '#e8a05a', k: 0 },
  { id: 'arc', name: 'Arc Rifle', dmg: 14, rate: 130, mag: 30, price: 600, c: '#38e0c4', k: 1 },
  { id: 'rail', name: 'Rail Sniper', dmg: 90, rate: 900, mag: 5, price: 1200, c: '#b58bff', k: 2 }
];
const gunSVG = w => { const L = [0, 90, 170][w.k];
  return `<svg viewBox="0 0 ${300 + L} 150" aria-hidden="true"><path d="M30 40h${210 + L}v36H112l-14 56H58l14-56H30z" fill="#1c2833" stroke="#4a6580" stroke-width="3"/><rect x="${220 + L}" y="40" width="30" height="10" fill="${w.c}"/><rect x="40" y="33" width="22" height="8" fill="${w.c}"/><rect x="120" y="52" width="${80 + L}" height="6" fill="#4a6580"/></svg>`; };
let user = null, prof = null, mode = 'login';

async function sha(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const age = d => { const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const saveProf = () => db.set('p_' + user, prof);

/* ---------- auth ---------- */
function setMode(m) {
  mode = m;
  $('#tab-login').classList.toggle('on', m === 'login'); $('#tab-signup').classList.toggle('on', m === 'signup');
  $('#signup-only').hidden = m === 'login';
  $('#auth-go').textContent = m === 'login' ? 'Login karo' : 'Account banao';
  $('#auth-err').textContent = '';
}
$('#tab-login').onclick = () => setMode('login');
$('#tab-signup').onclick = () => setMode('signup');
$('#terms-link').onclick = e => { e.preventDefault(); $('#terms').hidden = false; };
$('#terms-close').onclick = () => $('#terms').hidden = true;
$('#auth-go').onclick = async () => {
  const name = $('#u').value.trim().toLowerCase(), pw = $('#p').value, err = $('#auth-err');
  err.textContent = '';
  if (name.length < 3) return err.textContent = 'Username kam se kam 3 akshar ka rakho.';
  if (pw.length < 6) return err.textContent = 'Password kam se kam 6 akshar ka rakho.';
  const users = db.get('users', {}), h = await sha(pw);
  if (mode === 'signup') {
    if (!$('#dob').value) return err.textContent = 'Janam tithi daalo.';
    if (age($('#dob').value) < 18) return err.textContent = 'Ye game sirf 18+ ke liye hai.';
    if (!$('#agree').checked) return err.textContent = 'Aage badhne ke liye shartein maanna zaroori hai.';
    if (users[name]) return err.textContent = 'Ye username pehle se hai. Doosra chuno.';
    users[name] = { h, dob: $('#dob').value }; db.set('users', users);
    db.set('p_' + name, { coins: 500, owned: ['pulse'], eq: 'pulse', best: 0, day: '' });
  } else if (!users[name] || users[name].h !== h) return err.textContent = 'Username ya password galat hai.';
  db.set('session', name); enterLobby(name);
};

/* ---------- lobby ---------- */
function enterLobby(name) {
  user = name; prof = db.get('p_' + name, { coins: 500, owned: ['pulse'], eq: 'pulse', best: 0, day: '' });
  $('#auth').hidden = true; $('#game').hidden = true; $('#lobby').hidden = false;
  tab('home'); render();
  ensure3D().then(() => Object.values(GUN).forEach(d => model(d.f).catch(() => {}))).catch(() => {});
}
function tab(t) {
  $$('.pane').forEach(p => p.hidden = p.id !== 't-' + t);
  $$('.tabs2 button').forEach(b => b.classList.toggle('on', b.dataset.t === t || (t === 'modes' && b.dataset.t === 'home')));
}
$$('.tabs2 button').forEach(b => b.onclick = () => tab(b.dataset.t));
$('#play').onclick = () => tab('modes');
function render() {
  const w = WEAPONS.find(x => x.id === prof.eq);
  $('#coins').textContent = prof.coins + ' coins';
  $('#wname').textContent = w.name; showWeapon(w);
  $('#st-name').textContent = user; $('#st-best').textContent = 'Best score: ' + prof.best;
  $('#store').innerHTML = WEAPONS.map(w => {
    const own = prof.owned.includes(w.id), eq = prof.eq === w.id;
    return `<div class="item ${eq ? 'eq' : ''}">${gunSVG(w)}<h2>${w.name}</h2>
      <dl><div><dt>Damage</dt><dd>${w.dmg}</dd></div><div><dt>Magazine</dt><dd>${w.mag}</dd></div><div><dt>Fire gap</dt><dd>${w.rate} ms</dd></div></dl>
      <button data-w="${w.id}" ${eq ? 'disabled' : ''}>${eq ? 'Equipped' : own ? 'Equip karo' : 'Kharido, ' + w.price + ' coins'}</button></div>`;
  }).join('');
}
$('#store').onclick = e => {
  const id = e.target.dataset.w; if (!id) return;
  const w = WEAPONS.find(x => x.id === id);
  if (!prof.owned.includes(id)) {
    if (prof.coins < w.price) { e.target.textContent = 'Coins kam hain'; return; }
    prof.coins -= w.price; prof.owned.push(id);
  }
  prof.eq = id; saveProf(); render();
};
$('#daily').onclick = () => {
  const d = new Date().toDateString();
  if (prof.day === d) { $('#daily').textContent = 'Aaj ke coins le liye'; return; }
  prof.day = d; prof.coins += 100; saveProf(); render(); $('#daily').textContent = 'Mil gaye, kal aana';
};
/* settings */
const sens = () => db.get('sens', 1);
$('#gear').onclick = () => { $('#sens').value = sens(); $('#sv').textContent = ' ' + sens() + 'x'; $('#set').hidden = false; };
$('#sens').oninput = e => { db.set('sens', +e.target.value); $('#sv').textContent = ' ' + e.target.value + 'x'; };
$('#set-close').onclick = () => $('#set').hidden = true;
$('#logout').onclick = () => { localStorage.removeItem('session'); location.reload(); };

/* ---------- synth sound (koi audio file nahi) ---------- */
let AC = null, buzz = null;
function audioInit() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch {} }
function beep(f0, f1, dur, type = 'square', vol = .15) {
  if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol = .3, fq = 1200) {
  if (!AC) return; const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = fq; g.gain.value = vol;
  s.buffer = b; s.connect(f).connect(g).connect(AC.destination); s.start();
}
const sfx = {
  shot: () => { noise(.12, .35, 2600); beep(240, 60, .1, 'sawtooth', .18); }, hit: () => beep(1100, 600, .05, 'square', .08),
  boom: () => { noise(.6, .5, 700); beep(130, 30, .45, 'sawtooth', .25); }, zap: () => beep(1000, 180, .25, 'sawtooth', .07),
  charge: () => beep(300, 1400, .6, 'sine', .06), hurt: () => { noise(.18, .4, 500); beep(160, 70, .2, 'square', .15); },
  reload: () => { beep(320, 320, .04, 'square', .08); setTimeout(() => beep(520, 520, .05, 'square', .08), 800); }
};
function buzzStart() {
  if (!AC || buzz) return; const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
  o.type = 'sawtooth'; o.frequency.value = 96; o2.type = 'sawtooth'; o2.frequency.value = 101; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g).connect(AC.destination); o.start(); o2.start(); buzz = { o, o2, g };
}
function buzzStop() { if (buzz) { try { buzz.o.stop(); buzz.o2.stop(); } catch {} buzz = null; } }

/* ---------- 3D (Three.js) ---------- */
let THREE, GLTFLoader, RoomEnv, S = null, V = null, p3d = null; const cache = {};
const ensure3D = () => p3d || (p3d = (async () => {
  THREE = await import('three'); ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
  ({ RoomEnvironment: RoomEnv } = await import('three/addons/environments/RoomEnvironment.js'));
})());
async function model(u) { return cache[u] || (cache[u] = await new GLTFLoader().loadAsync(u)); }
/* gun files: models/ mein apna .glb daalo aur yahan f badlo (muzzle +X par ho). Dono CC0 (Quaternius) */
const GUN = {
  pulse: { f: 'models/Pistol_3.gltf', len: .26, pos: [.05, -.115, -.4] },
  arc: { f: 'models/AR_1.gltf', len: .68, pos: [.06, -.13, -.55] },
  rail: { f: 'models/AR_1.gltf', len: .85, pos: [.06, -.14, -.6], tint: '#7a6aa8' }
};
async function gunObj(id) {
  const d = GUN[id], g = (await model(d.f)).scene.clone(true);
  g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.frustumCulled = false; if (d.tint) m.material.color.lerp(new THREE.Color(d.tint), .55); } });
  const box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3());
  g.position.copy(box.getCenter(new THREE.Vector3())).negate();
  const pivot = new THREE.Group(); pivot.add(g); pivot.scale.setScalar(d.len / sz.x); pivot.rotation.y = Math.PI / 2;
  const holder = new THREE.Group(); holder.add(pivot);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); fl.position.set(0, .02, -d.len / 2 - .03); fl.visible = false;
  holder.add(fl); holder.userData.flash = fl; return holder;
}
async function showWeapon(w) {
  try { await ensure3D(); } catch { $('#wsvg').innerHTML = gunSVG(w); return; }
  if (!V) {
    const c = document.createElement('canvas'); $('#wsvg').replaceChildren(c);
    const r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x223355, 1.7));
    const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.set(2, 3, 2); sc.add(dl);
    const ca = new THREE.PerspectiveCamera(30, 2, .1, 10); ca.position.set(0, .06, 1.15); V = { r, sc, ca, c, g: null };
    (function spin() {
      requestAnimationFrame(spin);
      if (!V.g || $('#lobby').hidden || $('#t-home').hidden) return;
      const w = c.clientWidth, h = c.clientHeight; if (!w) return;
      V.r.setSize(w, h, false); ca.aspect = w / h; ca.updateProjectionMatrix(); V.g.rotation.y += .01; V.r.render(sc, ca);
    })();
  }
  const g = await gunObj(w.id); g.scale.setScalar(.9 / GUN[w.id].len); g.rotation.y = 2.2;
  if (V.g) V.sc.remove(V.g); V.g = g; V.sc.add(g);
}

/* ---------- AR game ---------- */
const cam = $('#cam'), $g = $('#game'), R = Math.PI / 180;
let G = null, stream = null, geoId = null, W = 0, H = 0, held = false;
const O = { heading: 0, pitch: 0, got: false, q: null };
const rnd = (a, b) => a + Math.random() * (b - a);
const norm = a => ((a + 540) % 360) - 180;
const wp = () => WEAPONS.find(w => w.id === prof.eq);
const D = {}, TV = new Array(0), pop = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

$('#m-solo').onclick = () => { $('#lobby').hidden = true; $g.hidden = false; $('#brief').hidden = false; $('#over').hidden = $('#pausem').hidden = $('#hud').hidden = true; $('#brief-err').textContent = ''; };
const leave = () => { if (G) G.leaving = true; stopGame(); enterLobby(user); };
$('#brief-back').onclick = $('#over-back').onclick = $('#end').onclick = leave;
$('#pause').onclick = () => { G.paused = true; $('#pausem').hidden = false; };
$('#resume').onclick = () => { G.paused = false; G.last = 0; $('#pausem').hidden = true; };

$('#begin').onclick = async () => {
  const err = $('#brief-err'); err.textContent = ''; audioInit();
  let xr = false; try { xr = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')); } catch {}
  try { await ensure3D(); await Promise.all(Object.values(GUN).map(d => model(d.f))); initScene(); }
  catch { err.textContent = 'Game files load nahi hue. Internet check karo aur models folder upload hua ya nahi dekho.'; return; }
  if (xr) { /* asli AR: ARCore tracking, camera browser khud dikhata hai (sabse smooth) */
    try {
      const ses = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: ['dom-overlay'], domOverlay: { root: $g } });
      S.r.xr.enabled = true; S.r.xr.setReferenceSpaceType('local'); S.r.xr.setFramebufferScaleFactor(.85); await S.r.xr.setSession(ses);
      ses.addEventListener('end', () => { if (G && !G.leaving) leave(); });
      $g.classList.add('xr'); $('#brief').hidden = true; $('#hud').hidden = false; watchGeo(); startRound(true); return;
    } catch { S.r.xr.enabled = false; err.textContent = 'AR mode nahi chala, camera mode se chala raha hu.'; }
  }
  try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch {}
  try {
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted') throw 0;
  } catch { err.textContent = 'Motion permission nahi mili. Drag karke ghoom sakte ho.'; }
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); cam.srcObject = stream; await cam.play(); }
  catch { err.textContent = 'Camera nahi khula. Browser settings mein camera allow karo (HTTPS zaroori hai).'; return; }
  watchGeo(); addEventListener('deviceorientation', onOri, true); /* sirf relative event: absolute ke saath mix karne se aim kaampta tha */
  $('#brief').hidden = true; $('#hud').hidden = false; resize(); startRound(false);
};
$('#again').onclick = () => { $('#over').hidden = true; startRound(G && G.xr); };
function watchGeo() { if (navigator.geolocation) geoId = navigator.geolocation.watchPosition(p => { if (G) G.fastGeo = (p.coords.speed || 0) > 2.5; }, () => {}, { enableHighAccuracy: true }); }

/* phone ki asli 3D rotation (roll samet): three.js DeviceOrientationControls wala tareeka */
function onOri(e) {
  if (e.alpha == null || !S) return; O.got = true;
  const EU = S.eu, a = e.alpha * R, b = e.beta * R, g = e.gamma * R, o = (screen.orientation ? screen.orientation.angle : 0) * R;
  EU.set(b, a, -g, 'YXZ'); O.q.setFromEuler(EU).multiply(S.q1).multiply(S.q0.setFromAxisAngle(S.zee, -o));
}
let last = null; const gl = $('#gl');
gl.addEventListener('pointerdown', e => { last = e; });
gl.addEventListener('pointermove', e => {
  if (!last || O.got) return;
  O.heading -= (e.clientX - last.clientX) * .2 * sens(); O.pitch = Math.max(-70, Math.min(70, O.pitch + (e.clientY - last.clientY) * .2 * sens())); last = e;
});
addEventListener('pointerup', () => { last = null; held = false; });
addEventListener('resize', resize);
function resize() {
  W = innerWidth; H = innerHeight; if (!S || (G && G.xr)) return;
  S.r.setSize(W, H, false); S.ca.aspect = W / H; S.ca.fov = 2 * Math.atan(Math.tan(35 * R) * H / W) / R; S.ca.updateProjectionMatrix();
}
function initScene() {
  if (S) return;
  const r = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: false, powerPreference: 'high-performance' });
  r.setClearColor(0, 0); r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const sc = new THREE.Scene(); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnv(), .04).texture;
  const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(3, 6, 2); sc.add(dl);
  const ca = new THREE.PerspectiveCamera(60, 1, .05, 120); sc.add(ca);
  S = { r, sc, ca, ray: new THREE.Raycaster(), gun: null, bursts: [], bolts: [], eu: new THREE.Euler(), q0: new THREE.Quaternion(), zee: new THREE.Vector3(0, 0, 1),
        q1: new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), v: new THREE.Vector3(), fw: new THREE.Vector3(), tv: new THREE.Vector3() };
  O.q = new THREE.Quaternion();
  const T = THREE;
  D.carbon = new T.MeshStandardMaterial({ color: 0x101316, metalness: .75, roughness: .38 }); D.metal = new T.MeshStandardMaterial({ color: 0x6b7580, metalness: .9, roughness: .25 });
  D.blade = new T.MeshStandardMaterial({ color: 0x0a0a0a, roughness: .6 }); D.disc = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .09, side: T.DoubleSide, depthWrite: false });
  D.red = new T.MeshBasicMaterial({ color: 0xff2a1a }); D.green = new T.MeshBasicMaterial({ color: 0x20ff70 }); D.hid = new T.MeshBasicMaterial({ visible: false });
  D.geo = { body: new T.BoxGeometry(.36, .07, .24), top: new T.SphereGeometry(.15, 14, 8), arm: new T.BoxGeometry(.453, .022, .04), motor: new T.CylinderGeometry(.045, .05, .06, 10),
    blade: new T.BoxGeometry(.36, .006, .035), disc: new T.CircleGeometry(.19, 20), gim: new T.SphereGeometry(.05, 10, 8), lens: new T.SphereGeometry(.022, 8, 6),
    led: new T.SphereGeometry(.014, 6, 4), barrel: new T.CylinderGeometry(.016, .016, .2, 8), prox: new T.SphereGeometry(.4, 8, 6) };
  D.bolt = new T.CylinderGeometry(.025, .025, .7, 6).rotateX(Math.PI / 2); D.boltM = new T.MeshBasicMaterial({ color: 0xff3a2a });
  for (let i = 0; i < 4; i++) {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(36 * 3), 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color: 0xffa040, size: .16, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    const fl = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffd080, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    pts.visible = fl.visible = false; pts.frustumCulled = false; sc.add(pts, fl);
    S.bursts.push({ pts, fl, vel: Array.from({ length: 36 }, () => new T.Vector3()), life: 0 });
  }
}
function makeDrone() {
  const T = THREE, g = new T.Group(), shell = D.metal.clone(), M = (geo, mat) => new T.Mesh(geo, mat);
  g.add(M(D.geo.body, D.carbon)); const top = M(D.geo.top, shell); top.scale.set(1.25, .4, .85); top.position.y = .045; g.add(top);
  const rotors = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const mx = sx * .34, mz = sz * .3, arm = M(D.geo.arm, D.carbon); arm.position.set(mx / 2, .01, mz / 2); arm.rotation.y = Math.atan2(-mz, mx); g.add(arm);
    const mo = M(D.geo.motor, D.metal); mo.position.set(mx, .03, mz); g.add(mo);
    const rg = new T.Group(); rg.position.set(mx, .07, mz); rg.add(M(D.geo.blade, D.blade)); const ds = M(D.geo.disc, D.disc); ds.rotation.x = -Math.PI / 2; ds.position.y = .004; rg.add(ds); g.add(rg); rotors.push(rg);
    const led = M(D.geo.led, sz > 0 ? D.red : D.green); led.position.set(mx * .3, .05, mz * .4); g.add(led);
  }
  const gim = M(D.geo.gim, D.carbon); gim.position.set(0, -.07, .13); g.add(gim);
  const lens = M(D.geo.lens, D.red); lens.position.set(0, -.07, .175); g.add(lens);
  const br = M(D.geo.barrel, D.metal); br.rotation.x = Math.PI / 2; br.position.set(0, -.045, .2); g.add(br);
  const glow = M(D.geo.lens, new T.MeshBasicMaterial({ color: 0xff2a1a })); glow.position.set(0, -.045, .31); g.add(glow);
  const mz = new T.Object3D(); mz.position.set(0, -.045, .32); g.add(mz);
  const prox = M(D.geo.prox, D.hid); g.add(prox); g.scale.setScalar(2.3);
  return { g, shell, rotors, glow, mz, prox };
}
function addDrone() {
  const P = S.ca.position; S.ca.getWorldDirection(S.fw);
  const o = makeDrone(); Object.assign(o, { hp: 60, th: Math.atan2(S.fw.z, S.fw.x) + rnd(-1.7, 1.7), rad: rnd(15, 21), R: rnd(5.5, 8), spin: rnd(.12, .24) * (Math.random() < .5 ? -1 : 1),
    h: rnd(-.2, 1.6), ph: rnd(0, 6), cd: rnd(2.5, 4), wind: 0, hurt: 0, prev: new THREE.Vector3() });
  o.g.position.set(P.x + Math.cos(o.th) * o.rad, P.y + o.h, P.z + Math.sin(o.th) * o.rad); o.prev.copy(o.g.position);
  S.sc.add(o.g); G.drones.push(o);
}
function burst(pos) {
  const b = S.bursts.find(b => b.life <= 0) || S.bursts[0], a = b.pts.geometry.attributes.position.array;
  for (let i = 0; i < 36; i++) { a[i * 3] = pos.x; a[i * 3 + 1] = pos.y; a[i * 3 + 2] = pos.z; b.vel[i].set(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 6)); }
  b.life = .7; b.pts.visible = b.fl.visible = true; b.fl.position.copy(pos);
}
function fireBolt(d) {
  const m = new THREE.Mesh(D.bolt, D.boltM); d.mz.getWorldPosition(m.position);
  const t = S.tv.set(rnd(-1, 1), rnd(-.8, .8), rnd(-1, 1)).multiplyScalar(.9).add(S.ca.position);
  m.userData.v = t.clone().sub(m.position).normalize().multiplyScalar(15); m.userData.o = m.position.clone(); m.lookAt(t); S.sc.add(m); S.bolts.push(m); sfx.zap();
}
async function startRound(xr) {
  const w = wp(); if (G) clearWorld(); O.got = O.got && !xr;
  G = { xr: !!xr, hp: 100, score: 0, kills: 0, wave: 1, ammo: w.mag, reload: 0, drones: [], last: 0, shot: 0, spawn: 0, rec: 0, flash: 0, lastDmg: -1e9, hudT: 0, t: 0, fast: false, fastGeo: false, over: false, paused: false, ads: false, ready: false, px: null };
  if (S.gun) S.ca.remove(S.gun); S.gun = await gunObj(w.id); S.ca.add(S.gun); G.ready = true;
  $('#aim').classList.remove('on'); $('#xh').classList.remove('ads'); $('#hint').textContent = ''; buzzStart(); S.r.setAnimationLoop(frame);
}
function clearWorld() { for (const d of G.drones) S.sc.remove(d.g); for (const b of S.bolts) S.sc.remove(b); S.bolts.length = 0; G.drones.length = 0; }
function stopGame() {
  if (S) { S.r.setAnimationLoop(null); if (G) clearWorld(); const ses = S.r.xr.getSession && S.r.xr.getSession(); if (ses) ses.end().catch(() => {}); S.r.xr.enabled = false; }
  G = null; buzzStop(); $g.classList.remove('xr');
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  if (geoId != null) navigator.geolocation.clearWatch(geoId); geoId = null;
  removeEventListener('deviceorientation', onOri, true); O.got = false;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
function endRound() {
  G.over = true; const earned = Math.floor(G.score / 4); prof.coins += earned; prof.best = Math.max(prof.best, G.score); saveProf();
  $('#over-t').textContent = 'Run khatam'; $('#over-s').textContent = 'Drones gire ' + G.kills + ', score ' + G.score + '. ' + earned + ' coins mile. Best score ' + prof.best + '.'; $('#over').hidden = false;
}
function fire() {
  if (!G || !G.ready || G.over || G.paused || G.fast) return;
  const w = wp(), now = performance.now();
  if (G.reload || now - G.shot < w.rate) return;
  if (G.ammo <= 0) return reload();
  G.shot = now; G.ammo--; G.flash = 3; G.rec = G.ads ? .5 : 1; sfx.shot();
  S.ca.getWorldDirection(S.fw); S.ray.set(S.ca.position, S.fw);
  const hit = S.ray.intersectObjects(G.drones.map(d => d.prox), false)[0];
  if (hit) {
    const d = G.drones.find(d => d.prox === hit.object), crit = hit.point.distanceTo(d.g.position) < .32;
    d.hp -= w.dmg * (crit ? 2 : 1); d.hurt = .15; sfx.hit(); pop($('#hitm'), 'on'); $('#hitm').classList.toggle('crit', crit);
    if (d.hp <= 0) { S.sc.remove(d.g); G.drones.splice(G.drones.indexOf(d), 1); burst(d.g.position); sfx.boom(); G.kills++; G.score += crit ? 150 : 100; G.wave = 1 + Math.floor(G.kills / 3); }
  }
  if (G.ammo <= 0) reload();
}
function reload() { if (G && !G.reload && G.ammo < wp().mag) { G.reload = 1600; sfx.reload(); } }
$('#fire').onpointerdown = e => { e.preventDefault(); held = true; fire(); };
$('#reload').onclick = reload;
$('#aim').onclick = () => { if (G) { G.ads = !G.ads; $('#aim').classList.toggle('on', G.ads); $('#xh').classList.toggle('ads', G.ads); } };
addEventListener('keydown', e => { if (e.code === 'Space') fire(); if (e.key === 'r') reload(); if (e.key === 'a' && G) $('#aim').click(); });

function frame(time) {
  if (!G || !G.ready) return;
  const dt = G.last ? Math.min(.05, (time - G.last) / 1000) : .016; G.last = time; G.t = time;
  if (!G.over && !G.paused) update(dt);
  S.r.render(S.sc, S.ca);
}
function update(s) {
  const P = S.ca.position, w = wp();
  if (!G.xr) { if (!O.got) O.q.setFromEuler(S.eu.set(O.pitch * R, -O.heading * R, 0, 'YXZ')); S.ca.quaternion.slerp(O.q, 1 - Math.exp(-s * 30)); }
  S.ca.getWorldDirection(S.fw);
  if (G.xr) { /* chalne ki speed ARCore position se */
    if (!G.px) G.px = { v: P.clone(), t: G.t }; else if (G.t - G.px.t > 700) { G.fast = P.distanceTo(G.px.v) / ((G.t - G.px.t) / 1000) > 2.2; G.px.v.copy(P); G.px.t = G.t; }
  } else G.fast = G.fastGeo;
  $('#warn').hidden = !G.fast;
  if (held && w.rate < 200) fire();
  if (G.reload) { G.reload -= s * 1000; if (G.reload <= 0) { G.reload = 0; G.ammo = w.mag; } }
  G.spawn -= s; if (G.drones.length < Math.min(1 + G.wave, 4) && G.spawn <= 0) { addDrone(); G.spawn = 4; }
  let dmin = 99;
  for (const d of G.drones) {
    const pos = d.g.position, tv = S.tv; d.th += d.spin * s; d.rad = Math.max(d.R, d.rad - 4 * s);
    tv.set(P.x + Math.cos(d.th) * d.rad, P.y + d.h + Math.sin(G.t * .0014 + d.ph) * .3, P.z + Math.sin(d.th) * d.rad);
    d.prev.copy(pos); pos.lerp(tv, 1 - Math.exp(-2.4 * s)); const sp = pos.distanceTo(d.prev) / s;
    d.g.lookAt(P); d.g.rotateX(Math.min(.35, .06 + sp * .045)); d.prox.scale.setScalar(G.ads ? 1.3 : 1);
    for (const r of d.rotors) r.rotation.y += 55 * s;
    if (d.hurt > 0) { d.hurt -= s; d.shell.emissive.setHex(d.hurt > 0 ? 0x992211 : 0); }
    dmin = Math.min(dmin, pos.distanceTo(P));
    if (d.rad <= d.R + .6 && !G.fast) {
      if (d.wind > 0) { d.wind -= s; d.glow.scale.setScalar(1 + (.7 - d.wind) * 5); if (d.wind <= 0) { fireBolt(d); d.glow.scale.setScalar(1); d.cd = rnd(3.5, 6); } }
      else { d.cd -= s; if (d.cd <= 0) { d.wind = .7; sfx.charge(); } }
    }
  }
  for (let i = S.bolts.length - 1; i >= 0; i--) {
    const m = S.bolts[i]; m.position.addScaledVector(m.userData.v, s); const dist = m.position.distanceTo(P);
    if (dist < .6) {
      G.hp -= 6; G.lastDmg = G.t; sfx.hurt(); if (navigator.vibrate) navigator.vibrate(60);
      const v = m.userData.v, az = Math.atan2(-v.x, v.z) / R, cy = Math.atan2(S.fw.x, -S.fw.z) / R; $('#dmgdir').style.setProperty('--a', norm(az - cy) + 'deg');
      pop($('#dmg'), 'on'); pop($('#dmgdir'), 'on'); S.sc.remove(m); S.bolts.splice(i, 1);
    } else if (m.position.distanceTo(m.userData.o) > 45) { S.sc.remove(m); S.bolts.splice(i, 1); }
  }
  for (const b of S.bursts) if (b.life > 0) {
    b.life -= s; const a = b.pts.geometry.attributes.position.array;
    for (let i = 0; i < 36; i++) { const v = b.vel[i]; v.y -= 5 * s; a[i * 3] += v.x * s; a[i * 3 + 1] += v.y * s; a[i * 3 + 2] += v.z * s; }
    b.pts.geometry.attributes.position.needsUpdate = true; b.pts.material.opacity = Math.max(0, b.life / .7); b.fl.scale.setScalar(.3 + (.7 - b.life) * 3); b.fl.material.opacity = Math.max(0, b.life / .7) * .8;
    if (b.life <= 0) b.pts.visible = b.fl.visible = false;
  }
  if (buzz && AC) buzz.g.gain.setTargetAtTime(G.drones.length ? Math.min(.1, .5 / (dmin + 2)) : 0, AC.currentTime, .15);
  G.rec *= Math.pow(.8, s * 60); if (G.flash > 0) G.flash--;
  if (G.hp < 100 && G.t - G.lastDmg > 6000) G.hp = Math.min(100, G.hp + s * 3);
  const gun = S.gun, d0 = GUN[w.id], k = Math.min(1, 1 / (S.ca.projectionMatrix.elements[5] * .4663)), ads = G.ads ? 1 : 0, dip = G.reload ? Math.sin(Math.min(1, (1600 - G.reload) / 1600) * Math.PI) : 0;
  gun.scale.setScalar(k); gun.position.set(d0.pos[0] * (1 - ads * .85) * k, (d0.pos[1] + ads * .05 - dip * .14) * k, d0.pos[2] * k + G.rec * .045);
  gun.rotation.set(G.rec * .1 - dip * .7, .03, dip * .3); gun.userData.flash.visible = G.flash > 0;
  if (G.hp <= 0) endRound();
  if (G.t - G.hudT > 100) { G.hudT = G.t; hud(); }
}
function hud() {
  $('#hpnum').textContent = Math.max(0, Math.round(G.hp)); $('#hpfill').style.height = Math.max(0, G.hp) + '%';
  $('#wave').textContent = 'Wave ' + G.wave + '   Score ' + G.score;
  $('#ammon').textContent = G.reload ? '...' : G.ammo + '/' + wp().mag; $('#ammofill').style.height = (G.ammo / wp().mag * 100) + '%';
  let hint = '', best = 1e9;
  if (!G.drones.length) hint = 'Drones aa rahe hain...';
  else {
    for (const d of G.drones) {
      const p = S.tv.copy(d.g.position).project(S.ca);
      if (p.z < 1 && Math.abs(p.x) < .95 && Math.abs(p.y) < .95) { best = -1; break; }
      const dx = d.g.position.x - S.ca.position.x, dz = d.g.position.z - S.ca.position.z, rel = norm(Math.atan2(dx, -dz) / R - Math.atan2(S.fw.x, -S.fw.z) / R);
      if (Math.abs(rel) < best) { best = Math.abs(rel); hint = Math.abs(rel) > 130 ? 'Peeche dekho' : rel < 0 ? '‹ Left dekho' : 'Right dekho ›'; }
    }
    if (best === -1) hint = '';
  }
  $('#hint').textContent = hint;
}

const s0 = db.get('session', null);
if (s0 && db.get('users', {})[s0]) enterLobby(s0);
