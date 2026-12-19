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
/* build number: lobby ke neeche-left mein dikhta hai. Ye "r5" na dikhe to browser purani files utha raha hai */
const BUILD = 'r5';
for (const id of ['#auth', '#lobby']) { const b = document.createElement('div'); b.textContent = 'build ' + BUILD; b.style.cssText = 'position:fixed;left:8px;bottom:4px;font:11px Barlow,sans-serif;color:#8fa6cc;opacity:.8;z-index:5;pointer-events:none'; $(id).appendChild(b); }
function showErr(m) {
  let bar = $('#errbar'); if (!bar) { bar = document.createElement('div'); bar.id = 'errbar'; bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99;background:#b3261e;color:#fff;font:12px/1.3 sans-serif;padding:6px 10px;max-height:30vh;overflow:auto'; document.body.appendChild(bar); }
  bar.textContent = 'Error (' + BUILD + '): ' + m;
}
addEventListener('error', e => showErr((e.message || 'error') + ' @' + String(e.filename || '').split('/').pop() + ':' + e.lineno));
addEventListener('unhandledrejection', e => showErr(String(e.reason && e.reason.message || e.reason)));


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
  ensure3D().then(() => Object.values(GUN).filter(d => d.f).forEach(d => model(d.f).catch(() => {}))).catch(() => {});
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
  pulse: { proc: true, len: .25, s: 1.4, pos: [.0, -.085, -.36] },
  arc: { f: 'models/AR_1.gltf', len: .68, pos: [.06, -.13, -.55] },
  rail: { f: 'models/AR_1.gltf', len: .85, pos: [.06, -.14, -.6], tint: '#7a6aa8' }
};
async function gunObj(id, hand = true) {
  const d = GUN[id]; if (d.proc) return makePistol(hand);
  const g = (await model(d.f)).scene.clone(true);
  g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.frustumCulled = false; if (d.tint) m.material.color.lerp(new THREE.Color(d.tint), .55); } });
  const box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3());
  g.position.copy(box.getCenter(new THREE.Vector3())).negate();
  const pivot = new THREE.Group(); pivot.add(g); pivot.scale.setScalar(d.len / sz.x); pivot.rotation.y = Math.PI / 2;
  const holder = new THREE.Group(); holder.add(pivot);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); fl.position.set(0, .02, -d.len / 2 - .03); fl.visible = false;
  holder.add(fl); holder.userData.flash = fl; return holder;
}
function makePistol(hand) {
  const T = THREE, g = new T.Group(), B = (w, h, d) => new T.BoxGeometry(w, h, d);
  const M = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const steel = new T.MeshStandardMaterial({ color: 0x4a5058, metalness: .85, roughness: .34 }), poly = new T.MeshStandardMaterial({ color: 0x23262b, metalness: .2, roughness: .7 });
  const orange = new T.MeshStandardMaterial({ color: 0xe8883a, emissive: 0x6a3410, roughness: .5 }), top = new T.MeshStandardMaterial({ color: 0x6a7078, metalness: .9, roughness: .22 });
  M(B(.034, .036, .22), steel, 0, 0, 0); M(B(.022, .005, .2), top, 0, .0205, 0);
  for (let i = 0; i < 6; i++) M(B(.0365, .03, .004), poly, 0, 0, .07 + i * .0075);
  M(B(.03, .022, .17), poly, 0, -.029, -.02); M(B(.005, .03, .05), poly, 0, -.05, -.045); M(B(.03, .004, .06), poly, 0, -.062, -.045);
  M(B(.034, .105, .052), poly, 0, -.085, .075).rotation.x = .26; M(B(.036, .008, .056), steel, 0, -.138, .09).rotation.x = .26;
  M(new T.CylinderGeometry(.008, .008, .03, 8).rotateX(Math.PI / 2), steel, 0, 0, -.115);
  M(B(.006, .012, .008), poly, -.009, .026, .097); M(B(.006, .012, .008), poly, .009, .026, .097); M(B(.006, .013, .008), orange, 0, .0265, -.098);
  const fl = new T.Mesh(new T.SphereGeometry(.03, 8, 8), new T.MeshBasicMaterial({ color: 0xffd27a })); fl.position.set(0, 0, -.14); fl.visible = false; g.add(fl); g.userData.flash = fl;
  if (hand) { /* gloved hand (peeche se dikhta hai) */
    const gl = new T.MeshStandardMaterial({ color: 0x2a2d32, roughness: .85, metalness: .05 });
    const A = (geo, x, y, z, sc, rot) => { const m = new T.Mesh(geo, gl); m.position.set(x, y, z); if (sc) m.scale.set(...sc); if (rot) m.rotation.set(...rot); g.add(m); };
    A(new T.SphereGeometry(.05, 16, 12), 0, -.062, .15, [1.0, .6, 1.2]);
    for (const x of [-.022, -.007, .008, .023]) A(new T.SphereGeometry(.014, 10, 8), x, -.034, .112);
    A(new T.CapsuleGeometry(.012, .07, 4, 8), -.036, -.04, .03, null, [Math.PI / 2, 0, 0]);
    for (const y of [-.07, -.093, -.116]) A(new T.CapsuleGeometry(.0105, .045, 4, 8), .038, y, .045 + (-.07 - y) * .4, null, [0, 0, Math.PI / 2]);
    A(new T.CylinderGeometry(.034, .042, .3, 12), 0, -.15, .31, null, [2.09, 0, 0]);
  }
  return g;
}
async function showWeapon(w) {
  try { await ensure3D(); } catch { $('#wsvg').innerHTML = gunSVG(w); return; }
  if (!V) {
    const c = document.createElement('canvas'); $('#wsvg').replaceChildren(c);
    const r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
    const sc = new THREE.Scene(); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnv(), .04).texture;
    const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 3, 2); sc.add(dl);
    const ca = new THREE.PerspectiveCamera(30, 2, .1, 10); ca.position.set(0, .1, 1.0); V = { r, sc, ca, c, g: null };
    (function spin() {
      requestAnimationFrame(spin);
      if (!V.g || $('#lobby').hidden || $('#t-home').hidden) return;
      const w = c.clientWidth, h = c.clientHeight; if (!w) return;
      V.r.setSize(w, h, false); ca.aspect = w / h; ca.updateProjectionMatrix(); V.g.rotation.y += .01; V.r.render(sc, ca);
    })();
  }
  const g = await gunObj(w.id, false); g.scale.setScalar(.72 / GUN[w.id].len); g.rotation.y = GUN[w.id].proc ? 2.6 : 2.2;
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
  try { await ensure3D(); await Promise.all(Object.values(GUN).filter(d => d.f).map(d => model(d.f))); initScene(); }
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
  S.r.setSize(W, H, false); S.gc.aspect = W / H; S.gc.updateProjectionMatrix(); S.ca.aspect = W / H; S.ca.fov = 2 * Math.atan(Math.tan(35 * R) * H / W) / R; S.ca.updateProjectionMatrix();
}
function initScene() {
  if (S) return;
  const r = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: false, powerPreference: 'high-performance' });
  r.setClearColor(0, 0); r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const sc = new THREE.Scene(); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnv(), .04).texture;
  const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(3, 6, 2); sc.add(dl);
  const ca = new THREE.PerspectiveCamera(60, 1, .05, 120); sc.add(ca);
  const gs = new THREE.Scene(); gs.environment = sc.environment; const gd = new THREE.DirectionalLight(0xffffff, 1.8); gd.position.set(1, 2, 2); gs.add(gd);
  const gc = new THREE.PerspectiveCamera(66, 1, .01, 5); gs.add(gc);
  S = { r, sc, ca, gs, gc, ray: new THREE.Raycaster(), gun: null, bursts: [], bolts: [], eu: new THREE.Euler(), q0: new THREE.Quaternion(), zee: new THREE.Vector3(0, 0, 1),
        q1: new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), v: new THREE.Vector3(), fw: new THREE.Vector3(), tv: new THREE.Vector3() };
  O.q = new THREE.Quaternion();
  const T = THREE;
  D.shell = new T.MeshStandardMaterial({ color: 0x6c7f95, metalness: .85, roughness: .28 }); D.dark = new T.MeshStandardMaterial({ color: 0x14181d, metalness: .7, roughness: .4 });
  D.ring = new T.MeshStandardMaterial({ color: 0x2b3442, metalness: .8, roughness: .3 }); D.hid = new T.MeshBasicMaterial({ visible: false });
  D.rotor = new T.MeshBasicMaterial({ color: 0x1b2a44, transparent: true, opacity: .32, side: T.DoubleSide, depthWrite: false });
  const hc = document.createElement('canvas'); hc.width = hc.height = 256; const hx = hc.getContext('2d'); hx.strokeStyle = '#7fd0ff'; hx.lineWidth = 3; hx.shadowColor = '#2a9bff'; hx.shadowBlur = 6;
  for (let row = -1; row < 12; row++) for (let col = -1; col < 8; col++) { const cx = col * 36, cy = row * 41.6 + (col % 2 ? 20.8 : 0); hx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; hx[i ? 'lineTo' : 'moveTo'](cx + 24 * Math.cos(a), cy + 24 * Math.sin(a)); } hx.closePath(); hx.stroke(); }
  const ht = new T.CanvasTexture(hc); ht.wrapS = ht.wrapT = T.RepeatWrapping; ht.repeat.set(3, 2);
  D.hexM = new T.MeshBasicMaterial({ map: ht, color: 0x77c4ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: .8 });
  D.geo = { pod: new T.SphereGeometry(.17, 18, 12), cap: new T.SphereGeometry(.12, 14, 8), arm: new T.BoxGeometry(1.0, .022, .04), hub: new T.CylinderGeometry(.03, .03, .05, 10),
    ring: new T.TorusGeometry(.19, .014, 8, 28).rotateX(Math.PI / 2), disc: new T.CircleGeometry(.19, 24).rotateX(-Math.PI / 2), blade: new T.BoxGeometry(.34, .005, .03),
    eyeRing: new T.TorusGeometry(.065, .012, 8, 20), eyeDisc: new T.CircleGeometry(.055, 20), barrel: new T.CylinderGeometry(.014, .014, .16, 8).rotateX(Math.PI / 2),
    prox: new T.SphereGeometry(.45, 8, 6), dome: new T.SphereGeometry(1, 18, 12) };
  D.bolt = new T.CylinderGeometry(.03, .03, .5, 6).rotateX(Math.PI / 2); D.boltM = new T.MeshBasicMaterial({ color: 0xff8a2a });
  for (let i = 0; i < 4; i++) {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(36 * 3), 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color: 0xffa040, size: .16, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    const fl = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffd080, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    pts.visible = fl.visible = false; pts.frustumCulled = false; sc.add(pts, fl);
    S.bursts.push({ pts, fl, vel: Array.from({ length: 36 }, () => new T.Vector3()), life: 0 });
  }
}
function makeDrone() {
  const T = THREE, g = new T.Group(), M = (geo, mat) => new T.Mesh(geo, mat), shell = D.shell.clone(), eyeMat = new T.MeshBasicMaterial({ color: 0x35e6ff });
  const pod = M(D.geo.pod, shell); pod.scale.set(1.15, .62, 1.2); g.add(pod);
  const cap = M(D.geo.cap, D.dark); cap.scale.set(1, .4, 1); cap.position.y = .06; g.add(cap);
  const arm = M(D.geo.arm, D.dark); arm.position.y = .005; g.add(arm);
  const rotors = [];
  for (const sx of [1, -1]) {
    const rg = new T.Group(); rg.position.set(sx * .5, .03, -.02); g.add(rg);
    rg.add(M(D.geo.hub, D.shell)); rg.add(M(D.geo.ring, D.ring));
    const sp = new T.Group(); sp.add(M(D.geo.blade, D.dark)); const b2 = M(D.geo.blade, D.dark); b2.rotation.y = Math.PI / 2; sp.add(b2); rg.add(sp); rg.add(M(D.geo.disc, D.rotor)); rotors.push(sp);
  }
  const ring = M(D.geo.eyeRing, D.ring); ring.position.set(0, .01, .2); g.add(ring);
  const eye = M(D.geo.eyeDisc, eyeMat); eye.position.set(0, .01, .206); g.add(eye);
  const br = M(D.geo.barrel, D.dark); br.position.set(0, -.07, .16); g.add(br);
  const mz = new T.Object3D(); mz.position.set(0, -.07, .26); g.add(mz);
  const prox = M(D.geo.prox, D.hid); g.add(prox); g.scale.setScalar(.07);
  const dome = M(D.geo.dome, D.hexM.clone()); dome.scale.setScalar(1.15);
  return { g, shell, rotors, eyeMat, mz, prox, dome };
}
function addDrone() {
  const P = S.ca.position; S.ca.getWorldDirection(S.fw);
  const o = makeDrone(); Object.assign(o, { hp: 100, th: Math.atan2(S.fw.z, S.fw.x) + rnd(-1.4, 1.4), rad: rnd(6, 9), h: rnd(-.2, 1.1), ph: rnd(0, 6), cd: rnd(2.5, 4), wind: 0, hurt: 0, shield: 0, spawn: 1.4, retarget: rnd(3, 5) });
  o.thT = o.th; o.hT = o.h; o.R = o.rad; o.g.position.set(P.x + Math.cos(o.th) * o.rad, P.y + o.h, P.z + Math.sin(o.th) * o.rad); o.dome.position.copy(o.g.position);
  S.sc.add(o.g, o.dome); G.drones.push(o);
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
  G = { xr: !!xr, hp: 500, left: 1, nextWave: 2.5, score: 0, kills: 0, wave: 1, ammo: w.mag, reload: 0, drones: [], last: 0, shot: 0, spawn: 0, rec: 0, flash: 0, lastDmg: -1e9, hudT: 0, t: 0, fast: false, fastGeo: false, over: false, paused: false, ads: false, ready: false, px: null };
  if (S.gun && S.gun.parent) S.gun.parent.remove(S.gun); S.gun = await gunObj(w.id); (G.xr ? S.ca : S.gc).add(S.gun); G.ready = true;
  $('#aim').classList.remove('on'); $('#xh').classList.remove('ads'); $('#hint').textContent = ''; buzzStart(); S.r.setAnimationLoop(frame);
}
function clearWorld() { for (const d of G.drones) S.sc.remove(d.g, d.dome); for (const b of S.bolts) S.sc.remove(b); S.bolts.length = 0; G.drones.length = 0; }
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
    d.hp -= w.dmg * (crit ? 2 : 1); d.hurt = .15; d.shield = .3; sfx.hit(); pop($('#hitm'), 'on'); $('#hitm').classList.toggle('crit', crit);
    if (d.hp <= 0) { S.sc.remove(d.g, d.dome); G.drones.splice(G.drones.indexOf(d), 1); burst(d.g.position); sfx.boom(); G.kills++; G.score += crit ? 150 : 100; }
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
  if (G.xr) { S.r.autoClear = true; S.r.render(S.sc, S.ca); }
  else { S.r.autoClear = false; S.r.clear(); S.r.render(S.sc, S.ca); S.r.clearDepth(); S.r.render(S.gs, S.gc); }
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
  G.spawn -= s; if (G.left > 0 && G.drones.length < 3 && G.spawn <= 0) { addDrone(); G.left--; G.spawn = 2.5; }
  if (G.left === 0 && !G.drones.length && !G.over) { G.nextWave -= s; if (G.nextWave <= 0) { G.wave++; G.left = Math.min(G.wave, 4); G.nextWave = 2.5; pop($('#wave'), 'flash'); } }
  let dmin = 99;
  for (const d of G.drones) {
    const pos = d.g.position, tv = S.tv, ks = 1 - Math.exp(-.9 * s);
    if (d.spawn > 0) { d.spawn -= s; const k = 1 - Math.max(0, d.spawn) / 1.4; d.g.scale.setScalar(.07 + 1.18 * k * k * (3 - 2 * k)); d.dome.visible = true; d.dome.material.opacity = .55 + .3 * Math.sin(G.t * .02); d.dome.rotation.y += s * .8; if (d.spawn <= 0) d.dome.visible = false; }
    else if (d.shield > 0) { d.shield -= s; d.dome.visible = d.shield > 0; d.dome.material.opacity = .4 + .5 * Math.random(); }
    d.retarget -= s; if (d.retarget <= 0) { d.retarget = rnd(3.5, 6); d.thT = d.th + rnd(-1.3, 1.3); d.hT = rnd(-.3, 1.3); d.R = rnd(5, 8); }
    d.th += (d.thT - d.th) * ks; d.h += (d.hT - d.h) * ks; d.rad += (d.R - d.rad) * ks;
    tv.set(P.x + Math.cos(d.th) * d.rad, P.y + d.h + Math.sin(G.t * .0016 + d.ph) * .15, P.z + Math.sin(d.th) * d.rad);
    d.prev = d.prev || pos.clone(); d.prev.copy(pos); pos.lerp(tv, 1 - Math.exp(-3 * s)); const sp = pos.distanceTo(d.prev) / s;
    d.dome.position.copy(pos); d.g.lookAt(P); d.g.rotateX(Math.min(.3, .05 + sp * .04)); d.prox.scale.setScalar(G.ads ? 1.3 : 1);
    for (const r of d.rotors) r.rotation.y += 60 * s;
    if (d.hurt > 0) { d.hurt -= s; d.shell.emissive.setHex(d.hurt > 0 ? 0x992211 : 0); }
    dmin = Math.min(dmin, pos.distanceTo(P));
    d.eyeMat.color.setHex(d.wind > 0 ? 0xff2a1a : 0x35e6ff);
    if (d.spawn <= 0 && !G.fast) {
      if (d.wind > 0) { d.wind -= s; if (d.wind <= 0) { fireBolt(d); d.cd = rnd(2.8, 4.5); } }
      else { d.cd -= s; if (d.cd <= 0) { d.wind = .8; sfx.charge(); } }
    }
  }
  for (let i = S.bolts.length - 1; i >= 0; i--) {
    const m = S.bolts[i]; m.position.addScaledVector(m.userData.v, s); const dist = m.position.distanceTo(P);
    if (dist < .6) {
      G.hp -= 10; G.lastDmg = G.t; sfx.hurt(); if (navigator.vibrate) navigator.vibrate(60);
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
  if (G.hp < 500 && G.t - G.lastDmg > 8000) G.hp = Math.min(500, G.hp + s * 8);
  const gun = S.gun, d0 = GUN[w.id], k = Math.min(1, 1 / ((G.xr ? S.ca : S.gc).projectionMatrix.elements[5] * .4663)), ads = G.ads ? 1 : 0, dip = G.reload ? Math.sin(Math.min(1, (1600 - G.reload) / 1600) * Math.PI) : 0;
  gun.scale.setScalar(k * (d0.s || 1)); gun.position.set(d0.pos[0] * (1 - ads * .85) * k, (d0.pos[1] + ads * .05 - dip * .14) * k, d0.pos[2] * k + G.rec * .045);
  gun.rotation.set(G.rec * .1 - dip * .7, .03, dip * .3); gun.userData.flash.visible = G.flash > 0;
  W = innerWidth; H = innerHeight; let near = null, nd = 1e9;
  for (const d of G.drones) { const q = d.g.position.distanceTo(P); if (q < nd) { nd = q; near = d; } }
  const eg = $('#edge');
  if (near) {
    const p = S.tv.copy(near.g.position).project(S.ca); let x = p.x, y = p.y; if (p.z > 1) { x = -x; y = -y; }
    if (p.z < 1 && Math.abs(x) < .92 && Math.abs(y) < .88) eg.hidden = true;
    else { const m = Math.max(Math.abs(x), Math.abs(y), .001); x = x / m * .9; y = y / m * .84; eg.hidden = false; eg.style.transform = `translate(${(x * .5 + .5) * W}px,${(-y * .5 + .5) * H}px) rotate(${Math.atan2(x, y) / R}deg)`; }
  } else eg.hidden = true;
  if (G.hp <= 0) endRound();
  if (G.t - G.hudT > 100) { G.hudT = G.t; hud(); }
}
function hud() {
  $('#hpnum').textContent = Math.max(0, Math.round(G.hp)); $('#hpfill').style.height = Math.max(0, G.hp) / 5 + '%';
  $('#wave').textContent = 'Wave ' + G.wave + '   Score ' + G.score;
  const low = G.ammo <= Math.ceil(wp().mag * .2); $('#ammo').classList.toggle('low', low); $('#rel').hidden = !(low && !G.reload);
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
