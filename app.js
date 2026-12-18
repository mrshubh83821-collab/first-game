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
  $('#wname').textContent = w.name; $('#wsvg').innerHTML = gunSVG(w);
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

/* ---------- AR game ---------- */
const cam = $('#cam'), cv = $('#fx'), ctx = cv.getContext('2d');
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
  if (navigator.geolocation) geoId = navigator.geolocation.watchPosition(onGeo, () => {}, { enableHighAccuracy: true });
  addEventListener('deviceorientationabsolute', onOri, true); addEventListener('deviceorientation', onOri, true);
  $('#brief').hidden = true; $('#hud').hidden = false; resize(); startRound();
};
$('#again').onclick = () => { $('#over').hidden = true; startRound(); };

function onGeo(p) { if (G) { G.fast = (p.coords.speed || 0) > 2.5; $('#warn').hidden = !G.fast; } }
/* phone ki asli direction: camera device ke -Z axis par dekhta hai, to landscape/portrait se farq nahi padta */
function onOri(e) {
  if (e.alpha == null) return; O.got = true;
  const r = Math.PI / 180, a = e.alpha * r, b = e.beta * r, g = e.gamma * r;
  const x = -Math.sin(g), y = Math.cos(g) * Math.sin(b), z = -Math.cos(g) * Math.cos(b);
  const hd = Math.atan2(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)) / r;
  const pt = Math.asin(Math.max(-1, Math.min(1, z))) / r;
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
function resize() { const d = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }

function startRound() {
  const w = wp(); O.rh = null; O.th = O.heading; O.tp = O.pitch;
  G = { hp: 100, score: 0, ammo: w.mag, reload: 0, bots: [], t: performance.now(), shot: 0, spawn: 0, rec: 0, flash: 0, hit: 0, dmg: 0, fast: false, over: false, paused: false, ads: false };
  $('#aim').classList.remove('on'); $('#warn').hidden = true; cancelAnimationFrame(raf); loop(G.t);
}
function stopGame() {
  cancelAnimationFrame(raf); G = null;
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  if (geoId != null) navigator.geolocation.clearWatch(geoId); geoId = null;
  removeEventListener('deviceorientationabsolute', onOri, true); removeEventListener('deviceorientation', onOri, true); O.got = false;
}
function endRound() {
  G.over = true; const earned = Math.floor(G.score / 4);
  prof.coins += earned; prof.best = Math.max(prof.best, G.score); saveProf();
  $('#over-t').textContent = 'Run khatam';
  $('#over-s').textContent = 'Score ' + G.score + '. ' + earned + ' coins mile. Best score ' + prof.best + '.'; $('#over').hidden = false;
}
function project(b) {
  const vf = hfov * H / W, dx = norm(b.az - O.heading), dy = b.el - O.pitch;
  return { x: W / 2 + dx * (W / hfov), y: H / 2 - dy * (H / vf), dx };
}
function fire() {
  if (!G || G.over || G.paused || G.fast) return;
  const w = wp(), now = performance.now();
  if (G.reload || now - G.shot < w.rate) return;
  if (G.ammo <= 0) return reload();
  G.shot = now; G.ammo--; G.flash = 3; G.rec = 1;
  let best = null, bd = 1e9; const rad = G.ads ? 70 : 48;
  for (const b of G.bots) { const p = project(b), d = Math.hypot(p.x - W / 2, p.y - H / 2); if (d < rad && d < bd) { best = b; bd = d; } }
  if (best) { best.hp -= w.dmg; best.hurt = 6; G.hit = 8; if (best.hp <= 0) { G.bots.splice(G.bots.indexOf(best), 1); G.score += 100; } }
  if (G.ammo <= 0) reload();
}
function reload() { if (G && !G.reload && G.ammo < wp().mag) G.reload = 1400; }
$('#fire').onpointerdown = e => { e.preventDefault(); held = true; fire(); };
$('#reload').onclick = reload;
$('#aim').onclick = () => { if (G) { G.ads = !G.ads; $('#aim').classList.toggle('on', G.ads); } };
addEventListener('keydown', e => { if (e.code === 'Space') fire(); if (e.key === 'r') reload(); if (e.key === 'a' && G) $('#aim').click(); });

function loop(t) {
  raf = requestAnimationFrame(loop);
  if (!G) return;
  const dt = Math.min(50, t - G.t); G.t = t;
  if (!G.over && !G.paused) update(dt);
  draw();
}
function update(dt) {
  const s = dt / 1000, w = wp();
  hfov += ((G.ads ? 38 : 70) - hfov) * 0.2;
  O.heading += (O.th - O.heading) * 0.45; O.pitch += (O.tp - O.pitch) * 0.45;
  if (held && w.rate < 200) fire();
  if (G.reload) { G.reload -= dt; if (G.reload <= 0) { G.reload = 0; G.ammo = w.mag; } }
  G.spawn -= s; const wave = 1 + Math.floor(G.score / 500); G.wave = wave;
  if (G.bots.length < 2 + wave && G.spawn <= 0) { G.bots.push({ az: O.heading + rnd(-110, 110), el: rnd(-6, 14), hp: 60, v: rnd(-6, 6), cd: rnd(2, 4), hurt: 0, ph: rnd(0, 6) }); G.spawn = 2.5; }
  for (const b of G.bots) {
    b.az += b.v * s; b.ph += s * 3; if (Math.random() < 0.01) b.v = rnd(-8, 8);
    b.cd -= s; if (b.cd <= 0 && !G.fast) { b.cd = rnd(2.5, 4.5); G.hp -= 8; G.dmg = 10; }
    if (b.hurt) b.hurt--;
  }
  G.rec *= 0.82;
  if (G.hp <= 0) endRound();
}
function drawGun() {
  const k = H / 520, dip = G.reload ? Math.sin(Math.min(1, (1400 - G.reload) / 1400) * Math.PI) * 140 : 0, ads = G.ads ? 50 : 0;
  ctx.save(); ctx.translate(W / 2, H + 30 * k + dip + ads - G.rec * 22); ctx.scale(k, k);
  ctx.fillStyle = '#14171a'; ctx.beginPath(); ctx.ellipse(0, 0, 120, 95, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d2226'; for (const x of [-95, -55, 55, 95]) { ctx.beginPath(); ctx.ellipse(x, -50, 26, 34, x < 0 ? -.4 : .4, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#2a3238'; ctx.fillRect(-32, -205, 64, 170);
  ctx.fillStyle = '#0c0e10'; ctx.fillRect(-32, -205, 18, 34); ctx.fillRect(14, -205, 18, 34);
  ctx.fillStyle = wp().c; ctx.fillRect(-10, -150, 20, 100);
  if (G.flash > 0) { ctx.fillStyle = '#ffd77a'; ctx.beginPath(); ctx.arc(0, -215, 26, 0, 7); ctx.fill(); }
  ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  for (const b of G.bots) {
    const p = project(b);
    if (Math.abs(p.dx) > hfov / 2 + 6) {
      const left = p.dx < 0, x = left ? 70 : W - 70; ctx.fillStyle = '#ff5a4d'; ctx.beginPath();
      ctx.moveTo(x + (left ? -8 : 8), H / 2); ctx.lineTo(x + (left ? 8 : -8), H / 2 - 12); ctx.lineTo(x + (left ? 8 : -8), H / 2 + 12); ctx.fill(); continue;
    }
    const sc = (70 / hfov) * H / 460; ctx.save(); ctx.translate(p.x, p.y + Math.sin(b.ph) * 4); ctx.scale(sc, sc);
    ctx.fillStyle = b.hurt ? '#fff' : '#1b2a33'; ctx.strokeStyle = '#ff5a4d'; ctx.lineWidth = 3;
    for (const [x, y] of [[-48, -22], [48, -22], [-48, 22], [48, 22]]) { ctx.beginPath(); ctx.ellipse(x, y, 20, 5, 0, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5a4d'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#0008'; ctx.fillRect(-30, 46, 60, 6); ctx.fillStyle = '#38e0c4'; ctx.fillRect(-30, 46, 60 * Math.max(0, b.hp) / 60, 6);
    ctx.restore();
  }
  if (G.ads) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9); g.addColorStop(0, 'transparent'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.strokeStyle = '#38e0c4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, G.ads ? 26 : 18, 0, 7); ctx.moveTo(W / 2 - 4, H / 2); ctx.lineTo(W / 2 + 4, H / 2); ctx.stroke();
  drawGun();
  if (G.flash > 0) G.flash--;
  if (G.dmg > 0) { ctx.fillStyle = `rgba(255,40,30,${G.dmg / 25})`; ctx.fillRect(0, 0, W, H); G.dmg--; }
  if (G.hit > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(W / 2 + a * 12, H / 2 + b * 12); ctx.lineTo(W / 2 + a * 24, H / 2 + b * 24); }
    ctx.stroke(); G.hit--; }
  const w = wp();
  $('#hpnum').textContent = Math.max(0, G.hp); $('#hpfill').style.height = Math.max(0, G.hp) + '%';
  $('#wave').textContent = 'Wave ' + (G.wave || 1) + '   Score ' + G.score;
  $('#ammon').textContent = G.reload ? '...' : G.ammo + '/' + w.mag; $('#ammofill').style.height = (G.ammo / w.mag * 100) + '%';
}

const s0 = db.get('session', null);
if (s0 && db.get('users', {})[s0]) enterLobby(s0);
