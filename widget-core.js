// ── YEAH PLANNER 위젯 본체 (GitHub에 올리는 파일 · 비밀 주소 없음) ──
// 아이폰 Scriptable의 '불러오기' 스크립트가 이 파일을 받아 실행합니다.
// 위젯 모양을 바꿀 땐 이 파일만 GitHub에서 바꾸면 폰 위젯이 저절로 따라 바뀌어요.
// 위젯을 길게 눌러 '위젯 편집' → Parameter 칸에 아래 중 하나를 쓰면 모양이 바뀌어요.
//   오늘   : 오늘 수업(교시·반·진도)과 업무        (작은·중간 크기 기본값)
//   주간   : 이번 주 월~금                         (중간 = 간단, 큰 = 자세히)
//   달력   : 3주 달력, 월~금 (큰 크기 기본값) · '2주' '3주' '4주'로 고르기 (4주는 일~토 · 중간 크기는 2주)
// 비워 두면 크기에 맞춰 알아서 골라요.
module.exports = async function (SPACE, BASE) {
const PLANNER = `${BASE}/p/${encodeURIComponent(SPACE)}`;
// 위젯을 눌러 열렸을 때: 브라우저 대신 앱 안 전체 화면으로 플래너 열기
const QP = (typeof args !== "undefined" && args.queryParameters) || {};
if (QP.open) { await Safari.openInApp(PLANNER, true); Script.complete(); return; }

const fam = config.widgetFamily || "large";
const P = String((typeof args !== "undefined" && args.widgetParameter) || "").trim().toLowerCase();
const WK = (P.match(/([234])\s*주/) || [])[1];
let mode = WK ? "cal" : /주간|week|이번/.test(P) ? "week" : /달력|cal|month|월/.test(P) ? "cal" : /오늘|today|day/.test(P) ? "today"
         : (fam === "large" || fam === "extraLarge") ? "cal" : "today";
if (fam === "small") mode = "today";

let data = null;
try { data = await new Request(`${BASE}/api/${encodeURIComponent(SPACE)}/widget`).loadJSON(); } catch (e) {}

const BG   = Color.dynamic(new Color("#FFFFFF"), new Color("#1C1C1E"));
const INK  = Color.dynamic(new Color("#1A1A19"), new Color("#F2F2F2"));
const SUB  = Color.dynamic(new Color("#8E8E93"), new Color("#8E8E93"));
const LINE = Color.dynamic(new Color("#E9E9EB"), new Color("#2C2C2E"));
const TINT = Color.dynamic(new Color("#F1EEEA"), new Color("#2C2A28"));
const CHIP = Color.dynamic(new Color("#ECE9E4"), new Color("#3A3A3C"));
const EXBG = Color.dynamic(new Color("#F6D6D0"), new Color("#5A2A22"));
const EXFG = Color.dynamic(new Color("#A3321F"), new Color("#FFB4A6"));
const SUN  = new Color("#E5533D"), SAT = new Color("#3A82F7");
const ACC  = new Color((data && data.accent) || "#C96442");
const GOLD = new Color("#E2A23B"), WHITE = new Color("#FFFFFF");

// 위젯 크기 (기기 화면 폭으로 어림)
const sw = Device.screenSize().width;
const SIZES = sw >= 428 ? { medium:[364,170], large:[364,382] } : sw >= 390 ? { medium:[338,158], large:[338,354] }
            : sw >= 375 ? { medium:[329,155], large:[329,345] } : { medium:[321,148], large:[321,324] };
const [WW, WH] = SIZES[fam === "medium" ? "medium" : "large"] || SIZES.large;

const w = new ListWidget();
w.backgroundColor = BG;
w.url = `scriptable:///run/${encodeURIComponent(Script.name())}?open=1`;   // 누르면 위 '앱 안 전체 화면'으로
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

function txt(stack, s, size, color, bold, lines) {
  const t = stack.addText(String(s));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = color; t.lineLimit = lines || 1;
  return t;
}
// '오늘'은 폰 시계 기준 (플래너를 며칠 안 열어도 오늘 칸이 제대로 옮겨 감)
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addD = (ds, n) => { const d = new Date(ds + "T00:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
const NOW = new Date(), today = ymd(NOW), DOW = NOW.getDay();
const DAYS = (data && data.days) || {};
const WK_KO = "일월화수목금토";
// 폰 날짜에 맞는 하루 요약 고르기 (없으면 예전 방식)
function dayFor(ds) {
  if (DAYS[ds]) return DAYS[ds];
  if (data.today && data.today.date === ds) return data.today;
  if (data.next && data.next.date === ds) return data.next;
  return null;
}
function nextWork(ds) { for (let i = 1; i <= 7; i++) { const x = addD(ds, i), w = new Date(x + "T00:00:00").getDay(); if (w > 0 && w < 6) return x; } return addD(ds, 1); }

// ───────── 오늘 ─────────
function drawToday() {
  w.setPadding(12, 14, 12, 14);
  const isWkend = DOW === 0 || DOW === 6;
  const useNext = NOW.getHours() >= 17 || isWkend;
  const want = useNext ? nextWork(today) : today;
  let day = dayFor(want);
  if (!day) { day = useNext && data.next ? data.next : data.today; }   // 오래된 저장본이면 있는 걸로
  const head = w.addStack(); head.centerAlignContent();
  txt(head, day.label, fam === "small" ? 14 : 15, ACC, true);
  if (useNext) { head.addSpacer(6); txt(head, "다음 날", 10, SUB); }
  head.addSpacer();
  if (day.holiday) txt(head, day.holiday, 10, SUN);
  w.addSpacer(6);
  const maxLines = fam === "small" ? 3 : fam === "large" ? 13 : 6;
  const lines = [];
  (day.events || []).forEach(e => lines.push({ kind: "ev", e }));
  (day.schedule || []).slice().sort((a, b) => a.p - b.p).forEach(s => lines.push({ kind: s.type, s }));
  if (fam !== "small") (day.tasks || []).filter(t => t.st !== "done").forEach(t => lines.push({ kind: "task", t }));
  if (!lines.length) txt(w, day.holiday ? "쉬는 날" : "수업·업무 없음", 12, SUB);
  lines.slice(0, maxLines).forEach(L => {
    const row = w.addStack(); row.centerAlignContent(); row.spacing = 5;
    if (L.kind === "class") {
      const c = L.s, off = c.empty || !!c.reason;
      txt(row, fam === "small" ? `${c.p}` : `${c.p}교시`, 11, SUB);
      txt(row, c.cls, 12, off ? SUB : ACC, true);
      const b = txt(row, c.empty ? "빈 시간" : (c.reason || c.lesson || ""), 12, off ? SUB : INK);
      if (c.done) b.textOpacity = 0.45;
      if (c.first && !off && fam !== "small") txt(row, "✦첫", 10, GOLD, true);
    } else if (L.kind === "slot") {
      txt(row, `${L.s.p}교시`, 11, SUB);
      txt(row, L.s.label + (L.s.note ? ` · ${L.s.note}` : ""), 12, INK);
    } else if (L.kind === "task") {
      txt(row, `${L.t.st === "ing" ? "◐" : "○"} ${L.t.text}`, 12, INK);
    } else {
      txt(row, `▪ ${L.e}`, 11, SUB);
    }
    w.addSpacer(3);
  });
  if (lines.length > maxLines) txt(w, `+${lines.length - maxLines}개 더`, 10, SUB);
  if (fam === "large" && data.weekly && data.weekly.length) {
    w.addSpacer(6);
    txt(w, "🌱 이번 주 목표", 12, ACC, true);
    data.weekly.slice(0, 4).forEach(g => txt(w, `${g.st === "ing" ? "◐" : "○"} ${g.text}`, 12, g.carried ? SUN : INK));
  }
  w.addSpacer();
}

// ───────── 주간 ─────────
function weekRange(W) { const a = W[0], b = W[4]; return `${+a.date.slice(5,7)}/${a.d} – ${+b.date.slice(5,7)}/${b.d}`; }
function drawWeek() {
  // 이번 주 월~금 (주말이면 다음 주)을 폰 날짜로 계산
  const mon = DOW === 6 ? addD(today, 2) : DOW === 0 ? addD(today, 1) : addD(today, 1 - DOW);
  let W = [];
  for (let i = 0; i < 5; i++) {
    const ds = addD(mon, i), S = DAYS[ds]; if (!S) { W = []; break; }
    const sch = (S.schedule || []).slice().sort((a, b) => a.p - b.p), open = (S.tasks || []).filter(t => t.st !== "done");
    W.push({ date: ds, wd: WK_KO[new Date(ds + "T00:00:00").getDay()], d: +ds.slice(8), holiday: S.holiday || "",
      cls: sch.filter(x => x.type === "class" && !x.empty && !x.reason).map(x => x.cls),
      off: sch.filter(x => x.type === "class" && x.reason).map(x => x.reason).filter((v, j, a) => a.indexOf(v) === j),
      ev: (S.events || []).slice(0, 2), night: S.night || 0, open: open.length, first: open[0] ? open[0].text : "" });
  }
  if (!W.length) W = data.week || [];
  if (!W.length) { txt(w, "플래너를 한 번 열어주세요", 12, SUB); return; }
  w.setPadding(12, 12, 10, 12);
  const hd = w.addStack(); hd.bottomAlignContent();
  txt(hd, "This Week", 15, ACC, true); hd.addSpacer(6); txt(hd, weekRange(W), 11, SUB); hd.addSpacer();
  w.addSpacer(7);
  if (fam === "medium") {
    const row = w.addStack(); row.spacing = 4;
    const cw = (WW - 24 - 16) / 5;
    W.forEach(x => {
      const c = row.addStack(); c.layoutVertically(); c.size = new Size(cw, WH - 58); c.setPadding(5, 0, 5, 0); c.cornerRadius = 10;
      if (x.date === today) c.backgroundColor = TINT;
      const isT = x.date === today, past = x.date < today;
      const line = (s, size, color, bold) => { const r = c.addStack(); r.size = new Size(cw, 0); r.addSpacer(); const t = txt(r, s, size, color, bold); if (past) t.textOpacity = .45; r.addSpacer(); return t; };
      line(x.wd, 10.5, isT ? ACC : SUB); line(String(x.d), 16, isT ? ACC : INK, true); c.addSpacer(3);
      line(x.holiday ? "휴일" : `${x.cls.length}수업`, 11, ACC, true);
      if (x.night) { c.addSpacer(2); const r = c.addStack(); r.size = new Size(cw, 0); r.addSpacer(); const b = r.addStack(); b.backgroundColor = ACC; b.cornerRadius = 4; b.setPadding(1, 5, 1, 5); txt(b, "야자", 9.5, WHITE, true); r.addSpacer(); }
      if (x.open) { c.addSpacer(2); line(`업무 ${x.open}`, 10.5, SUB); }
      c.addSpacer();
    });
    return;
  }
  W.forEach((x, i) => {
    const isT = x.date === today, past = x.date < today;
    const r = w.addStack(); r.setPadding(5, 6, 5, 6); r.cornerRadius = 10; r.size = new Size(WW - 24, 0);
    if (isT) r.backgroundColor = TINT;
    const dn = r.addStack(); dn.layoutVertically(); dn.size = new Size(26, 0);
    const a = txt(dn, x.wd, 10.5, isT ? ACC : SUB); const b = txt(dn, String(x.d), 17, isT ? ACC : INK, true);
    r.addSpacer(8);
    const body = r.addStack(); body.layoutVertically();
    const l1 = body.addStack(); l1.centerAlignContent(); l1.spacing = 4;
    if (x.holiday) txt(l1, x.holiday, 12.5, SUN, true);
    else if (x.cls.length) { txt(l1, x.cls.map(c => c.replace("반", "")).join(" · "), 12.5, ACC, true); txt(l1, "반", 10, SUB); }
    else txt(l1, "수업 없음", 12, SUB);
    if (x.night) { const t = l1.addStack(); t.backgroundColor = ACC; t.cornerRadius = 4; t.setPadding(1, 4, 1, 4); txt(t, "야자", 9.5, WHITE, true); }
    (x.off || []).forEach(o => { const t = l1.addStack(); t.backgroundColor = CHIP; t.cornerRadius = 4; t.setPadding(1, 4, 1, 4); txt(t, o, 9.5, SUB, true); });
    const parts = (x.ev || []).map(v => `▪ ${v}`);
    if (x.open) parts.push(`○ ${x.first}${x.open > 1 ? ` 외 ${x.open - 1}` : ""}`);
    txt(body, parts.join("  ") || " ", 11.5, SUB);
    if (past) { a.textOpacity = b.textOpacity = .45; }
    if (i < 4) w.addSpacer(2);
  });
  w.addSpacer();
  if (data.weekly && data.weekly[0]) {
    const g = w.addStack(); txt(g, "🌱 ", 11.5, ACC, true);
    txt(g, data.weekly[0].text + (data.weekly.length > 1 ? ` 외 ${data.weekly.length - 1}` : ""), 11.5, INK);
  }
}

// ───────── 달력 (큰 4주 · 중간 2주) ─────────
function drawCal() {
  // 2·3주는 월~금만 (칸이 넓어져 글자가 더 보임), 4주는 일~토
  const nW = fam === "medium" ? 2 : (+WK || 3);
  const GR = data.grid || [], sun = addD(today, -DOW);
  let g0 = GR.findIndex(x => x.date === sun); if (g0 < 0) g0 = 0;          // 이번 주 일요일부터
  const all = GR.slice(g0, g0 + nW * 7);
  if (!all.length) { txt(w, "플래너를 한 번 열어주세요", 12, SUB); return; }
  const DW = nW >= 4 ? [0,1,2,3,4,5,6] : [1,2,3,4,5];
  const cols = DW.length, weeks = Math.floor(all.length / 7);
  if (!weeks) { txt(w, "플래너를 한 번 열어주세요", 12, SUB); return; }
  const small = fam === "medium";                                 // 중간 크기: 제목 줄 없이 칸을 최대한 크게
  const FS = small ? 10 : nW >= 4 ? 9 : nW === 3 ? 10.5 : 11.5, LH = FS + (small ? 4 : 5), NS = small ? 12 : nW >= 4 ? 11.5 : nW === 3 ? 13 : 15;
  const wrap = (!small && nW <= 3) ? 2 : 1;                       // 넓은 칸은 두 줄까지
  w.setPadding(small ? 6 : 8, 4, 4, 4);
  if (!small) {
    const top = w.addStack(); top.addSpacer();
    const f = all[0], l = all[all.length - 1];
    txt(top, f.m === l.m ? `${f.m}월` : `${f.m}월 – ${l.m}월`, 15, INK, true); top.addSpacer(6); txt(top, l.date.slice(0, 4), 12, SUB); top.addSpacer();
    w.addSpacer(4);
  }
  const cw = (WW - 8) / cols;
  const wd = w.addStack();
  DW.forEach(i => { const c = wd.addStack(); c.size = new Size(cw, 14); c.addSpacer(); txt(c, "일월화수목금토"[i], 10, i == 0 ? SUN : i == 6 ? SAT : SUB); c.addSpacer(); });
  w.addSpacer(2);
  const sep = w.addStack(); sep.size = new Size(WW - 8, 1); sep.backgroundColor = LINE;
  const ch = (WH - (small ? 6 : 8) - 4 - (small ? 0 : 26) - 16 - 2 - 1) / weeks;
  const cap = Math.max(1, Math.floor((ch - NS - (small ? 6 : 9)) / (LH + 1)));          // 칸에 들어가는 줄 수
  const cpl = Math.max(2, Math.floor((cw - 10) / FS));                   // 한 줄에 들어가는 글자 수(대략)
  for (let r = 0; r < weeks; r++) {
    const row = w.addStack();
    DW.forEach((dw, c) => {
      const x = all[r * 7 + dw], isT = x.date === today, past = x.date < today;
      const cell = row.addStack(); cell.layoutVertically(); cell.size = new Size(cw, ch); cell.setPadding(2, 0, 0, 0);
      if (isT) cell.backgroundColor = TINT;
      const op = past ? 0.4 : 1;
      const n = cell.addStack(); n.centerAlignContent(); n.setPadding(0, 3, 0, 3); n.size = new Size(cw, NS + (small ? 3 : 5));
      if (x.d === 1 || (r === 0 && c === 0)) { const m = txt(n, `${x.m}월`, 8.5, SUB); m.textOpacity = op; }
      n.addSpacer();
      if (x.night) { const dot = n.addStack(); dot.size = new Size(5, 5); dot.cornerRadius = 2.5; dot.backgroundColor = ACC; n.addSpacer(2); }
      const dcol = (dw === 0 || x.holiday) ? SUN : dw === 6 ? SAT : INK;
      if (isT) { const b = n.addStack(); b.backgroundColor = ACC; b.cornerRadius = (NS + 3) / 2; b.setPadding(1, 4, 1, 4); txt(b, String(x.d), NS - 0.5, WHITE, true); }
      else { const t = txt(n, String(x.d), NS, dcol, true); t.textOpacity = op; }
      cell.addSpacer(1);
      const items = [];
      (x.spans || []).filter(s => !s.done).forEach(s => items.push({ k: "bar", s }));
      if (x.holiday) items.push({ k: "hol", t: x.holiday });
      if (x.ev) items.push({ k: x.exam ? "ex" : "ev", t: x.ev.replace(/\(.*?\)/g, "").replace(/[①-⑳]/g, "").trim() });
      (x.tasks || []).forEach(t => items.push({ k: "tk", t: t.replace(/^@/, "") }));
      // 줄 수 계산: 막대는 1줄, 나머지는 길면 2줄
      const linesOf = it => it.k === "bar" ? 1 : Math.min(wrap, Math.ceil((it.t.length + (it.k === "tk" ? 1 : 0)) / cpl));
      // 칸에 맞춰 줄 수를 나눔: 남은 줄이 모자라면 한 줄로 줄여서라도 보여 줌 (+N만 보이는 일 없게)
      const plan = []; let used = 0;
      for (const it of items) { const left = cap - used; if (left < 1) break; const nl = Math.min(linesOf(it), left); plan.push([it, nl]); used += nl; }
      if (plan.length < items.length && plan.length > 1 && used >= cap) { const last = plan.pop(); used -= last[1]; }
      const shown = plan.length;
      plan.forEach(([it, nl]) => {
        const s = cell.addStack(); s.size = new Size(cw, it.k === "bar" ? LH : LH * nl - (nl > 1 ? 3 : 0)); s.centerAlignContent();
        if (it.k === "bar") {
          s.backgroundColor = ACC; s.setPadding(0, (it.s.s || c === 0) ? 3 : 0, 0, 0);
          if (it.s.s || c === 0) txt(s, it.s.t, FS, WHITE); s.addSpacer();
        } else if (it.k === "tk") {
          s.setPadding(0, 3, 0, 1); s.topAlignContent(); const o = txt(s, "○", FS - 1, ACC); s.addSpacer(1); const t = txt(s, it.t, FS, INK, false, nl); t.textOpacity = op; o.textOpacity = op; s.addSpacer();
        } else {
          const inner = s.addStack(); inner.size = new Size(cw - 4, LH * nl - (nl > 1 ? 3 : 0)); inner.cornerRadius = 3; inner.setPadding(0, 3, 0, 1);
          if (it.k === "hol") { txt(inner, it.t, FS, SUN, false, nl); }
          else { inner.backgroundColor = it.k === "ex" ? EXBG : CHIP; const t = txt(inner, it.t, FS, it.k === "ex" ? EXFG : INK, it.k === "ex", nl); t.textOpacity = op; }
          inner.addSpacer();
        }
        cell.addSpacer(1);
      });
      if (shown < items.length) txt(cell, `  +${items.length - shown}`, FS - 0.5, SUB);
      cell.addSpacer();
    });
    if (r < weeks - 1) { const s2 = w.addStack(); s2.size = new Size(WW - 8, 1); s2.backgroundColor = LINE; }
  }
}

if (!data || !data.today) {
  w.setPadding(12, 14, 12, 14);
  txt(w, "YEAH PLANNER", 14, ACC, true); w.addSpacer(4);
  txt(w, "플래너를 한 번 열어주세요", 12, SUB);
} else if (mode === "week") drawWeek();
else if (mode === "cal") drawCal();
else drawToday();

if (config.runsInWidget) Script.setWidget(w);
else if (mode === "cal" || fam === "large") await w.presentLarge();
else await w.presentMedium();
Script.complete();

};
