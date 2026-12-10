// Ngăn "Lịch & giờ" trong trình chỉnh sửa: soạn lịch tháng / đồng hồ kim mới, hoặc sửa cái đang chọn.
// Cách làm giống thẻ mục tiêu: chưa chọn → chỉnh bản nháp rồi bấm Thêm; đang chọn → sửa thẳng vật trên bảng.
import { t, getLang } from '../i18n/index.js';
import { icon } from '../ui/icons.js';
import {
  CAL_PAPERS, CAL_INK, CAL_ACCENTS, CLOCK_FACES, CLOCK_HANDS, YEAR_MIN, YEAR_MAX,
  daysIn, monthName, newCalendar, newClock,
} from '../board/calendar.js';

const MARK_TOOLS = ['head', 'circle', 'heart', 'star', 'clear'];
const MARK_ICON = { head: '●', circle: '◯', heart: '♥', star: '★', clear: '✕' };
const pad2 = (n) => String(n).padStart(2, '0');

/** Khung HTML cố định của ngăn (phần thay đổi được vẽ lại trong #calBody / #clockBody). */
export function calendarPanelHtml() {
  return `
    <section class="panel" data-panel="cal">
      <h3 id="calHeading">${t('cal.title')}</h3>
      <div id="calBody"></div>
      <button type="button" class="btn primary wide" data-cal="add" id="calAddBtn">${icon('plus', { size: 18 })}${t('cal.add')}</button>
      <hr class="cal-sep">
      <h3 id="clockHeading">${t('clock.title')}</h3>
      <div id="clockBody"></div>
      <button type="button" class="btn primary wide" data-clock="add" id="clockAddBtn">${icon('plus', { size: 18 })}${t('clock.add')}</button>
      <p class="panel-hint">${t('clock.hint')}</p>
    </section>`;
}

const swatchRow = (attr, list, current) => `
  <div class="swatches">
    ${list.map((c) => `<button type="button" class="swatch${c === current ? ' on' : ''}" style="--c:${c}" ${attr}="${c}" aria-label="${c}" aria-pressed="${c === current}"></button>`).join('')}
  </div>`;
const chip = (attr, v, on, label) =>
  `<button type="button" class="chip${on ? ' on' : ''}" ${attr}="${v}" aria-pressed="${on}">${label}</button>`;

/**
 * ctx: { root, selectedItem, commit, updateItem, addAndSelect, newId, spawnPoint }
 * Trả về { sync } – gọi khi đổi vật đang chọn.
 */
export function initCalendarPanel(ctx) {
  const { root } = ctx;
  const calBody = root.querySelector('#calBody');
  const clockBody = root.querySelector('#clockBody');
  let calDraft = newCalendar(getLang());
  let clockDraft = newClock();
  let markTool = 'heart';

  const selOf = (type) => {
    const it = ctx.selectedItem();
    return it?.type === type ? it : null;
  };
  const calSrc = () => selOf('calendar') || calDraft;
  const clockSrc = () => selOf('clock') || clockDraft;

  /** Đổi lịch / đồng hồ: đang chọn → ghi lịch sử + vẽ lại bảng; chưa chọn → đổi bản nháp. */
  function change(type, patch) {
    const sel = selOf(type);
    if (sel) ctx.commit(() => ctx.updateItem(sel.id, patch));
    else if (type === 'calendar') calDraft = { ...calDraft, ...patch };
    else clockDraft = { ...clockDraft, ...patch };
    sync();
  }

  /** Đổi tháng/năm: giữ ngày đầu lịch & dấu ngày trong giới hạn số ngày của tháng mới. */
  function setMonth(year, month) {
    if (month < 1) { month = 12; year -= 1; }
    if (month > 12) { month = 1; year += 1; }
    year = Math.min(YEAR_MAX, Math.max(YEAR_MIN, year));
    const src = calSrc();
    const days = daysIn(year, month);
    const marks = Object.fromEntries(Object.entries(src.marks || {}).filter(([d]) => Number(d) <= days));
    change('calendar', { year, month, headerDay: Math.min(src.headerDay, days), marks });
  }

  function dayGridHtml(c) {
    const days = daysIn(c.year, c.month);
    const lead = (new Date(c.year, c.month - 1, 1).getDay() - c.weekStart + 7) % 7;
    const names = c.lang === 'vi' ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const head = Array.from({ length: 7 }, (_, i) => `<span class="cal-dow">${names[(i + c.weekStart) % 7]}</span>`).join('');
    const blanks = '<span></span>'.repeat(lead);
    const cells = Array.from({ length: days }, (_, i) => {
      const d = i + 1;
      const m = c.header && d === c.headerDay ? 'head' : c.marks?.[d] || '';
      return `<button type="button" class="cal-day${m ? ` m-${m}` : ''}" data-cal-day="${d}" aria-label="${d}">${d}</button>`;
    }).join('');
    return `<div class="cal-grid" style="--acc:${c.accent};--ink:${c.color}">${head}${blanks}${cells}</div>`;
  }

  function drawCal() {
    const c = calSrc();
    const editing = !!selOf('calendar');
    root.querySelector('#calHeading').textContent = t(editing ? 'cal.editTitle' : 'cal.title');
    root.querySelector('#calAddBtn').innerHTML = `${icon('plus', { size: 18 })}${t(editing ? 'cal.addNew' : 'cal.add')}`;
    calBody.innerHTML = `
      <div class="cal-nav">
        <button type="button" class="icon-btn" data-cal="prev" aria-label="${t('cal.prev')}">‹</button>
        <select class="field" data-cal-input="month" aria-label="${t('cal.month')}">
          ${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i + 1 === c.month ? ' selected' : ''}>${monthName(getLang(), i + 1)}</option>`).join('')}
        </select>
        <button type="button" class="icon-btn" data-cal="next" aria-label="${t('cal.next')}">›</button>
      </div>
      <div class="cal-year-row">
        <label>${t('cal.year')} <input class="field cal-year" type="number" inputmode="numeric" min="${YEAR_MIN}" max="${YEAR_MAX}" value="${c.year}" data-cal-input="year"></label>
        <button type="button" class="chip cal-today" data-cal="today">${t('cal.today')}</button>
      </div>
      <p class="panel-label">${t('cal.paper')}</p>
      <div class="chips look-chips">${CAL_PAPERS.map((p) => chip('data-cal-paper', p, c.paper === p, t(`cal.paper.${p}`))).join('')}</div>
      <label class="toggle"><input type="checkbox" data-cal-input="header" ${c.header ? 'checked' : ''}> ${t('cal.header')}</label>
      <p class="panel-label">${t('cal.marks')}</p>
      <div class="chips look-chips">${MARK_TOOLS.filter((m) => m !== 'head' || c.header).map((m) => chip('data-cal-tool', m, markTool === m, `${MARK_ICON[m]} ${t(`cal.mark.${m}`)}`)).join('')}</div>
      ${dayGridHtml(c)}
      <p class="panel-hint">${t('cal.marksHint')}</p>
      <p class="panel-label">${t('cal.weekStart')}</p>
      <div class="chips look-chips">${[1, 0].map((v) => chip('data-cal-ws', v, c.weekStart === v, t(`cal.ws.${v}`))).join('')}</div>
      <p class="panel-label">${t('cal.lang')}</p>
      <div class="chips look-chips">${['vi', 'en'].map((v) => chip('data-cal-lang', v, c.lang === v, v === 'vi' ? 'Tiếng Việt' : 'English')).join('')}</div>
      <p class="panel-label">${t('cal.color')}</p>
      ${swatchRow('data-cal-color', CAL_INK, c.color)}
      <p class="panel-label">${t('cal.accent')}</p>
      ${swatchRow('data-cal-accent', CAL_ACCENTS, c.accent)}`;
  }

  function drawClock() {
    const k = clockSrc();
    const editing = !!selOf('clock');
    root.querySelector('#clockHeading').textContent = t(editing ? 'clock.editTitle' : 'clock.title');
    root.querySelector('#clockAddBtn').innerHTML = `${icon('plus', { size: 18 })}${t(editing ? 'clock.addNew' : 'clock.add')}`;
    clockBody.innerHTML = `
      <p class="panel-label">${t('clock.time')}</p>
      <input class="field clock-time" type="time" value="${pad2(k.hour)}:${pad2(k.minute)}" data-clock-input="time" aria-label="${t('clock.time')}">
      <label class="toggle"><input type="checkbox" data-clock-input="numbers" ${k.numbers ? 'checked' : ''}> ${t('clock.numbers')}</label>
      <p class="panel-label">${t('clock.face')}</p>
      ${swatchRow('data-clock-face', CLOCK_FACES, k.face)}
      <p class="panel-label">${t('clock.hand')}</p>
      ${swatchRow('data-clock-hand', CLOCK_HANDS, k.hand)}`;
  }

  function sync() {
    drawCal();
    drawClock();
  }

  function tapDay(d) {
    const c = calSrc();
    if (markTool === 'head') return change('calendar', { headerDay: d });
    const marks = { ...(c.marks || {}) };
    if (markTool === 'clear' || marks[d] === markTool) delete marks[d];
    else marks[d] = markTool;
    change('calendar', { marks });
  }

  const section = root.querySelector('[data-panel="cal"]');
  section.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    const c = calSrc();
    if (d.cal === 'prev') return setMonth(c.year, c.month - 1);
    if (d.cal === 'next') return setMonth(c.year, c.month + 1);
    if (d.cal === 'today') {
      const now = new Date();
      setMonth(now.getFullYear(), now.getMonth() + 1);
      return change('calendar', { headerDay: now.getDate() });
    }
    if (d.cal === 'add') {
      const src = selOf('calendar') ? newCalendar(getLang()) : calDraft;
      ctx.addAndSelect({ ...structuredClone(src), id: ctx.newId('i'), scale: 0.8, ...ctx.spawnPoint(), rotation: 0 });
      calDraft = newCalendar(getLang());
      return sync();
    }
    if (d.clock === 'add') {
      const src = selOf('clock') ? newClock() : clockDraft;
      ctx.addAndSelect({ ...src, id: ctx.newId('i'), scale: 0.8, ...ctx.spawnPoint(), rotation: 0 });
      clockDraft = newClock();
      return sync();
    }
    if (d.calDay) return tapDay(Number(d.calDay));
    if (d.calTool) {
      markTool = d.calTool;
      return drawCal();
    }
    if (d.calPaper) return change('calendar', { paper: d.calPaper });
    if (d.calWs) return change('calendar', { weekStart: Number(d.calWs) });
    if (d.calLang) return change('calendar', { lang: d.calLang });
    if (d.calColor) return change('calendar', { color: d.calColor });
    if (d.calAccent) return change('calendar', { accent: d.calAccent });
    if (d.clockFace) return change('clock', { face: d.clockFace });
    if (d.clockHand) return change('clock', { hand: d.clockHand });
  });
  section.addEventListener('change', (e) => {
    const el = e.target;
    const c = calSrc();
    if (el.dataset.calInput === 'month') return setMonth(c.year, Number(el.value));
    if (el.dataset.calInput === 'year') {
      const y = Number(el.value);
      if (Number.isInteger(y) && y >= YEAR_MIN && y <= YEAR_MAX) return setMonth(y, c.month);
      el.value = c.year; // năm không hợp lệ → trả về năm cũ
      return;
    }
    if (el.dataset.calInput === 'header') {
      if (!el.checked && markTool === 'head') markTool = 'heart';
      return change('calendar', { header: el.checked });
    }
    if (el.dataset.clockInput === 'time') {
      const [h, m] = (el.value || '').split(':').map(Number);
      if (Number.isInteger(h) && Number.isInteger(m)) change('clock', { hour: h, minute: m });
      return;
    }
    if (el.dataset.clockInput === 'numbers') return change('clock', { numbers: el.checked });
  });

  sync();
  return { sync };
}
