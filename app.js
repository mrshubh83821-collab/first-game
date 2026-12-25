/* Field Ops v2 - landscape AR shooter. Auth/coins abhi localStorage mein (demo); Phase 4 mein Firebase. */
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const db = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const WEAPONS = [
  { id: 'pulse', name: 'Viper Pistol', dmg: 20, rate: 350, mag: 17, rt: 800, price: 0, c: '#e8a05a', k: 0 },
  { id: 'ak47', name: 'AK-47', dmg: 24, rate: 105, mag: 30, rt: 1300, price: 800, c: '#c9863a', k: 1 },
  { id: 'arc', name: 'Arc Rifle', dmg: 14, rate: 130, mag: 30, rt: 1200, price: 600, c: '#38e0c4', k: 1 },
  { id: 'rail', name: 'Rail Sniper', dmg: 90, rate: 900, mag: 5, rt: 1800, price: 1200, c: '#b58bff', k: 2 }
];
const gunSVG = w => { const L = [0, 90, 170][w.k];
  return `<svg viewBox="0 0 ${300 + L} 150" aria-hidden="true"><path d="M30 40h${210 + L}v36H112l-14 56H58l14-56H30z" fill="#1c2833" stroke="#4a6580" stroke-width="3"/><rect x="${220 + L}" y="40" width="30" height="10" fill="${w.c}"/><rect x="40" y="33" width="22" height="8" fill="${w.c}"/><rect x="120" y="52" width="${80 + L}" height="6" fill="#4a6580"/></svg>`; };
let user = null, prof = null, mode = 'login';
/* build number: lobby ke neeche-left mein dikhta hai. Ye "r5" na dikhe to browser purani files utha raha hai */
const BUILD = 'r12';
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
  if (urlRoom && !net) { $('#mp-code').value = urlRoom; mpOpen('ffa'); setTimeout(joinRoom, 300); }
  ensure3D().then(() => Object.values(GUN).filter(d => d.f).forEach(d => model(d.f).catch(() => {}))).catch(() => {});
}
function tab(t) {
  $$('.pane').forEach(p => p.hidden = p.id !== 't-' + t);
  $$('.tabs2 button').forEach(b => b.classList.toggle('on', b.dataset.t === t || (['modes', 'mp', 'room'].includes(t) && b.dataset.t === 'home')));
}
$$('.tabs2 button').forEach(b => b.onclick = () => tab(b.dataset.t));
$('#play').onclick = () => tab('modes');
function render() {
  const w = WEAPONS.find(x => x.id === prof.eq);
  $('#coins').textContent = prof.coins + ' coins';
  $('#wname').textContent = w.name; showWeapon(w);
  $('#st-name').textContent = user; $('#st-best').textContent = 'Best score: ' + prof.best + ' | Level ' + lvlOf(prof.xp || 0) + ' | XP ' + (prof.xp || 0); $('#lv').textContent = 'Lv ' + lvlOf(prof.xp || 0);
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
$('#gear').onclick = () => { $('#sens').value = sens(); $('#sv').textContent = ' ' + sens() + 'x'; $('#vm').value = db.get('vol', { m: .6, s: .85 }).m; $('#vs').value = db.get('vol', { m: .6, s: .85 }).s; $('#set').hidden = false; };
const setVol = () => { const v = { m: +$('#vm').value, s: +$('#vs').value }; db.set('vol', v); if (bus) { bus.mus.gain.value = v.m * .5; bus.sfx.gain.value = v.s; } };
$('#vm').oninput = $('#vs').oninput = setVol;
$('#sens').oninput = e => { db.set('sens', +e.target.value); $('#sv').textContent = ' ' + e.target.value + 'x'; };
$('#set-close').onclick = () => $('#set').hidden = true;
$('#logout').onclick = () => { localStorage.removeItem('session'); location.reload(); };

/* ---------- sound: layered synth + optional real samples (sounds/ folder) ---------- */
let AC = null, buzz = null, bus = null, REV = null, NB = null, DEST = null, bg = null; const SMP = {}, vol = () => db.get('vol', { m: .6, s: .85 });
function audioInit() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)(); const v = vol();
      bus = { sfx: AC.createGain(), mus: AC.createGain(), rev: AC.createGain() }; bus.sfx.gain.value = v.s; bus.mus.gain.value = v.m * .5; bus.rev.gain.value = .4;
      bus.sfx.connect(AC.destination); bus.mus.connect(AC.destination); DEST = bus.sfx;
      const n = AC.sampleRate * 1.4, ir = AC.createBuffer(2, n, AC.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
      REV = AC.createConvolver(); REV.buffer = ir; REV.connect(bus.rev); bus.rev.connect(bus.sfx);
      NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const nd = NB.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      loadSamples();
    }
    AC.resume(); bgmStart();
  } catch {}
}
addEventListener('pointerdown', audioInit);
const USE_SAMPLES = false; /* asli recorded awaaz chahiye to sounds/ folder mein mp3 daalo aur ise true karo */
async function loadSamples() {
  if (!USE_SAMPLES) return;
  for (const n of ['shot_pulse', 'shot_ak47', 'shot_arc', 'shot_rail', 'reload_pulse', 'reload_ak47', 'boom', 'hit']) {
    try { const r = await fetch('sounds/' + n + '.mp3'); if (r.ok) SMP[n] = await AC.decodeAudioData(await r.arrayBuffer()); } catch {}
  }
}
function play(n, v = 1) { const b = SMP[n]; if (!b || !AC) return false; const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = v; s.buffer = b; s.connect(g); g.connect(bus.sfx); s.start(); return true; }
const send = (g, wet) => { g.connect(DEST); if (wet) { const w = AC.createGain(); w.gain.value = wet; g.connect(w); w.connect(REV); } };
function env(g, t, a, d, peak) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function nz(t, dur, type, fq, q, peak, wet = .2) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; f.type = type; f.frequency.value = fq; f.Q.value = q;
  env(g, t, .002, dur, peak); s.connect(f).connect(g); send(g, wet); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
function tone(t, f0, f1, dur, type, peak, wet = .1) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, .003, dur, peak); o.connect(g); send(g, wet); o.start(t); o.stop(t + dur + .05);
}
const click = (t, f = 2800, p = .5) => { nz(t, .025, 'bandpass', f, 3, p, .05); tone(t, f / 3, f / 6, .03, 'square', p * .25, 0); };
const SHOT = {
  pulse: t => { nz(t, .05, 'highpass', 1800, .7, .9, .15); nz(t, .2, 'lowpass', 2600, .5, .55, .3); tone(t, 170, 55, .12, 'sine', .9, .05); },
  ak47: t => { nz(t, .06, 'highpass', 1200, .7, 1, .2); nz(t, .3, 'lowpass', 2000, .6, .8, .4); tone(t, 110, 38, .22, 'sine', 1.1, .1); nz(t + .012, .12, 'bandpass', 700, 1, .5, .2); },
  arc: t => { tone(t, 1500, 180, .16, 'sawtooth', .3, .3); nz(t, .08, 'highpass', 3000, .5, .35, .2); tone(t, 300, 80, .12, 'sine', .5, .1); },
  rail: t => { tone(t, 90, 30, .45, 'sine', 1.2, .3); nz(t, .4, 'lowpass', 1400, .6, .8, .5); tone(t, 2200, 200, .2, 'sawtooth', .3, .3); }
};
const sfx = {
  shot: id => { if (!AC || play('shot_' + id)) return; SHOT[id](AC.currentTime); },
  reload: w => {
    if (!AC || play('reload_' + w.id)) return; const T = w.rt / 1000, t = AC.currentTime;
    if (w.k >= 2 || w.id === 'arc') { tone(t, 300, 900, T * .7, 'sine', .15, .1); tone(t + T * .75, 1200, 1200, .08, 'square', .12, 0); return; }
    click(t + T * .12, 2200, .6); tone(t + T * .14, 140, 70, .07, 'sine', .5, 0);                       /* mag nikla */
    click(t + T * .5, 1600, .8); tone(t + T * .5, 200, 90, .08, 'sine', .7, 0); click(t + T * .5 + .07, 3200, .5); /* mag laga */
    nz(t + T * .8, .07, 'bandpass', 2600, 2, .7, .1); click(t + T * .8 + .06, 3600, .8); if (w.id === 'ak47') click(t + T * .8 + .16, 3000, .6); /* bolt */
  },
  hit: crit => { if (!AC || play('hit', .6)) return; const t = AC.currentTime; nz(t, .04, 'bandpass', 3500, 2, .5, .1); tone(t, 1800, 900, .1, 'triangle', .3, .2); if (crit) tone(t, 2600, 2600, .3, 'sine', .25, .3); },
  boom: () => { if (!AC || play('boom')) return; const t = AC.currentTime; nz(t, .7, 'lowpass', 800, .7, 1, .5); tone(t, 80, 25, .6, 'sine', 1.2, .3); nz(t, .25, 'highpass', 2500, .5, .3, .4); },
  zap: () => { if (!AC) return; const t = AC.currentTime; tone(t, 1200, 240, .3, 'sawtooth', .1, .3); nz(t, .1, 'highpass', 4000, .5, .15, .2); },
  charge: () => { if (AC) tone(AC.currentTime, 250, 1300, .8, 'sine', .08, .2); },
  hurt: () => { if (!AC) return; const t = AC.currentTime; nz(t, .25, 'lowpass', 500, .7, .8, .2); tone(t, 120, 50, .25, 'sine', .8, .1); },
  spawn: () => { if (AC) { const t = AC.currentTime; tone(t, 200, 900, 1.3, 'sine', .08, .5); nz(t, 1.3, 'bandpass', 3000, 4, .05, .4); } },
  win: () => { if (AC) { const t = AC.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * .14, f, f, .5, 'triangle', .22, .4)); tone(t + .7, 262, 262, 1.2, 'sawtooth', .08, .4); } },
  lose: () => { if (AC) { const t = AC.currentTime; [392, 349, 311, 262].forEach((f, i) => tone(t + i * .28, f, f * .98, .7, 'sawtooth', .12, .5)); } },
  wave: () => { if (AC) { const t = AC.currentTime; tone(t, 660, 660, .4, 'sine', .15, .5); tone(t + .15, 880, 880, .5, 'sine', .15, .5); } }
};
function buzzStart() {
  if (!AC || buzz) return; const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
  o.type = 'sawtooth'; o.frequency.value = 96; o2.type = 'sawtooth'; o2.frequency.value = 101; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g).connect(bus.sfx); o.start(); o2.start(); buzz = { o, o2, g };
}
function buzzStop() { if (buzz) { try { buzz.o.stop(); buzz.o2.stop(); } catch {} buzz = null; } }
/* background music: dark pad + game mein bass/kick/hat (wave ke saath tez) */
const CH = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [130.8, 196, 261.6, 329.6], [98, 146.8, 196, 246.9]];
function bgmStart() {
  if (!AC || bg) return;
  const f = AC.createBiquadFilter(), pad = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(), oscs = [];
  f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 2; pad.gain.value = .6; f.connect(pad); pad.connect(bus.mus);
  lfo.frequency.value = .08; lg.gain.value = 350; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  for (let i = 0; i < 4; i++) for (const dt of [-7, 7]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.detune.value = dt; o.frequency.value = CH[0][i]; g.gain.value = .05; o.connect(g); g.connect(f); o.start(); oscs.push(o); }
  bg = { oscs, mode: 'lobby', step: 0, next: AC.currentTime + .1, timer: setInterval(sched, 40) };
}
function sched() {
  if (!bg || !AC) return; const bpm = 100 + (G ? Math.min(G.wave, 6) * 4 : 0), spb = 60 / bpm / 2;
  while (bg.next < AC.currentTime + .2) { stepTick(bg.next); bg.next += spb; bg.step++; }
}
function stepTick(t) {
  const s = bg.step % 16, chord = Math.floor(bg.step / 32) % 4;
  if (bg.step % 32 === 0) bg.oscs.forEach((o, i) => o.frequency.setTargetAtTime(CH[chord][i >> 1], t, .6));
  if (bg.mode !== 'game') return;
  DEST = bus.mus;
  if ([0, 3, 6, 8, 11, 14].includes(s)) tone(t, CH[chord][0] / 2, CH[chord][0] / 2, .22, 'triangle', .5, 0);
  if (s % 4 === 0) tone(t, 120, 40, .15, 'sine', .7, 0);
  if (s % 2 === 1) nz(t, .03, 'highpass', 7000, .5, .12, 0);
  if (s === 4 || s === 12) nz(t, .12, 'bandpass', 1800, .8, .16, .1);
  DEST = bus.sfx;
}

/* ---------- 3D (Three.js) ---------- */
let THREE, GLTFLoader, RoomEnv, S = null, V = null, p3d = null; const cache = {};
const ensure3D = () => p3d || (p3d = (async () => {
  THREE = await import('three'); ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
  ({ RoomEnvironment: RoomEnv } = await import('three/addons/environments/RoomEnvironment.js'));
})());
async function model(u) { return cache[u] || (cache[u] = await new GLTFLoader().loadAsync(u)); }
/* gun files: models/ mein apna .glb daalo aur yahan f badlo (muzzle +X par ho). Dono CC0 (Quaternius) */
const GUN = {
  pulse: { proc: 'pistol', len: .25, s: 1.4, pos: [.0, -.085, -.36] },
  ak47: { proc: 'ak', len: .9, s: .72, pos: [.05, -.075, -.46] },
  arc: { f: 'models/AR_1.gltf', len: .68, pos: [.06, -.13, -.55] },
  rail: { f: 'models/AR_1.gltf', len: .85, pos: [.06, -.14, -.6], tint: '#7a6aa8' }
};
async function gunObj(id, hand = true) {
  const d = GUN[id]; if (d.proc) return d.proc === 'ak' ? makeAK(hand) : makePistol(hand);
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
function makeAK(hand) {
  const T = THREE, g = new T.Group(), B = (w, h, d) => new T.BoxGeometry(w, h, d), Cy = (r, l) => new T.CylinderGeometry(r, r, l, 10).rotateX(Math.PI / 2);
  const M = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const steel = new T.MeshStandardMaterial({ color: 0x4a5058, metalness: .9, roughness: .36 }), dark = new T.MeshStandardMaterial({ color: 0x24272b, metalness: .8, roughness: .45 });
  const wood = new T.MeshStandardMaterial({ color: 0x8a4a22, roughness: .55, metalness: .05 }), woodD = new T.MeshStandardMaterial({ color: 0x66341a, roughness: .6 });
  M(B(.04, .052, .27), steel, 0, 0, 0); M(B(.036, .012, .26), dark, 0, .032, .005);
  M(B(.047, .04, .17), wood, 0, -.008, -.22); M(B(.04, .02, .15), woodD, 0, .03, -.22); M(Cy(.008, .2), steel, 0, .047, -.2);
  M(Cy(.0085, .22), steel, 0, 0, -.42); M(B(.03, .04, .03), steel, 0, .02, -.34); M(B(.006, .03, .006), dark, 0, .035, -.5); M(Cy(.011, .04), steel, 0, 0, -.52);
  M(B(.012, .022, .014), dark, 0, .043, .09); M(B(.032, .09, .04), woodD, 0, -.07, .09).rotation.x = .3;
  for (let i = 0; i < 5; i++) M(B(.034, .055, .052), dark, 0, -.065 - i * .047, -.04 - i * i * .0045).rotation.x = .1 * i;
  M(B(.034, .055, .12), wood, 0, -.03, .22);
  const fl = new T.Mesh(new T.SphereGeometry(.035, 8, 8), new T.MeshBasicMaterial({ color: 0xffd27a })); fl.position.set(0, 0, -.57); fl.visible = false; g.add(fl); g.userData.flash = fl;
  if (hand) {
    const gl = new T.MeshStandardMaterial({ color: 0x2a2d32, roughness: .85, metalness: .05 }), up = new T.Vector3(0, 1, 0);
    const A = (geo, x, y, z, sc, rot) => { const m = new T.Mesh(geo, gl); m.position.set(x, y, z); if (sc) m.scale.set(...sc); if (rot) m.rotation.set(...rot); g.add(m); return m; };
    const limb = (x, y, z, dx, dy, dz, len, r) => { const d = new T.Vector3(dx, dy, dz).normalize(), m = new T.Mesh(new T.CylinderGeometry(r, r * 1.2, len, 12), gl); m.position.set(x, y, z).addScaledVector(d, len / 2); m.quaternion.setFromUnitVectors(up, d); g.add(m); };
    A(new T.SphereGeometry(.05, 14, 10), .012, -.075, .125, [1, .6, 1.2]); for (const x of [-.008, .006, .02, .034]) A(new T.SphereGeometry(.013, 8, 6), x, -.04, .11);
    A(new T.CapsuleGeometry(.0105, .05, 4, 8), .042, -.09, .07, null, [Math.PI / 2, 0, 0]); limb(.012, -.08, .15, .12, -.85, .5, .22, .024);
    A(new T.SphereGeometry(.045, 14, 10), -.03, -.055, -.22, [1, .6, 1.3]); for (const x of [-.05, -.04, -.03, -.02]) A(new T.SphereGeometry(.012, 8, 6), x, -.03, -.27);
    A(new T.CapsuleGeometry(.011, .08, 4, 8), .005, -.045, -.2, null, [Math.PI / 2, 0, 0]); limb(-.03, -.07, -.18, -.2, -.85, .45, .22, .024);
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
  const g = await gunObj(w.id, false); g.scale.setScalar(.72 / GUN[w.id].len); g.rotation.y = GUN[w.id].proc ? (GUN[w.id].proc === 'ak' ? 2.4 : 2.6) : 2.2;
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

const openGame = t => { $('#lobby').hidden = true; $g.hidden = false; $('#brief').hidden = false; $('#over').hidden = $('#pausem').hidden = $('#mres').hidden = $('#hud').hidden = true; $('#brief-err').textContent = ''; $('#brief-pvp').hidden = !(net && net.inMatch); $('#brief-t').textContent = t || 'Shuru karne se pehle'; };
$('#m-solo').onclick = () => { netClose(); openGame(); };
const leave = () => { if (G) G.leaving = true; stopGame(); netClose(); enterLobby(user); };
$('#brief-back').onclick = $('#over-back').onclick = $('#end').onclick = $('#mres-back').onclick = leave;
$('#pause').onclick = () => { G.paused = true; $('#pausem').hidden = false; };
$('#resume').onclick = () => { G.paused = false; G.last = 0; $('#pausem').hidden = true; };

$('#begin').onclick = async () => {
  const err = $('#brief-err'); err.textContent = ''; audioInit();
  let xr = false; try { xr = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')); } catch {}
  try { await ensure3D(); await Promise.all(Object.values(GUN).filter(d => d.f).map(d => model(d.f))); initScene(); }
  catch { err.textContent = 'Game files load nahi hue. Internet check karo aur models folder upload hua ya nahi dekho.'; return; }
  if (net && net.inMatch) { xr = false; err.textContent = 'Insaan pehchanne wala model load ho raha hai (pehli baar 10-20 second lag sakte hain)...'; try { await Promise.race([initDetector(), new Promise((_, r) => setTimeout(r, 40000))]); } catch { DET.failed = true; } err.textContent = ''; addEventListener('deviceorientationabsolute', onAbs, true); }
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
function watchGeo() { if (navigator.geolocation) geoId = navigator.geolocation.watchPosition(p => { GEO.lat = p.coords.latitude; GEO.lon = p.coords.longitude; if (G) G.fastGeo = (p.coords.speed || 0) > 2.5; }, () => {}, { enableHighAccuracy: true }); }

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
  S = { crates: [], r, sc, ca, gs, gc, ray: new THREE.Raycaster(), gun: null, bursts: [], bolts: [], eu: new THREE.Euler(), q0: new THREE.Quaternion(), zee: new THREE.Vector3(0, 0, 1),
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
const DT = {
  scout: { hp: 100, sc: 1.25, spd: 1, cd: [2.8, 4.5], wind: .8, dmg: 10, bs: 1, pts: 100, col: 0x6c7f95, eye: 0x35e6ff },
  swift: { hp: 50, sc: .85, spd: 2.2, cd: [1.6, 2.6], wind: .5, dmg: 6, bs: 1.35, pts: 150, col: 0x7a5a8c, eye: 0xc66bff },
  heavy: { hp: 260, sc: 1.8, spd: .6, cd: [3.5, 5], wind: 1.1, dmg: 22, bs: .75, pts: 250, col: 0x56616b, eye: 0xffb02e }
};
const waveQueue = w => ['scout', ...(w >= 2 ? ['swift'] : []), ...(w >= 3 ? ['heavy'] : []), ...(w >= 4 ? ['swift'] : []), ...(w >= 5 ? ['heavy'] : [])];
function makeDrone(t) {
  const T = THREE, g = new T.Group(), M = (geo, mat) => new T.Mesh(geo, mat), shell = D.shell.clone(), eyeMat = new T.MeshBasicMaterial({ color: t.eye }); shell.color.setHex(t.col);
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
function addDrone(type) {
  const t = DT[type];
  const P = S.ca.position; S.ca.getWorldDirection(S.fw);
  const o = makeDrone(t); Object.assign(o, { type, t, sc: t.sc, maxhp: t.hp, hp: t.hp, th: Math.atan2(S.fw.z, S.fw.x) + rnd(-1.4, 1.4), rad: rnd(6, 9), h: rnd(-.2, 1.1), ph: rnd(0, 6), cd: rnd(2.5, 4) / t.spd, wind: 0, hurt: 0, shield: 0, spawn: 1.4, retarget: rnd(3, 5) });
  o.thT = o.th; o.hT = o.h; o.R = o.rad; o.g.position.set(P.x + Math.cos(o.th) * o.rad, P.y + o.h, P.z + Math.sin(o.th) * o.rad); o.dome.position.copy(o.g.position);
  o.bar = document.createElement('div'); o.bar.className = 'dhp'; o.bar.hidden = true; o.bar.innerHTML = '<i></i><b></b>'; o.fill = o.bar.firstChild; o.num = o.bar.lastChild; $('#hud').appendChild(o.bar);
  S.sc.add(o.g, o.dome); G.drones.push(o); sfx.spawn();
}
function burst(pos) {
  const b = S.bursts.find(b => b.life <= 0) || S.bursts[0], a = b.pts.geometry.attributes.position.array;
  for (let i = 0; i < 36; i++) { a[i * 3] = pos.x; a[i * 3 + 1] = pos.y; a[i * 3 + 2] = pos.z; b.vel[i].set(rnd(-1, 1), rnd(-.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 6)); }
  b.life = .7; b.pts.visible = b.fl.visible = true; b.fl.position.copy(pos);
}
function fireBolt(d) {
  const m = new THREE.Mesh(D.bolt, D.boltM); d.mz.getWorldPosition(m.position);
  const t = S.tv.set(rnd(-1, 1), rnd(-.8, .8), rnd(-1, 1)).multiplyScalar(.9).add(S.ca.position);
  m.userData.dmg = d.t.dmg; if (d.type === 'heavy') m.scale.setScalar(2); m.userData.v = t.clone().sub(m.position).normalize().multiplyScalar(15 * d.t.bs); m.userData.o = m.position.clone(); m.lookAt(t); S.sc.add(m); S.bolts.push(m); sfx.zap();
}
async function startRound(xr) {
  const w = wp(); if (G) clearWorld(); O.got = O.got && !xr;
  G = { xr: !!xr, pvp: !!(net && net.inMatch), reserve: w.mag * 2, crateT: 6, medT: 14, hp: 500, queue: ['scout'], shots: 0, hits: 0, crits: 0, nextWave: 2.5, score: 0, kills: 0, wave: 1, ammo: w.mag, reload: 0, drones: [], last: 0, shot: 0, spawn: 0, rec: 0, flash: 0, lastDmg: -1e9, hudT: 0, t: 0, fast: false, fastGeo: false, over: false, paused: false, ads: false, ready: false, px: null };
  if (S.gun && S.gun.parent) S.gun.parent.remove(S.gun); S.gun = await gunObj(w.id); (G.xr ? S.ca : S.gc).add(S.gun); G.ready = true;
  $('#aim').classList.remove('on'); $('#xh').classList.remove('ads'); $('#hint').textContent = ''; buzzStart(); if (bg) bg.mode = 'game'; S.r.setAnimationLoop(frame);
  if (G.pvp) { G.queue = []; detectLoop(); if (DET.failed) toast('Insaan detection nahi chala: hits count nahi honge'); }
  if (net && net.inMatch) { G.hold = true; netSend({ t: 'ready' }); tryCountdown(); }
}
function clearWorld() { for (const c of S.crates) S.sc.remove(c.g); S.crates.length = 0; for (const d of G.drones) { S.sc.remove(d.g, d.dome); d.bar.remove(); } for (const b of S.bolts) S.sc.remove(b); S.bolts.length = 0; G.drones.length = 0; }
function stopGame() {
  if (S) { S.r.setAnimationLoop(null); if (G) clearWorld(); const ses = S.r.xr.getSession && S.r.xr.getSession(); if (ses) ses.end().catch(() => {}); S.r.xr.enabled = false; }
  G = null; buzzStop(); if (bg) bg.mode = 'lobby'; $g.classList.remove('xr');
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null;
  if (geoId != null) navigator.geolocation.clearWatch(geoId); geoId = null;
  removeEventListener('deviceorientation', onOri, true); removeEventListener('deviceorientationabsolute', onAbs, true); clearInterval(DET.timer); O.got = false;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
const lvlOf = xp => 1 + Math.floor(Math.sqrt(xp / 150));
function endRound() {
  G.over = true; held = false; const earned = Math.floor(G.score / 4), xp = G.score + G.kills * 10, l0 = lvlOf(prof.xp || 0);
  prof.xp = (prof.xp || 0) + xp; const l1 = lvlOf(prof.xp), bonus = (l1 - l0) * 100; prof.coins += earned + bonus; prof.best = Math.max(prof.best, G.score); saveProf();
  const cur = 150 * (l1 - 1) ** 2, nxt = 150 * l1 ** 2, pct = Math.round((prof.xp - cur) / (nxt - cur) * 100), acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0;
  $('#over-t').textContent = l1 > l0 ? 'Level up! Level ' + l1 : 'Run khatam';
  $('#over-s').innerHTML = `<div class="stats"><span>Wave</span><b>${G.wave}</b><span>Drones gire</span><b>${G.kills}</b><span>Accuracy</span><b>${acc}%</b><span>Critical hits</span><b>${G.crits}</b>
    <span>Score</span><b>${G.score}</b><span>Coins</span><b>+${earned}${bonus ? ' (+' + bonus + ' bonus)' : ''}</b><span>XP</span><b>+${xp}</b></div>
    <div class="xpbar"><i style="width:${pct}%"></i></div><small class="dim">Level ${l1}: ${pct}% agle level tak. Best score ${prof.best}</small>`;
  $('#over').hidden = false;
}
function fire() {
  if (!G || !G.ready || G.over || G.paused || G.fast || G.hold || G.dead) return;
  const w = wp(), now = performance.now();
  if (G.reload || now - G.shot < w.rate) return;
  if (G.ammo <= 0) return reload();
  G.shot = now; G.ammo--; G.shots++; G.flash = 3; G.rec = G.ads ? .5 : 1; sfx.shot(w.id); if (G.pvp) pvpShot(w);
  S.ca.getWorldDirection(S.fw); S.ray.set(S.ca.position, S.fw);
  const hit = S.ray.intersectObjects(G.drones.map(d => d.prox), false)[0];
  if (hit) {
    const d = G.drones.find(d => d.prox === hit.object), crit = hit.point.distanceTo(d.g.position) < .32 * d.sc / 1.25; G.hits++; if (crit) G.crits++;
    d.hp -= w.dmg * (crit ? 2 : 1); d.hurt = .15; d.shield = .3; sfx.hit(crit); pop($('#hitm'), 'on'); $('#hitm').classList.toggle('crit', crit);
    if (d.hp <= 0) { S.sc.remove(d.g, d.dome); d.bar.remove(); G.drones.splice(G.drones.indexOf(d), 1); burst(d.g.position); sfx.boom(); G.kills++; G.score += Math.round(d.t.pts * (crit ? 1.5 : 1)); if (M && M.live && G.kills % 3 === 0) sabotage(); }
  }
  if (G.ammo <= 0) reload();
}
function reload() { if (G && !G.reload && G.ammo < wp().mag) { if (G.pvp && G.reserve <= 0) { toast('Ammo khatam! Ammo box dhundho'); return; } G.reload = wp().rt; sfx.reload(wp()); } }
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
  if (G.reload) { G.reload -= s * 1000; if (G.reload <= 0) { G.reload = 0; if (G.pvp) { const take = Math.min(w.mag - G.ammo, G.reserve); G.ammo += take; G.reserve -= take; } else G.ammo = w.mag; } }
  G.spawn -= s; if (!G.hold && G.queue.length && G.drones.length < 3 && G.spawn <= 0) { addDrone(G.queue.shift()); G.spawn = 2.5; }
  if (!G.pvp && !G.hold && !G.queue.length && !G.drones.length && !G.over) { G.nextWave -= s; if (G.nextWave <= 0) { G.wave++; G.queue = waveQueue(G.wave); G.nextWave = 2.5; pop($('#wave'), 'flash'); sfx.wave(); } }
  let dmin = 99;
  for (const d of G.drones) {
    const pos = d.g.position, tv = S.tv, ks = 1 - Math.exp(-.9 * s * d.t.spd);
    if (d.spawn > 0) { d.spawn -= s; const k = 1 - Math.max(0, d.spawn) / 1.4; d.g.scale.setScalar(.07 + (d.sc - .07) * k * k * (3 - 2 * k)); d.dome.visible = true; d.dome.material.opacity = .55 + .3 * Math.sin(G.t * .02); d.dome.rotation.y += s * .8; if (d.spawn <= 0) d.dome.visible = false; }
    else if (d.shield > 0) { d.shield -= s; d.dome.visible = d.shield > 0; d.dome.material.opacity = .4 + .5 * Math.random(); }
    d.retarget -= s; if (d.retarget <= 0) { d.retarget = rnd(3.5, 6) / d.t.spd; d.thT = d.th + rnd(-1.3, 1.3); d.hT = rnd(-.3, 1.3); d.R = rnd(5, 8); }
    d.th += (d.thT - d.th) * ks; d.h += (d.hT - d.h) * ks; d.rad += (d.R - d.rad) * ks;
    tv.set(P.x + Math.cos(d.th) * d.rad, P.y + d.h + Math.sin(G.t * .0016 + d.ph) * .15, P.z + Math.sin(d.th) * d.rad);
    d.prev = d.prev || pos.clone(); d.prev.copy(pos); pos.lerp(tv, 1 - Math.exp(-3 * s * d.t.spd)); const sp = pos.distanceTo(d.prev) / s;
    d.dome.position.copy(pos); d.g.lookAt(P); d.g.rotateX(Math.min(.3, .05 + sp * .04)); d.prox.scale.setScalar(G.ads ? 1.3 : 1);
    for (const r of d.rotors) r.rotation.y += 60 * s;
    if (d.hurt > 0) { d.hurt -= s; d.shell.emissive.setHex(d.hurt > 0 ? 0x992211 : 0); }
    dmin = Math.min(dmin, pos.distanceTo(P));
    d.eyeMat.color.setHex(d.wind > 0 ? 0xff2a1a : d.t.eye);
    if (d.spawn <= 0 && !G.fast && !G.dead) {
      if (d.wind > 0) { d.wind -= s; if (d.wind <= 0) { fireBolt(d); d.cd = rnd(d.t.cd[0], d.t.cd[1]); } }
      else { d.cd -= s; if (d.cd <= 0) { d.wind = d.t.wind; sfx.charge(); } }
    }
  }
  for (let i = S.bolts.length - 1; i >= 0; i--) {
    const m = S.bolts[i]; m.position.addScaledVector(m.userData.v, s); const dist = m.position.distanceTo(P);
    if (dist < .6) {
      G.hp -= m.userData.dmg; G.lastDmg = G.t; sfx.hurt(); if (navigator.vibrate) navigator.vibrate(60);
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
  if (!G.pvp && G.hp < 500 && G.t - G.lastDmg > 8000) G.hp = Math.min(500, G.hp + s * 8);
  const gun = S.gun, d0 = GUN[w.id], k = Math.min(1, 1 / ((G.xr ? S.ca : S.gc).projectionMatrix.elements[5] * .4663)), ads = G.ads ? 1 : 0, dip = G.reload ? Math.sin(Math.min(1, (w.rt - G.reload) / w.rt) * Math.PI) : 0;
  gun.scale.setScalar(k * (d0.s || 1)); gun.position.set(d0.pos[0] * (1 - ads * .85) * k, (d0.pos[1] + ads * .05 - dip * .14) * k, d0.pos[2] * k + G.rec * .045);
  gun.rotation.set(G.rec * .1 - dip * .7, .03, dip * .3); gun.userData.flash.visible = G.flash > 0;
  W = innerWidth; H = innerHeight; S.ca.updateMatrixWorld();
  for (const d of G.drones) {
    const bp = S.tv.copy(d.g.position); bp.y += .5; const dist = d.g.position.distanceTo(P); bp.project(S.ca);
    const on = d.spawn <= 0 && bp.z < 1 && Math.abs(bp.x) < 1.05 && Math.abs(bp.y) < 1.05; d.bar.hidden = !on;
    if (on) {
      const k = Math.max(.6, Math.min(1.5, 7 / dist)), pc = Math.max(0, d.hp) / d.maxhp;
      d.bar.style.transform = `translate(${(bp.x * .5 + .5) * W}px,${(-bp.y * .5 + .5) * H}px) translate(-50%,-100%) scale(${k})`;
      d.fill.style.width = pc * 100 + '%'; d.fill.style.background = pc > .6 ? '#3ddc84' : pc > .3 ? '#ffc928' : '#ff4d3a'; d.num.textContent = Math.ceil(d.hp);
    }
  }
  let near = null, nd = 1e9;
  for (const d of G.drones) { const q = d.g.position.distanceTo(P); if (q < nd) { nd = q; near = d; } }
  const eg = $('#edge');
  if (near) {
    const p = S.tv.copy(near.g.position).project(S.ca); let x = p.x, y = p.y; if (p.z > 1) { x = -x; y = -y; }
    if (p.z < 1 && Math.abs(x) < .92 && Math.abs(y) < .88) eg.hidden = true;
    else { const m = Math.max(Math.abs(x), Math.abs(y), .001); x = x / m * .9; y = y / m * .84; eg.hidden = false; eg.style.transform = `translate(${(x * .5 + .5) * W}px,${(-y * .5 + .5) * H}px) rotate(${Math.atan2(x, y) / R}deg)`; }
  } else eg.hidden = true;
  const e2 = $('#edge2'), cr = nearCrate();
  if (cr) { const p = S.tv.copy(cr.g.position).project(S.ca); let x = p.x, y = p.y; if (p.z > 1) { x = -x; y = -y; } e2.style.borderBottomColor = cr.type === 'health' ? '#ff5a6a' : '#35ff9a';
    if (p.z < 1 && Math.abs(x) < .92 && Math.abs(y) < .88) e2.hidden = true; else { const m = Math.max(Math.abs(x), Math.abs(y), .001); x = x / m * .9; y = y / m * .84; e2.hidden = false; e2.style.transform = `translate(${(x * .5 + .5) * W}px,${(-y * .5 + .5) * H}px) rotate(${Math.atan2(x, y) / R}deg)`; } } else e2.hidden = true;
  if (G.pvp) {
    G.crateT -= s; G.medT -= s;
    if (G.crateT <= 0 && !G.hold && S.crates.length < 3 && G.reserve < w.mag * 4) { addCrate('ammo'); G.crateT = rnd(16, 22); toast('Ammo box aaya!'); sfx.wave(); } else if (G.crateT <= 0) G.crateT = 5;
    if (G.medT <= 0 && !G.hold && S.crates.length < 3 && G.hp < 450) { addCrate('health'); G.medT = rnd(24, 32); toast('Health box aaya!'); sfx.wave(); } else if (G.medT <= 0) G.medT = 6;
    for (let i = S.crates.length - 1; i >= 0; i--) {
      const c = S.crates[i]; c.g.rotation.y += s; c.g.position.y = c.y0 + Math.sin(G.t * .003) * .08; S.tv.copy(c.g.position).sub(P).normalize();
      if (S.tv.dot(S.fw) > Math.cos(9 * R)) c.hold += s; else c.hold = Math.max(0, c.hold - s * 2);
      if (c.hold >= .6) {
        if (c.type === 'health') { G.hp = Math.min(500, G.hp + 150); toast('+150 HP'); } else { G.reserve = Math.min(w.mag * 4, G.reserve + w.mag * 2); toast('+' + w.mag * 2 + ' ammo!'); }
        burst(c.g.position); sfx.wave(); S.sc.remove(c.g); S.crates.splice(i, 1);
      } else if (G.t - c.born > 40000) { S.sc.remove(c.g); S.crates.splice(i, 1); }
    }
  }
  if (G.dead) { G.down -= s; if (G.down <= 0) { G.dead = false; G.hp = 500; G.lastDmg = G.t; $('#cd').textContent = ''; if (G.pvp) { G.ammo = w.mag; G.reserve = w.mag * 2; } } else $('#cd').textContent = 'Gir gaye! ' + Math.ceil(G.down) + 's'; }
  else if (G.hp <= 0) { if (!M) endRound(); else if (M.live) { G.dead = true; G.down = 4; if (G.pvp) netSend({ t: 'dead' }); else G.score = Math.max(0, G.score - 50); for (const m of S.bolts) S.sc.remove(m); S.bolts.length = 0; } }
  if (G.t - G.hudT > 100) { G.hudT = G.t; hud(); }
}
function hud() {
  if (G.pvp) {
    const now = Date.now(), ar = net && net.aimers || {}; for (const k in ar) if (now - ar[k] > 1600) delete ar[k];
    const danger = M && M.live && !G.dead && Object.keys(ar).length > 0; if (danger && $('#danger').hidden && AC) tone(AC.currentTime, 900, 900, .12, 'square', .08, 0); $('#danger').hidden = !danger;
    $('#keep').hidden = !(M && M.live && !G.dead && performance.now() - DET.lastSeen > (window.FO_KEEP_MS || 8000));
  }
  if (M && M.live) {
    const rem = Math.max(0, Math.ceil((M.endAt - Date.now()) / 1000)); $('#tmr').textContent = Math.floor(rem / 60) + ':' + String(rem % 60).padStart(2, '0');
    if (G.t - M.lastStat > 1000) { M.lastStat = G.t; netSend({ t: 'stat', score: G.score, kills: G.kills, hp: G.hp, lat: GEO.lat, lon: GEO.lon }); }
    if (rem === 0 && !M.timeUp) { M.timeUp = true; G.hold = true; $('#cd').textContent = 'Time up!'; }
  }
  $('#hpnum').textContent = Math.max(0, Math.round(G.hp)); $('#hpfill').style.height = Math.max(0, G.hp) / 5 + '%';
  const mine = G.pvp && net && net.sb && net.sb.p.find(p => p[0] === net.id); const fm = G.pvp && net && net.room && FMT[net.room.fmt], tot = !mine ? 0 : fm.teams ? net.sb.p.filter(p => p[2] === mine[2]).reduce((a, p) => a + p[4], 0) : mine[4]; $('#wave').textContent = G.pvp ? 'Kills ' + tot + ' / ' + (net && net.room ? net.room.target : '-') : 'Wave ' + G.wave + '   Score ' + G.score;
  const low = G.ammo <= Math.ceil(wp().mag * .2); $('#ammo').classList.toggle('low', low); $('#rel').hidden = !(low && !G.reload);
  $('#ammon').textContent = G.reload ? '...' : G.pvp ? G.ammo + ' / ' + G.reserve : G.ammo + '/' + wp().mag; $('#ammofill').style.height = (G.ammo / wp().mag * 100) + '%';
  let hint = '', best = 1e9;
  if (G.pvp) hint = crateHint();
  else if (!G.drones.length) hint = 'Drones aa rahe hain...';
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



/* ---------- PvP: camera mein insaan pehchano (MediaPipe) + ammo box ---------- */
const GEO = { lat: null, lon: null }; let COMPASS = null;
function onAbs(e) {
  if (e.alpha == null) return; const a = e.alpha * R, b = e.beta * R, g = e.gamma * R, x = -Math.sin(g), y = Math.cos(g) * Math.sin(b);
  COMPASS = (Math.atan2(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)) / R + 360) % 360;
}
const DET = { lastSeen: performance.now(), aimTo: null, aimT: 0, ready: false, failed: false, persons: [], t: 0, vw: 1, vh: 1, d: null, loading: null, timer: 0 };
async function initDetector() {
  if (DET.ready || window.FO_FAKE_DETECT) { DET.ready = true; return; }
  if (!DET.loading) DET.loading = (async () => {
    const V = await import('@mediapipe/tasks-vision'), fs = await V.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    const mk = delegate => V.ObjectDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite', delegate }, scoreThreshold: .4, categoryAllowlist: ['person'], runningMode: 'VIDEO' });
    try { DET.d = await mk('GPU'); } catch { DET.d = await mk('CPU'); }
    DET.ready = true;
  })();
  try { await DET.loading; } catch (e) { DET.loading = null; DET.failed = true; throw e; }
}
function detectLoop() {
  clearInterval(DET.timer);
  DET.timer = setInterval(() => {
    if (!G || !G.pvp || G.over || !cam.videoWidth) return; let list = []; const vw = cam.videoWidth, vh = cam.videoHeight;
    try {
      if (window.FO_FAKE_DETECT) list = window.FO_FAKE_DETECT(vw, vh);
      else if (DET.d) list = DET.d.detectForVideo(cam, performance.now()).detections.map(d => ({ x: d.boundingBox.originX, y: d.boundingBox.originY, w: d.boundingBox.width, h: d.boundingBox.height }));
    } catch {}
    DET.persons = list; DET.t = performance.now(); DET.vw = vw; DET.vh = vh; if (list.length) DET.lastSeen = DET.t; updateLock(); aimSignal();
  }, 130);
}
function crossPerson() {
  if (performance.now() - DET.t > 600) return null; const cx = DET.vw / 2, cy = DET.vh / 2;
  return DET.persons.find(p => cx >= p.x - p.w * .12 && cx <= p.x + p.w * 1.12 && cy >= p.y - p.h * .08 && cy <= p.y + p.h * 1.08) || null;
}
const bearing = (a, o, b, p) => { const f1 = a * R, f2 = b * R, dl = (p - o) * R; return (Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) / R + 360) % 360; };
const gdist = (a, o, b, p) => { const dy = (b - a) * 111320, dx = (p - o) * 111320 * Math.cos(a * R); return Math.hypot(dx, dy); };
/* kisko goli lagi: 1v1 mein seedha dushman. Teams mein GPS + compass se andaza (door ke dushman ke liye), warna baari-baari */
function resolveTarget() {
  if (!net || !net.sb || !net.room) return null; const f = FMT[net.room.fmt], list = net.sb.p, me = list.find(p => p[0] === net.id);
  const foes = list.filter(p => p[0] !== net.id && (!f.teams || !me || p[2] !== me[2]) && (p[5] == null || p[5] > 0)); if (!foes.length) return null;
  let pick = foes[Math.floor(performance.now() / 3000) % foes.length];
  if (foes.length > 1 && COMPASS != null && GEO.lat != null && foes.every(x => x[6] != null && gdist(GEO.lat, GEO.lon, x[6], x[7]) > 10)) {
    let best = 1e9; for (const x of foes) { const d = Math.abs(norm(bearing(GEO.lat, GEO.lon, x[6], x[7]) - COMPASS)); if (d < best) { best = d; pick = x; } }
  }
  return { id: pick[0], name: pick[1], hp: pick[5] == null ? 500 : pick[5], row: pick };
}
function updateLock() {
  const el = $('#lock'), p = crossPerson(); if (!p || !G || !G.pvp || G.dead) { el.hidden = true; return; }
  const k = Math.max(innerWidth / DET.vw, innerHeight / DET.vh), ox = (innerWidth - DET.vw * k) / 2, oy = (innerHeight - DET.vh * k) / 2, t = resolveTarget();
  el.hidden = false; el.style.transform = `translate(${ox + p.x * k}px,${oy + p.y * k}px)`; el.style.width = p.w * k + 'px'; el.style.height = p.h * k + 'px';
  el.firstChild.textContent = t ? t.name + '  ' + Math.max(0, Math.round(t.hp)) : 'Dushman?'; el.lastChild.firstChild.style.width = t ? Math.max(0, t.hp) / 5 + '%' : '0';
}
/* dushman ko batao ki tum use nishane par le rahe ho (uske phone par DANGER dikhta hai) */
function aimSignal() {
  const live = G && G.pvp && M && M.live && !G.dead && !G.over, p = live && crossPerson(), t = p && resolveTarget(), to = t ? t.id : null, now = performance.now();
  if (to !== DET.aimTo) { if (DET.aimTo) netSend({ t: 'aim', to: DET.aimTo, on: false }); DET.aimTo = to; DET.aimT = 0; }
  if (to && now - DET.aimT > 700) { DET.aimT = now; netSend({ t: 'aim', to, on: true }); }
}
function dmgNum(n, crit) {
  const r = $('#lock').getBoundingClientRect(), e = document.createElement('div'); e.className = 'dn' + (crit ? ' crit' : ''); e.textContent = n;
  e.style.left = r.left + r.width / 2 + 'px'; e.style.top = Math.max(60, r.top + r.height * .25) + 'px'; $('#hud').appendChild(e); setTimeout(() => e.remove(), 950);
}
const PVP_DMG = { pulse: 40, ak47: 18, arc: 14, rail: 150 }; /* 500 HP: pistol ~13 hit, AK ~28 hit, sniper 4 hit */
function pvpShot(w) {
  if (!DET.ready && !window.FO_FAKE_DETECT) { toast('Detection abhi load ho raha hai...'); return; }
  const p = crossPerson(); if (!p) return; const t = resolveTarget(); if (!t) return;
  const head = DET.vh / 2 < p.y + p.h * .22, dmg = Math.round((PVP_DMG[w.id] || w.dmg) * (head ? 1.5 : 1));
  netSend({ t: 'hit', to: t.id, dmg, head }); dmgNum(dmg, head); G.hits++; if (head) G.crits++; sfx.hit(head); pop($('#hitm'), 'on'); $('#hitm').classList.toggle('crit', head); t.row[5] = t.hp - dmg;
}
function addCrate(type) {
  const T = THREE, g = new T.Group(), P = S.ca.position, hp = type === 'health', mat = (c, e) => new T.MeshStandardMaterial({ color: c, metalness: .4, roughness: .5, emissive: e || 0 });
  S.ca.getWorldDirection(S.fw); const a = Math.atan2(S.fw.z, S.fw.x) + rnd(-2.6, 2.6), d = rnd(4, 8);
  g.add(new T.Mesh(new T.BoxGeometry(.42, .28, .28), hp ? mat(0xf2f2f2) : mat(0x2f4a2f)));
  if (hp) { const a1 = new T.Mesh(new T.BoxGeometry(.24, .07, .29), mat(0xe02a2a, 0x661010)), a2 = new T.Mesh(new T.BoxGeometry(.07, .24, .29), mat(0xe02a2a, 0x661010)); g.add(a1, a2); }
  else { const st = new T.Mesh(new T.BoxGeometry(.43, .06, .29), mat(0xffc928, 0x7a5a00)); st.position.y = .03; g.add(st); for (let i = -1; i <= 1; i++) { const b = new T.Mesh(new T.CylinderGeometry(.025, .025, .12, 8), mat(0xc9a227)); b.position.set(i * .09, .2, 0); g.add(b); } }
  const beam = new T.Mesh(new T.CylinderGeometry(.18, .18, 3, 12, 1, true), new T.MeshBasicMaterial({ color: hp ? 0xff5a6a : 0x35ff9a, transparent: true, opacity: .24, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); beam.position.y = 1.6; g.add(beam);
  g.position.set(P.x + Math.cos(a) * d, P.y - .5, P.z + Math.sin(a) * d); S.sc.add(g); S.crates.push({ g, type: hp ? 'health' : 'ammo', hold: 0, born: G.t, y0: g.position.y });
}
function nearCrate() { const P = S.ca.position; let b = null, bd = 1e9; for (const c of S.crates) { const d = c.g.position.distanceTo(P); if (d < bd) { bd = d; b = c; } } return b; }
function crateHint() {
  const c = nearCrate(); if (!c) return ''; const nm = c.type === 'health' ? 'Health box' : 'Ammo box', p = S.tv.copy(c.g.position).project(S.ca); if (p.z < 1 && Math.abs(p.x) < .95 && Math.abs(p.y) < .95) return nm + ' par crosshair rakho';
  const P = S.ca.position, rel = norm(Math.atan2(c.g.position.x - P.x, -(c.g.position.z - P.z)) / R - Math.atan2(S.fw.x, -S.fw.z) / R);
  return nm + (Math.abs(rel) > 130 ? ': peeche' : rel < 0 ? ': ‹ Left' : ': Right ›');
}

/* ---------- multiplayer: PeerJS (P2P). Room banane wala = host. Match = sabka score race, sabotage se rival par drone bhejo ---------- */
const FMT = { ffa: { max: 8, teams: 0, kills: 10 }, '1v1': { max: 2, teams: 2, kills: 5 }, '2v2': { max: 4, teams: 2, kills: 10 }, '4v4': { max: 8, teams: 2, kills: 20 } };
const TEAM = [null, { n: 'Neeli', c: '#4a9bff' }, { n: 'Laal', c: '#ff5a4d' }];
let net = null, M = null; const urlRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), clampN = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
const mpErr = m => { $('#mp-err').textContent = m || ''; };
const randCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
async function openPeer(id) {
  const m = await import('peerjs'), P = m.Peer || m.default, peer = new P(id, { debug: 0, ...(window.FO_PEER || {}) });
  return new Promise((res, rej) => { const t = setTimeout(() => rej({ type: 'timeout' }), 12000); peer.on('open', () => { clearTimeout(t); res(peer); }); peer.on('error', e => { clearTimeout(t); rej(e); }); });
}
function netClose() {
  if (!net) { M = null; return; }
  clearInterval(net.sbTimer); clearTimeout(net.readyTimer); clearTimeout(net.endTimer); clearInterval(net.cdTimer);
  try { net.peer.destroy(); } catch {} net = null; M = null; if ($('#tmr')) { $('#tmr').textContent = ''; $('#sb').innerHTML = ''; $('#cd').textContent = ''; }
}
function mpOpen(f) { $('#mp-fmt').value = f; $('#mp-title').textContent = f === 'ffa' ? 'Free for all' : f === '2v2' ? 'Teams' : 'Custom match'; mpErr(''); tab('mp'); }
$('#m-ffa').onclick = () => mpOpen('ffa'); $('#m-team').onclick = () => mpOpen('2v2'); $('#m-custom').onclick = () => mpOpen('1v1');
$('#mp-create').onclick = createRoom; $('#mp-join').onclick = joinRoom; $('#mp-code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); };
$('#room-leave').onclick = () => { netClose(); tab('mp'); };
$('#room-share').onclick = async () => {
  const url = location.origin + location.pathname + '?room=' + net.code, txt = 'Field Ops match: room code ' + net.code;
  try { if (navigator.share) await navigator.share({ title: 'Field Ops', text: txt, url }); else { await navigator.clipboard.writeText(txt + ' ' + url); $('#room-msg').textContent = 'Link copy ho gaya.'; } } catch {}
};
$('#room-start').onclick = () => hostStart();
$('#mres-again').onclick = () => netSend({ t: 'rematch' });

async function createRoom() {
  mpErr(''); const fmt = $('#mp-fmt').value, dur = +$('#mp-dur').value; netClose();
  try {
    let peer, code;
    for (let i = 0; i < 6 && !peer; i++) { code = randCode(); try { peer = await openPeer('fieldops-' + code); } catch (e) { if (e.type !== 'unavailable-id') throw e; } }
    if (!peer) throw { type: 'unavailable-id' };
    net = { host: true, peer, code, id: peer.id, conns: {}, room: { code, fmt, dur, target: FMT[fmt].kills, phase: 'lobby', players: {} } };
    peer.on('connection', c => { c.on('data', m => hostMsg(c, m)); c.on('close', () => hostDrop(c.peer)); c.on('error', () => hostDrop(c.peer)); });
    hostAdd(net.id, user); hostRoom(); tab('room');
  } catch (e) { mpErr('Room nahi ban paya (' + (e.type || e.message || 'error') + '). Internet check karo ya thodi der baad try karo.'); netClose(); }
}
async function joinRoom() {
  mpErr(''); const code = $('#mp-code').value.trim().toUpperCase(); if (code.length < 4) return mpErr('Room code daalo.'); netClose();
  try {
    const peer = await openPeer(), conn = peer.connect('fieldops-' + code, { reliable: true });
    await new Promise((res, rej) => { const t = setTimeout(() => rej('timeout'), 12000); conn.on('open', () => { clearTimeout(t); res(); }); conn.on('error', e => { clearTimeout(t); rej(e); }); peer.on('error', e => { clearTimeout(t); rej(e); }); });
    net = { host: false, peer, conn, code, id: peer.id, room: null };
    conn.on('data', clientMsg); conn.on('close', hostGone); conn.send({ t: 'hello', name: user });
  } catch (e) { mpErr('Room nahi mila ya connect nahi hua. Code check karo, aur dono ek hi WiFi par try karo.'); netClose(); }
}
function netSend(m) { if (!net) return; if (net.host) hostMsg({ peer: net.id }, m); else try { net.conn.send(m); } catch {} }
function hostBcast(m) { for (const c of Object.values(net.conns)) try { c.send(m); } catch {} clientMsg(m); }
function hostRoom() { hostBcast({ t: 'room', room: net.room }); }
const teamCount = t => Object.values(net.room.players).filter(p => p.team === t).length;
function hostAdd(id, name) {
  const r = net.room, f = FMT[r.fmt]; let team = 0; if (f.teams) team = teamCount(1) <= teamCount(2) ? 1 : 2;
  r.players[id] = { id, name: String(name || 'Player').slice(0, 16), team, score: 0, kills: 0, deaths: 0, hp: 500, lat: null, lon: null, ready: false };
}
function hostDrop(id) {
  if (!net || !net.host || !net.room.players[id]) return; delete net.room.players[id]; delete net.conns[id];
  if (net.room.phase === 'lobby') hostRoom(); else { hostCheckReady(); }
}
function hostMsg(c, m) {
  if (!net || !net.host || !m || typeof m !== 'object') return; const id = c.peer, r = net.room, f = FMT[r.fmt];
  if (m.t === 'hello') {
    if (r.phase !== 'lobby') return c.send({ t: 'err', m: 'Match shuru ho chuka hai.' });
    if (Object.keys(r.players).length >= f.max) return c.send({ t: 'err', m: 'Room full hai.' });
    net.conns[id] = c; hostAdd(id, m.name); hostRoom(); return;
  }
  const p = r.players[id]; if (!p) return;
  if (m.t === 'team' && r.phase === 'lobby' && f.teams && (m.team === 1 || m.team === 2) && p.team !== m.team && teamCount(m.team) < f.max / 2) { p.team = m.team; hostRoom(); }
  else if (m.t === 'ready' && r.phase === 'brief') { p.ready = true; hostCheckReady(); }
  else if (m.t === 'stat' && r.phase === 'play') { p.hp = clampN(m.hp, 0, 500); p.lat = Math.abs(+m.lat) <= 90 ? +m.lat : null; p.lon = Math.abs(+m.lon) <= 180 ? +m.lon : null; }
  else if (m.t === 'hit' && r.phase === 'play') {
    const v = r.players[m.to]; if (!v || v.id === id || (f.teams && v.team === p.team)) return; const now = Date.now(); p.hitT = (p.hitT || []).filter(x => now - x < 1000); if (p.hitT.length >= 12) return; p.hitT.push(now);
    v.lastBy = id; v.lastAt = now; const msg = { t: 'hit', dmg: clampN(m.dmg, 1, 400), from: p.name, head: !!m.head }; if (v.id === net.id) clientMsg(msg); else try { net.conns[v.id].send(msg); } catch {}
  }
  else if (m.t === 'aim' && r.phase === 'play') {
    const v = r.players[m.to]; if (!v || v.id === id || (f.teams && v.team === p.team)) return; const msg = { t: 'aim', from: id, name: p.name, on: !!m.on }; if (v.id === net.id) clientMsg(msg); else try { net.conns[v.id].send(msg); } catch {}
  }
  else if (m.t === 'dead' && r.phase === 'play') {
    p.deaths = (p.deaths || 0) + 1; const k = p.lastBy && r.players[p.lastBy];
    if (k && Date.now() - p.lastAt < 10000) {
      k.kills++; k.score += 100; hostBcast({ t: 'feed', k: k.name, v: p.name, kid: k.id, vid: id });
      const tot = f.teams ? Object.values(r.players).filter(x => x.team === k.team).reduce((a, x) => a + x.kills, 0) : k.kills; if (tot >= r.target) hostEnd('kills');
    }
    p.lastBy = null;
  }
  else if (m.t === 'rematch' && id === net.id && r.phase === 'done') hostRematch();
  else if (m.t === 'send' && r.phase === 'play' && r.players[m.to] && (m.type === 'swift' || m.type === 'heavy')) {
    const msg = { t: 'sab', type: m.type, from: p.name }; if (m.to === net.id) clientMsg(msg); else try { net.conns[m.to].send(msg); } catch {}
  }
}
function hostStart() {
  const r = net.room, ps = Object.values(r.players), f = FMT[r.fmt], msg = $('#room-msg'); msg.textContent = '';
  if (f.teams ? (!ps.some(p => p.team === 1) || !ps.some(p => p.team === 2)) : ps.length < 2) { msg.textContent = f.teams ? 'Dono teams mein kam se kam 1 player chahiye.' : 'Kam se kam 2 players chahiye.'; return; }
  r.phase = 'brief'; ps.forEach(p => { p.ready = false; p.score = 0; p.kills = 0; p.deaths = 0; p.hp = 500; p.lastBy = null; }); hostBcast({ t: 'start', dur: r.dur }); hostRoom();
  net.readyTimer = setTimeout(hostGo, 45000);
}
function hostCheckReady() { if (net && net.host && net.room.phase === 'brief' && Object.values(net.room.players).every(p => p.ready)) hostGo(); }
function hostGo() {
  clearTimeout(net.readyTimer); const r = net.room; if (r.phase !== 'brief') return; r.phase = 'play'; hostBcast({ t: 'go', dur: r.dur });
  net.sbTimer = setInterval(hostSB, 1000); net.endTimer = setTimeout(() => hostEnd('time'), (r.dur + 4) * 1000 + 600);
}
function plist() {
  const me = net.room.players[net.id]; if (me && G) { me.hp = G.hp; me.lat = GEO.lat; me.lon = GEO.lon; }
  return Object.values(net.room.players).map(p => [p.id, p.name, p.team, p.score, p.kills, Math.max(0, Math.round(p.hp)), p.lat, p.lon, p.deaths || 0]);
}
function hostSB() { hostBcast({ t: 'sb', p: plist() }); }
function hostEnd(why) {
  if (!net || net.room.phase !== 'play') return; clearInterval(net.sbTimer); clearTimeout(net.endTimer); net.room.phase = 'done'; hostBcast({ t: 'end', p: plist(), fmt: net.room.fmt, why, target: net.room.target });
}
function hostRematch() {
  const r = net.room; r.phase = 'lobby'; Object.values(r.players).forEach(p => { p.ready = false; p.score = 0; p.kills = 0; p.deaths = 0; p.hp = 500; p.lastBy = null; }); hostBcast({ t: 'rematch' }); hostRoom();
}

function clientMsg(m) {
  if (!net || !m) return;
  if (m.t === 'room') { net.room = m.room; if (m.room.phase === 'lobby') { if ($('#t-room').hidden) tab('room'); renderRoom(); } }
  else if (m.t === 'hit') { if (G && G.pvp && M && M.live && !G.dead && !G.over) { G.hp -= clampN(m.dmg, 1, 400); G.lastDmg = G.t; G.dmgFlash = 1; sfx.hurt(); if (navigator.vibrate) navigator.vibrate(70); pop($('#dmg'), 'on'); toast(String(m.from).slice(0, 16) + ' ne shoot kiya!'); } }
  else if (m.t === 'aim') { net.aimers = net.aimers || {}; if (m.on) net.aimers[m.from] = Date.now(); else delete net.aimers[m.from]; }
  else if (m.t === 'start') { net.inMatch = true; $('#brief-pvp').hidden = false; net.go = null; M = { live: false, running: false, lastStat: 0 }; openGame('Match shuru hone wala hai'); }
  else if (m.t === 'go') { net.go = m; tryCountdown(); }
  else if (m.t === 'sb') { net.sb = m; drawSB(); }
  else if (m.t === 'sab') { if (G && M && M.live && !G.over && G.drones.length < 5) { addDrone(m.type === 'heavy' ? 'heavy' : 'swift'); toast(String(m.from).slice(0, 16) + ' ne ' + m.type + ' drone bheja!'); } }
  else if (m.t === 'end') showResults(m);
  else if (m.t === 'feed') { const me = m.kid === net.id, e = document.createElement('div'); e.textContent = m.k + '  ✕  ' + m.v; if (me || m.vid === net.id) e.className = 'me'; $('#kf').appendChild(e); setTimeout(() => e.remove(), 4500); if (me) { $('#cd').textContent = 'Tumne ' + m.v + ' ko maara!'; setTimeout(() => { if ($('#cd').textContent.startsWith('Tumne')) $('#cd').textContent = ''; }, 1600); } }
  else if (m.t === 'rematch') { stopGame(); net.inMatch = false; net.go = null; net.sb = null; net.aimers = {}; M = null; enterLobby(user); tab('room'); renderRoom(); }
  else if (m.t === 'err') { mpErr(m.m); netClose(); tab('mp'); }
}
function hostGone() { if (!net || net.host) return; const live = M && (M.live || net.inMatch); toast('Host chala gaya'); if (live) setTimeout(leave, 1800); else { netClose(); mpErr('Host ne room band kar diya.'); tab('mp'); } }
function renderRoom() {
  const r = net.room, f = FMT[r.fmt], ps = Object.values(r.players), mine = r.players[net.id];
  $('#room-code').textContent = net.code; $('#room-info').textContent = (r.fmt === 'ffa' ? 'Free for all' : r.fmt) + ' | ' + r.target + ' kill jeet | ' + Math.round(r.dur / 60) + ' minute | ' + ps.length + '/' + f.max + ' players';
  const row = p => `<div class="pl ${p.id === net.id ? 'me' : ''}"><span>${esc(p.name)}</span><small>${p.id === (net.host ? net.id : null) || (!net.host && ps[0] && ps[0].id === p.id) ? 'host' : ''}</small></div>`;
  if (f.teams) {
    $('#rp').innerHTML = [1, 2].map(t => `<div class="col"><h2 style="color:${TEAM[t].c}">${TEAM[t].n} team (${ps.filter(p => p.team === t).length}/${f.max / 2})</h2>${ps.filter(p => p.team === t).map(row).join('')}${mine && mine.team !== t && ps.filter(p => p.team === t).length < f.max / 2 ? `<button data-team="${t}">Is team mein jao</button>` : ''}</div>`).join('');
  } else $('#rp').innerHTML = `<div class="col"><h2>Players</h2>${ps.map(row).join('')}</div>`;
  $('#room-start').hidden = !net.host; $('#room-wait').hidden = net.host;
}
$('#rp').onclick = e => { const t = +e.target.dataset.team; if (t) netSend({ t: 'team', team: t }); };
function tryCountdown() {
  if (!net || !net.go || !G || !G.ready || !M || M.running) return; M.running = true; const dur = net.go.dur, seq = [3, 2, 1, 'GO!']; let i = 0;
  const tick = () => {
    $('#cd').textContent = seq[i]; if (AC) tone(AC.currentTime, i < 3 ? 600 : 1000, i < 3 ? 600 : 1000, i < 3 ? .1 : .25, 'square', .1, 0);
    if (i === 3) { clearInterval(net.cdTimer); G.hold = false; G.spawn = 0; M.live = true; M.endAt = Date.now() + dur * 1000; M.lastStat = 0; setTimeout(() => { if ($('#cd').textContent === 'GO!') $('#cd').textContent = ''; }, 900); }
    i++;
  };
  tick(); net.cdTimer = setInterval(tick, 1000);
}
function toast(t) { const e = $('#toast'); e.textContent = t; pop(e, 'on'); }
function sabotage() {
  if (!net || !net.sb) return; const me = (net.sb.p.find(p => p[0] === net.id) || [])[2], f = FMT[net.room.fmt];
  const foes = net.sb.p.filter(p => p[0] !== net.id && (!f.teams || p[2] !== me)); if (!foes.length) return;
  netSend({ t: 'send', to: foes[Math.floor(Math.random() * foes.length)][0], type: G.kills % 6 === 0 ? 'heavy' : 'swift' }); toast('Rival par drone bheja!');
}
function drawSB() {
  if (!net || !net.sb) return; const f = FMT[net.room.fmt], p = net.sb.p.slice().sort((a, b) => b[3] - a[3]); let h = '';
  if (f.teams) { const t = [0, 0, 0]; p.forEach(x => t[x[2]] += x[3]); h += `<div class="tt"><span style="color:${TEAM[1].c}">${TEAM[1].n} ${t[1]}</span><span style="color:${TEAM[2].c}">${TEAM[2].n} ${t[2]}</span></div>`; }
  h += p.map(x => `<div class="${x[0] === net.id ? 'me' : ''}"><span><i style="background:${f.teams ? TEAM[x[2]].c : '#aaa'}"></i>${esc(x[1])}</span><span>${x[4]}K ${x[5] == null ? '' : x[5]}</span></div>`).join('');
  $('#sb').innerHTML = h;
}
function showResults(m) {
  if (!net) return; clearInterval(net.cdTimer); if (G) { G.over = true; G.hold = true; } if (M) M.live = false; $('#cd').textContent = ''; $('#danger').hidden = true; $('#lock').hidden = true; held = false; clearInterval(DET.timer);
  const f = FMT[m.fmt], p = m.p.slice().sort((a, b) => b[3] - a[3] || a[8] - b[8]), me = m.p.find(x => x[0] === net.id) || [net.id, user, 0, 0, 0, 0, null, null, 0];
  const t = [0, 0, 0]; m.p.forEach(x => t[x[2]] += x[3]); let res, sub;
  if (f.teams) { res = t[1] === t[2] ? 'draw' : (t[me[2]] > t[3 - me[2]] ? 'win' : 'lose'); sub = t[1] === t[2] ? 'Dono teams barabar' : (t[1] > t[2] ? TEAM[1].n : TEAM[2].n) + ' team jeet gayi'; }
  else { const top = p[0], tie = p[1] && p[1][3] === top[3]; res = tie ? 'draw' : (top[0] === net.id ? 'win' : 'lose'); sub = tie ? 'Barabari' : esc(top[1]) + ' jeet gaya'; }
  sub += m.why === 'kills' ? ' (' + m.target + ' kills pure hue)' : ' (time khatam)';
  const mvp = p[0][0];
  let rows = '<tr class="h"><td>Player</td><td>K</td><td>D</td><td>Score</td></tr>';
  rows += p.map(x => `<tr class="${x[0] === net.id ? 'me' : ''}"><td>${x[0] === mvp ? '★ ' : ''}${f.teams ? `<i style="background:${TEAM[x[2]].c}"></i>` : ''}${esc(x[1])}</td><td>${x[4]}</td><td>${x[8] || 0}</td><td>${x[3]}</td></tr>`).join('');
  if (f.teams) rows += `<tr class="tt"><td colspan="3"><i style="background:${TEAM[1].c}"></i>${TEAM[1].n} team</td><td>${t[1]}</td></tr><tr class="tt"><td colspan="3"><i style="background:${TEAM[2].c}"></i>${TEAM[2].n} team</td><td>${t[2]}</td></tr>`;
  const win = res === 'win', l0 = lvlOf(prof.xp || 0), earned = Math.floor(me[3] / 4) + (win ? 100 : 10) + (res === 'draw' ? 30 : 0), xp = me[3] + me[4] * 10 + (win ? 100 : 20);
  prof.xp = (prof.xp || 0) + xp; const l1 = lvlOf(prof.xp), bonus = (l1 - l0) * 100; prof.coins += earned + bonus; prof.best = Math.max(prof.best, me[3]); saveProf();
  const box = $('#mres'); box.className = 'overlay ' + res; $('#mres-t').textContent = res === 'win' ? 'VICTORY' : res === 'lose' ? 'DEFEAT' : 'DRAW'; $('#mres-sub').textContent = ''; $('#mres-sub').innerHTML = sub;
  $('#mres-s').innerHTML = `<table class="rtab">${rows}</table><div class="rwd"><span>Coins <b>+${earned}${bonus ? ' (+' + bonus + ' level bonus)' : ''}</b></span><span>XP <b>+${xp}</b></span>${l1 > l0 ? '<span class="up">LEVEL UP! Lv ' + l1 + '</span>' : ''}</div>`;
  $('#mres-again').hidden = !net.host; box.hidden = false; if (res === 'win') sfx.win(); else if (res === 'lose') sfx.lose(); else sfx.wave();
}

const s0 = db.get('session', null);
if (s0 && db.get('users', {})[s0]) enterLobby(s0);
