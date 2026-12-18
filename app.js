/* Field Ops - Phase 1 (login, lobby, store) + Phase 2 (AR training).
   NOTE: auth/store abhi localStorage mein hai (demo). Phase 4 mein Firebase/Supabase se badlenge. */
const $ = s => document.querySelector(s);
const db = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const WEAPONS = [
  { id: 'pulse', name: 'Pulse Pistol', dmg: 20, rate: 350, mag: 12, price: 0 },
  { id: 'arc', name: 'Arc Rifle', dmg: 14, rate: 130, mag: 30, price: 600 },
  { id: 'rail', name: 'Rail Sniper', dmg: 90, rate: 900, mag: 5, price: 1200 }
];
let user = null, prof = null, mode = 'login';

async function sha(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const age = d => { const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const saveProf = () => db.set('p_' + user, prof);

/* ---------- Phase 1: auth ---------- */
function setMode(m) {
  mode = m;
  $('#tab-login').classList.toggle('on', m === 'login');
  $('#tab-signup').classList.toggle('on', m === 'signup');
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
    users[name] = { h, dob: $('#dob').value };
    db.set('users', users);
    db.set('p_' + name, { coins: 500, owned: ['pulse'], eq: 'pulse', best: 0 });
  } else if (!users[name] || users[name].h !== h) {
    return err.textContent = 'Username ya password galat hai.';
  }
  db.set('session', name);
  enterLobby(name);
};

function enterLobby(name) {
  user = name; prof = db.get('p_' + name, { coins: 500, owned: ['pulse'], eq: 'pulse', best: 0 });
  $('#auth').hidden = true; $('#game').hidden = true; $('#lobby').hidden = false;
  $('#who').textContent = name;
  $('#lvl').textContent = 'Best score ' + prof.best;
  renderStore();
}
$('#logout').onclick = () => { localStorage.removeItem('session'); location.reload(); };

/* ---------- Phase 1: store ---------- */
function renderStore() {
  $('#coins').textContent = prof.coins + ' coins';
  $('#store').innerHTML = WEAPONS.map(w => {
    const own = prof.owned.includes(w.id), eq = prof.eq === w.id;
    const label = eq ? 'Equipped' : own ? 'Equip karo' : 'Kharido, ' + w.price + ' coins';
    return `<div class="item ${eq ? 'eq' : ''}"><h2>${w.name}</h2>
      <dl><div><dt>Damage</dt><dd>${w.dmg}</dd></div><div><dt>Magazine</dt><dd>${w.mag}</dd></div>
      <div><dt>Fire gap</dt><dd>${w.rate} ms</dd></div></dl>
      <button data-w="${w.id}" ${eq ? 'disabled' : ''}>${label}</button></div>`;
  }).join('');
}
$('#store').onclick = e => {
  const id = e.target.dataset.w; if (!id) return;
  const w = WEAPONS.find(x => x.id === id);
  if (!prof.owned.includes(id)) {
    if (prof.coins < w.price) { e.target.textContent = 'Coins kam hain'; return; }
    prof.coins -= w.price; prof.owned.push(id);
  }
  prof.eq = id; saveProf(); renderStore();
};

/* ---------- Phase 2: AR training ---------- */
const cam = $('#cam'), cv = $('#fx'), ctx = cv.getContext('2d');
let G = null, stream = null, geoId = null, raf = 0, W = 0, H = 0;
const HFOV = 62;
const O = { heading: 0, pitch: 0, got: false, drag: false };
const rnd = (a, b) => a + Math.random() * (b - a);
const norm = a => ((a + 540) % 360) - 180;
const wp = () => WEAPONS.find(w => w.id === prof.eq);

$('#m-train').onclick = () => { $('#lobby').hidden = true; $('#game').hidden = false; $('#brief').hidden = false; $('#over').hidden = true; $('#hud').hidden = true; $('#brief-err').textContent = ''; };
$('#brief-back').onclick = $('#over-back').onclick = () => { stopGame(); enterLobby(user); };
$('#exit').onclick = () => { stopGame(); enterLobby(user); };

$('#begin').onclick = async () => {
  const err = $('#brief-err'); err.textContent = '';
  try { // motion permission iOS par user tap ke andar hi maangni padti hai
    if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
      if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') throw new Error('motion');
    }
  } catch { err.textContent = 'Motion permission nahi mili. Drag karke ghoom sakte ho.'; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    cam.srcObject = stream; await cam.play();
  } catch { err.textContent = 'Camera nahi khula. Browser settings mein camera allow karo (HTTPS zaroori hai).'; return; }
  if (navigator.geolocation) geoId = navigator.geolocation.watchPosition(onGeo, () => { $('#h-gps').textContent = 'GPS off'; }, { enableHighAccuracy: true });
  window.addEventListener('deviceorientationabsolute', onOri, true);
  window.addEventListener('deviceorientation', onOri, true);
  $('#brief').hidden = true; $('#hud').hidden = false;
  resize(); startRound();
};
$('#again').onclick = () => { $('#over').hidden = true; startRound(); };

function onGeo(p) {
  const sp = p.coords.speed || 0;
  $('#h-gps').textContent = p.coords.latitude.toFixed(4) + ', ' + p.coords.longitude.toFixed(4);
  if (G) G.fast = sp > 2.5; // 2.5 m/s se tez = chal/daud raha hai ya gaadi mein hai
  $('#warn').hidden = !(G && G.fast);
}
function onOri(e) {
  if (e.alpha == null && e.webkitCompassHeading == null) return;
  O.got = true;
  const h = e.webkitCompassHeading ?? (360 - e.alpha);
  O.heading += norm(h - O.heading) * 0.35;
  O.pitch += ((e.beta - 90) - O.pitch) * 0.35;
}
// gyro na ho (laptop) to drag se ghumao
let last = null;
cv.addEventListener('pointerdown', e => { last = e; });
cv.addEventListener('pointermove', e => {
  if (!last || O.got) return;
  O.heading -= (e.clientX - last.clientX) * 0.2; O.pitch += (e.clientY - last.clientY) * 0.2;
  O.pitch = Math.max(-60, Math.min(60, O.pitch)); last = e;
});
addEventListener('pointerup', () => last = null);
addEventListener('resize', resize);
function resize() { const d = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }

function startRound() {
  const w = wp();
  G = { hp: 100, score: 0, ammo: w.mag, reload: 0, bots: [], t: performance.now(), shot: 0, spawn: 0, flash: 0, hit: 0, fast: false, over: false };
  $('#warn').hidden = true;
  cancelAnimationFrame(raf); loop(G.t);
}
function stopGame() {
  cancelAnimationFrame(raf); G = null;
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  if (geoId != null) navigator.geolocation.clearWatch(geoId); geoId = null;
  window.removeEventListener('deviceorientationabsolute', onOri, true);
  window.removeEventListener('deviceorientation', onOri, true);
  O.got = false;
}
function endRound() {
  G.over = true;
  const earned = Math.floor(G.score / 4);
  prof.coins += earned; prof.best = Math.max(prof.best, G.score); saveProf();
  $('#over-t').textContent = 'Round khatam';
  $('#over-s').textContent = 'Score ' + G.score + '. ' + earned + ' coins mile. Best score ' + prof.best + '.';
  $('#over').hidden = false;
}

/* world -> screen: bot ka (azimuth, elevation) camera ke heading/pitch se compare hota hai */
function project(b) {
  const vf = HFOV * H / W, dx = norm(b.az - O.heading), dy = b.el - O.pitch;
  return { x: W / 2 + dx * (W / HFOV), y: H / 2 - dy * (H / vf), dx };
}
function spawnBot() {
  G.bots.push({ az: O.heading + rnd(-110, 110), el: rnd(-6, 14), hp: 60, v: rnd(-6, 6), cd: rnd(2, 4), hurt: 0 });
}
function fire() {
  if (!G || G.over || G.fast) return;
  const w = wp(), now = performance.now();
  if (G.reload || now - G.shot < w.rate) return;
  if (G.ammo <= 0) return reload();
  G.shot = now; G.ammo--; G.flash = 4;
  let best = null, bd = 1e9;
  for (const b of G.bots) {
    const p = project(b), d = Math.hypot(p.x - W / 2, p.y - H / 2);
    if (d < 48 && d < bd) { best = b; bd = d; }
  }
  if (best) {
    best.hp -= w.dmg; best.hurt = 6; G.hit = 8;
    if (best.hp <= 0) { G.bots.splice(G.bots.indexOf(best), 1); G.score += 100; }
  }
  if (G.ammo <= 0) reload();
}
function reload() { if (!G || G.reload || G.ammo === wp().mag) return; G.reload = 1400; }
$('#fire').onpointerdown = e => { e.preventDefault(); fire(); };
$('#reload').onclick = reload;
addEventListener('keydown', e => { if (e.code === 'Space') fire(); if (e.key === 'r') reload(); });

function loop(t) {
  raf = requestAnimationFrame(loop);
  if (!G) return;
  const dt = Math.min(50, t - G.t); G.t = t;
  if (!G.over) update(dt);
  draw();
}
function update(dt) {
  const s = dt / 1000;
  if (G.reload) { G.reload -= dt; if (G.reload <= 0) { G.reload = 0; G.ammo = wp().mag; } }
  G.spawn -= s;
  if (G.bots.length < 3 + Math.floor(G.score / 400) && G.spawn <= 0) { spawnBot(); G.spawn = 2.5; }
  for (const b of G.bots) {
    b.az += b.v * s; if (Math.random() < 0.01) b.v = rnd(-8, 8);
    b.cd -= s;
    if (b.cd <= 0 && !G.fast) { b.cd = rnd(2.5, 4.5); G.hp -= 8; G.dmg = 10; }
    if (b.hurt) b.hurt--;
  }
  if (G.hp <= 0) endRound();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  for (const b of G.bots) {
    const p = project(b);
    if (Math.abs(p.dx) > HFOV / 2 + 6) { // screen ke bahar: kinare par teer
      const left = p.dx < 0, x = left ? 18 : W - 18;
      ctx.fillStyle = '#ff5a4d'; ctx.beginPath();
      ctx.moveTo(x + (left ? -8 : 8), H / 2); ctx.lineTo(x + (left ? 8 : -8), H / 2 - 12); ctx.lineTo(x + (left ? 8 : -8), H / 2 + 12); ctx.fill();
      continue;
    }
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = b.hurt ? '#fff' : '#1b2a33'; ctx.strokeStyle = '#ff5a4d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 54, 12, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff5a4d'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#0008'; ctx.fillRect(-30, 46, 60, 6);
    ctx.fillStyle = '#38e0c4'; ctx.fillRect(-30, 46, 60 * Math.max(0, b.hp) / 60, 6);
    ctx.restore();
  }
  if (G.flash > 0) { ctx.fillStyle = 'rgba(255,220,120,.25)'; ctx.fillRect(0, 0, W, H); G.flash--; }
  if (G.dmg > 0) { ctx.fillStyle = `rgba(255,40,30,${G.dmg / 25})`; ctx.fillRect(0, 0, W, H); G.dmg--; }
  if (G.hit > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(W / 2 + a * 10, H / 2 + b * 10); ctx.lineTo(W / 2 + a * 22, H / 2 + b * 22); }
    ctx.stroke(); G.hit--; }
  $('#h-hp').textContent = 'HP ' + Math.max(0, G.hp);
  $('#h-score').textContent = 'Score ' + G.score;
  $('#h-ammo').textContent = G.reload ? 'Reload...' : G.ammo + '/' + wp().mag;
}

/* ---------- start ---------- */
const s = db.get('session', null);
if (s && db.get('users', {})[s]) enterLobby(s);
