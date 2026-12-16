/* =====================================================================
   PasoTAI — versión personal para la convocatoria TAI 2026
   Guarda el progreso en la cuenta (base de datos del artefacto) y en el
   navegador como copia local. Usa Claude para explicar y crear preguntas.
   ===================================================================== */

/* ---------- Datos de la convocatoria ---------- */
const CONV = {
  boe: "BOE-A-2026-24839 (BOE de 26/11/2026)",
  plazas: "1.103 de turno libre (920 de acceso general y 183 por discapacidad)",
  plazo: "Solicitudes del 27 de noviembre al 28 de diciembre de 2026 (compruébalo en el BOE)",
  tasa: "15,57 € (modelo 790, por el servicio IPS del Punto de Acceso General)",
  examen: "Ejercicio único de 120 minutos. Primera parte: 80 preguntas de todo el programa. Segunda parte: supuesto práctico de 20 preguntas a elegir entre bloques II y III o bloques II y IV. Cada parte se puntúa de 0 a 50 y hay que sacar al menos 25 en cada una. Cada error resta un tercio de acierto.",
  corte: 52.38
};
const PART1 = {1:21, 2:14, 3:21, 4:24};   // reparto de las 80 preguntas por bloque (proporcional a temas)

/* ---------- Índices ---------- */
const TEMAS = [], TMAP = {}, QMAP = {}, SMAP = {};
BLOQUES.forEach(b => b.temas.forEach(t => { t.b = b.id; TEMAS.push(t); TMAP[t.id] = t; t.q.forEach((r, i) => { const id = t.id + "-" + i; QMAP[id] = {id, tema:t.id, b:b.id, q:r[0], c:r[1], w:r[2], e:r[3]}; }); }));
SUPUESTOS.forEach(s => { SMAP[s.id] = s; s.q.forEach((r, i) => { const id = s.id + "-" + i; QMAP[id] = {id, tema:s.id, b:0, sup:s.id, q:r[0], c:r[1], w:r[2], e:r[3]}; }); });
const blockOf = id => BLOQUES.find(b => b.id === id);
const temaQids = t => Object.keys(QMAP).filter(id => QMAP[id].tema === t.id && !state.flags[id]);
const allTemaQids = () => Object.keys(QMAP).filter(id => QMAP[id].b > 0 && !state.flags[id]);

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => new Date().toLocaleDateString("sv-SE");
const dayNum = s => { const [y, m, d] = (s || today()).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const fromDayNum = n => new Date(n * 864e5).toISOString().slice(0, 10);
const fmtDate = s => new Date(s + "T12:00:00").toLocaleDateString("es-ES", {day:"numeric", month:"long", year:"numeric"});
const fmtT = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
const ICON = {
  flame:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 10.5 11C10.5 7 12 2 12 2z"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" fill="var(--warn)"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/></svg>',
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/></svg>',
  timer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>'
};
function mascot(mood, size){
  const mouth = mood === "sad" ? '<path d="M24 50q8-6 16 0" stroke="#18203A" stroke-width="3" fill="none" stroke-linecap="round"/>' : mood === "wow" ? '<ellipse cx="32" cy="50" rx="5" ry="6" fill="#18203A"/>' : '<path d="M23 47q9 9 18 0" stroke="#18203A" stroke-width="3" fill="none" stroke-linecap="round"/>';
  return `<svg class="mascot" ${size ? `style="width:${size}px;height:${size}px"` : ""} viewBox="0 0 64 64" aria-hidden="true"><path d="M4 16a6 6 0 0 1 6-6h15l6 6h23a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="var(--accent)"/><circle cx="23" cy="35" r="7" fill="#fff"/><circle cx="41" cy="35" r="7" fill="#fff"/><circle cx="24" cy="36" r="3.4" fill="#18203A"/><circle cx="42" cy="36" r="3.4" fill="#18203A"/>${mouth}<circle cx="14" cy="44" r="3" fill="#FF8FA3" opacity=".6"/><circle cx="50" cy="44" r="3" fill="#FF8FA3" opacity=".6"/></svg>`;
}
let toastT;
function toast(msg){ const t = $("#toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = "none", 2800); }
function showModal(html){ $("#modal").innerHTML = `<div class="scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`; const f = $("#modal .sheet button"); if (f) f.focus(); }
function closeModal(){ $("#modal").innerHTML = ""; }
let actx;
function beep(kind){
  if (!state.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === "ok" ? [660, 880] : kind === "done" ? [523, 659, 784, 1047] : [220, 180];
    notes.forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = kind === "ko" ? "sawtooth" : "sine"; o.frequency.value = f; const t0 = actx.currentTime + i * 0.09; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(kind === "ko" ? 0.05 : 0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18); o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.2); });
  } catch(e) {}
}
function confetti(){
  if (state.settings.calm || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#confetti"), x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
  const cols = ["#3446E0","#F2A10C","#139A5B","#E5762A","#8A3FD9","#109C93"];
  const ps = Array.from({length:110}, () => ({x:c.width/2, y:c.height*0.35, vx:(Math.random()-0.5)*14, vy:Math.random()*-12-4, s:Math.random()*7+4, c:cols[Math.floor(Math.random()*cols.length)], r:Math.random()*6}));
  let f = 0; (function tick(){ x.clearRect(0,0,c.width,c.height); ps.forEach(p => { p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.r += 0.2; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); x.restore(); }); if (++f < 110) requestAnimationFrame(tick); else x.clearRect(0,0,c.width,c.height); })();
}
const mdLite = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n+/g, "<br>");

/* =====================================================================
   ESTADO Y SINCRONIZACIÓN
   ===================================================================== */
const LS = "pasotai.v2";
const fresh = () => ({v:3, xp:0, streak:0, best:0, lastDay:null, days:{}, goal:30, q:{}, temas:{}, sims:[], aiq:{}, flags:{}, examDate:null, planStart:null,
  settings:{sound:true, hearts:false, font:"lexend", size:17, calm:false, theme:"auto"}, updatedAt:0});
function migrate(s){ const f = fresh(); s = Object.assign(f, s || {}); s.settings = Object.assign(fresh().settings, s.settings || {}); ["q","temas","aiq","flags","days"].forEach(k => { if (!s[k] || typeof s[k] !== "object") s[k] = {}; }); if (!Array.isArray(s.sims)) s.sims = []; return s; }
let state = fresh();
try { const raw = localStorage.getItem(LS); if (raw) state = migrate(JSON.parse(raw)); } catch(e) {}
registerAI();

let remoteRef = null, remoteBusy = false, remoteAgain = false, syncState = "local", pushT = null;
function save(){ state.updatedAt = Date.now(); try { localStorage.setItem(LS, JSON.stringify(state)); } catch(e) {} updateTop(); clearTimeout(pushT); pushT = setTimeout(pushRemote, 1000); }
function setSync(s){ syncState = s; updateTop(); }
async function pushRemote(){
  if (!remoteRef) return;
  if (remoteBusy) { remoteAgain = true; return; }
  remoteBusy = true; setSync("saving");
  try { await remoteRef.set(JSON.parse(JSON.stringify(state))); setSync("ok"); } catch(e) { setSync("error"); }
  remoteBusy = false; if (remoteAgain) { remoteAgain = false; pushRemote(); }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && pushT) { clearTimeout(pushT); pushRemote(); } });
async function waitClaude(){ for (let i = 0; i < 60; i++) { if (window.claude && typeof window.claude.use === "function") return true; await new Promise(r => setTimeout(r, 100)); } return false; }
let sampleFn = null;
(async () => {
  if (!(await waitClaude())) { $("#syncChip").style.display = "none"; return; }
  try { const s = await claude.use("sample"); if (s) { sampleFn = s; if (!L && !SIM) render(); } } catch(e) {}
  try {
    const db = await claude.use("db"), user = await claude.use("user");
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.collection("data/users/" + id).doc("pasotai");
    setSync("saving");
    const snap = await withTimeout(ref.get(), 10000);
    const remote = snap && typeof snap.data === "function" ? snap.data() : snap;
    remoteRef = ref;
    if (!remote || !remote.v) {   // primera vez en esta versión: traer racha, XP y ajustes de la versión anterior
      try { const os = await withTimeout(db.collection("data/users/" + id).doc("progress").get(), 8000); const old = os && typeof os.data === "function" ? os.data() : os;
        if (old && old.xp && !state.xp) { ["xp","streak","best","lastDay","days","goal"].forEach(k => { if (old[k] != null) state[k] = old[k]; }); state.settings = Object.assign(state.settings, old.settings || {}); applySettings(); toast("He traído tu racha y tus XP de la versión anterior"); }
      } catch(e) {}
    }
    if (remote && remote.v && (remote.updatedAt || 0) > (state.updatedAt || 0)) {
      state = migrate(remote); registerAI(); try { localStorage.setItem(LS, JSON.stringify(state)); } catch(e) {}
      applySettings(); setSync("ok"); toast("Progreso sincronizado"); if (!L && !SIM) render();
    } else pushRemote();
  } catch(e) { setSync("error"); }
})();

/* Preguntas creadas con IA: se guardan en la cuenta y entran en el repaso */
function registerAI(){
  Object.keys(QMAP).forEach(k => { if (QMAP[k].ai) delete QMAP[k]; });
  Object.entries(state.aiq || {}).forEach(([tid, list]) => { const t = TMAP[tid]; if (!t) return; list.forEach((x, i) => { if (!x) return; const id = "ai-" + tid + "-" + i; QMAP[id] = {id, tema:tid, b:t.b, q:x.q, c:x.c, w:x.w, e:x.e, ai:true}; }); });
}

/* =====================================================================
   REPETICIÓN ESPACIADA, XP Y RACHA
   ===================================================================== */
const INTERVAL = [0, 0, 1, 3, 7, 16, 35];
function grade(id, ok){
  if (!QMAP[id]) return;
  const s = state.q[id] || {b:0, d:0, ok:0, ko:0};
  if (ok) { s.ok++; s.b = Math.min(6, (s.b || 0) + 1); } else { s.ko++; s.b = 1; }
  s.d = dayNum() + INTERVAL[s.b]; state.q[id] = s;
}
const dueIds = () => { const now = dayNum(); return Object.keys(state.q).filter(id => QMAP[id] && !state.flags[id] && state.q[id].d <= now).sort((a, b) => (state.q[a].b - state.q[b].b) || (state.q[a].d - state.q[b].d)); };
const errorIds = () => Object.keys(state.q).filter(id => QMAP[id] && !state.flags[id] && state.q[id].ko > 0 && state.q[id].b < 4).sort((a, b) => state.q[b].ko - state.q[a].ko);
const mastered = () => allTemaQids().filter(id => (state.q[id] || {}).b >= 4).length;
function temaProgress(t){ const ids = temaQids(t); if (!ids.length) return 0; return Math.round(ids.reduce((a, id) => a + Math.min(4, (state.q[id] || {}).b || 0), 0) / (ids.length * 4) * 100); }
function accOf(ids){ let ok = 0, ko = 0; ids.forEach(id => { const s = state.q[id]; if (s) { ok += s.ok; ko += s.ko; } }); return ok + ko ? Math.round(ok / (ok + ko) * 100) : null; }
const todayXP = () => state.days[today()] || 0;
const liveStreak = () => !state.lastDay ? 0 : (dayNum() - dayNum(state.lastDay) <= 1 ? state.streak : 0);
function addXP(n){
  state.xp += n; state.days[today()] = todayXP() + n; const t = today();
  if (state.lastDay !== t) { const gap = state.lastDay ? dayNum(t) - dayNum(state.lastDay) : 99; state.streak = gap === 1 ? state.streak + 1 : 1; state.lastDay = t; state.best = Math.max(state.best, state.streak); }
}

/* =====================================================================
   PLAN DE ESTUDIO
   ===================================================================== */
function planOrder(){ const lists = BLOQUES.map(b => b.temas.map(t => t.id)); const out = []; let i = 0; while (lists.some(l => l.length)) { const l = lists[i % lists.length]; if (l.length) out.push(l.shift()); i++; } return out; }
function plan(){
  const start = state.planStart ? dayNum(state.planStart) : dayNum();
  const end = state.examDate ? dayNum(state.examDate) : start + 7 * 26;
  const totalWeeks = Math.max(1, Math.ceil((end - start) / 7));
  const reviewWeeks = totalWeeks > 8 ? 4 : totalWeeks > 3 ? 1 : 0;
  const learnWeeks = Math.max(1, totalWeeks - reviewWeeks);
  const order = planOrder(), perWeek = Math.ceil(order.length / learnWeeks);
  const weeks = []; for (let w = 0; w < totalWeeks; w++) weeks.push({w, from:start + w * 7, temas: w < learnWeeks ? order.slice(w * perWeek, (w + 1) * perWeek) : []});
  const curWeek = Math.min(totalWeeks - 1, Math.max(0, Math.floor((dayNum() - start) / 7)));
  const started = order.filter(id => (state.temas[id] || {}).lvl).length;
  const expected = Math.min(order.length, Math.round(((dayNum() - start) / 7) * perWeek));
  return {start, end, totalWeeks, learnWeeks, perWeek, weeks, curWeek, started, expected, order, estimated:!state.examDate};
}
function nextTema(){ const o = planOrder(); const id = o.find(id => !(state.temas[id] && state.temas[id].lvl)); return TMAP[id] || TEMAS.slice().sort((a, b) => temaProgress(a) - temaProgress(b))[0]; }

/* =====================================================================
   NAVEGACIÓN Y CABECERA
   ===================================================================== */
let view = "home", L = null, SIM = null, focusEnd = 0, focusTick = null;
function go(v){ view = v; L = null; window.scrollTo(0, 0); closeModal(); render(); }
function updateTop(){
  $("#streakChip").innerHTML = ICON.flame + `<span class="num">${liveStreak()}</span>`;
  $("#streakChip").classList.toggle("off", todayXP() === 0);
  $("#xpChip").innerHTML = ICON.bolt + `<span class="num">${state.xp}</span>`;
  const lab = {local:"Guardado en este dispositivo", saving:"Guardando…", ok:"Sincronizado con tu cuenta", error:"Sin sincronizar: se guarda en este dispositivo"}[syncState];
  const sc = $("#syncChip"); sc.innerHTML = ICON.cloud; sc.title = lab; sc.setAttribute("aria-label", lab); sc.classList.toggle("off", syncState !== "ok");
  const fb = $("#focusBtn");
  if (focusEnd > Date.now()) { fb.innerHTML = ICON.timer + `<span class="num">${fmtT(Math.ceil((focusEnd - Date.now()) / 1000))}</span>`; fb.classList.add("timer"); }
  else { fb.innerHTML = ICON.timer; fb.classList.remove("timer"); fb.setAttribute("aria-label", "Temporizador de enfoque"); }
  document.querySelectorAll(".nav button").forEach(b => b.setAttribute("aria-current", b.dataset.go === view ? "page" : "false"));
}
function toggleFocus(){
  if (focusEnd > Date.now()) { focusEnd = 0; clearInterval(focusTick); updateTop(); toast("Temporizador parado"); return; }
  focusEnd = Date.now() + 10 * 60 * 1000; toast("10 minutos de foco. ¡A por ello!"); clearInterval(focusTick);
  focusTick = setInterval(() => { if (Date.now() >= focusEnd) { clearInterval(focusTick); focusEnd = 0; beep("done"); showModal(`<div class="stack" style="text-align:center">${mascot("wow")}<h2>¡10 minutos de foco!</h2><p>Levántate, bebe agua y estira 2 minutos.</p><button class="btn block" data-act="closeModal">Hecho</button></div>`); } updateTop(); }, 1000);
  updateTop();
}
function applySettings(){
  const s = state.settings, b = document.body;
  b.classList.toggle("f-atk", s.font === "atkinson"); b.classList.toggle("f-sys", s.font === "system"); b.classList.toggle("calm", !!s.calm);
  document.documentElement.style.setProperty("--fs", s.size + "px");
  if (s.theme === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", s.theme);
}
function render(){
  document.body.classList.toggle("in-lesson", !!L || !!(SIM && !SIM.done));
  updateTop();
  const app = $("#app");
  if (L) return renderLesson(app);
  if (SIM) return SIM.done ? renderSimResult(app) : renderSim(app);
  ({review:renderReview, exam:renderExam, plan:renderPlan, stats:renderStats, settings:renderSettings}[view] || renderHome)(app);
}

/* =====================================================================
   HOY
   ===================================================================== */
function countdownCard(){
  if (!state.examDate) return `<section class="card count"><div><b>Fecha del examen: pendiente</b><div class="muted small">Se publicará con la lista de admitidos. Mientras, tu plan usa 26 semanas.</div></div><button class="btn ghost sm" data-act="setDate">Poner fecha</button></section>`;
  const d = dayNum(state.examDate) - dayNum();
  return `<section class="card count"><div><b class="big num">${d >= 0 ? d : 0}</b> <span class="muted">días para el examen</span><div class="muted small">${fmtDate(state.examDate)}</div></div><button class="btn ghost sm" data-go="plan">Ver plan</button></section>`;
}
function renderHome(app){
  const due = dueIds().length, nt = nextTema(), gp = Math.min(100, Math.round(todayXP() / state.goal * 100)), p = plan();
  const diff = p.started - p.expected;
  const hello = todayXP() >= state.goal ? "¡Meta de hoy cumplida! Lo que hagas ahora es extra." : todayXP() > 0 ? `Llevas ${todayXP()} XP hoy. Te faltan ${state.goal - todayXP()}.` : "Una lección son unos 3 minutos. Con una ya cuenta.";
  const inscr = dayNum() <= dayNum("2026-12-28") ? `<div class="banner warn"><span><b>¿Ya te has inscrito?</b> El plazo de solicitudes termina el 28 de diciembre de 2026.</span><button class="btn ghost sm" data-act="conv">Ver datos</button></div>` : "";
  let html = `<div class="stack">${inscr}
    <section class="hero"><div><h2>Sesión de hoy</h2><p>${due >= 5 ? `Primero repasas ${Math.min(due, 8)} preguntas pendientes y luego sigues con el <b>tema ${nt.n} del ${esc(blockOf(nt.b).short)}</b>.` : `Toca el <b>tema ${nt.n} del ${esc(blockOf(nt.b).short)}</b>: ${esc(nt.t)}.`}</p></div>${mascot("happy", 64)}
      <div class="acts"><button class="btn" data-act="today">Empezar</button><button class="link" data-act="quick">Solo tengo 1 minuto</button></div></section>
    <section class="card goal"><div class="ring" style="--p:${gp}"><span class="num">${gp}%</span></div><div><b>Meta diaria: ${state.goal} XP</b><div class="muted small">${hello} ${p.started ? (diff >= 0 ? `Vas ${diff ? diff + " temas por delante del" : "al día con el"} plan.` : `Vas ${-diff} temas por detrás del plan: sin agobio, una lección más hoy.`) : ""}</div></div></section>
    ${countdownCard()}`;
  BLOQUES.forEach(b => {
    html += `<section><div class="block-head" style="background:${b.color}"><div><small>${b.short}</small><h3>${esc(b.name)}</h3></div><span class="small num">${b.temas.length} temas</span></div><div class="path">`;
    b.temas.forEach((t, i) => {
      const off = [0, 56, 84, 56, 0, -56, -84, -56][i % 8], lvl = (state.temas[t.id] || {}).lvl || 0, pr = temaProgress(t), isNext = t.id === nt.id;
      html += `<button class="node${isNext ? " next" : ""}" style="transform:translateX(${off}px)" data-act="tema" data-t="${t.id}" aria-label="Tema ${t.n}: ${esc(t.t)}, dominio ${pr}%">
        ${isNext ? '<span class="start">EMPEZAR</span>' : ""}<span class="disc" style="--p:${pr}"><span class="face" style="background:${b.color}">${esc(t.code)}</span></span>
        ${lvl ? `<span class="lvl num">${lvl}/5</span>` : ""}<span class="lbl">T${t.n} · ${esc(t.t)}${t.isNew ? ' <span class="newtag">NUEVO</span>' : ""}</span></button>`;
    });
    html += `</div></section>`;
  });
  html += `<p class="note">Temario de la convocatoria TAI 2026 (${CONV.boe}). Preguntas escritas a partir de tu temario y de la normativa vigente: si ves algún error, márcalo con «Hay un error en esta pregunta» y deja de salir. Ante cualquier duda, manda el BOE.</p></div>`;
  app.innerHTML = html;
}
function openTema(tid){
  const t = TMAP[tid], b = blockOf(t.b), lvl = (state.temas[tid] || {}).lvl || 0, ai = (state.aiq[tid] || []).filter(Boolean).length;
  showModal(`<div class="stack"><div class="qkind"><span class="tag" style="background:${b.color}">${b.short} · Tema ${t.n}</span> Nivel ${lvl}/5 · Dominio ${temaProgress(t)}%</div>
    <h2>${esc(t.t)}</h2><p class="muted small" style="margin:0">${esc(t.title)}</p>
    <button class="btn block" data-act="startTema" data-t="${tid}">${lvl ? "Lección (3 min)" : "Primera lección (3 min)"}</button>
    <button class="btn ghost block" data-act="cheat" data-t="${tid}">Ver chuleta</button>
    <button class="btn ghost block" data-act="temaTest" data-t="${tid}">Test del tema (todas las preguntas)</button>
    ${sampleFn ? `<button class="btn ghost block" data-act="aiGen" data-t="${tid}">Crear 10 preguntas nuevas con IA${ai ? ` (llevas ${ai})` : ""}</button>` : ""}
    <p class="muted small" style="margin:0">${temaQids(t).length} preguntas en este tema.</p>
    <button class="link" data-act="closeModal">Cerrar</button></div>`);
}
function cheatHTML(t){ const col = blockOf(t.b).color; return t.cards.map(c => `<div class="card cheat" style="border-left-color:${col}"><h3>${esc(c.t)}</h3><ul>${c.l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${c.mn ? `<div class="mn">${esc(c.mn)}</div>` : ""}</div>`).join(""); }

/* =====================================================================
   LECCIONES
   ===================================================================== */
function mcItem(id){ const q = QMAP[id]; return {type:"mc", id, opts:shuffle([q.c, ...q.w])}; }
function matchItem(set){ const pairs = shuffle(set.p).slice(0, 4); return {type:"match", t:set.t, pairs, left:shuffle(pairs.map((p, i) => ({i, s:p[0]}))), right:shuffle(pairs.map((p, i) => ({i, s:p[1]}))), done:new Set(), sel:null, miss:0}; }
function pickForTema(t, n){ const now = dayNum(); const score = id => { const s = state.q[id]; return (!s ? 0 : s.d <= now ? 1 : 2 + s.b) + Math.random() * 0.8; }; return temaQids(t).map(id => [id, score(id)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]); }
function startLesson(kind, opts = {}){
  closeModal();
  let items = [], tema = opts.tema ? TMAP[opts.tema] : null, cheat = false;
  if (kind === "lesson") {
    items = pickForTema(tema, opts.quick ? 3 : 6).map(mcItem);
    if (!opts.quick && tema.m && tema.m.length) items.splice(3, 0, matchItem(tema.m[Math.floor(Math.random() * tema.m.length)]));
    cheat = !(state.temas[tema.id] && state.temas[tema.id].seen);
  } else if (kind === "review") {
    let ids = dueIds().slice(0, opts.quick ? 3 : 8);
    if (!ids.length) ids = shuffle(Object.keys(state.q).filter(id => QMAP[id] && !state.flags[id])).slice(0, opts.quick ? 3 : 8);
    if (!ids.length) { toast("Aún no hay nada que repasar. Haz tu primera lección."); return; }
    items = ids.map(mcItem);
  } else if (kind === "errors") {
    const ids = shuffle(errorIds()).slice(0, 10); if (!ids.length) { toast("¡No tienes errores pendientes!"); return; }
    items = ids.map(mcItem);
  } else if (kind === "ai") items = opts.ids.map(mcItem);
  L = {kind, tema, items, i:0, sel:null, checked:false, firstTry:{}, xp:0, okFirst:0, total:items.length, hearts:state.settings.hearts ? 5 : null, start:Date.now(), cheat, combo:0, ai:"", aiBusy:false};
  window.scrollTo(0, 0); render();
}
function renderLesson(app){
  if (L.cheat) {
    app.innerHTML = `<div class="lesson"><div class="lhead"><button class="x" data-act="quit" aria-label="Salir">${ICON.close}</button><div class="bar"><i style="width:0%"></i></div></div>
      <div class="lbody stack"><div class="qkind">Antes de empezar · 1 minuto de lectura</div>${cheatHTML(L.tema)}</div><div class="foot"><button class="btn block" data-act="cheatDone">Entendido, ¡vamos!</button></div></div>`;
    return;
  }
  const it = L.items[L.i], pct = Math.round(L.i / L.items.length * 100);
  const head = `<div class="lhead"><button class="x" data-act="quit" aria-label="Salir de la lección">${ICON.close}</button><div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>${L.hearts !== null ? `<span class="hearts">${ICON.heart}<span class="num">${L.hearts}</span></span>` : ""}</div>`;
  let body = "", foot = "";
  if (it.type === "mc") {
    const q = QMAP[it.id], b = q.b ? blockOf(q.b) : {short:"Supuesto", color:"var(--b5)"}, t = TMAP[q.tema];
    body = `<div class="qkind"><span class="tag" style="background:${b.color}">${esc(b.short)}${t ? " · T" + t.n : ""}</span>${q.ai ? '<span class="tag" style="background:var(--muted)">Creada con IA</span>' : ""}${L.combo >= 3 ? `<span style="color:var(--warn)">Racha de ${L.combo}</span>` : ""}</div>
      ${q.sup ? `<details class="ctx"><summary>Ver el caso del supuesto</summary><p>${esc(SMAP[q.sup].ctx)}</p></details>` : ""}
      <div class="qtext">${esc(q.q)}</div>
      <div class="opts" role="group" aria-label="Opciones">${it.opts.map((op, k) => { let cls = ""; if (L.checked) { if (op === q.c) cls = "right"; else if (k === L.sel) cls = "wrong"; } return `<button class="opt ${cls}" data-act="pick" data-k="${k}" aria-pressed="${L.sel === k}" ${L.checked ? "disabled" : ""}><span class="k">${k + 1}</span><span>${esc(op)}</span></button>`; }).join("")}</div>`;
    if (!L.checked) foot = `<div class="foot"><button class="btn block" data-act="check" ${L.sel === null ? "disabled" : ""}>Comprobar</button><div class="kbd" style="text-align:center;margin-top:8px">Teclas 1-4 para elegir · Intro para comprobar</div></div>`;
    else { const ok = it.opts[L.sel] === q.c, praise = ["¡Correcto!","¡Muy bien!","¡Eso es!","¡Genial!","¡Perfecto!"][Math.floor(Math.random() * 5)];
      foot = `<div class="foot ${ok ? "good" : "bad"}"><h3>${ok ? praise : "No pasa nada"}</h3><p>${ok ? "" : `Respuesta correcta: <b>${esc(q.c)}</b>. `}${esc(q.e)}</p>
        ${L.ai ? `<div class="ai">${L.ai}</div>` : ""}
        <div class="row" style="justify-content:space-between">${sampleFn && !L.ai ? `<button class="link" data-act="explain" ${L.aiBusy ? "disabled" : ""}>${L.aiBusy ? "Pensando…" : "Explícamelo más fácil"}</button>` : "<span></span>"}<button class="flag" data-act="flag">Hay un error en esta pregunta</button></div>
        <button class="btn block ${ok ? "okb" : "kob"}" data-act="next" style="margin-top:8px">Continuar</button></div>`; }
  } else {
    const col = side => (side === "L" ? it.left : it.right).map(x => `<button class="tile ${it.done.has(x.i) ? "done" : ""} ${it.sel && it.sel.side === side && it.sel.i === x.i ? "sel" : ""}" data-act="tile" data-side="${side}" data-i="${x.i}" ${it.done.has(x.i) ? "disabled" : ""}>${esc(x.s)}</button>`).join("");
    body = `<div class="qkind">Empareja</div><div class="qtext">${esc(it.t)}</div><div class="match"><div class="stack" style="gap:10px">${col("L")}</div><div class="stack" style="gap:10px">${col("R")}</div></div>`;
    foot = it.done.size === it.pairs.length ? `<div class="foot good"><h3>${it.miss ? "¡Completado!" : "¡Perfecto, sin fallos!"}</h3><button class="btn block okb" data-act="next">Continuar</button></div>` : `<div class="foot"><div class="muted small" style="text-align:center">Toca un elemento de cada columna</div></div>`;
  }
  app.innerHTML = `<div class="lesson">${head}<div class="lbody">${body}</div>${foot}</div>`;
}
function checkAnswer(){
  const it = L.items[L.i]; if (it.type !== "mc" || L.sel === null || L.checked) return;
  const q = QMAP[it.id], ok = it.opts[L.sel] === q.c; L.checked = true;
  if (!(it.id in L.firstTry)) { L.firstTry[it.id] = ok; grade(it.id, ok); if (ok) { L.okFirst++; L.xp += 10; } } else if (ok) L.xp += 5;
  if (ok) { L.combo++; beep("ok"); } else { L.combo = 0; beep("ko"); L.items.push({type:"mc", id:it.id, opts:shuffle(it.opts)}); if (L.hearts !== null) L.hearts--; }
  render();
}
function nextItem(){ L.i++; L.sel = null; L.checked = false; L.ai = ""; L.aiBusy = false; if (L.hearts !== null && L.hearts <= 0) return finishLesson(true); if (L.i >= L.items.length) return finishLesson(false); render(); window.scrollTo(0, 0); }
function tapTile(side, i){
  const it = L.items[L.i]; if (it.done.has(i)) return;
  if (!it.sel || it.sel.side === side) { it.sel = {side, i}; return render(); }
  if (it.sel.i === i) { it.done.add(i); it.sel = null; beep("ok"); if (it.done.size === it.pairs.length) { L.xp += it.miss ? 5 : 10; if (!it.miss) L.okFirst++; } render(); }
  else { it.miss++; it.sel = null; beep("ko"); if (L.hearts !== null) { L.hearts--; if (L.hearts <= 0) return finishLesson(true); } render(); const el = document.querySelector(`.tile[data-side="${side}"][data-i="${i}"]`); if (el) { el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 400); } }
}
function finishLesson(outOfHearts){
  const perfect = !outOfHearts && L.okFirst === L.total; let xp = L.xp + (perfect ? 5 : 0); if (outOfHearts) xp = Math.round(xp / 2);
  const wasGoal = todayXP() >= state.goal; addXP(xp);
  if (!state.planStart) state.planStart = today();
  if (L.kind === "lesson" && !outOfHearts) { const u = state.temas[L.tema.id] || {lvl:0}; u.lvl = Math.min(5, (u.lvl || 0) + 1); u.seen = true; state.temas[L.tema.id] = u; }
  save();
  const secs = Math.round((Date.now() - L.start) / 1000), acc = Math.round(L.okFirst / L.total * 100), goalNow = !wasGoal && todayXP() >= state.goal, kind = L.kind, tema = L.tema;
  L = null; document.body.classList.add("in-lesson");
  $("#app").innerHTML = `<div class="result">${mascot(outOfHearts ? "sad" : perfect ? "wow" : "happy")}
    <h1>${outOfHearts ? "Te quedaste sin vidas" : perfect ? "¡Lección perfecta!" : "¡Lección completada!"}</h1>
    <p class="muted">${outOfHearts ? "No pasa nada: repasa la chuleta y vuelve a intentarlo." : goalNow ? "¡Y has cumplido tu meta diaria!" : `Racha: ${liveStreak()} ${liveStreak() === 1 ? "día" : "días"}. Cada día cuenta.`}</p>
    <div class="tiles"><div class="tile-s"><span>XP</span><b class="num" style="color:var(--warn)">+${xp}</b></div><div class="tile-s"><span>Precisión</span><b class="num" style="color:var(--ok)">${acc}%</b></div><div class="tile-s"><span>Tiempo</span><b class="num" style="color:var(--accent)">${fmtT(secs)}</b></div></div>
    <div class="stack"><button class="btn block" data-act="again" data-kind="${kind}" data-t="${tema ? tema.id : ""}">Otra más (3 min)</button><button class="btn ghost block" data-go="home">Volver al inicio</button></div></div>`;
  if (!outOfHearts) { beep("done"); confetti(); }
  updateTop();
}

/* ---------- IA ---------- */
async function explainAI(){
  const it = L.items[L.i], q = QMAP[it.id], myL = L, t = TMAP[q.tema];
  L.aiBusy = true; render();
  const prompt = `Eres un tutor amable que prepara la oposición TAI (Técnico Auxiliar de Informática de la Administración del Estado, España, convocatoria 2026). Explica en español, con frases cortas y lenguaje sencillo, pensando en una persona con TDAH, por qué la respuesta correcta es la indicada y por qué fallan las otras. Máximo 90 palabras. Termina con una línea que empiece por **Truco:** con una regla mnemotécnica. Sin títulos ni listas.\n\nTema: ${t ? t.title : "Supuesto práctico"}\nPregunta: ${q.q}\nRespuesta correcta: ${q.c}\nOpciones incorrectas: ${q.w.join(" | ")}\nExplicación: ${q.e}`;
  try {
    const r = await sampleFn(prompt, {modelTier:"quick", onText:({text}) => { if (L === myL) { L.ai = mdLite(text); const box = document.querySelector(".foot .ai"); if (box) box.innerHTML = L.ai; else render(); } }});
    if (L === myL) { L.ai = mdLite(r.text); L.aiBusy = false; render(); }
  } catch(e) { if (L === myL) { L.aiBusy = false; L.ai = e && e.code === "rate_limited" ? "Demasiadas peticiones seguidas. Prueba en un minuto." : "No he podido generar la explicación ahora."; render(); } }
}
async function aiGenerate(tid){
  const t = TMAP[tid];
  showModal(`<div class="stack" style="text-align:center">${mascot("happy")}<h2>Creando tu lección…</h2><p class="muted">10 preguntas nuevas sobre el tema ${t.n}: ${esc(t.t)}. Tarda unos segundos.</p></div>`);
  const prompt = `Crea 10 preguntas tipo test NUEVAS, del nivel real del examen de la oposición TAI (Cuerpo de Técnicos Auxiliares de Informática de la Administración del Estado, España, convocatoria 2026), sobre este tema del programa oficial:\n«${t.title}»\nResumen del tema: ${t.cards.map(c => c.l.join(" ")).join(" ")}\nNo repitas ni reformules estas preguntas existentes: ${t.q.map(r => r[0]).join(" | ")}\nReglas: solo datos ciertos con la normativa y la técnica vigentes a noviembre de 2026; si dudas de un dato, no lo uses. Cuatro opciones, una correcta y tres distractores plausibles. Explicación de una frase que cite el artículo o el concepto. Responde SOLO con un array JSON: [{"q":"enunciado","c":"respuesta correcta","w":["incorrecta 1","incorrecta 2","incorrecta 3"],"e":"explicación"}]`;
  try {
    let data = await sampleFn.json(prompt, {modelTier:"default"});
    if (data && !Array.isArray(data)) data = data.preguntas || data.questions || [];
    const items = (Array.isArray(data) ? data : []).filter(x => x && typeof x.q === "string" && typeof x.c === "string" && Array.isArray(x.w) && x.w.length >= 3 && !x.w.slice(0, 3).includes(x.c)).slice(0, 10)
      .map(x => ({q:x.q.trim(), c:String(x.c).trim(), w:x.w.slice(0, 3).map(s => String(s).trim()), e:String(x.e || "").trim()}));
    if (!items.length) throw new Error("vacío");
    const list = state.aiq[tid] || []; const start = list.length; items.forEach(x => list.push(x)); state.aiq[tid] = list;
    registerAI(); save();
    startLesson("ai", {ids:items.map((_, i) => "ai-" + tid + "-" + (start + i)).filter(id => QMAP[id])});
  } catch(e) {
    showModal(`<div class="stack"><h2>No se pudo crear la lección</h2><p class="muted">${e && e.code === "rate_limited" ? "Hay demasiadas peticiones ahora mismo. Inténtalo en un rato." : "La IA no ha devuelto preguntas válidas. Puedes intentarlo otra vez."}</p><button class="btn block" data-act="closeModal">Vale</button></div>`);
  }
}

/* =====================================================================
   REPASO
   ===================================================================== */
function renderReview(app){
  const due = dueIds(), errs = errorIds(), all = allTemaQids(), seen = all.filter(id => state.q[id]).length;
  const big = (n, l) => `<div><b class="num" style="font-size:2rem;font-family:var(--display)">${n}</b><div class="muted small">${l}</div></div>`;
  app.innerHTML = `<div class="stack"><h1>Repaso inteligente</h1>
    <p class="muted" style="margin:0">Lo que fallas vuelve pronto; lo que aciertas se espacia (1, 3, 7, 16 y 35 días). Así se fija en la memoria a largo plazo.</p>
    <div class="card stack"><div class="row" style="justify-content:space-between">${big(due.length, "pendientes hoy")}${big(mastered(), "dominadas")}${big(seen + "/" + all.length, "vistas")}</div>
      <button class="btn block" data-act="review" ${seen ? "" : "disabled"}>${due.length ? "Repasar ahora" : "Repaso libre"}</button>
      <button class="btn ghost block" data-act="reviewQuick" ${seen ? "" : "disabled"}>Repaso exprés (3 preguntas)</button></div>
    <div class="card stack"><h3>Cuaderno de errores</h3><p class="muted small" style="margin:0">${errs.length ? `${errs.length} preguntas que has fallado y aún no dominas.` : "Aquí aparecerán las preguntas que falles hasta que las domines."}</p>
      <button class="btn ghost block" data-act="errors" ${errs.length ? "" : "disabled"}>Practicar mis errores</button>
      ${errs.length ? `<table><tbody>${errs.slice(0, 6).map(id => `<tr><td class="small">${esc(QMAP[id].q)}</td><td class="num small" style="color:var(--ko);white-space:nowrap">${state.q[id].ko}×</td></tr>`).join("")}</tbody></table>` : ""}</div>
    <div class="card"><h3>Chuletas por tema</h3><div class="stack" style="margin-top:10px">${TEMAS.map(t => `<button class="opt" data-act="cheat" data-t="${t.id}"><span class="k" style="width:auto;padding:0 6px">${esc(blockOf(t.b).short.replace("Bloque ", ""))}.${t.n}</span><span>${esc(t.t)}</span></button>`).join("")}</div></div></div>`;
}

/* =====================================================================
   EXAMEN: SIMULACRO OFICIAL, TESTS Y SUPUESTOS
   ===================================================================== */
function renderExam(app){
  const last = state.sims.filter(s => s.kind === "oficial").slice(-1)[0];
  app.innerHTML = `<div class="stack"><h1>Examen</h1>
    <div class="card stack part"><h3>Simulacro oficial</h3><p style="margin:0">${esc(CONV.examen)}</p>
      <div class="row"><button class="btn" data-act="oficial" data-s="s1">Con supuesto II y III</button><button class="btn ghost" data-act="oficial" data-s="s2">Con supuesto II y IV</button></div>
      <p class="muted small" style="margin:0">Referencia: en la convocatoria anterior, la última plaza de acceso general se cubrió con ${CONV.corte.toFixed(2).replace(".", ",")} puntos sobre 100.</p>
      ${last ? `<p class="small" style="margin:0"><b>Tu último simulacro:</b> ${last.total.toFixed(2).replace(".", ",")}/100 (${last.date})</p>` : ""}</div>
    <div class="card stack"><h3>Test a medida</h3>
      <div class="field"><label for="tScope">Qué entra</label><select id="tScope"><option value="all">Todo el programa</option>${BLOQUES.map(b => `<option value="b${b.id}">${b.short}: ${esc(b.name)}</option>`).join("")}${TEMAS.map(t => `<option value="${t.id}">${blockOf(t.b).short} · T${t.n}: ${esc(t.t)}</option>`).join("")}</select></div>
      <div class="field"><label for="tN">Número de preguntas</label><select id="tN"><option>10</option><option selected>20</option><option>40</option><option>80</option></select></div>
      <label class="check" for="tTimed"><input type="checkbox" id="tTimed" checked><span>Con tiempo (72 segundos por pregunta) y penalización</span></label>
      <button class="btn block" data-act="customTest">Empezar test</button></div>
    <div class="card stack"><h3>Supuestos prácticos</h3>${SUPUESTOS.map(s => `<button class="opt" data-act="supPractice" data-s="${s.id}"><span class="k" style="width:auto;padding:0 6px">${esc(s.blocks.replace("Bloques ", ""))}</span><span><b>${esc(s.t)}</b> · 20 preguntas · 30 min</span></button>`).join("")}
      <p class="muted small" style="margin:0">En el examen eliges un supuesto y respondes 20 preguntas sobre un caso.</p></div>
    <div class="card stack"><h3>Convocatoria 2026</h3><ul style="margin:0;padding-left:20px"><li>${esc(CONV.boe)}</li><li>${esc(CONV.plazas)}</li><li>${esc(CONV.plazo)}</li><li>Tasa: ${esc(CONV.tasa)}</li><li>Fecha del examen: pendiente; se publicará con la lista de admitidos.</li></ul></div>
    <p class="note">Consejo: si dudas entre más de dos opciones, déjala en blanco. Si puedes descartar dos, contestar compensa de media.</p></div>`;
}
function spread(ids, n){ const byT = {}; shuffle(ids).forEach(id => (byT[QMAP[id].tema] = byT[QMAP[id].tema] || []).push(id)); const lists = shuffle(Object.values(byT)), out = []; let i = 0; while (out.length < n && lists.some(l => l.length)) { const l = lists[i % lists.length]; if (l.length) out.push(l.shift()); i++; } return out; }
function startSim(kind, cfg){
  let parts = [];
  if (kind === "oficial") {
    let p1 = []; BLOQUES.forEach(b => p1.push(...spread(allTemaQids().filter(id => QMAP[id].b === b.id && !QMAP[id].ai), PART1[b.id])));
    parts = [{name:"Primera parte · Programa", ids:shuffle(p1)}, {name:"Segunda parte · Supuesto: " + SMAP[cfg.sup].t, ids:SMAP[cfg.sup].q.map((_, i) => cfg.sup + "-" + i), sup:cfg.sup}];
  } else if (kind === "test") {
    let pool = allTemaQids();
    if (cfg.scope.startsWith("b") && cfg.scope.length === 2) pool = pool.filter(id => QMAP[id].b === +cfg.scope[1]);
    else if (cfg.scope !== "all") pool = pool.filter(id => QMAP[id].tema === cfg.scope);
    if (!pool.length) return toast("No hay preguntas para esa selección.");
    parts = [{name:"Test", ids:spread(pool, Math.min(cfg.n, pool.length))}];
  } else if (kind === "sup") parts = [{name:"Supuesto: " + SMAP[cfg.sup].t, ids:SMAP[cfg.sup].q.map((_, i) => cfg.sup + "-" + i), sup:cfg.sup}];
  const items = []; parts.forEach((p, pi) => p.ids.forEach(id => items.push({id, part:pi, opts:shuffle([QMAP[id].c, ...QMAP[id].w])})));
  const secs = kind === "oficial" ? 120 * 60 : kind === "sup" ? 30 * 60 : (cfg.timed ? items.length * 72 : 0);
  SIM = {kind, cfg, parts, items, ans:items.map(() => null), i:0, end:secs ? Date.now() + secs * 1000 : 0, done:false, timed:!!secs, penal:kind !== "test" || cfg.timed};
  clearInterval(window.simTimer);
  if (SIM.timed) window.simTimer = setInterval(() => { if (!SIM || SIM.done) return clearInterval(window.simTimer); const left = Math.max(0, Math.ceil((SIM.end - Date.now()) / 1000)); const c = $("#simClock"); if (c) c.textContent = fmtT(left); if (left <= 0) { toast("¡Tiempo! Se entrega el examen."); finishSim(); } }, 1000);
  closeModal(); window.scrollTo(0, 0); render();
}
function renderSim(app){
  const it = SIM.items[SIM.i], q = QMAP[it.id], p = SIM.parts[it.part], answered = SIM.ans.filter(a => a !== null).length;
  const left = SIM.timed ? Math.max(0, Math.ceil((SIM.end - Date.now()) / 1000)) : null, b = q.b ? blockOf(q.b) : {short:"Supuesto", color:"var(--b5)"};
  app.innerHTML = `<div class="lesson"><div class="lhead"><button class="x" data-act="simQuit" aria-label="Abandonar">${ICON.close}</button><div class="bar"><i style="width:${Math.round(SIM.i / SIM.items.length * 100)}%;background:var(--accent)"></i></div>${left !== null ? `<span class="chip timer num" id="simClock">${fmtT(left)}</span>` : ""}</div>
    <div class="lbody"><div class="qkind"><span class="tag" style="background:${b.color}">${esc(b.short)}</span> ${esc(p.name)} · ${SIM.i + 1}/${SIM.items.length} · ${answered} respondidas</div>
    ${p.sup ? `<details class="ctx" ${SIM.ctxOpen ? "open" : ""}><summary>Caso del supuesto</summary><p>${esc(SMAP[p.sup].ctx)}</p></details>` : ""}
    <div class="qtext">${esc(q.q)}</div>
    <div class="opts">${it.opts.map((op, k) => `<button class="opt" data-act="simPick" data-k="${k}" aria-pressed="${SIM.ans[SIM.i] === k}"><span class="k">${"ABCD"[k]}</span><span>${esc(op)}</span></button>`).join("")}</div></div>
    <div class="foot"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="btn ghost sm" data-act="simPrev" ${SIM.i === 0 ? "disabled" : ""}>Anterior</button>
      <button class="link" data-act="simBlank">${SIM.ans[SIM.i] === null ? "En blanco" : "Borrar"}</button>
      ${SIM.i < SIM.items.length - 1 ? `<button class="btn sm" data-act="simNext">Siguiente</button>` : `<button class="btn okb sm" data-act="simFinish">Entregar</button>`}</div>
      <div class="row" style="justify-content:center;margin-top:8px"><button class="link small" data-act="simFinish">Entregar ya</button></div></div></div>`;
}
function scorePart(pi){ let A = 0, E = 0, B = 0; SIM.items.forEach((it, i) => { if (it.part !== pi) return; const a = SIM.ans[i]; if (a === null) B++; else if (it.opts[a] === QMAP[it.id].c) A++; else E++; }); const n = A + E + B, neta = A - (SIM.penal ? E / 3 : 0); return {A, E, B, n, neta, n50:Math.max(0, neta) * 50 / n, n10:Math.max(0, neta) * 10 / n}; }
function finishSim(){
  clearInterval(window.simTimer); SIM.done = true; closeModal();
  SIM.items.forEach((it, i) => { const a = SIM.ans[i]; if (a !== null) grade(it.id, it.opts[a] === QMAP[it.id].c); });
  SIM.res = SIM.parts.map((_, pi) => scorePart(pi));
  const rec = {date:today(), kind:SIM.kind, n:SIM.items.length, parts:SIM.res.map(r => ({A:r.A, E:r.E, B:r.B, n50:Math.round(r.n50 * 100) / 100, n10:Math.round(r.n10 * 100) / 100}))};
  if (SIM.kind === "oficial") rec.total = Math.round((SIM.res[0].n50 + SIM.res[1].n50) * 100) / 100;
  state.sims = state.sims.concat(rec).slice(-40);
  if (!state.planStart) state.planStart = today();
  addXP(SIM.res.reduce((a, r) => a + r.A * 2, 0)); save(); beep("done");
  if (SIM.kind === "oficial" ? (SIM.res[0].n50 >= 25 && SIM.res[1].n50 >= 25) : SIM.res[0].n10 >= 5) confetti();
  render(); window.scrollTo(0, 0);
}
function renderSimResult(app){
  const R = SIM.res, ofi = SIM.kind === "oficial";
  const tot = ofi ? R[0].n50 + R[1].n50 : null, pass = ofi ? R[0].n50 >= 25 && R[1].n50 >= 25 : R[0].n10 >= 5;
  const wrong = SIM.items.map((it, i) => ({it, i})).filter(x => SIM.ans[x.i] !== null && x.it.opts[SIM.ans[x.i]] !== QMAP[x.it.id].c);
  const byBlock = ofi ? BLOQUES.map(b => { const its = SIM.items.map((it, i) => ({it, i})).filter(x => QMAP[x.it.id].b === b.id); const ok = its.filter(x => SIM.ans[x.i] !== null && x.it.opts[SIM.ans[x.i]] === QMAP[x.it.id].c).length; return `<div class="bline"><span class="small">${b.short}</span><div class="bar"><i style="width:${its.length ? ok / its.length * 100 : 0}%;background:${b.color}"></i></div><span class="num small">${ok}/${its.length}</span></div>`; }).join("") : "";
  app.innerHTML = `<div class="stack"><div class="result" style="padding-top:0">${mascot(pass ? "wow" : "happy")}
      <h1 class="num">${ofi ? tot.toFixed(2).replace(".", ",") + " / 100" : R[0].n10.toFixed(2).replace(".", ",") + " / 10"}</h1>
      <p class="muted">${ofi ? (pass ? (tot >= CONV.corte ? "¡Aprobado y por encima de la nota de la última plaza de la convocatoria anterior!" : "Aprobado en ambas partes. Ahora a subir hacia la nota de corte.") : "Hace falta al menos 25 en cada parte. ¡Sigue, vas sumando!") : (SIM.penal ? "Con penalización: aciertos − errores ÷ 3." : "Sin penalización.")}</p></div>
    ${R.map((r, pi) => `<div class="card part"><h3>${esc(SIM.parts[pi].name)}</h3><div class="tiles" style="margin:10px 0 0"><div class="tile-s"><span>Aciertos</span><b class="num okp">${r.A}</b></div><div class="tile-s"><span>Errores</span><b class="num kop">${r.E}</b></div><div class="tile-s"><span>En blanco</span><b class="num">${r.B}</b></div></div>${ofi ? `<p style="margin:10px 0 0"><b class="num ${r.n50 >= 25 ? "okp" : "kop"}">${r.n50.toFixed(2).replace(".", ",")} / 50</b> <span class="muted small">(mínimo 25)</span></p>` : ""}</div>`).join("")}
    ${ofi ? `<div class="card stack"><h3>Primera parte por bloques</h3>${byBlock}</div>` : ""}
    ${wrong.length ? `<div class="card"><h3>Revisa tus fallos (${wrong.length})</h3><div class="stack" style="margin-top:10px">${wrong.map(x => { const q = QMAP[x.it.id]; return `<div><b>${esc(q.q)}</b><div class="small kop">Tu respuesta: ${esc(x.it.opts[SIM.ans[x.i]])}</div><div class="small okp">Correcta: ${esc(q.c)}</div><div class="small muted">${esc(q.e)}</div></div>`; }).join("")}</div><p class="note">Se han añadido a tu repaso y a tu cuaderno de errores.</p></div>` : ""}
    <button class="btn block" data-act="simReset">Volver a Examen</button><button class="btn ghost block" data-act="simHome">Ir al inicio</button></div>`;
}

/* =====================================================================
   PLAN
   ===================================================================== */
function renderPlan(app){
  const p = plan();
  app.innerHTML = `<div class="stack"><h1>Plan de estudio</h1>
    ${countdownCard()}
    <div class="card"><p style="margin:0">Los temas se alternan entre bloques para que no te aburras: un día legislación, otro técnico. ${p.learnWeeks} semanas de aprendizaje (${p.perWeek} temas por semana)${p.totalWeeks > p.learnWeeks ? ` y ${p.totalWeeks - p.learnWeeks} de repaso final con simulacros` : ""}.${p.estimated ? " <b>Fecha del examen aún sin publicar:</b> el plan usa 26 semanas; cámbiala cuando salga." : ""}</p>
      <p class="muted small" style="margin:8px 0 0">Empezados: <b class="num">${p.started}/34</b>. Según el plan, a estas alturas: <b class="num">${p.expected}</b>.</p></div>
    <div class="card">${p.weeks.map(w => { const now = w.w === p.curWeek;
      return `<div class="week${now ? " now" : ""}"><div><b>Sem. ${w.w + 1}</b><div class="muted small">${new Date(fromDayNum(w.from) + "T12:00:00").toLocaleDateString("es-ES", {day:"numeric", month:"short"})}</div></div><div>${w.temas.length ? w.temas.map(id => { const t = TMAP[id], st = (state.temas[id] || {}).lvl; return `<button class="pill ${st ? "done" : now ? "cur" : ""}" data-act="tema" data-t="${id}">${st ? "✓ " : ""}${blockOf(t.b).short.replace("Bloque ", "")}.${t.n} ${esc(t.t)}</button>`; }).join("") : `<span class="muted small">Repaso de errores y un simulacro oficial completo.</span>`}</div></div>`; }).join("")}</div>
    <button class="link" data-act="resetPlan">Empezar el plan desde esta semana</button></div>`;
}

/* =====================================================================
   PROGRESO
   ===================================================================== */
function renderStats(app){
  const t = dayNum(); let cells = ""; const startD = t - 27 - ((new Date(fromDayNum(t - 27) + "T12:00:00").getDay() + 6) % 7);
  for (let d = startD; d <= t; d++) { const x = state.days[fromDayNum(d)] || 0, l = x === 0 ? "" : x < state.goal / 2 ? "l1" : x < state.goal ? "l2" : "l3"; cells += `<i class="${l}${d === t ? " today" : ""}" title="${fromDayNum(d)}: ${x} XP"></i>`; }
  const all = allTemaQids(), acc = accOf(all);
  const tile = (n, l, c) => `<div class="card"><b class="num" style="font-size:1.8rem;font-family:var(--display);color:${c}">${n}</b><div class="muted small">${l}</div></div>`;
  const mcls = p => p === 0 ? "" : p < 25 ? "m1" : p < 50 ? "m2" : p < 75 ? "m3" : "m4";
  const sims = state.sims.slice().reverse();
  app.innerHTML = `<div class="stack"><h1>Tu progreso</h1>
    <div class="statgrid">${tile(liveStreak(), `días de racha (mejor: ${state.best})`, "var(--flame)")}${tile(state.xp, "XP totales", "var(--warn)")}${tile(mastered(), `preguntas dominadas de ${all.length}`, "var(--ok)")}${tile(acc === null ? "—" : acc + "%", "acierto global", "var(--accent)")}</div>
    <div class="card stack"><h3>Mapa de los 34 temas</h3><p class="muted small" style="margin:0">Color según tu dominio real. Toca un tema para estudiarlo.</p>
      ${BLOQUES.map(b => `<div><div class="small" style="font-weight:700;margin:6px 0">${b.short}</div><div class="tgrid">${b.temas.map(tm => { const p = temaProgress(tm); return `<button class="tcell ${mcls(p)}" data-act="tema" data-t="${tm.id}" title="${esc(tm.t)}">T${tm.n}<small class="num">${p}%</small></button>`; }).join("")}</div></div>`).join("")}</div>
    <div class="card stack"><h3>Acierto por bloque</h3>${BLOQUES.map(b => { const a = accOf(all.filter(id => QMAP[id].b === b.id)); return `<div class="bline"><span class="small">${b.short}</span><div class="bar"><i style="width:${a || 0}%;background:${b.color}"></i></div><span class="num">${a === null ? "—" : a + "%"}</span></div>`; }).join("")}</div>
    <div class="card"><h3>Últimas 4 semanas</h3><div class="row muted small" style="justify-content:space-between;margin:8px 0 6px"><span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span></div><div class="heat">${cells}</div></div>
    ${sims.length ? `<div class="card"><h3>Exámenes</h3><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Resultado</th></tr></thead><tbody>${sims.map(s => `<tr class="num"><td>${s.date}</td><td>${s.kind === "oficial" ? "Simulacro oficial" : s.kind === "sup" ? "Supuesto" : "Test " + s.n}</td><td>${s.kind === "oficial" ? `<b style="color:${s.parts[0].n50 >= 25 && s.parts[1].n50 >= 25 ? "var(--ok)" : "var(--ko)"}">${s.total.toFixed(2)}</b>/100 (${s.parts[0].n50.toFixed(1)} + ${s.parts[1].n50.toFixed(1)})` : `<b>${s.parts[0].n10.toFixed(2)}</b>/10`}</td></tr>`).join("")}</tbody></table></div>` : ""}
  </div>`;
}

/* =====================================================================
   AJUSTES
   ===================================================================== */
function seg(key, opts){ return `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="set" data-k="${key}" data-v="${v}" aria-pressed="${String(state.settings[key]) === String(v)}">${l}</button>`).join("")}</div>`; }
function renderSettings(app){
  const s = state.settings, flags = Object.keys(state.flags).length, ai = Object.values(state.aiq).reduce((a, l) => a + l.filter(Boolean).length, 0);
  app.innerHTML = `<div class="stack"><h1>Ajustes</h1>
    <div class="card"><h3>Examen y ritmo</h3>
      <div class="set"><label>Fecha del examen<div class="muted small">${state.examDate ? fmtDate(state.examDate) : "Pendiente de publicar"}</div></label><button class="btn ghost sm" data-act="setDate">${state.examDate ? "Cambiar" : "Poner fecha"}</button></div>
      <div class="set"><label>Meta diaria</label><div class="seg" role="group">${[[10,"Suave"],[30,"Normal"],[60,"Intensa"],[100,"Máxima"]].map(([v, l]) => `<button data-act="goal" data-v="${v}" aria-pressed="${state.goal === v}">${l} · ${v}</button>`).join("")}</div></div>
      <div class="set"><label for="sHearts">Modo vidas (5 fallos por lección)<div class="muted small">Desactivado = sin presión</div></label><input type="checkbox" class="switch" id="sHearts" data-act="toggle" data-k="hearts" ${s.hearts ? "checked" : ""}></div>
      <div class="set"><label for="sSound">Sonidos</label><input type="checkbox" class="switch" id="sSound" data-act="toggle" data-k="sound" ${s.sound ? "checked" : ""}></div></div>
    <div class="card"><h3>Lectura y concentración</h3>
      <div class="set"><label>Tipo de letra</label>${seg("font", [["lexend","Lexend"],["atkinson","Hiperlegible"],["system","Sistema"]])}</div>
      <div class="set"><label>Tamaño del texto</label>${seg("size", [[15,"A−"],[17,"A"],[20,"A+"],[23,"A++"]])}</div>
      <div class="set"><label for="sCalm">Modo calma<div class="muted small">Sin animaciones ni confeti</div></label><input type="checkbox" class="switch" id="sCalm" data-act="toggle" data-k="calm" ${s.calm ? "checked" : ""}></div>
      <div class="set"><label>Tema</label>${seg("theme", [["auto","Auto"],["light","Claro"],["dark","Oscuro"]])}</div></div>
    <div class="card stack"><h3>Contenido</h3>
      <p class="muted small" style="margin:0">${Object.keys(QMAP).filter(id => !QMAP[id].ai).length} preguntas oficiales de la app · ${ai} creadas con IA · ${flags} marcadas como erróneas (no salen).</p>
      <div class="row">${flags ? `<button class="btn ghost sm" data-act="clearFlags">Volver a mostrar las marcadas</button>` : ""}${ai ? `<button class="btn ghost sm" data-act="clearAI">Borrar preguntas de IA</button>` : ""}</div></div>
    <div class="card stack"><h3>Tu progreso</h3><p class="muted small" style="margin:0">${syncState === "ok" ? "Se guarda en tu cuenta de Claude y se sincroniza entre el móvil y el ordenador." : window.claude ? "Se guarda en este dispositivo y se sincroniza con tu cuenta cuando hay conexión." : "Se guarda en este móvil. Para pasarlo a otro dispositivo (o desde la versión de Claude), usa la copia de seguridad."}</p>
      <div class="row"><button class="btn ghost sm" data-act="export">Copiar copia de seguridad</button><button class="btn ghost sm" data-act="importOpen">Restaurar copia</button></div>
      <button class="link" style="align-self:flex-start;color:var(--ko)" data-act="resetAsk">Borrar todo el progreso</button></div>
    <p class="note">PasoTAI · versión personal. Contenido elaborado a partir de tu temario y del programa de la convocatoria (${CONV.boe}). Ante cualquier duda, manda el BOE.</p></div>`;
}
function dateModal(){
  showModal(`<div class="stack"><h2>Fecha del examen</h2><p class="muted small" style="margin:0">Se publicará junto con la lista provisional de admitidos. El plan se recalcula solo.</p>
    <div class="field"><label for="exDate">Fecha</label><input type="date" id="exDate" min="${today()}" value="${state.examDate || ""}"></div>
    <button class="btn block" data-act="saveDate">Guardar</button>${state.examDate ? `<button class="link" data-act="clearDate">Quitar la fecha</button>` : ""}<button class="link" data-act="closeModal">Cancelar</button></div>`);
}

/* =====================================================================
   EVENTOS
   ===================================================================== */
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { if (SIM && !SIM.done) return; SIM = null; return go(g.dataset.go); }
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act;
  if (a === "scrim") { if (e.target === el) closeModal(); return; }
  switch (a) {
    case "closeModal": closeModal(); break;
    case "focus": toggleFocus(); break;
    case "conv": showModal(`<div class="stack"><h2>Convocatoria TAI 2026</h2><ul style="margin:0;padding-left:20px"><li>${esc(CONV.boe)}</li><li>${esc(CONV.plazas)}</li><li>${esc(CONV.plazo)}</li><li>Tasa: ${esc(CONV.tasa)}</li></ul><p class="muted small" style="margin:0">${esc(CONV.examen)}</p><button class="btn block" data-act="closeModal">Entendido</button></div>`); break;
    case "tema": openTema(el.dataset.t); break;
    case "startTema": startLesson("lesson", {tema:el.dataset.t}); break;
    case "temaTest": startSim("test", {scope:el.dataset.t, n:999, timed:false}); break;
    case "cheat": { const t = TMAP[el.dataset.t]; showModal(`<div class="stack"><div class="qkind">${blockOf(t.b).short} · Tema ${t.n}${t.isNew ? ' <span class="newtag">NUEVO 2026</span>' : ""}</div><p class="small muted" style="margin:0">${esc(t.title)}</p>${cheatHTML(t)}<button class="btn block" data-act="startTema" data-t="${t.id}">Practicar este tema</button><button class="link" data-act="closeModal">Cerrar</button></div>`); break; }
    case "aiGen": aiGenerate(el.dataset.t); break;
    case "today": if (dueIds().length >= 5) startLesson("review"); else startLesson("lesson", {tema:nextTema().id}); break;
    case "quick": if (dueIds().length) startLesson("review", {quick:true}); else startLesson("lesson", {tema:nextTema().id, quick:true}); break;
    case "review": startLesson("review"); break;
    case "reviewQuick": startLesson("review", {quick:true}); break;
    case "errors": startLesson("errors"); break;
    case "cheatDone": L.cheat = false; state.temas[L.tema.id] = Object.assign(state.temas[L.tema.id] || {lvl:0}, {seen:true}); save(); render(); break;
    case "quit": showModal(`<div class="stack" style="text-align:center">${mascot("sad")}<h2>¿Seguro que quieres salir?</h2><p class="muted">Perderás el progreso de esta lección. ¡Te queda poco!</p><button class="btn block" data-act="closeModal">Seguir aprendiendo</button><button class="link" style="color:var(--ko)" data-act="quitYes">Salir</button></div>`); break;
    case "quitYes": closeModal(); L = null; render(); break;
    case "pick": if (L && !L.checked) { L.sel = +el.dataset.k; render(); } break;
    case "check": checkAnswer(); break;
    case "next": nextItem(); break;
    case "explain": explainAI(); break;
    case "flag": { const id = L.items[L.i].id; state.flags[id] = true; save(); toast("Marcada: no volverá a salir. Puedes recuperarla en Ajustes."); break; }
    case "tile": tapTile(el.dataset.side, +el.dataset.i); break;
    case "again": { const k = el.dataset.kind; if (k === "lesson" && el.dataset.t) startLesson("lesson", {tema:el.dataset.t}); else if (k === "review") startLesson("review"); else if (k === "errors") startLesson("errors"); else startLesson("lesson", {tema:nextTema().id}); break; }
    case "oficial": startSim("oficial", {sup:el.dataset.s}); break;
    case "supPractice": startSim("sup", {sup:el.dataset.s}); break;
    case "customTest": startSim("test", {scope:$("#tScope").value, n:+$("#tN").value, timed:$("#tTimed").checked}); break;
    case "simPick": SIM.ans[SIM.i] = +el.dataset.k; SIM.ctxOpen = !!document.querySelector("details.ctx[open]"); render(); break;
    case "simBlank": SIM.ans[SIM.i] = null; render(); break;
    case "simNext": SIM.ctxOpen = !!document.querySelector("details.ctx[open]"); SIM.i = Math.min(SIM.items.length - 1, SIM.i + 1); render(); window.scrollTo(0, 0); break;
    case "simPrev": SIM.i = Math.max(0, SIM.i - 1); render(); break;
    case "simFinish": { const blank = SIM.ans.filter(x => x === null).length; showModal(`<div class="stack"><h2>¿Entregar?</h2><p class="muted">${blank ? `Tienes ${blank} pregunta${blank > 1 ? "s" : ""} en blanco (no restan).` : "Has respondido todas las preguntas."}</p><button class="btn block" data-act="simFinishYes">Entregar</button><button class="link" data-act="closeModal">Seguir revisando</button></div>`); break; }
    case "simFinishYes": closeModal(); finishSim(); break;
    case "simQuit": showModal(`<div class="stack"><h2>¿Abandonar?</h2><p class="muted">No se guardará ningún resultado.</p><button class="btn block" data-act="closeModal">Continuar</button><button class="link" style="color:var(--ko)" data-act="simQuitYes">Abandonar</button></div>`); break;
    case "simQuitYes": closeModal(); clearInterval(window.simTimer); SIM = null; render(); break;
    case "simReset": SIM = null; view = "exam"; render(); break;
    case "simHome": SIM = null; go("home"); break;
    case "setDate": dateModal(); break;
    case "saveDate": { const v = $("#exDate").value; if (!v) return toast("Elige una fecha"); state.examDate = v; if (!state.planStart) state.planStart = today(); save(); closeModal(); render(); toast("Fecha guardada: el plan se ha recalculado"); break; }
    case "clearDate": state.examDate = null; save(); closeModal(); render(); break;
    case "resetPlan": state.planStart = today(); save(); render(); toast("Plan recalculado desde hoy"); break;
    case "goal": state.goal = +el.dataset.v; save(); render(); break;
    case "set": { const k = el.dataset.k, v = el.dataset.v; state.settings[k] = k === "size" ? +v : v; applySettings(); save(); render(); break; }
    case "clearFlags": state.flags = {}; save(); render(); break;
    case "clearAI": state.aiq = {}; Object.keys(state.q).forEach(k => { if (k.startsWith("ai-")) delete state.q[k]; }); registerAI(); save(); render(); break;
    case "export": { const txt = JSON.stringify(state); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast("Copia de seguridad copiada."), () => showModal(`<div class="stack"><h2>Copia de seguridad</h2><textarea readonly>${esc(txt)}</textarea><button class="btn block" data-act="closeModal">Hecho</button></div>`)); break; }
    case "importOpen": showModal(`<div class="stack"><h2>Restaurar copia</h2><p class="muted small">Pega el texto de tu copia. Sustituirá el progreso actual.</p><textarea id="importTxt" aria-label="Copia de seguridad"></textarea><button class="btn block" data-act="importDo">Restaurar</button><button class="link" data-act="closeModal">Cancelar</button></div>`); break;
    case "importDo": { try { const s = JSON.parse($("#importTxt").value); if (!s || typeof s !== "object" || !("xp" in s)) throw 0; state = migrate(s); registerAI(); applySettings(); save(); closeModal(); toast("Progreso restaurado"); go("home"); } catch(err) { toast("Ese texto no es una copia válida"); } break; }
    case "resetAsk": showModal(`<div class="stack"><h2>¿Borrar todo el progreso?</h2><p class="muted">Se perderán XP, racha, repasos, preguntas de IA y exámenes. No se puede deshacer.</p><button class="btn kob block" data-act="resetYes">Sí, borrar todo</button><button class="link" data-act="closeModal">Cancelar</button></div>`); break;
    case "resetYes": { const st = state.settings, ed = state.examDate; state = fresh(); state.settings = st; state.examDate = ed; registerAI(); save(); closeModal(); toast("Progreso borrado"); go("home"); break; }
  }
});
document.addEventListener("change", e => { const el = e.target.closest('[data-act="toggle"]'); if (!el) return; state.settings[el.dataset.k] = el.checked; applySettings(); save(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("#modal").innerHTML) return closeModal();
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $("#modal").innerHTML) return;
  if (L && !L.cheat) {
    const it = L.items[L.i];
    if (it.type === "mc" && !L.checked && /^[1-4]$/.test(e.key) && +e.key <= it.opts.length) { L.sel = +e.key - 1; render(); }
    else if (e.key === "Enter") { e.preventDefault(); if (it.type === "mc" && !L.checked) checkAnswer(); else if (L.checked || (it.type === "match" && it.done.size === it.pairs.length)) nextItem(); }
  } else if (L && L.cheat && e.key === "Enter") { e.preventDefault(); L.cheat = false; render(); }
  else if (SIM && !SIM.done) {
    const k = {"1":0,"2":1,"3":2,"4":3,"a":0,"b":1,"c":2,"d":3}[e.key.toLowerCase()];
    if (k !== undefined) { SIM.ans[SIM.i] = k; render(); }
    else if (e.key === "ArrowRight" || e.key === "Enter") { if (SIM.i < SIM.items.length - 1) { SIM.i++; render(); } }
    else if (e.key === "ArrowLeft") { SIM.i = Math.max(0, SIM.i - 1); render(); }
  }
});

applySettings();
render();
