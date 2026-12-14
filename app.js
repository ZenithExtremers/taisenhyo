/* 対戦表：大会（トーナメント・敗者復活・リーグ・リーグ→決勝T・勝ち抜き・スイス式）、練習の総当たり、審判モード、個人ページ */
(function () {
'use strict';
const VER = '1.4.0', KEY = 'ore-no-taisenhyo';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad2 = n => String(n).padStart(2, '0');
const day = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const md = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
const base = () => ({ v: 1, tab: 'ev', pl: [], tech: ['面', '小手', '胴', '足', '突き'], rule: { pts: 1, sec: 60, draw: false }, ev: [], m: [], imp: false });
let D; try { D = Object.assign(base(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { D = base(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast('保存がいっぱいです'); } };
const main = $('#main'); let view = null; /* 開いている大会のid・選手名 */

/* ---- 俺の道具箱からの引っ越し（同じgithub.ioなので保存が読める） ---- */
/* v1.1.0：標準の試合時間を1分に */
if (!D.r60) { D.r60 = 1; D.rule.sec = 60; save(); }
(function imp() {
  if (D.imp) return; D.imp = true;
  try { const o = JSON.parse(localStorage.getItem('ore-no-dougubako')) || {}; for (const n of o.mem || []) if (!D.pl.includes(n)) D.pl.push(n);
    for (const r of o.rec || []) D.m.push({ id: uid(), a: r.a, b: r.b, sa: r.w === 'a' ? 1 : 0, sb: r.w === 'b' ? 1 : 0, w: r.w, tk: [], t: r.t, ev: '', k: '', memo: r.m || '' }); } catch (e) { }
  save();
})();

/* ---- 小物 ---- */
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
let A = null; const au = () => { try { A = A || new (window.AudioContext || window.webkitAudioContext)(); if (A.state === 'suspended') A.resume(); } catch (e) { } return A; };
function tone(f, d, dl = 0, ty = 'triangle', v = .12) { const a = au(); if (!a) return; const t = a.currentTime + dl, o = a.createOscillator(), g = a.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d); }
const sTap = () => tone(620, .05, 0, 'triangle', .05), sGood = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, i * .08)), sPt = () => { tone(1320, .12, 0, 'square', .07); tone(1760, .18, .08, 'square', .06); }, sBuzz = () => tone(220, .9, 0, 'sawtooth', .15);
document.addEventListener('pointerdown', () => au(), { once: true });
function sheet(html) { const s = document.createElement('div'); s.className = 'sheet'; s.innerHTML = `<div>${html}</div>`; s.onclick = e => { if (e.target === s) s.remove(); }; document.body.appendChild(s); return s; }
function ask(q, y, f) { const s = sheet(`<p style="font-size:16px;line-height:1.6;margin:6px 0 14px">${q}</p><div class="row"><button class="btn sub" id="an">やめる</button><button class="btn" id="ay">${y}</button></div>`); $('#an', s).onclick = () => s.remove(); $('#ay', s).onclick = () => { s.remove(); f(); }; }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ruleTxt = r => `${r.pts === 1 ? '1本勝負' : `${r.pts}本先取`}・${r.sec ? `${Math.floor(r.sec / 60)}分${r.sec % 60 ? r.sec % 60 + '秒' : ''}` : '時間なし'}`;
const win = m => m.w === 'a' ? m.a : m.w === 'b' ? m.b : null, lose = m => m.w === 'a' ? m.b : m.w === 'b' ? m.a : null;
const score = m => `${m.sa}-${m.sb}`;

const names = v => v.split(/[\s,、，]+/).map(x => x.trim()).filter(Boolean).map(x => x.slice(0, 16));
/* ================= レートと個人成績 ================= */
function rating() {
  const R = {}, g = n => R[n] === undefined ? (R[n] = 1500) : R[n];
  for (const m of D.m.slice().sort((x, y) => x.t - y.t)) { const ra = g(m.a), rb = g(m.b), ea = 1 / (1 + Math.pow(10, (rb - ra) / 400)), sa = m.w === 'a' ? 1 : m.w === 'b' ? 0 : .5; R[m.a] = ra + 32 * (sa - ea); R[m.b] = rb + 32 * ((1 - sa) - (1 - ea)); }
  return R;
}
function person(n) {
  const ms = D.m.filter(m => m.a === n || m.b === n).sort((x, y) => x.t - y.t), o = { w: 0, l: 0, d: 0, pf: 0, pa: 0, cur: 0, best: 0, tf: {}, ta: {}, vs: {}, ms };
  let run = 0;
  for (const m of ms) { const me = m.a === n ? 'a' : 'b', op = me === 'a' ? m.b : m.a, v = o.vs[op] || (o.vs[op] = { w: 0, l: 0, d: 0 });
    o.pf += me === 'a' ? m.sa : m.sb; o.pa += me === 'a' ? m.sb : m.sa;
    if (m.w === 'd') { o.d++; v.d++; run = 0; } else if (m.w === me) { o.w++; v.w++; run++; o.best = Math.max(o.best, run); } else { o.l++; v.l++; run = 0; }
    for (const [s, t] of m.tk || []) { const k = s === me ? o.tf : o.ta; k[t] = (k[t] || 0) + 1; } }
  o.cur = run; return o;
}
/* 大会の優勝者 */
function champOf(ev) { const s = state(ev); return s && s.champ || null; }

/* ================= 試合の記録 ================= */
const evOf = id => D.ev.find(e => e.id === id);
const mOf = (ev, k) => D.m.find(m => m.ev === ev.id && m.k === k);
/* 試合をひらく：結果だけ入れるか、審判モードか */
function openMatch(o) { /* o = { a, b, ev, k, draw, done(m) } */
  const ex = o.ev ? mOf(evOf(o.ev), o.k) : null, rule = o.ev ? evOf(o.ev).rule : D.rule;
  const s = sheet(`<div class="vs"><b class="a">${esc(o.a)}</b><i>対</i><b>${esc(o.b)}</b></div>${ex ? `<p class="note" style="text-align:center;margin-bottom:10px">記録ずみ：${ex.w === 'd' ? '引き分け' : esc(win(ex)) + 'の勝ち'}（${score(ex)}）</p>` : ''}<p class="note" style="text-align:center;margin-bottom:10px">${ruleTxt(rule)}${o.draw ? '・引き分けあり' : ''}</p>
  <div style="display:grid;gap:10px"><button class="btn" id="mr">審判モードで始める</button><button class="btn sub" id="mq">結果だけ入れる</button>${ex ? '<button class="btn sub" id="md">この記録を消す</button>' : ''}</div>`);
  $('#mr', s).onclick = () => { s.remove(); referee(o, rule); };
  $('#mq', s).onclick = () => { s.remove(); quick(o, rule, ex); };
  if (ex) $('#md', s).onclick = () => { s.remove(); ask('この試合の記録を消しますか？（この先の組み合わせも変わります）', '消す', () => { D.m = D.m.filter(m => m !== ex); if (o.ev) clean(evOf(o.ev)); save(); render(); }); };
}
function quick(o, rule, ex) {
  let sa = ex ? ex.sa : 0, sb = ex ? ex.sb : 0, pick = ex ? ex.w : null;
  const s = sheet(''), box = s.firstChild;
  const draw = () => {
    const tie = sa === sb; if (!tie) pick = sa > sb ? 'a' : 'b'; else if (pick !== 'd' && pick !== 'a' && pick !== 'b') pick = o.draw ? 'd' : null;
    box.innerHTML = `<div class="vs"><b class="a">${esc(o.a)}</b><i>対</i><b>${esc(o.b)}</b></div><div class="row"><div class="step"><button data-s="a-">−</button><b>${sa}</b><button data-s="a+">＋</button></div><div class="step"><button data-s="b-">−</button><b>${sb}</b><button data-s="b+">＋</button></div></div>
    ${tie ? `<p class="note" style="margin:12px 0 6px;text-align:center">同点。${o.draw ? '引き分けか、判定で勝った方を選ぶ' : '判定で勝った方を選ぶ'}</p><div class="chips" style="justify-content:center"><button class="chip ${pick === 'a' ? 'on' : ''}" data-p="a">${esc(o.a)}の判定勝ち</button>${o.draw ? `<button class="chip ${pick === 'd' ? 'on' : ''}" data-p="d">引き分け</button>` : ''}<button class="chip ${pick === 'b' ? 'on' : ''}" data-p="b">${esc(o.b)}の判定勝ち</button></div>` : `<p style="text-align:center;margin:12px 0;font-weight:800">${esc(pick === 'a' ? o.a : o.b)}の勝ち</p>`}
    <input type="text" id="qm" maxlength="60" placeholder="メモ（反省・見どころ）" value="${esc(ex ? ex.memo : '')}"><div style="height:12px"></div><button class="btn" id="qs" ${pick ? '' : 'disabled'}>記録する</button>`;
    $$('[data-s]', box).forEach(b => b.onclick = () => { const [k, d] = [b.dataset.s[0], b.dataset.s[1]]; if (k === 'a') sa = Math.max(0, sa + (d === '+' ? 1 : -1)); else sb = Math.max(0, sb + (d === '+' ? 1 : -1)); sTap(); draw(); });
    $$('[data-p]', box).forEach(b => b.onclick = () => { pick = b.dataset.p; draw(); });
    $('#qs', box).onclick = () => { s.remove(); finish(o, { sa, sb, w: pick, tk: ex ? ex.tk : [], memo: $('#qm', box) ? $('#qm', box).value.trim() : '', dur: 0 }); };
  }; draw();
}
function finish(o, r) {
  const ev = o.ev ? evOf(o.ev) : null, old = ev ? mOf(ev, o.k) : null;
  if (old) D.m = D.m.filter(m => m !== old);
  const m = { id: uid(), a: o.a, b: o.b, sa: r.sa, sb: r.sb, w: r.w, tk: r.tk || [], t: Date.now(), ev: o.ev || '', k: o.k || '', memo: r.memo || '', dur: r.dur || 0 };
  const before = ev ? state(ev).champ : null;
  D.m.push(m); for (const n of [o.a, o.b]) if (!D.pl.includes(n)) D.pl.push(n);
  if (ev) clean(ev); save(); sGood(); toast(r.w === 'd' ? '引き分けを記録' : `${win(m)}の勝ちを記録`);
  if (o.done) o.done(m); render();
  if (ev && !old) setTimeout(() => afterRec(ev, before), 350);
  if (!ev && o.pr && D.tab === 'pr') setTimeout(afterPr, 350);
}

/* ================= 審判モード ================= */
function referee(o, rule) {
  const R = $('#ref'); let sa = 0, sb = 0, tk = [], sec = rule.sec || 0, left = sec * 1000, run = false, last = 0, raf = 0, ended = false, t0 = Date.now();
  R.hidden = false; try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { R._lock = l; }).catch(() => { }); } catch (e) { }
  const fmt = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
  const close = () => { cancelAnimationFrame(raf); R.hidden = true; R.innerHTML = ''; if (R._lock) R._lock.release().catch(() => { }); };
  const draw = () => {
    R.innerHTML = `<div class="top"><b>${o.ev ? esc(evOf(o.ev).n) + '<br>' : ''}${ruleTxt(rule)}</b><button id="zx">やめる</button></div>
    <div class="clk ${run ? 'run' : ''} ${sec && left <= 0 ? 'end' : ''}" id="zc">${sec ? fmt(left) : '−:−−'}</div>
    <div class="tc">${sec ? `<button class="${run ? '' : 'go'}" id="zs">${run ? '止める' : left < sec * 1000 ? '再開' : '始め'}</button><button id="zt">時間を戻す</button><button id="zo">延長1分</button>` : ''}</div>
    <div class="sides">${['a', 'b'].map(k => `<div class="sd ${k}"><div class="nm">${k === 'a' ? '赤　' : '白　'}${esc(o[k])}</div><div class="pt">${k === 'a' ? sa : sb}</div><div class="gt">${tk.filter(x => x[0] === k).map(x => x[1]).join('・')}</div><div class="tl">${D.tech.map(t => `<button data-k="${k}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}<button data-k="${k}" data-t="">一本</button></div></div>`).join('')}</div>
    <div class="bt"><button id="zu">1つ戻す</button><button id="zj">判定・決着</button><button class="sv" id="zv">記録する</button></div>`;
    $('#zx').onclick = () => (sa || sb) ? confirmIn('記録せずにやめますか？', close) : close();
    if ($('#zs')) $('#zs').onclick = () => { run = !run; last = performance.now(); if (run) { tone(880, .25); loop(); } draw(); };
    if ($('#zt')) $('#zt').onclick = () => { run = false; left = sec * 1000; draw(); };
    if ($('#zo')) $('#zo').onclick = () => { left = Math.max(0, left) + 60e3; draw(); };
    $$('[data-k]', R).forEach(b => b.onclick = () => { if (ended) return; const k = b.dataset.k; if (k === 'a') sa++; else sb++; tk.push([k, b.dataset.t || '一本']); sPt(); if (navigator.vibrate) navigator.vibrate(40); if (rule.pts && (sa >= rule.pts || sb >= rule.pts)) { run = false; return over(sa > sb ? 'a' : 'b'); } draw(); });
    $('#zu').onclick = () => { const x = tk.pop(); if (!x) return; if (x[0] === 'a') sa--; else sb--; draw(); };
    $('#zj').onclick = () => { run = false; over(null); };
    $('#zv').onclick = () => { run = false; over(sa > sb ? 'a' : sb > sa ? 'b' : null); };
  };
  const confirmIn = (q, f) => { const d = document.createElement('div'); d.className = 'over'; d.innerHTML = `<div><p style="font-size:17px">${q}</p><div class="g"><button class="sv" id="cy">はい</button><button id="cn">いいえ</button></div></div>`; R.appendChild(d); $('#cy', d).onclick = f; $('#cn', d).onclick = () => d.remove(); };
  const loop = () => { cancelAnimationFrame(raf); const f = now => { if (!run) return; left -= now - last; last = now; const c = $('#zc'); if (c) c.textContent = fmt(Math.max(0, left)); if (left <= 0) { left = 0; run = false; sBuzz(); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); draw(); return over(sa > sb ? 'a' : sb > sa ? 'b' : null, true); } raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const over = (w, timeup) => {
    ended = true; if (w) sGood(); draw(); const d = document.createElement('div'); d.className = 'over';
    d.innerHTML = w ? `<div><p>${timeup ? 'それまで！' : '勝負あり'}</p><b>${esc(o[w])}の勝ち</b><p>${sa} − ${sb}</p><div class="g"><button class="sv" id="ok">記録する</button><button id="bk">戻る（続ける）</button></div></div>`
      : `<div><p>${timeup ? 'それまで！' : '判定'}　${sa} − ${sb}</p><b>${sa === sb ? '同点' : '判定'}</b><div class="g"><button id="ja" style="background:#7d1a14">赤　${esc(o.a)}の勝ち</button><button id="jb" style="background:#e9e4d8;color:#111">白　${esc(o.b)}の勝ち</button>${o.draw ? '<button id="jd">引き分け</button>' : ''}<button id="jo">延長1分</button><button id="bk">戻る</button></div></div>`;
    R.appendChild(d);
    const done = ww => { close(); finish(o, { sa, sb, w: ww, tk, memo: '', dur: Math.round((Date.now() - t0) / 1000) }); };
    if ($('#ok', d)) $('#ok', d).onclick = () => done(w);
    if ($('#ja', d)) { $('#ja', d).onclick = () => done('a'); $('#jb', d).onclick = () => done('b'); if ($('#jd', d)) $('#jd', d).onclick = () => done('d'); $('#jo', d).onclick = () => { ended = false; left = 60e3; if (!sec) sec = 60; d.remove(); draw(); }; }
    $('#bk', d).onclick = () => { ended = false; d.remove(); draw(); };
  };
  draw();
}

/* ================= 大会の形式 ================= */
const FMT = {
  se: ['トーナメント', '負けたら終わり。3位決定戦もつけられる'],
  de: ['敗者復活トーナメント', '2回負けたら終わり（ダブルエリミネーション）'],
  rr: ['総当たり（リーグ戦）', '全員と1回ずつ。勝ち点で順位'],
  gl: ['リーグ→決勝トーナメント', '予選リーグの上位が決勝トーナメントへ'],
  koh: ['勝ち抜き戦', '勝った人が残り、次の挑戦者と戦う'],
  team: ['団体勝ち抜き戦', '2チームの先鋒から。勝った人が残る'],
  sw: ['スイス式', '同じくらいの成績の人どうしを毎回組む'],
};
/* ---- トーナメントの組み方：ノードの列 { id, s:[src,src], lab, sec } src = {p:名前|null} か {m:id, r:'w'|'l'} ---- */
function seedOrder(n) { let s = [0]; while (s.length < n) { const m = s.length * 2, nx = []; for (const x of s) nx.push(x, m - 1 - x); s = nx; } return s; }
const rname = (r, n) => r === n - 1 ? '決勝' : r === n - 2 ? '準決勝' : r === n - 3 ? '準々決勝' : `${r + 1}回戦`;
function single(players, third, pre = 'W') {
  let N = 1; while (N < players.length) N *= 2; const so = seedOrder(N), slot = so.map(i => players[i] !== undefined ? players[i] : null), G = [], m = Math.log2(N);
  for (let i = 0; i < N / 2; i++) G.push({ id: `${pre}0-${i}`, s: [{ p: slot[i * 2] }, { p: slot[i * 2 + 1] }], r: 0, sec: 'w', lab: rname(0, m) });
  for (let r = 1; r < m; r++) for (let i = 0; i < N >> (r + 1); i++) G.push({ id: `${pre}${r}-${i}`, s: [{ m: `${pre}${r - 1}-${i * 2}`, r: 'w' }, { m: `${pre}${r - 1}-${i * 2 + 1}`, r: 'w' }], r, sec: 'w', lab: rname(r, m) });
  const fin = `${pre}${m - 1}-0`;
  if (third && m >= 2) G.push({ id: 'T3', s: [{ m: `${pre}${m - 2}-0`, r: 'l' }, { m: `${pre}${m - 2}-1`, r: 'l' }], r: m - 1, sec: 't', lab: '3位決定戦' });
  return { G, fin };
}
function dbl(players) {
  const { G, fin } = single(players, false); let N = 1; while (N < players.length) N *= 2; const m = Math.log2(N);
  if (m < 2) return { G, fin };
  let prev = [], r = 0;
  /* 敗者側1回戦：勝者側1回戦の負けどうし */
  for (let i = 0; i < N / 4; i++) G.push({ id: `L0-${i}`, s: [{ m: `W0-${i * 2}`, r: 'l' }, { m: `W0-${i * 2 + 1}`, r: 'l' }], r: 0, sec: 'l', lab: '敗者側1回戦' });
  prev = Array.from({ length: N / 4 }, (_, i) => `L0-${i}`); r = 1;
  for (let j = 1; j < m; j++) {
    const wb = Array.from({ length: N >> (j + 1) }, (_, i) => `W${j}-${i}`).reverse(); /* 同じ相手とすぐ当たらないよう逆順 */
    const cur = prev.map((p, i) => { const id = `L${r}-${i}`; G.push({ id, s: [{ m: p, r: 'w' }, { m: wb[i], r: 'l' }], r, sec: 'l', lab: `敗者側${r + 1}回戦` }); return id; }); prev = cur; r++;
    if (prev.length > 1) { const nx = []; for (let i = 0; i < prev.length / 2; i++) { const id = `L${r}-${i}`; G.push({ id, s: [{ m: prev[i * 2], r: 'w' }, { m: prev[i * 2 + 1], r: 'w' }], r, sec: 'l', lab: `敗者側${r + 1}回戦` }); nx.push(id); } prev = nx; r++; }
  }
  const lfin = prev[0]; G.forEach(n => { if (n.id === lfin) n.lab = '敗者側決勝'; });
  G.push({ id: 'GF', s: [{ m: fin, r: 'w' }, { m: lfin, r: 'w' }], r: 0, sec: 'f', lab: '総決勝' });
  G.push({ id: 'GF2', s: [{ m: 'GF', r: 'w' }, { m: 'GF', r: 'l' }], r: 1, sec: 'f', lab: '総決勝・2戦目', cond: 1 });
  return { G, fin };
}
/* ノードを上から順に解く。v=null は不戦（いない） */
function solve(ev, G) {
  const R = {};
  for (const n of G) {
    const o = R[n.id] = { a: null, b: null, ok: false, done: false, wn: null, ln: null, m: null, bye: false };
    if (n.cond) { const g = R.GF; if (!g || !g.done) continue; if (g.w !== 'b') { o.skip = true; o.done = true; o.wn = g.wn; o.ln = g.ln; continue; } }
    const v = n.s.map(s => s.p !== undefined ? { ok: true, v: s.p } : R[s.m] && R[s.m].done ? { ok: true, v: s.r === 'w' ? R[s.m].wn : R[s.m].ln } : { ok: false, v: null });
    o.a = v[0].v; o.b = v[1].v; if (!v[0].ok || !v[1].ok) continue; o.ok = true;
    if (o.a === null || o.b === null) { o.done = true; o.bye = true; o.wn = o.a !== null ? o.a : o.b; o.ln = null; continue; }
    const m = mOf(ev, n.id); if (m && m.a === o.a && m.b === o.b && m.w !== 'd') { o.m = m; o.done = true; o.w = m.w; o.wn = win(m); o.ln = lose(m); }
  }
  return R;
}
/* 組み合わせが変わって合わなくなった試合を消す */
function clean(ev) {
  const G = ev.G || (ev.fz && ev.fz.G); if (!G) return; const R = solve(ev, G);
  D.m = D.m.filter(m => { if (m.ev !== ev.id) return true; const n = G.find(x => x.id === m.k); if (!n) return true; const o = R[n.id]; return o.ok && !o.skip && m.a === o.a && m.b === o.b; });
}
/* ---- リーグの順位（勝ち点：勝3・分1） ---- */
function table(ev, names, keyPre) {
  const S = {}; for (const n of names) S[n] = { n, w: 0, l: 0, d: 0, pf: 0, pa: 0, pt: 0, op: [] };
  const ms = D.m.filter(m => m.ev === ev.id && (!keyPre || m.k.startsWith(keyPre)));
  for (const m of ms) { if (!S[m.a] || !S[m.b]) continue; S[m.a].pf += m.sa; S[m.a].pa += m.sb; S[m.b].pf += m.sb; S[m.b].pa += m.sa; S[m.a].op.push(m.b); S[m.b].op.push(m.a);
    if (m.w === 'd') { S[m.a].d++; S[m.b].d++; S[m.a].pt++; S[m.b].pt++; } else { const wn = win(m), ln = lose(m); S[wn].w++; S[wn].pt += 3; S[ln].l++; } }
  const h2h = (a, b) => { const m = ms.find(m => (m.a === a && m.b === b) || (m.a === b && m.b === a)); return !m || m.w === 'd' ? 0 : win(m) === a ? -1 : 1; };
  for (const s of Object.values(S)) s.bh = s.op.reduce((x, o) => x + (S[o] ? S[o].pt : 0), 0);
  return Object.values(S).sort((a, b) => b.pt - a.pt || (ev.f === 'sw' ? b.bh - a.bh : 0) || (b.pf - b.pa) - (a.pf - a.pa) || b.pf - a.pf || h2h(a.n, b.n));
}
function rrPairs(names) { const p = names.slice(); if (p.length % 2) p.push(null); const n = p.length, out = []; for (let r = 0; r < n - 1; r++) { for (let i = 0; i < n / 2; i++) { const a = p[i], b = p[n - 1 - i]; if (a !== null && b !== null) out.push([a, b, r]); } p.splice(1, 0, p.pop()); } return out; }
/* ---- スイス式：同じ勝ち点どうし、まだ当たっていない相手 ---- */
function swissRound(ev) {
  const T = swTable(ev), played = new Set(D.m.filter(m => m.ev === ev.id).map(m => [m.a, m.b].sort().join('\u0000'))), byes = (ev.sw || []).flat().filter(p => p[1] === null).map(p => p[0]);
  let pool = T.map(s => s.n), out = [];
  if (pool.length % 2) { const by = pool.slice().reverse().find(n => !byes.includes(n)) || pool[pool.length - 1]; pool = pool.filter(n => n !== by); out.push([by, null]); }
  const go = (rest, acc) => { if (!rest.length) return acc; const a = rest[0]; for (let i = 1; i < rest.length; i++) { const b = rest[i]; if (played.has([a, b].sort().join('\u0000'))) continue; const r = go(rest.filter((_, j) => j && j !== i), acc.concat([[a, b]])); if (r) return r; } return null; };
  const pr = go(pool, []) || (() => { const a = []; for (let i = 0; i < pool.length; i += 2) a.push([pool[i], pool[i + 1]]); return a; })();
  return pr.concat(out);
}
/* ---- 大会の今の状態 ---- */
function state(ev) {
  const st = { champ: null, todo: 0, total: 0, sub: '' };
  if (ev.f === 'se' || ev.f === 'de') { const R = solve(ev, ev.G); st.R = R; const real = ev.G.filter(n => R[n.id].ok && !R[n.id].bye && !R[n.id].skip); st.total = real.length; st.todo = real.filter(n => !R[n.id].done).length;
    const f = ev.f === 'de' ? (R.GF2 && R.GF2.done ? R.GF2 : null) : R[ev.fin]; if (f && f.done) { st.champ = f.wn; st.second = f.ln; if (ev.f === 'de') { const lf = ev.G.find(n => n.lab === '敗者側決勝'); st.third = lf && R[lf.id].ln; } else st.third = R.T3 && R.T3.done ? R.T3.wn : null; } }
  if (ev.f === 'rr') { const P = rrPairs(ev.pl); st.total = P.length; st.todo = P.filter(p => !mOf(ev, `rr:${p[0]}\u0000${p[1]}`)).length; if (!st.todo && P.length) { const t = table(ev, ev.pl); st.champ = t[0].n; st.second = t[1] && t[1].n; st.third = t[2] && t[2].n; } }
  if (ev.f === 'gl') { let tot = 0, todo = 0; ev.gr.forEach((g, gi) => { const P = rrPairs(g); tot += P.length; todo += P.filter(p => !mOf(ev, `g${gi}:${p[0]}\u0000${p[1]}`)).length; }); st.gdone = !todo; st.total = tot; st.todo = todo;
    if (ev.fz) { const R = solve(ev, ev.fz.G); st.R = R; const real = ev.fz.G.filter(n => R[n.id].ok && !R[n.id].bye); st.total += real.length; st.todo += real.filter(n => !R[n.id].done).length; const f = R[ev.fz.fin]; if (f && f.done) { st.champ = f.wn; st.second = f.ln; st.third = R.T3 && R.T3.done ? R.T3.wn : null; } } }
  if (ev.f === 'koh' || ev.f === 'team') Object.assign(st, chain(ev));
  if (ev.f === 'sw') { const rs = ev.sw || []; st.total = rs.reduce((a, r) => a + r.filter(p => p[1] !== null).length, 0); st.todo = rs.reduce((a, r, ri) => a + r.filter((p, i) => p[1] !== null && !mOf(ev, `s${ri}-${i}`)).length, 0); if (rs.length >= ev.rounds && !st.todo) { const t = table(ev, ev.pl); st.champ = t[0].n; st.second = t[1] && t[1].n; st.third = t[2] && t[2].n; } }
  return st;
}
/* 勝ち抜き：記録を順にたどって、今の王者と次の挑戦者を出す */
function chain(ev) {
  const ms = D.m.filter(m => m.ev === ev.id).sort((a, b) => +a.k.slice(1) - +b.k.slice(1)), st = { log: ms, champ: null, todo: 1, total: 0 };
  if (ev.f === 'koh') {
    const q = ev.q.slice(); let king = q.shift(); const streak = {}, best = {}; const laps = ev.laps || 1, all = []; for (let l = 0; l < laps; l++) all.push(...(l ? ev.q : q)); /* 2周目以降は全員が並び直す */
    let qi = 0; for (const m of ms) { while (qi < all.length && all[qi] === king) qi++; const w = win(m) || m.b; if (w === king) streak[w] = (streak[w] || 0) + 1; else { streak[king] = 0; streak[w] = 1; } best[w] = Math.max(best[w] || 0, streak[w]); king = w; qi++; }
    while (qi < all.length && all[qi] === king) qi++;
    st.king = king; st.next = qi < all.length ? all[qi] : null; st.qi = qi; st.rest = all.slice(qi).filter(n => n !== king); st.streak = streak[king] || 0; st.best = best; st.total = all.length; st.todo = st.next ? 1 : 0;
    if (!st.next) { const top = Object.entries(best).sort((a, b) => b[1] - a[1])[0]; st.champ = king; st.most = top; }
    return st;
  }
  /* 団体：引き分けは両方退場 */
  let ia = 0, ib = 0; const A = ev.ta, B = ev.tb, wins = {};
  for (const m of ms) { if (m.w === 'a') { ib++; wins[m.a] = (wins[m.a] || 0) + 1; } else if (m.w === 'b') { ia++; wins[m.b] = (wins[m.b] || 0) + 1; } else { ia++; ib++; } }
  st.ia = ia; st.ib = ib; st.wins = wins; st.cur = ia < A.length && ib < B.length ? [A[ia], B[ib]] : null; st.todo = st.cur ? 1 : 0; st.total = A.length + B.length - 1;
  if (!st.cur) st.champ = ia >= A.length && ib >= B.length ? null : ia >= A.length ? ev.nb : ev.na, st.tie = ia >= A.length && ib >= B.length;
  return st;
}

/* ================= 画面：大会 ================= */
function evList() {
  $('#ttl').textContent = '対戦表';
  const ev = D.ev.slice().sort((a, b) => b.c - a.c), live = ev.filter(e => { const s = state(e); return s.champ == null && nextOf(e); });
  main.innerHTML = `<h2>大会</h2><p class="lead">作ると、組み合わせ・順位・優勝が自動で決まる。何個でも残せる。</p>
  <div class="row"><button class="btn" id="eq">トーナメント</button><button class="btn" id="er">総当たり</button></div><div style="height:10px"></div><button class="btn sub sm" id="en">ほかの形式（敗者復活・勝ち抜き・スイス式など）</button>
  ${live.length ? `<h3>進行中</h3>${live.map(e => { const n = nextOf(e), s = state(e); return `<div class="card nx" style="padding:12px"><button class="lv" data-e="${e.id}"><b>${esc(e.n)}</b><span>${FMT[e.f][0]}・残り${s.todo}試合 ›</span></button><div class="vs" style="margin:8px 0"><b class="a">${esc(n.a)}</b><i>${esc(n.lab)}</i><b>${esc(n.b)}</b></div><div class="row"><button class="btn sm" data-gr="${e.id}">審判モード</button><button class="btn sub sm" data-gq="${e.id}">結果だけ入れる</button></div></div>`; }).join('')}` : ''}
  <h3>大会の一覧</h3><div class="list">${ev.map(e => { const s = state(e); return `<button data-e="${e.id}"><div><b>${esc(e.n)}</b><span><span class="tag ${s.champ ? 'g' : s.todo < s.total ? 'r' : 'l'}" style="display:inline">${s.champ ? '終了' : s.todo < s.total ? '進行中' : '準備'}</span>${FMT[e.f][0]}・${e.pl.length}人・${e.d.replace(/-/g, '/')}${s.champ ? `・優勝 ${esc(s.champ)}` : ''}</span></div><span>›</span></button>`; }).join('') || '<p class="note" style="padding:14px 0">まだ大会がない。</p>'}</div>`;
  $('#en').onclick = () => { sTap(); evNew(); }; $('#eq').onclick = () => { sTap(); evNew('se'); }; $('#er').onclick = () => { sTap(); evNew('rr'); };
  $$('[data-e]').forEach(b => b.onclick = () => { sTap(); view = b.dataset.e; render(); scrollTo(0, 0); });
  $$('[data-gr]').forEach(b => b.onclick = () => goNext(evOf(b.dataset.gr), true)); $$('[data-gq]').forEach(b => b.onclick = () => goNext(evOf(b.dataset.gq), false));
}
function evNew(quickT) {
  const f = { n: '', d: day(), fmt: quickT || 'se', third: true, sel: D.pl.slice(), rule: Object.assign({}, D.rule), groups: 2, adv: 2, rounds: 0, laps: 1, shuf: true, draw: quickT === 'rr' };
  const s = sheet(''), box = s.firstChild;
  const draw = () => {
    const n = f.sel.length, lg = ['rr', 'gl', 'sw'].includes(f.fmt);
    box.innerHTML = `<h2>${quickT === 'se' ? 'トーナメントを作る' : quickT === 'rr' ? '総当たりを作る' : '新しい大会'}</h2><label class="f">大会の名前</label><input type="text" id="fn" maxlength="30" placeholder="例：冬の部内戦" value="${esc(f.n)}"><label class="f">日付</label><input type="date" id="fd" value="${f.d}">
    ${quickT ? '' : `<label class="f">形式</label><div class="fmt">${Object.entries(FMT).map(([k, v]) => `<button data-f="${k}" class="${f.fmt === k ? 'on' : ''}"><b>${v[0]}</b><span>${v[1]}</span></button>`).join('')}</div>`}
    ${f.fmt === 'se' ? `<div class="chips"><button class="chip ${f.third ? 'on' : ''}" id="o3">3位決定戦をする</button></div>` : ''}
    ${f.fmt === 'gl' ? `<div class="row"><div><label class="f">グループの数</label><select id="og">${[2, 3, 4, 6, 8].map(v => `<option ${f.groups === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div><label class="f">各グループから上がる人数</label><select id="oa">${[1, 2, 3, 4].map(v => `<option ${f.adv === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>` : ''}
    ${f.fmt === 'sw' ? `<label class="f">ラウンド数</label><select id="or">${[2, 3, 4, 5, 6, 7].map(v => `<option ${(f.rounds || Math.max(2, Math.ceil(Math.log2(Math.max(2, n))))) === v ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}
    ${f.fmt === 'koh' ? `<label class="f">何周する？</label><select id="ol">${[1, 2, 3].map(v => `<option ${f.laps === v ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}
    ${f.fmt === 'team' ? `<p class="note" style="margin-top:8px">下で選んだ人を、選んだ順に交互で2チームに分けます（あとで並べ替えできます）。</p>` : ''}
    <label class="f">試合のルール</label><div class="row"><select id="rp">${[[1, '1本勝負'], [2, '2本先取'], [3, '3本先取'], [0, '本数なし（時間まで）']].map(([v, t]) => `<option value="${v}" ${f.rule.pts === v ? 'selected' : ''}>${t}</option>`).join('')}</select><select id="rs">${[[60, '1分'], [90, '1分30秒'], [120, '2分'], [180, '3分'], [300, '5分'], [0, '時間なし']].map(([v, t]) => `<option value="${v}" ${f.rule.sec === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    ${lg ? `<div class="chips"><button class="chip ${f.draw ? 'on' : ''}" id="odr">引き分けあり（リーグ戦のみ）</button></div>` : ''}
    <div class="chips" style="margin-bottom:0"><button class="chip" id="sa">全員</button><button class="chip" id="sn">全員外す</button></div><label class="f">出る人（${n}人）${f.fmt === 'koh' || f.fmt === 'team' ? '・タップした順が出る順' : ''}</label><div class="chips">${D.pl.map(p => `<button class="chip ${f.sel.includes(p) ? 'on' : ''}" data-p="${esc(p)}">${f.sel.includes(p) && (f.fmt === 'koh' || f.fmt === 'team') ? f.sel.indexOf(p) + 1 + '. ' : ''}${esc(p)}</button>`).join('')}</div>
    <div class="row" style="grid-template-columns:1fr auto"><input type="text" id="fa" maxlength="16" placeholder="新しい人（空白で区切ると何人でも）"><button class="btn sm" id="fab" style="min-width:70px">足す</button></div>
    ${['se', 'de', 'gl'].includes(f.fmt) ? `<div class="chips"><button class="chip ${f.shuf ? 'on' : ''}" id="osh">組み合わせをくじで決める</button></div><p class="note">くじにしないと、レートの高い順に強い人どうしが後で当たるように並べます。</p>` : ''}
    <div style="height:14px"></div><button class="btn" id="fgo">大会を作る</button>`;
    const keep = () => { f.n = $('#fn', box).value; f.d = $('#fd', box).value || day(); };
    $$('[data-f]', box).forEach(b => b.onclick = () => { keep(); f.fmt = b.dataset.f; draw(); });
    const tg = (id, k) => { const e = $(id, box); if (e) e.onclick = () => { keep(); f[k] = !f[k]; draw(); }; }; tg('#o3', 'third'); tg('#osh', 'shuf'); tg('#odr', 'draw');
    const sl = (id, k, tr = Number) => { const e = $(id, box); if (e) e.onchange = () => { keep(); f[k] = tr(e.value); draw(); }; }; sl('#og', 'groups'); sl('#oa', 'adv'); sl('#or', 'rounds'); sl('#ol', 'laps');
    $('#rp', box).onchange = e => { f.rule.pts = +e.target.value; }; $('#rs', box).onchange = e => { f.rule.sec = +e.target.value; };
    $$('[data-p]', box).forEach(b => b.onclick = () => { keep(); const p = b.dataset.p; f.sel = f.sel.includes(p) ? f.sel.filter(x => x !== p) : f.sel.concat(p); draw(); });
    const add = () => { keep(); const vs = names($('#fa', box).value); if (!vs.length) return; for (const v of vs) { if (!D.pl.includes(v)) D.pl.push(v); if (!f.sel.includes(v)) f.sel.push(v); } save(); draw(); $('#fa', box).focus(); };
    $('#sa', box).onclick = () => { keep(); f.sel = D.pl.slice(); draw(); }; $('#sn', box).onclick = () => { keep(); f.sel = []; draw(); };
    $('#fab', box).onclick = add; $('#fa', box).onkeydown = e => { if (e.key === 'Enter') add(); };
    $('#fgo', box).onclick = () => { keep(); const min = f.fmt === 'gl' ? f.groups * 2 : f.fmt === 'de' ? 3 : 2; if (f.sel.length < min) return toast(`${min}人以上えらんでください`); if (f.sel.length > 64) return toast('64人まで'); s.remove(); makeEv(f); };
  }; draw();
}
function makeEv(f) {
  const R = rating(), byR = f.sel.slice().sort((a, b) => (R[b] || 1500) - (R[a] || 1500)), order = ['se', 'de', 'gl'].includes(f.fmt) && f.shuf ? shuffle(f.sel) : byR;
  const ev = { id: uid(), c: Date.now(), n: f.n.trim() || `${FMT[f.fmt][0].replace(/（.*）/, '')} ${md(Date.now())}`, d: f.d, f: f.fmt, pl: f.sel.slice(), rule: { pts: f.rule.pts, sec: f.rule.sec }, draw: ['rr', 'gl', 'sw'].includes(f.fmt) && f.draw };
  if (f.fmt === 'se') Object.assign(ev, single(order, f.third));
  if (f.fmt === 'de') Object.assign(ev, dbl(order));
  if (f.fmt === 'gl') { const g = Array.from({ length: f.groups }, () => []); order.forEach((p, i) => { const r = Math.floor(i / f.groups), c = i % f.groups; g[r % 2 ? f.groups - 1 - c : c].push(p); }); ev.gr = g; ev.adv = f.adv; }
  if (f.fmt === 'koh') { ev.q = f.sel.slice(); ev.laps = f.laps; }
  if (f.fmt === 'team') { ev.na = '赤組'; ev.nb = '白組'; ev.ta = f.sel.filter((_, i) => i % 2 === 0); ev.tb = f.sel.filter((_, i) => i % 2 === 1); }
  if (f.fmt === 'sw') { ev.rounds = f.rounds || Math.max(2, Math.ceil(Math.log2(Math.max(2, f.sel.length)))); ev.sw = []; ev.sw.push(swissRound(ev)); }
  D.ev.push(ev); save(); sGood(); view = ev.id; render();
}
/* 試合ボタン（トーナメントのマス） */
function cell(ev, n, o) {
  const show = (v, k) => { const cls = v === null ? 'e' : o.done && !o.bye ? (o.w === k ? 'w' : 'l') : o.bye && v !== null ? 'w' : ''; const sc = o.m ? (k === 'a' ? o.m.sa : o.m.sb) : ''; return `<span class="${cls}">${v === null ? (o.ok ? '（不戦）' : '…') : esc(v)}<i>${sc}</i></span>`; };
  const can = o.ok && !o.bye && !o.skip; return `<button class="mt ${can && !o.done ? 'go' : ''}" data-n="${n.id}" ${can ? '' : 'disabled'}>${n.sec === 't' || n.sec === 'f' ? `<em>${n.lab}</em>` : ''}${show(o.a, 'a')}${show(o.b, 'b')}</button>`;
}
/* ---- トーナメント表の並べ方：列は回戦、高さは元の2試合のまん中 ---- */
const BW = 138, BH = 70, GX = 30, GY = 12, TOP = 24;
const vis = R => n => !(n.cond && (!R.GF || !R.GF.done || R.GF.w !== 'b'));
function lay(G, sec, R) {
  /* 不戦の試合は表に出さない（逆シード）。親は不戦の試合の先にいる本当の試合とつながる */
  const all = G.filter(n => n.sec === sec && vis(R)(n)), byId = Object.fromEntries(all.map(n => [n.id, n])), hid = n => R[n.id] && R[n.id].bye;
  const kids = n => { const out = []; for (const x of n.s) { if (!x.m || !byId[x.m] || x.r !== 'w' && sec !== 'f') continue; const c = byId[x.m]; if (hid(c)) out.push(...kids(c)); else out.push(c); } return out; };
  const ns = all.filter(n => !hid(n)), used = new Set(); ns.forEach(n => kids(n).forEach(c => used.add(c.id)));
  const roots = ns.filter(n => !used.has(n.id)), cols = [...new Set(ns.map(n => n.r))].sort((a, b) => a - b), pos = {}; let slot = 0;
  const place = n => { if (pos[n.id]) return pos[n.id].y; const k = kids(n); const y = k.length ? k.map(place).reduce((a, v) => a + v, 0) / k.length : TOP + slot++ * (BH + GY); pos[n.id] = { x: cols.indexOf(n.r) * (BW + GX), y, n }; return y; };
  roots.forEach(place);
  const ys = Object.values(pos), H = Math.max(TOP + BH, ...ys.map(p => p.y + BH)), W = Math.max(BW, cols.length * (BW + GX) - GX);
  const heads = cols.map((r, ci) => ({ x: ci * (BW + GX), t: ns.find(n => n.r === r).lab }));
  const lines = []; for (const p of ys) for (const c of kids(p.n)) { const q = pos[c.id]; if (q) lines.push({ x1: q.x + BW, y1: q.y + BH / 2, x2: p.x, y2: p.y + BH / 2, on: R[c.id] && R[c.id].done }); }
  return { pos, W, H, heads, lines };
}
function bkHTML(ev, G, R, sec) {
  const L = lay(G, sec, R); if (!Object.keys(L.pos).length) return '';
  const path = l => { const mx = l.x2 - GX / 2; return `<path d="M${l.x1},${l.y1}H${mx}V${l.y2}H${l.x2}" fill="none" stroke="${l.on ? '#c8372d' : '#cbb994'}" stroke-width="${l.on ? 2.5 : 1.5}"/>`; };
  return `<div class="bk2"><div style="position:relative;width:${L.W}px;height:${L.H}px"><svg width="${L.W}" height="${L.H}" style="position:absolute;inset:0">${L.lines.map(path).join('')}</svg>${L.heads.map(h => `<small class="hd" style="left:${h.x}px;width:${BW}px">${esc(h.t)}</small>`).join('')}${Object.values(L.pos).map(p => `<div class="ab" style="left:${p.x}px;top:${p.y}px;width:${BW}px">${cell(ev, p.n, R[p.n.id])}</div>`).join('')}</div></div>`;
}
function bracketHTML(ev, G, R) {
  if (!G.some(n => n.sec === 'l')) return bkHTML(ev, G, R, 'w') + (G.some(n => n.sec === 't') ? `<p class="sec">3位決定戦</p>${bkHTML(ev, G, R, 't')}` : '');
  return `<p class="sec">勝者側</p>${bkHTML(ev, G, R, 'w')}<p class="sec">敗者側（1回負けた人）</p>${bkHTML(ev, G, R, 'l')}<p class="sec">総決勝</p>${bkHTML(ev, G, R, 'f')}<p class="note">敗者側から来た人が総決勝で勝つと、もう1戦（2回負けたら終わりのため）。</p>`;
}
/* ---- 画像で保存（共有できる端末なら共有シート） ---- */
function bkImage(ev) {
  const G = ev.G || (ev.fz && ev.fz.G), R = solve(ev, G), st = state(ev), secs = G.some(n => n.sec === 'l') ? [['w', '勝者側'], ['l', '敗者側'], ['f', '総決勝']] : [['w', ''], ['t', '3位決定戦']];
  const Ls = secs.map(([k, t]) => ({ t, L: lay(G, k, R) })).filter(x => Object.keys(x.L.pos).length), PAD = 28, HEAD = st.champ ? 118 : 76;
  const W = Math.max(360, ...Ls.map(x => x.L.W)) + PAD * 2, H = HEAD + Ls.reduce((a, x) => a + x.L.H + (x.t ? 34 : 6) + 16, 0) + PAD + 20, c = document.createElement('canvas'), k = 2; c.width = W * k; c.height = H * k; const g = c.getContext('2d'); g.scale(k, k);
  const F = (w, z, m) => `${w} ${z}px ${m ? '"Hiragino Mincho ProN","Noto Serif CJK JP",serif' : 'system-ui,"Hiragino Sans","Noto Sans CJK JP",sans-serif'}`;
  const fit = (t, w) => { t = String(t); while (t.length > 1 && g.measureText(t).width > w) t = t.slice(0, -1); return t; };
  g.fillStyle = '#f6efe2'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8372d'; g.fillRect(0, 0, W, 6);
  g.fillStyle = '#2a1c10'; g.font = F(800, 24, 1); g.textBaseline = 'top'; g.fillText(fit(ev.n, W - PAD * 2), PAD, 22); g.font = F(500, 13); g.fillStyle = '#7d6a55'; g.fillText(`${ev.d.replace(/-/g, '/')}・${FMT[ev.f][0]}・${ev.pl.length}人・${ruleTxt(ev.rule)}`, PAD, 54);
  if (st.champ) { g.fillStyle = '#fff6da'; g.strokeStyle = '#c88a00'; g.lineWidth = 2; g.beginPath(); g.roundRect(PAD, 78, W - PAD * 2, 30, 6); g.fill(); g.stroke(); g.fillStyle = '#9a6a00'; g.font = F(800, 15); g.fillText(fit(`優勝 ${st.champ}${st.second ? `　準優勝 ${st.second}` : ''}${st.third ? `　3位 ${st.third}` : ''}`, W - PAD * 2 - 20), PAD + 10, 85); }
  let oy = HEAD;
  for (const { t, L } of Ls) {
    if (t) { g.fillStyle = '#8e1f18'; g.font = F(800, 14, 1); g.fillText(t, PAD, oy + 6); oy += 28; }
    const ox = PAD;
    for (const l of L.lines) { g.strokeStyle = l.on ? '#c8372d' : '#cbb994'; g.lineWidth = l.on ? 2.5 : 1.5; g.beginPath(); const mx = l.x2 - GX / 2; g.moveTo(ox + l.x1, oy + l.y1); g.lineTo(ox + mx, oy + l.y1); g.lineTo(ox + mx, oy + l.y2); g.lineTo(ox + l.x2, oy + l.y2); g.stroke(); }
    g.font = F(800, 11); g.fillStyle = '#7d6a55'; for (const h of L.heads) { g.textAlign = 'center'; g.fillText(h.t, ox + h.x + BW / 2, oy + 4); } g.textAlign = 'left';
    for (const p of Object.values(L.pos)) { const o = R[p.n.id], x = ox + p.x, y = oy + p.y, rh = BH / 2;
      g.fillStyle = '#fffaf2'; g.strokeStyle = '#c9b28f'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, BW, BH, 7); g.fill(); g.stroke();
      ['a', 'b'].forEach((kk, i) => { const v = o[kk], won = o.done && (o.bye ? v !== null : o.w === kk), yy = y + i * rh; if (won) { g.save(); g.beginPath(); g.roundRect(x, y, BW, BH, 7); g.clip(); g.fillStyle = '#2a1c10'; g.fillRect(x, yy, BW, rh); g.restore(); }
        g.fillStyle = won ? '#fff' : v === null ? '#b3a38c' : o.done && !o.bye ? '#b3a38c' : '#2a1c10'; g.font = F(won ? 800 : 500, 13); g.textBaseline = 'middle'; g.fillText(fit(v === null ? (o.ok ? '（不戦）' : '') : v, BW - 34), x + 9, yy + rh / 2); if (o.m) { g.textAlign = 'right'; g.fillText(kk === 'a' ? o.m.sa : o.m.sb, x + BW - 9, yy + rh / 2); g.textAlign = 'left'; } g.textBaseline = 'top'; });
      g.strokeStyle = '#e3d5bb'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + rh); g.lineTo(x + BW, y + rh); g.stroke(); }
    oy += L.H + 16;
  }
  g.fillStyle = '#b3a38c'; g.font = F(500, 11); g.textAlign = 'right'; g.fillText('対戦表', W - PAD, H - 22);
  c.toBlob(async b => { const name = `${ev.n.replace(/[\\/:*?"<>|]/g, '')}.png`, file = new File([b], name, { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: ev.n }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.download = name; a.href = URL.createObjectURL(b); a.click(); toast('画像を保存した'); }, 'image/png');
}
function crossHTML(M, ms) {
  const H = {}; for (const m of ms) for (const [x, y, me] of [[m.a, m.b, 'a'], [m.b, m.a, 'b']]) { const k = x + '\u0000' + y, h = H[k] || (H[k] = { w: 0, l: 0, d: 0 }); if (m.w === 'd') h.d++; else if (m.w === me) h.w++; else h.l++; }
  return `<div class="tbl"><table class="cx"><tr><th></th>${M.map(m => `<th>${esc(m.slice(0, 4))}</th>`).join('')}<th>勝</th></tr>${M.map(a => { let w = 0; const row = M.map(b => { if (a === b) return '<td class="me"></td>'; const h = H[a + '\u0000' + b]; if (!h) return `<td class="p" data-va="${esc(a)}" data-vb="${esc(b)}">・</td>`; w += h.w; const one = h.w + h.l + h.d === 1; return `<td class="p ${h.w > h.l ? 'w' : h.w < h.l ? 'l' : ''}" data-va="${esc(a)}" data-vb="${esc(b)}">${one ? (h.w ? '○' : h.l ? '●' : '△') : `${h.w}-${h.l}${h.d ? '-' + h.d : ''}`}</td>`; }).join(''); return `<tr><th>${esc(a.slice(0, 5))}</th>${row}<td><b>${w}</b></td></tr>`; }).join('')}</table></div><p class="note">行の人から見た結果（○勝ち ●負け △引き分け、2回以上は 勝-負）。マスをタップで因縁の記録。</p>`;
}
function standHTML(ev, T, adv) {
  return `<div class="tbl"><table><tr><th>位</th><th>名前</th><th>勝点</th><th>勝</th><th>負</th>${ev.draw ? '<th>分</th>' : ''}<th>得失</th>${ev.f === 'sw' ? '<th>SB</th>' : ''}</tr>${T.map((s, i) => `<tr class="${adv && i < adv ? 'up' : ''}"><td>${i + 1}</td><td class="nm">${esc(s.n)}</td><td><b>${s.pt}</b></td><td>${s.w}</td><td>${s.l}</td>${ev.draw ? `<td>${s.d}</td>` : ''}<td>${s.pf - s.pa > 0 ? '+' : ''}${s.pf - s.pa}</td>${ev.f === 'sw' ? `<td>${s.bh}</td>` : ''}</tr>`).join('')}</table></div>`;
}
function pairsHTML(ev, P, pre) { return P.map(p => { const k = `${pre}${p[0]}\u0000${p[1]}`, m = mOf(ev, k); return `<button class="pair ${m ? 'done' : ''}" data-k="${encodeURIComponent(k)}" data-a="${esc(p[0])}" data-b="${esc(p[1])}"><b>${esc(p[0])}　対　${esc(p[1])}</b><span>${m ? (m.w === 'd' ? '分' : esc(win(m)) + ' ' + score(m)) : '›'}</span></button>`; }).join(''); }
/* ================= 進行：次にやる試合 ================= */
function nextOf(ev) {
  const st = state(ev); if (st.champ != null && ev.f !== 'team') return null;
  const graph = (G, pre) => { const R = solve(ev, G), m = Math.max(...G.map(n => n.r)) + 1, key = n => n.sec === 'w' ? n.r * 2 : n.sec === 'l' ? n.r + 1 : n.sec === 't' ? (m - 1) * 2 - .5 : 999;
    const c = G.filter(n => { const o = R[n.id]; return o.ok && !o.bye && !o.skip && !o.done; }).sort((x, y) => key(x) - key(y))[0]; return c ? { a: R[c.id].a, b: R[c.id].b, k: c.id, lab: c.lab, draw: false } : null; };
  const pairs = (P, pre, lab) => { const p = P.find(p => !mOf(ev, `${pre}${p[0]}\u0000${p[1]}`)); return p ? { a: p[0], b: p[1], k: `${pre}${p[0]}\u0000${p[1]}`, lab, draw: ev.draw } : null; };
  if (ev.f === 'se' || ev.f === 'de') return graph(ev.G);
  if (ev.f === 'rr') return pairs(rrPairs(ev.pl).sort((x, y) => x[2] - y[2]), 'rr:', '総当たり');
  if (ev.f === 'gl') { if (ev.fz) return graph(ev.fz.G); const all = []; ev.gr.forEach((g, gi) => rrPairs(g).forEach(p => all.push([p[0], p[1], p[2], gi]))); const p = all.sort((x, y) => x[2] - y[2] || x[3] - y[3]).find(p => !mOf(ev, `g${p[3]}:${p[0]}\u0000${p[1]}`)); return p ? { a: p[0], b: p[1], k: `g${p[3]}:${p[0]}\u0000${p[1]}`, lab: `${'ABCDEFGH'[p[3]]}グループ`, draw: ev.draw } : null; }
  if (ev.f === 'sw') { const ri = ev.sw.length - 1, r = ev.sw[ri], i = r.findIndex((p, i) => p[1] !== null && !mOf(ev, `s${ri}-${i}`)); return i < 0 ? null : { a: r[i][0], b: r[i][1], k: `s${ri}-${i}`, lab: `第${ri + 1}ラウンド`, draw: ev.draw }; }
  if (ev.f === 'koh') return st.next ? { a: st.king, b: st.next, k: 'q' + st.log.length, lab: `${st.king} ${st.streak}連勝中`, draw: false } : null;
  if (ev.f === 'team') return st.cur ? { a: st.cur[0], b: st.cur[1], k: 'q' + st.log.length, lab: `${ev.na} 対 ${ev.nb}`, draw: true } : null;
  return null;
}
/* 次の段階に進める（スイス式の次のラウンド、リーグ→決勝トーナメント） */
function stepOf(ev) {
  const st = state(ev);
  if (ev.f === 'sw' && !st.todo && ev.sw.length < ev.rounds) return { t: `第${ev.sw.length + 1}ラウンドを組む`, f: () => { ev.sw.push(swissRound(ev)); } };
  if (ev.f === 'gl' && !ev.fz && st.gdone) return { t: '決勝トーナメントを作る', f: () => { const seeds = []; for (let r = 0; r < ev.adv; r++) ev.gr.forEach((g, gi) => { const t = table(ev, g, `g${gi}:`); if (t[r]) seeds.push(t[r].n); }); ev.fz = single(seeds, true, 'F'); } };
  return null;
}
function goNext(ev, ref) { const n = nextOf(ev); if (!n) return; const o = { a: n.a, b: n.b, ev: ev.id, k: n.k, draw: n.draw }; ref ? referee(o, ev.rule) : quick(o, ev.rule, null); }
function nextHTML(ev) {
  const n = nextOf(ev), sp = stepOf(ev), st = state(ev);
  if (n) return `<div class="card nx"><small>次の試合　${esc(n.lab)}　<span class="note">残り${st.todo}試合</span></small><div class="vs" style="margin:6px 0 10px"><b class="a">${esc(n.a)}</b><i>対</i><b>${esc(n.b)}</b></div><div class="row"><button class="btn" id="nxr">審判モード</button><button class="btn sub" id="nxq">結果だけ入れる</button></div></div>`;
  if (sp) return `<div class="card nx"><small>ここまでの試合が終わった</small><div style="height:8px"></div><button class="btn" id="nxs">${sp.t}</button></div>`;
  return '';
}
function bindNext(ev) {
  if ($('#nxr')) { $('#nxr').onclick = () => goNext(ev, true); $('#nxq').onclick = () => goNext(ev, false); }
  if ($('#nxs')) $('#nxs').onclick = () => { stepOf(ev).f(); save(); sGood(); render(); scrollTo({ top: 0, behavior: 'smooth' }); };
}
/* 記録のあと：次の試合をすぐ出す・決着したら発表 */
function afterRec(ev, before) {
  const st = state(ev);
  if (st.champ != null && before == null) { tone(523, .25); [659, 784, 1047, 1319].forEach((f, i) => tone(f, .35, .12 + i * .12));
    const s = sheet(`<div class="champ" style="margin:4px 0 14px"><small>${ev.f === 'team' ? '勝ったチーム' : '優勝'}</small><b>${esc(st.champ)}</b>${st.second ? `<span>準優勝 ${esc(st.second)}${st.third ? `　3位 ${esc(st.third)}` : ''}</span>` : ''}</div><div style="display:grid;gap:10px">${ev.G || ev.fz ? '<button class="btn" id="ai">トーナメント表を画像で保存</button>' : ''}<button class="btn sub" id="ac">閉じる</button></div>`);
    if ($('#ai', s)) $('#ai', s).onclick = () => bkImage(ev); $('#ac', s).onclick = () => s.remove(); return; }
  const n = nextOf(ev), sp = stepOf(ev); if (!n && !sp) return;
  const s = sheet(n ? `<p class="note" style="text-align:center">次の試合　${esc(n.lab)}　残り${st.todo}試合</p><div class="vs"><b class="a">${esc(n.a)}</b><i>対</i><b>${esc(n.b)}</b></div><div style="display:grid;gap:10px"><button class="btn" id="ar">審判モードで始める</button><button class="btn sub" id="aq">結果だけ入れる</button><button class="btn sub" id="al">あとで</button></div>`
    : `<p style="text-align:center;font-weight:800;margin:6px 0 14px">ここまでの試合が全部終わった</p><div style="display:grid;gap:10px"><button class="btn" id="as">${sp.t}</button><button class="btn sub" id="al">あとで</button></div>`);
  $('#al', s).onclick = () => s.remove();
  if (n) { $('#ar', s).onclick = () => { s.remove(); goNext(ev, true); }; $('#aq', s).onclick = () => { s.remove(); goNext(ev, false); }; }
  else $('#as', s).onclick = () => { s.remove(); sp.f(); save(); sGood(); render(); const n2 = nextOf(ev); if (n2) afterRec(ev, null); };
}
function evView() {
  const ev = evOf(view); if (!ev) { view = null; return evList(); } $('#ttl').textContent = ev.n; const st = state(ev), done = st.champ != null;
  let body = '';
  if (ev.f === 'se' || ev.f === 'de') body = bracketHTML(ev, ev.G, st.R);
  if (ev.f === 'rr') body = `<h3>総当たり表</h3>${crossHTML(ev.pl, D.m.filter(m => m.ev === ev.id))}<h3>順位</h3>${standHTML(ev, table(ev, ev.pl))}<h3>対戦 <small>${st.total - st.todo}/${st.total}</small></h3>${pairsHTML(ev, rrPairs(ev.pl), 'rr:')}`;
  if (ev.f === 'gl') {
    body = ev.gr.map((g, gi) => `<h3>${'ABCDEFGH'[gi]}グループ</h3>${standHTML(ev, table(ev, g, `g${gi}:`), ev.adv)}<details ${ev.fz ? '' : 'open'}><summary class="note" style="padding:6px 0">対戦（${rrPairs(g).filter(p => mOf(ev, `g${gi}:${p[0]}\u0000${p[1]}`)).length}/${rrPairs(g).length}）</summary>${pairsHTML(ev, rrPairs(g), `g${gi}:`)}</details>`).join('');
    body += ev.fz ? `<h3>決勝トーナメント</h3>${bracketHTML(ev, ev.fz.G, st.R)}` : `<div style="height:12px"></div><button class="btn" id="mkf" ${st.gdone ? '' : 'disabled'}>決勝トーナメントを作る</button><p class="note" style="margin-top:6px">${st.gdone ? '各グループの上位' + ev.adv + '人が進みます。' : '予選リーグが全部終わると作れます。'}</p>`;
  }
  if (ev.f === 'koh') { body = st.next ? `<div class="card" style="text-align:center"><p class="note">いまの王者　${st.streak}連勝中</p><p style="font:800 24px var(--min);margin:4px 0">${esc(st.king)}</p><p class="note">次の挑戦者</p><p style="font:800 20px var(--min);margin:4px 0 12px">${esc(st.next)}</p><button class="btn" id="kgo">この試合を始める</button></div><p class="note">このあと：${st.rest.slice(1).map(esc).join('・') || 'なし'}</p>` : '';
    body += `<h3>連勝記録</h3>${Object.entries(st.best).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div class="tk"><b>${esc(n)}</b><div class="bar"><i style="width:${v / Math.max(...Object.values(st.best)) * 100}%"></i></div><span>${v}連勝</span></div>`).join('') || '<p class="note">まだ試合がない。</p>'}`; }
  if (ev.f === 'team') { const bar = (L, i, nm) => `<div class="card" style="padding:10px"><b>${esc(nm)}</b>　<small class="note">${L.length - Math.min(i, L.length)}人残り</small><div class="chips">${L.map((p, j) => `<span class="chip ${j < i ? '' : j === i ? 'on' : ''}" style="${j < i ? 'opacity:.35;text-decoration:line-through' : ''}">${j + 1}. ${esc(p)}${st.wins[p] ? ` ${st.wins[p]}勝` : ''}</span>`).join('')}</div></div>`;
    body = bar(ev.ta, st.ia, ev.na) + bar(ev.tb, st.ib, ev.nb) + (st.cur ? `<button class="btn" id="tgo">次の試合：${esc(st.cur[0])} 対 ${esc(st.cur[1])}</button>${D.m.some(m => m.ev === ev.id) ? '' : '<div style="height:8px"></div><button class="btn sub" id="tor">チーム名・並び順を変える</button>'}` : st.tie ? '<div class="champ"><b>引き分け</b></div>' : ''); }
  if (ev.f === 'sw') { body = ev.sw.map((r, ri) => `<h3>第${ri + 1}ラウンド</h3>${r.map((p, i) => p[1] === null ? `<div class="pair"><b>${esc(p[0])}</b><span>不戦勝</span></div>` : (() => { const m = mOf(ev, `s${ri}-${i}`); return `<button class="pair ${m ? 'done' : ''}" data-k="s${ri}-${i}" data-a="${esc(p[0])}" data-b="${esc(p[1])}"><b>${esc(p[0])}　対　${esc(p[1])}</b><span>${m ? (m.w === 'd' ? '分' : esc(win(m)) + ' ' + score(m)) : '›'}</span></button>`; })()).join('')}`).join('')
    + (ev.sw.length < ev.rounds ? `<div style="height:12px"></div><button class="btn" id="swn" ${st.todo ? 'disabled' : ''}>第${ev.sw.length + 1}ラウンドを組む</button>` : '') + `<h3>順位</h3>${standHTML(ev, swTable(ev))}<p class="note">不戦勝は勝ち点3。SBは当たった相手の勝ち点の合計（同点のときに使う）。</p>`; }
  const top = done ? `<div class="champ"><small>${ev.f === 'team' ? '勝ったチーム' : '優勝'}</small><b>${esc(st.champ)}</b>${st.second ? `<span>準優勝 ${esc(st.second)}${st.third ? `　3位 ${esc(st.third)}` : ''}</span>` : ''}${ev.f === 'koh' && st.most ? `<span>最多連勝 ${esc(st.most[0])}（${st.most[1]}連勝）</span>` : ''}</div>` : '';
  main.innerHTML = `<button class="note" id="bk" style="padding:4px 0">‹ 大会の一覧</button><h2>${esc(ev.n)}</h2><p class="lead">${FMT[ev.f][0]}・${ev.pl.length}人・${ruleTxt(ev.rule)}${ev.draw ? '・引き分けあり' : ''}　残り${st.todo}試合</p>${top}${nextHTML(ev)}${body}
  <h3>この大会の試合</h3><div class="list">${D.m.filter(m => m.ev === ev.id).sort((a, b) => b.t - a.t).map(mRow).join('') || '<p class="note">まだない。</p>'}</div>
  ${ev.G || ev.fz ? '<div style="height:16px"></div><button class="btn sm" id="eim">トーナメント表を画像で保存</button>' : ''}<div style="height:12px"></div><div class="row"><button class="btn sub sm" id="ern">名前を変える</button><button class="btn sub sm" id="edl">大会を消す</button></div>`;
  $('#bk').onclick = () => { view = null; render(); }; bindNext(ev); $$('[data-va]').forEach(e => e.onclick = () => rival(e.dataset.va, e.dataset.vb));
  const node = (G, id) => G.find(n => n.id === id);
  $$('[data-n]').forEach(b => b.onclick = () => { const G = ev.fz && node(ev.fz.G, b.dataset.n) && !node(ev.G || [], b.dataset.n) ? ev.fz.G : ev.G || ev.fz.G, R = solve(ev, G), o = R[b.dataset.n]; openMatch({ a: o.a, b: o.b, ev: ev.id, k: b.dataset.n, draw: false }); });
  $$('.pair[data-k]').forEach(b => b.onclick = () => openMatch({ a: b.dataset.a, b: b.dataset.b, ev: ev.id, k: decodeURIComponent(b.dataset.k), draw: ev.draw }));
  if ($('#mkf')) $('#mkf').onclick = () => { const seeds = []; for (let r = 0; r < ev.adv; r++) ev.gr.forEach((g, gi) => { const t = table(ev, g, `g${gi}:`); if (t[r]) seeds.push(t[r].n); }); ev.fz = single(seeds, true, 'F'); save(); sGood(); render(); };
  if ($('#kgo')) $('#kgo').onclick = () => openMatch({ a: st.king, b: st.next, ev: ev.id, k: 'q' + st.log.length, draw: false });
  if ($('#tgo')) $('#tgo').onclick = () => openMatch({ a: st.cur[0], b: st.cur[1], ev: ev.id, k: 'q' + st.log.length, draw: true });
  if ($('#tor')) $('#tor').onclick = () => teamEdit(ev);
  if ($('#swn')) $('#swn').onclick = () => { ev.sw.push(swissRound(ev)); save(); sGood(); render(); };
  if ($('#eim')) $('#eim').onclick = () => bkImage(ev);
  $('#ern').onclick = () => { const s = sheet(`<label class="f">大会の名前</label><input type="text" id="rn" maxlength="30" value="${esc(ev.n)}"><div style="height:12px"></div><button class="btn" id="rk">変える</button>`); $('#rk', s).onclick = () => { ev.n = $('#rn', s).value.trim() || ev.n; save(); s.remove(); render(); }; };
  $('#edl').onclick = () => ask(`「${esc(ev.n)}」を消しますか？この大会の試合の記録も消えます。`, '消す', () => { D.ev = D.ev.filter(e => e !== ev); D.m = D.m.filter(m => m.ev !== ev.id); save(); view = null; render(); });
  bindRows();
}
/* スイス式は不戦勝を勝ち点3として足す */
function swTable(ev) { const T = table(ev, ev.pl); for (const r of ev.sw) for (const p of r) if (p[1] === null) { const s = T.find(x => x.n === p[0]); if (s) { s.pt += 3; s.w++; } } return T.sort((a, b) => b.pt - a.pt || b.bh - a.bh || (b.pf - b.pa) - (a.pf - a.pa)); }
function teamEdit(ev) {
  const s = sheet(`<h2>チーム</h2><div class="row"><div><label class="f">チーム名</label><input type="text" id="na" value="${esc(ev.na)}"><label class="f">並び順（1行に1人）</label><textarea id="ta">${esc(ev.ta.join('\n'))}</textarea></div><div><label class="f">チーム名</label><input type="text" id="nb" value="${esc(ev.nb)}"><label class="f">並び順</label><textarea id="tb">${esc(ev.tb.join('\n'))}</textarea></div></div><div style="height:12px"></div><button class="btn" id="tk">決める</button>`);
  $('#tk', s).onclick = () => { const L = id => $(id, s).value.split('\n').map(x => x.trim()).filter(Boolean); const a = L('#ta'), b = L('#tb'); if (!a.length || !b.length) return toast('両方に1人以上'); ev.ta = a; ev.tb = b; ev.na = $('#na', s).value.trim() || '赤組'; ev.nb = $('#nb', s).value.trim() || '白組'; ev.pl = [...new Set(a.concat(b))]; for (const n of ev.pl) if (!D.pl.includes(n)) D.pl.push(n); save(); s.remove(); render(); };
}
function mRow(m) { const ev = m.ev ? evOf(m.ev) : null; const tk = (m.tk || []).map(x => x[1]).join('・'); return `<div><div><b>${m.w === 'd' ? `${esc(m.a)} △ ${esc(m.b)}` : `<span style="display:inline;color:var(--red);font-weight:800">○</span> ${esc(win(m))}　${score(m.w === 'b' ? { sa: m.sb, sb: m.sa } : m)}　${esc(lose(m))}`}</b><span>${md(m.t)}${ev ? '・' + esc(ev.n) : '・練習'}${tk ? '・' + esc(tk) : ''}${m.memo ? '・' + esc(m.memo) : ''}</span></div>${m.ev ? '' : `<button class="x" data-rx="${m.id}">消す</button>`}</div>`; }
function bindRows() { $$('[data-rx]').forEach(b => b.onclick = () => ask('この記録を消しますか？', '消す', () => { D.m = D.m.filter(m => m.id !== b.dataset.rx); save(); render(); })); }

/* ================= 画面：練習・総当たり ================= */
let span = 'today', only = 'pr', pick = [null, null];
/* 今日の参加者（来ていない人は外せる） */
const todayPl = () => { if (!D.td || D.td.d !== day()) D.td = { d: day(), pl: D.pl.slice(), seen: D.pl.slice(), skip: [] }; const T = D.td; T.seen = T.seen || T.pl.slice(); for (const n of D.pl) if (!T.seen.includes(n)) { T.seen.push(n); T.pl.push(n); } /* 新しく足した人は今日も参加 */ T.pl = D.pl.filter(n => T.pl.includes(n)); return T.pl; };
const tdyMs = () => D.m.filter(m => !m.ev && day(m.t) === day());
function prNext() { const T = todayPl(), ms = tdyMs(), P = rrPairs(T).sort((x, y) => x[2] - y[2]), dn = p => ms.some(m => (m.a === p[0] && m.b === p[1]) || (m.a === p[1] && m.b === p[0])), sk = D.td.skip || [];
  const rest = P.filter(p => !dn(p)), key = p => p[0] + '\u0000' + p[1]; rest.sort((x, y) => sk.includes(key(x)) - sk.includes(key(y))); return { P, rest, n: rest[0] || null, done: P.length - rest.length, dn, key }; }
function prGo(ref, a, b) { const o = { a, b, ev: '', k: '', draw: true, pr: 1 }; ref ? referee(o, D.rule) : quick(o, D.rule, null); }
function practice() {
  $('#ttl').textContent = '対戦表'; const M = D.pl, T = todayPl(), X = prNext(), n = X.n;
  const from = span === 'month' ? new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() : span === 'today' ? new Date(new Date().setHours(0, 0, 0, 0)).getTime() : 0;
  const ms = D.m.filter(m => m.t >= from && (only === 'all' || !m.ev)), R = rating();
  main.innerHTML = `<h2>練習・総当たり</h2><p class="lead">今日来ている人で総当たり。順番に「次の対戦」を押していくだけ。</p>
  ${M.length < 2 ? '<div class="card"><p>まず選手を2人以上足す。</p><div style="height:10px"></div><button class="btn" id="gopl">選手を足す</button></div>' : `
  <div class="card nx"><small>次の対戦　今日の総当たり ${X.done}/${X.P.length}</small>${n ? `<div class="vs" style="margin:8px 0 10px"><b class="a">${esc(n[0])}</b><i>対</i><b>${esc(n[1])}</b></div><div class="row"><button class="btn" id="nr">審判モード</button><button class="btn sub" id="nq">結果だけ入れる</button></div>${X.rest.length > 1 ? '<button class="lnk" id="nsk">この対戦をあとに回す</button>' : ''}` : `<p style="margin:10px 0;font-weight:800">${X.P.length ? '今日の総当たりは全部終わった！' : '今日の参加者を2人以上えらんで'}</p>`}</div>
  <details class="fold"><summary>今日の参加者 ${T.length}/${M.length}人</summary><div class="chips">${M.map(m => `<button class="chip ${T.includes(m) ? 'on' : ''}" data-tp="${esc(m)}">${esc(m)}</button>`).join('')}</div><p class="note">外した人は今日の総当たりに入らない。</p></details>
  <details class="fold"><summary>今日の組み合わせ ${X.done}/${X.P.length}</summary>${X.P.map(p => `<button class="pair ${X.dn(p) ? 'done' : ''}" data-qa="${esc(p[0])}" data-qb="${esc(p[1])}"><b>${esc(p[0])}　対　${esc(p[1])}</b><span>${X.dn(p) ? '済' : '›'}</span></button>`).join('')}</details>
  <details class="fold"><summary>好きな2人で組む</summary><div class="row" style="margin-top:8px"><select id="pa">${M.map(m => `<option ${pick[0] === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select><select id="pb">${M.map((m, i) => `<option ${pick[1] === m || (pick[1] === null && i === 1) ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></div><div style="height:10px"></div><div class="row"><button class="btn sm" id="pr">審判モード</button><button class="btn sub sm" id="pq">結果だけ入れる</button></div></details>
  <h3>総当たり表</h3><div class="chips">${[['today', '今日'], ['month', '今月'], ['all', '全期間']].map(([k, nm]) => `<button class="chip ${span === k ? 'on' : ''}" data-sp="${k}">${nm}</button>`).join('')}<button class="chip ${only === 'all' ? 'on' : ''}" id="oa">大会の試合も入れる</button></div>${crossHTML(span === 'today' ? T : M, ms)}
  <details class="fold"><summary>最近の練習試合</summary><div class="list">${D.m.filter(m => !m.ev).sort((a, b) => b.t - a.t).slice(0, 30).map(mRow).join('') || '<p class="note">まだない。</p>'}</div></details>
  <h3>レート順</h3><div class="tbl"><table><tr><th>位</th><th>名前</th><th>レート</th><th>勝</th><th>負</th><th>分</th></tr>${M.slice().sort((a, b) => (R[b] || 1500) - (R[a] || 1500)).map((nm, i) => { const p = person(nm); return `<tr><td>${i + 1}</td><td class="nm"><button class="lk" data-pp="${esc(nm)}">${esc(nm)}</button></td><td><b>${Math.round(R[nm] || 1500)}</b></td><td>${p.w}</td><td>${p.l}</td><td>${p.d}</td></tr>`; }).join('')}</table></div><p class="note">レートは大会もふくむ全部の試合から計算（はじめは1500）。名前をタップで個人ページ。</p>`}`;
  if ($('#gopl')) $('#gopl').onclick = () => { D.tab = 'pl'; view = null; save(); render(); setTimeout(() => $('#ln') && $('#ln').focus(), 50); };
  if (n) { $('#nr').onclick = () => prGo(true, n[0], n[1]); $('#nq').onclick = () => prGo(false, n[0], n[1]); if ($('#nsk')) $('#nsk').onclick = () => { D.td.skip = (D.td.skip || []).concat(X.key(n)); save(); render(); }; }
  $$('[data-tp]').forEach(b => b.onclick = () => { const t = b.dataset.tp, l = todayPl(); D.td.pl = l.includes(t) ? l.filter(x => x !== t) : M.filter(x => l.includes(x) || x === t); save(); render(); const d = $$('.fold')[0]; if (d) d.open = true; });
  const go = ref => { const a = $('#pa').value, b = $('#pb').value; if (a === b) return toast('同じ人どうしはできない'); pick = [a, b]; prGo(ref, a, b); };
  if ($('#pr')) { $('#pr').onclick = () => go(true); $('#pq').onclick = () => go(false); }
  $$('[data-sp]').forEach(b => b.onclick = () => { span = b.dataset.sp; render(); }); if ($('#oa')) $('#oa').onclick = () => { only = only === 'all' ? 'pr' : 'all'; render(); };
  $$('[data-qa]').forEach(b => b.onclick = () => { const s = sheet(`<div class="vs"><b class="a">${esc(b.dataset.qa)}</b><i>対</i><b>${esc(b.dataset.qb)}</b></div><div style="display:grid;gap:10px"><button class="btn" id="xr">審判モード</button><button class="btn sub" id="xq">結果だけ入れる</button></div>`); $('#xr', s).onclick = () => { s.remove(); prGo(true, b.dataset.qa, b.dataset.qb); }; $('#xq', s).onclick = () => { s.remove(); prGo(false, b.dataset.qa, b.dataset.qb); }; });
  $$('[data-va]').forEach(e => e.onclick = () => rival(e.dataset.va, e.dataset.vb));
  $$('[data-pp]').forEach(b => b.onclick = () => { D.tab = 'pl'; view = 'p:' + b.dataset.pp; save(); render(); scrollTo(0, 0); });
  bindRows();
}
/* 練習の記録のあと、今日の総当たりの次をすぐ出す */
function afterPr() { const X = prNext(), n = X.n; if (!n) { if (X.P.length && X.done === X.P.length) toast('今日の総当たりは全部終わった！'); return; }
  const s = sheet(`<p class="note" style="text-align:center">次の対戦　今日の総当たり ${X.done}/${X.P.length}</p><div class="vs"><b class="a">${esc(n[0])}</b><i>対</i><b>${esc(n[1])}</b></div><div style="display:grid;gap:10px"><button class="btn" id="ar">審判モードで始める</button><button class="btn sub" id="aq">結果だけ入れる</button><button class="btn sub" id="al">あとで</button></div>`);
  $('#ar', s).onclick = () => { s.remove(); prGo(true, n[0], n[1]); }; $('#aq', s).onclick = () => { s.remove(); prGo(false, n[0], n[1]); }; $('#al', s).onclick = () => s.remove(); }
function rival(a, b) {
  const l = D.m.filter(m => (m.a === a && m.b === b) || (m.a === b && m.b === a)).sort((x, y) => y.t - x.t); let w = 0, lo = 0, d = 0; for (const m of l) { if (m.w === 'd') d++; else if (win(m) === a) w++; else lo++; }
  sheet(`<h2>${esc(a)} 対 ${esc(b)}</h2><p style="font:800 32px var(--min);text-align:center;margin:8px 0">${w} − ${lo}${d ? ` <small style="font-size:16px">分${d}</small>` : ''}</p><div class="list">${l.map(mRow).join('') || '<p class="note">まだ対戦していない。</p>'}</div>`);
}

/* ================= 画面：選手 ================= */
function players() {
  if (view && view.startsWith('p:')) return pPage(view.slice(2));
  $('#ttl').textContent = '対戦表'; const R = rating();
  main.innerHTML = `<h2>選手</h2><div class="card"><div class="row" style="grid-template-columns:1fr auto"><input type="text" id="ln" placeholder="名前（空白で区切ると何人でも）"><button class="btn sm" id="lad" style="min-width:76px">足す</button></div></div>
  <div class="list">${D.pl.slice().sort((a, b) => (R[b] || 1500) - (R[a] || 1500)).map(n => { const p = person(n), t = p.w + p.l; return `<button data-pp="${esc(n)}"><div><b>${esc(n)}</b><span>レート ${Math.round(R[n] || 1500)}・${p.w}勝${p.l}敗${p.d ? p.d + '分' : ''}${t ? `・勝率${Math.round(p.w / t * 100)}%` : ''}${p.cur >= 2 ? `・${p.cur}連勝中` : ''}</span></div><span>›</span></button>`; }).join('') || '<p class="note">まだいない。</p>'}</div>
  <h3>決まり技の種類</h3><p class="note">審判モードのボタンになる。</p><div class="chips">${D.tech.map((t, i) => `<button class="chip" data-tx="${i}">${esc(t)} ×</button>`).join('')}</div><div class="row" style="grid-template-columns:1fr auto"><input type="text" id="tn" maxlength="6" placeholder="技を足す"><button class="btn sm" id="tad" style="min-width:76px">足す</button></div>
  <h3>練習試合のルール</h3><div class="row"><select id="dp">${[[1, '1本勝負'], [2, '2本先取'], [3, '3本先取'], [0, '本数なし']].map(([v, t]) => `<option value="${v}" ${D.rule.pts === v ? 'selected' : ''}>${t}</option>`).join('')}</select><select id="ds">${[[60, '1分'], [90, '1分30秒'], [120, '2分'], [180, '3分'], [300, '5分'], [0, '時間なし']].map(([v, t]) => `<option value="${v}" ${D.rule.sec === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <h3>データ</h3><div class="row"><button class="btn sub sm" id="ex">書き出す</button><button class="btn sub sm" id="im">読みこむ</button></div><p class="note" style="margin-top:6px">機種変更のときに。書き出したファイルを新しい端末で読みこむ。</p>`;
  const add = () => { const vs = names($('#ln').value).filter(v => !D.pl.includes(v)); if (!vs.length) return toast('もういる'); D.pl.push(...vs); save(); sTap(); render(); toast(`${vs.length}人足した`); setTimeout(() => $('#ln') && $('#ln').focus(), 50); };
  $('#lad').onclick = add; $('#ln').onkeydown = e => { if (e.key === 'Enter') add(); };
  $$('[data-pp]').forEach(b => b.onclick = () => { view = 'p:' + b.dataset.pp; render(); scrollTo(0, 0); });
  $$('[data-tx]').forEach(b => b.onclick = () => { if (D.tech.length <= 1) return; D.tech.splice(+b.dataset.tx, 1); save(); render(); });
  $('#tad').onclick = () => { const v = $('#tn').value.trim(); if (!v || D.tech.includes(v) || D.tech.length >= 8) return; D.tech.push(v); save(); render(); };
  $('#dp').onchange = e => { D.rule.pts = +e.target.value; save(); }; $('#ds').onchange = e => { D.rule.sec = +e.target.value; save(); };
  $('#ex').onclick = () => { const a = document.createElement('a'); a.download = `taisenhyo-${day()}.json`; a.href = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: 'application/json' })); a.click(); };
  $('#im').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => { const r = new FileReader(); r.onload = () => { try { const o = JSON.parse(r.result); if (!o.m || !o.pl) throw 0; ask('いまのデータを、読みこんだファイルで置きかえますか？', '置きかえる', () => { D = Object.assign(base(), o); save(); render(); toast('読みこんだ'); }); } catch (e) { toast('読めないファイル'); } }; r.readAsText(i.files[0]); }; i.click(); };
}
function pPage(n) {
  $('#ttl').textContent = n; const p = person(n), R = rating(), t = p.w + p.l, titles = D.ev.filter(e => champOf(e) === n || (e.f === 'team' && champOf(e) && (champOf(e) === e.na ? e.ta : e.tb).includes(n)));
  const rk = D.pl.slice().sort((a, b) => (R[b] || 1500) - (R[a] || 1500)).indexOf(n) + 1, tf = Object.entries(p.tf).sort((a, b) => b[1] - a[1]), ta = Object.entries(p.ta).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...tf.map(x => x[1]), ...ta.map(x => x[1]));
  /* レートの移り変わり */
  const hist = []; { const Rr = {}, g = x => Rr[x] === undefined ? (Rr[x] = 1500) : Rr[x]; for (const m of D.m.slice().sort((x, y) => x.t - y.t)) { const ra = g(m.a), rb = g(m.b), ea = 1 / (1 + Math.pow(10, (rb - ra) / 400)), sa = m.w === 'a' ? 1 : m.w === 'b' ? 0 : .5; Rr[m.a] = ra + 32 * (sa - ea); Rr[m.b] = rb + 32 * ((1 - sa) - (1 - ea)); if (m.a === n || m.b === n) hist.push(Rr[n]); } }
  const spark = hist.length > 1 ? (() => { const lo = Math.min(...hist, 1500), hi = Math.max(...hist, 1500), W = 300, H = 60; const pts = hist.map((v, i) => `${(i / (hist.length - 1) * W).toFixed(1)},${(H - (v - lo) / Math.max(1, hi - lo) * H).toFixed(1)}`).join(' '); return `<svg viewBox="-2 -4 304 68" style="width:100%;height:70px;display:block"><line x1="0" x2="300" y1="${H - (1500 - lo) / Math.max(1, hi - lo) * H}" y2="${H - (1500 - lo) / Math.max(1, hi - lo) * H}" stroke="#d9c9a8" stroke-dasharray="4 4"/><polyline points="${pts}" fill="none" stroke="#c8372d" stroke-width="2.5" stroke-linejoin="round"/></svg>`; })() : '';
  main.innerHTML = `<button class="note" id="bk" style="padding:4px 0">‹ 選手の一覧</button><h2>${esc(n)}</h2><p class="lead">レート ${Math.round(R[n] || 1500)}（${rk}位）${titles.length ? `・優勝${titles.length}回` : ''}</p>
  <div class="stat"><div><b>${p.w}</b><span>勝</span></div><div><b>${p.l}</b><span>負</span></div><div><b>${t ? Math.round(p.w / t * 100) : 0}<small style="font-size:12px">%</small></b><span>勝率</span></div><div><b>${p.best}</b><span>最長連勝</span></div></div>
  <div class="stat"><div><b>${p.d}</b><span>分</span></div><div><b>${p.cur}</b><span>いまの連勝</span></div><div><b>${p.pf}</b><span>取った本数</span></div><div><b>${p.pa}</b><span>取られた本数</span></div></div>
  ${spark ? `<h3>レートの移り変わり</h3><div class="card" style="padding:10px">${spark}</div>` : ''}
  <h3>得意技 <small>取った技</small></h3>${tf.map(([k, v]) => `<div class="tk"><b>${esc(k)}</b><div class="bar"><i style="width:${v / mx * 100}%"></i></div><span>${v}</span></div>`).join('') || '<p class="note">審判モードで記録すると出る。</p>'}
  <h3>取られた技</h3>${ta.map(([k, v]) => `<div class="tk"><b>${esc(k)}</b><div class="bar"><i style="width:${v / mx * 100}%;background:var(--blue)"></i></div><span>${v}</span></div>`).join('') || '<p class="note">まだない。</p>'}
  <h3>相手別</h3><div class="tbl"><table><tr><th>相手</th><th>勝</th><th>負</th><th>分</th><th></th></tr>${Object.entries(p.vs).sort((a, b) => (b[1].w + b[1].l + b[1].d) - (a[1].w + a[1].l + a[1].d)).map(([o, v]) => `<tr><td class="nm">${esc(o)}</td><td>${v.w}</td><td>${v.l}</td><td>${v.d}</td><td>${v.w > v.l ? '<span class="tag r">得意</span>' : v.w < v.l ? '<span class="tag">苦手</span>' : ''}</td></tr>`).join('')}</table></div>
  ${titles.length ? `<h3>優勝</h3><div class="list">${titles.map(e => `<div><div><b>${esc(e.n)}</b><span>${e.d.replace(/-/g, '/')}・${FMT[e.f][0]}</span></div></div>`).join('')}</div>` : ''}
  <h3>最近の試合</h3><div class="list">${p.ms.slice().reverse().slice(0, 20).map(mRow).join('') || '<p class="note">まだない。</p>'}</div>
  <div style="height:16px"></div><div class="row"><button class="btn sub sm" id="prn">名前を変える</button><button class="btn sub sm" id="pdl">一覧から外す</button></div>`;
  $('#bk').onclick = () => { view = null; render(); };
  $('#pdl').onclick = () => ask(`${esc(n)}を一覧から外しますか？（試合の記録は残ります）`, '外す', () => { D.pl = D.pl.filter(x => x !== n); save(); view = null; render(); });
  $('#prn').onclick = () => { const s = sheet(`<label class="f">新しい名前（記録も全部変わります）</label><input type="text" id="rn" maxlength="16" value="${esc(n)}"><div style="height:12px"></div><button class="btn" id="rk">変える</button>`); $('#rk', s).onclick = () => { const v = $('#rn', s).value.trim(); if (!v || v === n) return s.remove(); if (D.pl.includes(v)) return toast('その名前はもういる'); rename(n, v); s.remove(); view = 'p:' + v; render(); }; };
  bindRows();
}
function rename(o, n) {
  const f = x => x === o ? n : x; D.pl = D.pl.map(f); for (const m of D.m) { m.a = f(m.a); m.b = f(m.b); if (m.k) m.k = m.k.split('\u0000').map(s => s.replace(new RegExp(`^(rr:|g\\d+:)?${o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), (all, p) => (p || '') + n)).join('\u0000'); }
  const fixG = G => G && G.forEach(nd => nd.s.forEach(s => { if (s.p !== undefined) s.p = s.p === o ? n : s.p; }));
  for (const e of D.ev) { e.pl = e.pl.map(f); fixG(e.G); if (e.fz) fixG(e.fz.G); if (e.gr) e.gr = e.gr.map(g => g.map(f)); if (e.q) e.q = e.q.map(f); if (e.ta) { e.ta = e.ta.map(f); e.tb = e.tb.map(f); } if (e.sw) e.sw = e.sw.map(r => r.map(p => p.map(x => x === null ? null : f(x)))); }
  save();
}

/* ================= 画面：審判 ================= */
function refTab() {
  $('#ttl').textContent = '対戦表'; const M = D.pl;
  main.innerHTML = `<h2>審判</h2><p class="lead">名前を入れてすぐ審判。終わったら練習試合として記録される。大会の試合は、大会の画面から開くとその大会に記録される。</p>
  <div class="card"><div class="row"><div><label class="f" style="color:var(--red)">赤</label><input type="text" id="ra" list="pls" placeholder="名前" value="${esc(pick[0] || M[0] || '')}"></div><div><label class="f">白</label><input type="text" id="rb" list="pls" placeholder="名前" value="${esc(pick[1] || M[1] || '')}"></div></div><datalist id="pls">${M.map(m => `<option value="${esc(m)}">`).join('')}</datalist>
  <label class="f">ルール</label><div class="row"><select id="rp">${[[1, '1本勝負'], [2, '2本先取'], [3, '3本先取'], [0, '本数なし']].map(([v, t]) => `<option value="${v}" ${D.rule.pts === v ? 'selected' : ''}>${t}</option>`).join('')}</select><select id="rs">${[[60, '1分'], [90, '1分30秒'], [120, '2分'], [180, '3分'], [300, '5分'], [0, '時間なし']].map(([v, t]) => `<option value="${v}" ${D.rule.sec === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div style="height:12px"></div><button class="btn" id="rgo">審判モードを開く</button></div>
  <p class="note">横向きにすると見やすい。試合中は画面が消えにくくなる（対応している端末のみ）。</p>
  ${(() => { const live = D.ev.map(e => ({ e, s: state(e) })).filter(x => !x.s.champ && x.s.todo); return live.length ? `<h3>進行中の大会</h3><div class="list">${live.map(x => `<button data-e="${x.e.id}"><div><b>${esc(x.e.n)}</b><span>残り${x.s.todo}試合</span></div><span>›</span></button>`).join('')}</div>` : ''; })()}`;
  $('#rgo').onclick = () => { const a = $('#ra').value.trim(), b = $('#rb').value.trim(); if (!a || !b || a === b) return toast('ちがう名前を2人'); pick = [a, b]; D.rule.pts = +$('#rp').value; D.rule.sec = +$('#rs').value; save(); referee({ a, b, ev: '', k: '', draw: true }, D.rule); };
  $$('[data-e]').forEach(b => b.onclick = () => { D.tab = 'ev'; view = b.dataset.e; save(); render(); });
}

/* ================= 切りかえ ================= */
function render() {
  $$('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === D.tab));
  if (D.tab === 'ev') view && !view.startsWith('p:') ? evView() : (view = view && view.startsWith('p:') ? null : view, evList());
  else if (D.tab === 'pr') practice(); else if (D.tab === 'pl') players(); else refTab();
}
$$('nav button').forEach(b => b.onclick = () => { sTap(); if (D.tab === b.dataset.t) view = null; D.tab = b.dataset.t; if (D.tab !== 'pl' && view && view.startsWith('p:')) view = null; if (D.tab === 'pl' && view && !view.startsWith('p:')) view = null; save(); scrollTo(0, 0); render(); });
$('#ver').textContent = 'v' + VER;
render();
window.__T = { get D() { return D; }, solve, state, rating, person, finish, single, dbl };

if ('serviceWorker' in navigator) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update().catch(() => { })).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } if ($('#ref').hidden && !$('.sheet')) location.reload(); });
}
})();
