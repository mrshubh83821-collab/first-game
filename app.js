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

/* ---------- 3D (Three.js) ---------- */
let THREE, GLTFLoader, SU, S = null, V = null; const cache = {};
async function ensure3D() {
  if (THREE) return;
  THREE = await import('three'); ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')); SU = await import('three/addons/utils/SkeletonUtils.js');
}
async function model(u) { return cache[u] || (cache[u] = await new GLTFLoader().loadAsync(u)); }
/* gun files: models/ mein apna .glb daalo aur yahan f badlo. Dono guns CC0 (Quaternius), muzzle +X par hona chahiye */
const GUN = {
  pulse: { f: 'models/Pistol_3.gltf', len: .34, pos: [.1, -.13, -.34] },
  arc: { f: 'models/AR_1.gltf', len: .85, pos: [.11, -.16, -.5] },
  rail: { f: 'models/AR_1.gltf', len: 1.05, pos: [.11, -.17, -.58], tint: '#7a6aa8' }
};
async function gunObj(id) {
  const d = GUN[id], g = (await model(d.f)).scene.clone(true);
  g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); if (d.tint) m.material.color.lerp(new THREE.Color(d.tint), .55); } });
  const box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3());
  g.position.copy(box.getCenter(new THREE.Vector3())).negate();
  const pivot = new THREE.Group(); pivot.add(g); pivot.scale.setScalar(d.len / sz.x); pivot.rotation.y = Math.PI / 2;
  const holder = new THREE.Group(); holder.add(pivot);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); fl.position.set(0, .02, -d.len / 2 - .03); fl.visible = false; holder.add(fl); holder.userData.flash = fl;
  return holder;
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
      V.r.setSize(w, h, false); ca.aspect = w / h; ca.updateProjectionMatrix();
      V.g.rotation.y += .01; V.r.render(sc, ca);
    })();
  }
  const g = await gunObj(w.id); g.scale.setScalar(.9 / GUN[w.id].len); g.rotation.y = 2.2;
  if (V.g) V.sc.remove(V.g); V.g = g; V.sc.add(g);
}

/* ---------- AR game ---------- */
const cam = $('#cam'), cv = $('#fx'), ctx = cv.getContext('2d'), R = Math.PI / 180;
let G = null, stream = null, geoId = null, raf = 0, W = 0, H = 0, held = false, hfov = 70;
const O = { heading: 0, pitch: 0, th: 0, tp: 0, rh: null, rp: null, got: false };
const rnd = (a, b) => a + Math.random() * (b - a);
const norm = a => ((a + 540) % 360) - 180;
const wp = () => WEAPONS.find(w => w.id === prof.eq);
const mySens = () => sens() * (G && G.ads ? 0.5 : 1);

$('#m-solo').onclick = () => { $('#lobby').hidden = true; $('#game').hidden = false; $('#brief').hidden = false; $('#over').hidden = $('#pausem').hidden = $('#hud').hidden = true; $('#brief-err').textContent = ''; };
const leave = () => { stopGame(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); enterLobby(user); };
$('#brief-back').onclick = $('#over-back').onclick = $('#end').onclick = leave;
$('#pause').onclick = () => { G.paused = true; $('#pausem').hidden = false; };
$('#resume').onclick = () => { G.paused = false; G.t = performance.now(); $('#pausem').hidden = true; };

$('#begin').onclick = async () => {
  const err = $('#brief-err'); err.textContent = '';
  try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch {}
  try {
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission &&
        (await DeviceOrientationEvent.requestPermission()) !== 'granted') throw 0;
  } catch { err.textContent = 'Motion permission nahi mili. Drag karke ghoom sakte ho.'; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    cam.srcObject = stream; await cam.play();
  } catch { err.textContent = 'Camera nahi khula. Browser settings mein camera allow karo (HTTPS zaroori hai).'; return; }
  err.textContent = 'Models load ho rahe hain...';
  try { await ensure3D(); await model('models/soldier.glb'); await Promise.all(Object.values(GUN).map(d => model(d.f))); initScene(); }
  catch { err.textContent = 'Models load nahi hue. Internet check karo aur models folder upload hua ya nahi dekho.'; return; }
  err.textContent = '';
  if (navigator.geolocation) geoId = navigator.geolocation.watchPosition(onGeo, () => {}, { enableHighAccuracy: true });
  addEventListener('deviceorientationabsolute', onOri, true); addEventListener('deviceorientation', onOri, true);
  $('#brief').hidden = true; $('#hud').hidden = false; resize(); startRound();
};
$('#again').onclick = () => { $('#over').hidden = true; startRound(); };

function onGeo(p) { if (G) { G.fast = (p.coords.speed || 0) > 2.5; $('#warn').hidden = !G.fast; } }
/* camera device ke -Z par dekhta hai, to landscape/portrait se farq nahi padta */
function onOri(e) {
  if (e.alpha == null) return; O.got = true;
  const a = e.alpha * R, b = e.beta * R, g = e.gamma * R;
  const x = -Math.sin(g), y = Math.cos(g) * Math.sin(b), z = -Math.cos(g) * Math.cos(b);
  const hd = Math.atan2(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)) / R;
  const pt = Math.asin(Math.max(-1, Math.min(1, z))) / R;
  if (O.rh == null) { O.rh = hd; O.rp = pt; }
  const s = mySens();
  O.th += norm(hd - O.rh) * s; O.tp = Math.max(-70, Math.min(70, O.tp + (pt - O.rp) * s));
  O.rh = hd; O.rp = pt;
}
let last = null;
cv.addEventListener('pointerdown', e => { last = e; });
cv.addEventListener('pointermove', e => {
  if (!last || O.got) return;
  O.th -= (e.clientX - last.clientX) * 0.2 * mySens(); O.tp = Math.max(-70, Math.min(70, O.tp + (e.clientY - last.clientY) * 0.2 * mySens())); last = e;
});
addEventListener('pointerup', () => { last = null; held = false; });
addEventListener('resize', resize);
function resize() {
  const d = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  if (S) { S.r.setPixelRatio(Math.min(d, 2)); S.r.setSize(W, H, false); S.ca.aspect = S.gc.aspect = W / H; S.gc.updateProjectionMatrix(); }
}
function initScene() {
  if (S) return;
  const r = new THREE.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true }); r.autoClear = false;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x5a6470, 1.5));
  const dl = new THREE.DirectionalLight(0xfff0dc, 2); dl.position.set(3, 6, 2); sc.add(dl);
  const ca = new THREE.PerspectiveCamera(60, 1, .05, 100); ca.rotation.order = 'YXZ';
  const gs = new THREE.Scene(); gs.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.9));
  const gd = new THREE.DirectionalLight(0xffffff, 2.4); gd.position.set(1, 2, 2); gs.add(gd);
  const gc = new THREE.PerspectiveCamera(50, 1, .01, 5);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  S = { r, sc, ca, gs, gc, tex: new THREE.CanvasTexture(c), ray: new THREE.Raycaster(), gun: null };
}
function addBot() {
  const src = cache['models/soldier.glb'], obj = SU.clone(src.scene), grp = new THREE.Group();
  obj.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.frustumCulled = false; } });
  grp.add(obj); /* model pehle se 1.83 m ka hai, scale 1 rakhna hai */
  const az = rnd(-150, 150), d = rnd(18, 24), a = (O.heading + az) * R;
  grp.position.set(Math.sin(a) * d, -1.5, -Math.cos(a) * d);
  const mixer = new THREE.AnimationMixer(obj), acts = {};
  for (const c of src.animations) acts[c.name] = mixer.clipAction(c);
  (acts.Walk || acts.Run).play();
  const prox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1), new THREE.MeshBasicMaterial({ visible: false })); prox.position.y = .95; grp.add(prox);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.7, 24), new THREE.MeshBasicMaterial({ map: S.tex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .02; grp.add(sh);
  S.sc.add(grp);
  G.bots.push({ g: grp, obj, mixer, acts, prox, hp: 100, state: 'walk', stop: rnd(9, 12), cd: rnd(3, 5), dead: 0, hurt: 0, az: O.heading + az });
}
async function startRound() {
  const w = wp(); O.rh = null; O.th = O.heading; O.tp = O.pitch;
  if (G) for (const b of G.bots) S.sc.remove(b.g);
  G = { hp: 100, score: 0, kills: 0, wave: 1, ammo: w.mag, reload: 0, bots: [], t: performance.now(), shot: 0, spawn: 0, rec: 0, flash: 0, hit: 0, dmg: 0, dir: 0, lastDmg: 0, fast: false, over: false, paused: false, ads: false, ready: false };
  if (S.gun) S.gs.remove(S.gun); S.gun = await gunObj(w.id); S.gs.add(S.gun); G.ready = true;
  $('#aim').classList.remove('on'); $('#warn').hidden = true; cancelAnimationFrame(raf); loop(G.t);
}
function stopGame() {
  cancelAnimationFrame(raf); if (G && S) for (const b of G.bots) S.sc.remove(b.g); G = null;
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  if (geoId != null) navigator.geolocation.clearWatch(geoId); geoId = null;
  removeEventListener('deviceorientationabsolute', onOri, true); removeEventListener('deviceorientation', onOri, true); O.got = false;
}
function endRound() {
  G.over = true; const earned = Math.floor(G.score / 4);
  prof.coins += earned; prof.best = Math.max(prof.best, G.score); saveProf();
  $('#over-t').textContent = 'Run khatam';
  $('#over-s').textContent = 'Kills ' + G.kills + ', score ' + G.score + '. ' + earned + ' coins mile. Best score ' + prof.best + '.'; $('#over').hidden = false;
}
function fire() {
  if (!G || !G.ready || G.over || G.paused || G.fast) return;
  const w = wp(), now = performance.now();
  if (G.reload || now - G.shot < w.rate) return;
  if (G.ammo <= 0) return reload();
  G.shot = now; G.ammo--; G.flash = 3; G.rec = 1;
  S.ray.setFromCamera({ x: 0, y: 0 }, S.ca);
  const live = G.bots.filter(b => !b.dead), hit = S.ray.intersectObjects(live.map(b => b.prox), false)[0];
  if (hit) {
    const b = live.find(b => b.prox === hit.object), head = hit.point.y - b.g.position.y > 1.55;
    b.hp -= w.dmg * (head ? 2.5 : 1); b.hurt = .15; G.hit = 8; G.head = head;
    if (b.hp <= 0) { b.dead = .001; G.kills++; G.score += head ? 150 : 100; G.wave = 1 + Math.floor(G.kills / 3); }
  }
  if (G.ammo <= 0) reload();
}
function reload() { if (G && !G.reload && G.ammo < wp().mag) G.reload = 1600; }
$('#fire').onpointerdown = e => { e.preventDefault(); held = true; fire(); };
$('#reload').onclick = reload;
$('#aim').onclick = () => { if (G) { G.ads = !G.ads; $('#aim').classList.toggle('on', G.ads); } };
addEventListener('keydown', e => { if (e.code === 'Space') fire(); if (e.key === 'r') reload(); if (e.key === 'a' && G) $('#aim').click(); });

function loop(t) {
  raf = requestAnimationFrame(loop);
  if (!G || !G.ready) return;
  const dt = Math.min(50, t - G.t); G.t = t;
  if (!G.over && !G.paused) update(dt);
  draw();
}
function update(dt) {
  const s = dt / 1000, w = wp();
  hfov += ((G.ads ? 38 : 70) - hfov) * 0.2;
  O.heading += (O.th - O.heading) * 0.45; O.pitch += (O.tp - O.pitch) * 0.45;
  S.ca.rotation.set(O.pitch * R, -O.heading * R, 0);
  S.ca.fov = 2 * Math.atan(Math.tan(hfov * R / 2) * H / W) / R; S.ca.updateProjectionMatrix();
  if (held && w.rate < 200) fire();
  if (G.reload) { G.reload -= dt; if (G.reload <= 0) { G.reload = 0; G.ammo = w.mag; } }
  G.spawn -= s; const alive = G.bots.filter(b => !b.dead).length;
  if (alive < Math.min(1 + G.wave, 3) && G.spawn <= 0) { addBot(); G.spawn = 5; }
  for (const b of G.bots) {
    b.mixer.update(s);
    if (b.dead) {
      b.dead += s; const k = Math.min(1, b.dead / .6); b.obj.rotation.x = -k * Math.PI / 2; b.obj.position.y = -k * .6 + (b.obj.userData.y0 ?? (b.obj.userData.y0 = b.obj.position.y)) * (1 - k);
      if (b.dead > 3) { S.sc.remove(b.g); b.gone = true; } continue;
    }
    const p = b.g.position, d = Math.hypot(p.x, p.z);
    b.g.lookAt(0, p.y, 0);
    if (b.state === 'walk') {
      p.x -= p.x / d * 1.3 * s; p.z -= p.z / d * 1.3 * s;
      if (d <= b.stop) { b.state = 'aim'; b.cd = rnd(2.5, 4); if (b.acts.Idle) { b.acts.Idle.reset().play(); b.acts.Walk.crossFadeTo(b.acts.Idle, .4); } }
    } else if (!G.fast) {
      b.cd -= s;
      if (b.cd <= 0) { b.cd = rnd(4, 7); if (Math.random() < .4) { G.hp -= 4; G.dmg = 12; G.lastDmg = G.t; G.dir = norm(b.az - O.heading); } }
    }
    if (b.hurt > 0) { b.hurt -= s; b.obj.traverse(m => { if (m.isMesh) m.material.emissive.setHex(b.hurt > 0 ? 0x661111 : 0); }); }
  }
  G.bots = G.bots.filter(b => !b.gone);
  G.rec *= 0.8;
  if (G.hp < 100 && G.t - G.lastDmg > 6000) G.hp = Math.min(100, G.hp + s * 3);
  if (G.hp <= 0) endRound();
}
function drawGun() {
  const g = S.gun, d = GUN[wp().id], ads = G.ads ? 1 : 0, dip = G.reload ? Math.sin(Math.min(1, (1600 - G.reload) / 1600) * Math.PI) : 0;
  g.position.set(d.pos[0] * (1 - ads * .85), d.pos[1] + ads * .055 - dip * .14, d.pos[2] + G.rec * .045);
  g.rotation.set(G.rec * .1 - dip * .7, .06, dip * .3);
  g.userData.flash.visible = G.flash > 0;
  S.gc.fov = G.ads ? 38 : 50; S.gc.updateProjectionMatrix();
}
function draw() {
  drawGun();
  S.r.clear(); S.r.render(S.sc, S.ca); S.r.clearDepth(); S.r.render(S.gs, S.gc);
  ctx.clearRect(0, 0, W, H);
  for (const b of G.bots) {
    if (b.dead) continue;
    const dx = norm(b.az - O.heading);
    if (Math.abs(dx) > hfov / 2 + 4) {
      const left = dx < 0, x = left ? 70 : W - 70; ctx.fillStyle = '#ff5a4d'; ctx.beginPath();
      ctx.moveTo(x + (left ? -8 : 8), H / 2); ctx.lineTo(x + (left ? 8 : -8), H / 2 - 12); ctx.lineTo(x + (left ? 8 : -8), H / 2 + 12); ctx.fill();
    }
  }
  if (G.ads) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9); g.addColorStop(0, 'transparent'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.strokeStyle = '#38e0c4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, G.ads ? 22 : 15, 0, 7); ctx.moveTo(W / 2 - 3, H / 2); ctx.lineTo(W / 2 + 3, H / 2); ctx.stroke();
  if (G.flash > 0) G.flash--;
  if (G.dmg > 0) { ctx.fillStyle = `rgba(255,30,20,${G.dmg / 40})`; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ff3a2e'; ctx.beginPath();
    const a = G.dir * R, cx = W / 2 + Math.sin(a) * 150, cy = H / 2 - Math.cos(a) * 110; ctx.arc(cx, cy, 10, 0, 7); ctx.fill(); G.dmg--; }
  if (G.hit > 0) { ctx.strokeStyle = G.head ? '#ff4d4d' : '#fff'; ctx.lineWidth = 3; ctx.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(W / 2 + a * 12, H / 2 + b * 12); ctx.lineTo(W / 2 + a * 24, H / 2 + b * 24); }
    ctx.stroke(); G.hit--; }
  const w = wp();
  $('#hpnum').textContent = Math.max(0, G.hp); $('#hpfill').style.height = Math.max(0, G.hp) + '%';
  const nb = G.bots.filter(b => !b.dead).map(b => Math.round(Math.hypot(b.g.position.x, b.g.position.z)));
  $('#wave').textContent = 'Wave ' + G.wave + '   Score ' + G.score + (nb.length ? '   Dushman ' + Math.min(...nb) + ' m' : '   Dushman aa rahe hain...');
  $('#ammon').textContent = G.reload ? '...' : G.ammo + '/' + w.mag; $('#ammofill').style.height = (G.ammo / w.mag * 100) + '%';
}

const s0 = db.get('session', null);
if (s0 && db.get('users', {})[s0]) enterLobby(s0);
