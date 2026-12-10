// Ngăn "Lịch & giờ" trong trình chỉnh sửa: 2 tab Lịch tháng / Đồng hồ.
// Cách làm giống thẻ mục tiêu: chưa chọn → chỉnh bản nháp rồi bấm Thêm (nút chính dính đáy ngăn, luôn thấy);
// đang chọn → sửa thẳng vật trên bảng, nút Thêm thu nhỏ thành "Thêm bản khác" để khỏi nhầm.
import { t, getLang } from '../i18n/index.js';
import { icon } from '../ui/icons.js';
import { colorMoreHtml, parseHex } from '../ui/hex.js';
import {
  CAL_PAPERS, CAL_INK, CAL_ACCENTS, CLOCK_FACES, CLOCK_HANDS, YEAR_MIN, YEAR_MAX,
  daysIn, monthName, newCalendar, newClock, NOTE_MAX, GINGHAM_COLORS, SOLID_PAPERS, paperColor,
} from '../board/calendar.js';

const MARK_TOOLS = ['circle', 'heart', 'star', 'head'];
const MARK_ICON = { circle: 'm-circle', heart: 'm-heart', star: 'm-star', head: 'm-head' };
const CLOCK_PRESETS = [[10, 10], [9, 0], [3, 15], [8, 20]];
const pad2 = (n) => String(n).padStart(2, '0');

/** Khung HTML cố định của ngăn (phần thay đổi được vẽ lại trong #calPane / #clockPane). */
export function calendarPanelHtml() {
  return `
    <section class="panel" data-panel="cal">
      <div class="seg cal-tabs" role="tablist">
        <button type="button" role="tab" data-cal-tab="cal" aria-selected="true">${icon('cal', { size: 16 })}${t('cal.tabCal')}</button>
        <button type="button" role="tab" data-cal-tab="clock" aria-selected="false">${icon('clock', { size: 16 })}${t('cal.tabClock')}</button>
      </div>
      <div id="calPane" role="tabpanel"></div>
      <div id="clockPane" role="tabpanel" hidden></div>
    </section>`;
}

// Ô màu tự chọn / gõ mã: data-cal-custom="loại:thuộc tính" (vd. clock:face) → áp dụng khi chọn xong (sự kiện change)
const CUSTOM_TARGET = {
  pcolor: ['calendar', 'paperColor'], color: ['calendar', 'color'], accent: ['calendar', 'accent'],
  face: ['clock', 'face'], hand: ['clock', 'hand'],
};
const swatchRow = (attr, list, current, custom) => `
  <div class="swatches">
    ${list.map((c) => `<button type="button" class="swatch${c === current ? ' on' : ''}" style="--c:${c}" ${attr}="${c}" aria-label="${c}" aria-pressed="${c === current}"></button>`).join('')}
    ${custom ? colorMoreHtml({ on: !!current && !list.includes(current), color: current, label: t('panel.text.customColor'), pickLabel: t('color.pick'),
      picker: `<input type="color" data-cal-custom="${custom}" value="${current || list[0]}" aria-label="${t('panel.text.customColor')}">`,
      hex: `<input type="text" class="hex-input" data-cal-custom="${custom}" value="${(current || '').toUpperCase()}" maxlength="7" spellcheck="false" autocomplete="off" placeholder="#RRGGBB" aria-label="${t('color.hex')}" title="${t('color.hex')}">` }) : ''}
  </div>`;
const chip = (attr, v, on, label) =>
  `<button type="button" class="chip${on ? ' on' : ''}" ${attr}="${v}" aria-pressed="${on}">${label}</button>`;

/** Đồng hồ thu nhỏ (SVG) – cùng cách vẽ với đồng hồ trên bảng (calendar.js), để xem trước giờ / màu. */
function clockSvg(k) {
  const S = 120;
  const c = S / 2;
  const R = c - 5;
  const hex = k.face.replace('#', '');
  const lum = (0.299 * parseInt(hex.slice(0, 2), 16) + 0.587 * parseInt(hex.slice(2, 4), 16) + 0.114 * parseInt(hex.slice(4, 6), 16)) / 255;
  const dark = lum < 0.5;
  const tick = dark ? 'rgba(255,255,255,0.75)' : 'rgba(91,74,79,0.6)';
  const pt = (deg, r) => [c + Math.sin((deg * Math.PI) / 180) * r, c - Math.cos((deg * Math.PI) / 180) * r].map((v) => v.toFixed(1));
  let ticks = '';
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    const [x1, y1] = pt(i * 6, R - 6);
    const [x2, y2] = pt(i * 6, R - 6 - (big ? 6 : 2.5));
    ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${tick}" stroke-width="${big ? 1.8 : 0.8}" stroke-linecap="round"/>`;
  }
  let nums = '';
  if (k.numbers) {
    for (let n = 1; n <= 12; n++) {
      const [x, y] = pt(n * 30, R - 21);
      nums += `<text x="${x}" y="${y}" dy="0.35em" text-anchor="middle" font-size="10" fill="${dark ? '#fff' : k.hand}">${n}</text>`;
    }
  }
  const [hx, hy] = pt(((k.hour % 12) + k.minute / 60) * 30, R * 0.5);
  const [mx, my] = pt(k.minute * 6, R * 0.72);
  return `<svg class="clock-pv" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${R - 2}" fill="${k.face}" stroke="${dark ? '#55546a' : '#d9cbbd'}" stroke-width="4"/>
    ${ticks}${nums}
    <line x1="${c}" y1="${c}" x2="${hx}" y2="${hy}" stroke="${k.hand}" stroke-width="4" stroke-linecap="round"/>
    <line x1="${c}" y1="${c}" x2="${mx}" y2="${my}" stroke="${k.hand}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="${c}" cy="${c}" r="3.5" fill="${k.hand}"/>
  </svg>`;
}

/**
 * ctx: { root, selectedItem, commit, updateItem, addAndSelect, newId, spawnPoint }
 * Trả về { sync } – gọi khi đổi vật đang chọn.
 */
export function initCalendarPanel(ctx) {
  const { root } = ctx;
  const section = root.querySelector('[data-panel="cal"]');
  const calPane = section.querySelector('#calPane');
  const clockPane = section.querySelector('#clockPane');
  let calDraft = newCalendar(getLang());
  let clockDraft = newClock();
  let markTool = 'heart';
  let tab = 'cal';
  let moreOpen = false; // khối "Tùy chỉnh thêm" – giữ trạng thái mở khi vẽ lại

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
  function setMonth(year, month, extra = {}) {
    if (month < 1) { month = 12; year -= 1; }
    if (month > 12) { month = 1; year += 1; }
    year = Math.min(YEAR_MAX, Math.max(YEAR_MIN, year));
    const src = calSrc();
    const days = daysIn(year, month);
    const marks = Object.fromEntries(Object.entries(src.marks || {}).filter(([d]) => Number(d) <= days));
    const notes = Object.fromEntries(Object.entries(src.notes || {}).filter(([d]) => marks[d]));
    change('calendar', { year, month, headerDay: Math.min(src.headerDay, days), marks, notes, ...extra });
  }

  /** Dòng trạng thái + nút thêm: chưa chọn → nút chính dính đáy; đang chọn → báo đang sửa + nút phụ nhỏ. */
  function addArea(kind, editing) {
    const attr = kind === 'cal' ? 'data-cal="add"' : 'data-clock="add"';
    if (!editing) {
      return {
        top: '',
        bottom: `<div class="cal-addbar"><button type="button" class="btn primary wide" ${attr}>${icon('plus', { size: 18 })}${t(`${kind}.add`)}</button></div>`,
      };
    }
    return {
      top: `<div class="cal-editing">
        <span>${icon('edit', { size: 15 })}${t(`${kind}.editing`)}</span>
        <button type="button" class="btn small" ${attr}>${icon('plus', { size: 14 })}${t(`${kind}.addNew`)}</button>
      </div>`,
      bottom: '',
    };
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
    // lưới ngày mặc áo theo kiểu giấy đang chọn (caro theo màu nhấn / giấy kem / trong suốt) – nhìn giống lịch trên bảng
    return `<div class="cal-grid paper-${c.paper}" style="--acc:${c.accent};--ink:${c.color};--pc:${paperColor(c) || 'transparent'}">${head}${blanks}${cells}</div>`;
  }

  /** Ô ghi chú cho từng ngày đã đánh dấu (giá trị gán bằng JS sau khi vẽ → chữ người dùng không đi vào HTML). */
  function notesHtml(c) {
    const days = Object.keys(c.marks || {}).map(Number).sort((a, b) => a - b);
    if (!days.length) return '';
    const back = c.notesAt === 'back';
    return `<p class="panel-label cal-notes-label">${t('cal.notes')}</p>
      <div class="seg notes-at" role="group" aria-label="${t('cal.notesAt')}">
        ${['board', 'back'].map((v) => `<button type="button" data-cal-notesat="${v}" aria-pressed="${back === (v === 'back')}">${icon(v === 'back' ? 'flip' : 'cal', { size: 15 })}<span>${t(`cal.notesAt.${v}`)}</span></button>`).join('')}
      </div>
      ${back ? `<p class="panel-hint">${t('cal.notesAt.backHint')}</p>` : ''}
      <div class="cal-notes" style="--acc:${c.accent}">
        ${days.map((d) => `<label class="cal-note">
          <span class="cal-note-day">${icon(MARK_ICON[c.marks[d]], { size: 13 })}${d}</span>
          <input class="field" type="text" maxlength="${NOTE_MAX}" data-cal-note="${d}" placeholder="${t('cal.notePh')}" aria-label="${t('cal.noteFor').replace('{d}', d)}">
        </label>`).join('')}
      </div>`;
  }

  function drawCal() {
    const c = calSrc();
    const area = addArea('cal', !!selOf('calendar'));
    if (markTool === 'head' && !c.header) markTool = 'heart';
    const hasMarks = Object.keys(c.marks || {}).length > 0;
    calPane.innerHTML = `
      ${area.top}
      <div class="cal-row-head">
        <span class="panel-label">${t('cal.month')}</span>
        <button type="button" class="link-btn" data-cal="today">${t('cal.today')}</button>
      </div>
      <div class="cal-nav">
        <button type="button" class="icon-btn" data-cal="prev" aria-label="${t('cal.prev')}">‹</button>
        <select class="field" data-cal-input="month" aria-label="${t('cal.month')}">
          ${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i + 1 === c.month ? ' selected' : ''}>${monthName(getLang(), i + 1)}</option>`).join('')}
        </select>
        <input class="field cal-year" type="number" inputmode="numeric" min="${YEAR_MIN}" max="${YEAR_MAX}" value="${c.year}" data-cal-input="year" aria-label="${t('cal.year')}">
        <button type="button" class="icon-btn" data-cal="next" aria-label="${t('cal.next')}">›</button>
      </div>
      <p class="panel-label">${t('cal.paper')}</p>
      <div class="paper-opts" style="--acc:${c.paper === 'gingham' ? paperColor(c) : c.accent};--pc:${c.paper === 'cream' ? paperColor(c) : SOLID_PAPERS[0]}">
        ${CAL_PAPERS.map((p) => `<button type="button" class="paper-opt${c.paper === p ? ' on' : ''}" data-cal-paper="${p}" aria-pressed="${c.paper === p}"><span class="paper-pv pv-${p}"></span>${t(`cal.paper.${p}`)}</button>`).join('')}
      </div>
      ${c.paper === 'clear' ? '' : `<p class="panel-label">${t(`cal.paperColor.${c.paper}`)}</p>
      ${swatchRow('data-cal-pcolor', c.paper === 'gingham' ? GINGHAM_COLORS : SOLID_PAPERS, paperColor(c), 'pcolor')}`}
      <label class="toggle"><input type="checkbox" data-cal-input="header" ${c.header ? 'checked' : ''}> ${t('cal.header')}</label>
      <div class="cal-row-head">
        <span class="panel-label">${t('cal.marks')}</span>
        ${hasMarks ? `<button type="button" class="link-btn" data-cal="clear">${t('cal.clearAll')}</button>` : ''}
      </div>
      <div class="seg mark-tools">
        ${MARK_TOOLS.filter((m) => m !== 'head' || c.header).map((m) => `<button type="button" data-cal-tool="${m}" aria-pressed="${markTool === m}" title="${t(`cal.mark.${m}`)}">${icon(MARK_ICON[m], { size: 15 })}<span>${t(`cal.mark.${m}`)}</span></button>`).join('')}
      </div>
      ${dayGridHtml(c)}
      <p class="panel-hint">${t('cal.marksHint')}</p>
      ${notesHtml(c)}
      <details class="cal-more"${moreOpen ? ' open' : ''}>
        <summary>${icon('sliders', { size: 15 })}${t('cal.more')}</summary>
        <p class="panel-label">${t('cal.color')}</p>
        ${swatchRow('data-cal-color', CAL_INK, c.color, 'color')}
        <p class="panel-label">${t('cal.accent')}</p>
        ${swatchRow('data-cal-accent', CAL_ACCENTS, c.accent, 'accent')}
        <p class="panel-label">${t('cal.weekStart')}</p>
        <div class="chips look-chips">${[1, 0].map((v) => chip('data-cal-ws', v, c.weekStart === v, t(`cal.ws.${v}`))).join('')}</div>
        <p class="panel-label">${t('cal.lang')}</p>
        <div class="chips look-chips">${['vi', 'en'].map((v) => chip('data-cal-lang', v, c.lang === v, v === 'vi' ? 'Tiếng Việt' : 'English')).join('')}</div>
      </details>
      ${area.bottom}`;
    calPane.querySelectorAll('[data-cal-note]').forEach((el) => { el.value = c.notes?.[el.dataset.calNote] || ''; });
  }

  function drawClock() {
    const k = clockSrc();
    const area = addArea('clock', !!selOf('clock'));
    const h12 = k.hour % 12 || 12;
    clockPane.innerHTML = `
      ${area.top}
      <div class="clock-top">
        <div class="clock-pv-wrap">${clockSvg(k)}</div>
        <div class="clock-time-box">
          <p class="panel-label">${t('clock.time')}</p>
          <input class="field clock-time" type="time" value="${pad2(k.hour)}:${pad2(k.minute)}" data-clock-input="time" aria-label="${t('clock.time')}">
          <label class="toggle"><input type="checkbox" data-clock-input="numbers" ${k.numbers ? 'checked' : ''}> ${t('clock.numbers')}</label>
        </div>
      </div>
      <label class="clock-range"><span>${t('clock.hour')}</span>
        <input type="range" min="1" max="12" step="1" value="${h12}" data-clock-range="hour" aria-label="${t('clock.hour')}">
        <output data-clock-out="hour">${h12}</output></label>
      <label class="clock-range"><span>${t('clock.minute')}</span>
        <input type="range" min="0" max="59" step="1" value="${k.minute}" data-clock-range="minute" aria-label="${t('clock.minute')}">
        <output data-clock-out="minute">${pad2(k.minute)}</output></label>
      <p class="panel-label">${t('clock.presets')}</p>
      <div class="chips look-chips">
        ${CLOCK_PRESETS.map(([h, m]) => chip('data-clock-preset', `${h}:${m}`, h12 === h && k.minute === m, `${pad2(h)}:${pad2(m)}`)).join('')}
      </div>
      <p class="panel-label">${t('clock.face')}</p>
      ${swatchRow('data-clock-face', CLOCK_FACES, k.face, 'face')}
      <p class="panel-label">${t('clock.hand')}</p>
      ${swatchRow('data-clock-hand', CLOCK_HANDS, k.hand, 'hand')}
      <p class="panel-hint">${t('clock.hint')}</p>
      ${area.bottom}`;
  }

  /** Giờ mới từ thanh trượt / giờ nhanh (1–12): giữ buổi sáng / chiều của giờ đang có. */
  const hourFrom = (v, cur) => (v % 12) + (cur >= 12 ? 12 : 0);

  function showTab() {
    section.querySelectorAll('[data-cal-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.calTab === tab)));
    calPane.hidden = tab !== 'cal';
    clockPane.hidden = tab !== 'clock';
  }

  function sync() {
    // chọn lịch / đồng hồ trên bảng → tự mở đúng tab
    if (selOf('calendar')) tab = 'cal';
    else if (selOf('clock')) tab = 'clock';
    showTab();
    drawCal();
    drawClock();
  }

  function tapDay(d) {
    const c = calSrc();
    if (markTool === 'head') return change('calendar', { headerDay: d });
    const marks = { ...(c.marks || {}) };
    const notes = { ...(c.notes || {}) };
    if (marks[d] === markTool) { delete marks[d]; delete notes[d]; } // chạm lại ngày đã có đúng dấu này → bỏ dấu (và ghi chú)
    else marks[d] = markTool;
    change('calendar', { marks, notes });
  }

  section.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    const c = calSrc();
    if (d.calTab) {
      tab = d.calTab;
      return showTab();
    }
    if (d.cal === 'prev') return setMonth(c.year, c.month - 1);
    if (d.cal === 'next') return setMonth(c.year, c.month + 1);
    if (d.cal === 'today') {
      const now = new Date();
      return setMonth(now.getFullYear(), now.getMonth() + 1, { headerDay: now.getDate() });
    }
    if (d.cal === 'clear') return change('calendar', { marks: {}, notes: {} });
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
      section.querySelectorAll('[data-cal-tool]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      return;
    }
    if (d.calPaper) return d.calPaper === c.paper ? undefined : change('calendar', { paper: d.calPaper, paperColor: undefined });
    if (d.calPcolor) return change('calendar', { paperColor: d.calPcolor });
    if (d.calNotesat) return change('calendar', { notesAt: d.calNotesat === 'back' ? 'back' : undefined });
    if (d.calWs) return change('calendar', { weekStart: Number(d.calWs) });
    if (d.calLang) return change('calendar', { lang: d.calLang });
    if (d.calColor) return change('calendar', { color: d.calColor });
    if (d.calAccent) return change('calendar', { accent: d.calAccent });
    if (d.clockPreset) {
      const [h, m] = d.clockPreset.split(':').map(Number);
      return change('clock', { hour: hourFrom(h, clockSrc().hour), minute: m });
    }
    if (d.clockFace) return change('clock', { face: d.clockFace });
    if (d.clockHand) return change('clock', { hand: d.clockHand });
  });
  section.addEventListener('toggle', (e) => {
    if (e.target.matches?.('.cal-more')) moreOpen = e.target.open;
  }, true);
  // Kéo thanh trượt giờ / phút: chỉ vẽ lại hình xem trước (nhẹ); thả tay mới ghi vào bảng (1 bước hoàn tác)
  section.addEventListener('input', (e) => {
    const r = e.target.dataset.clockRange;
    if (!r) return;
    const k = clockSrc();
    const v = Number(e.target.value);
    const hv = Number(clockPane.querySelector('[data-clock-range="hour"]').value);
    const mv = Number(clockPane.querySelector('[data-clock-range="minute"]').value);
    const next = { ...k, hour: hourFrom(hv, k.hour), minute: mv };
    clockPane.querySelector('.clock-pv-wrap').innerHTML = clockSvg(next);
    clockPane.querySelector(`[data-clock-out="${r}"]`).textContent = r === 'hour' ? v : pad2(v);
    clockPane.querySelector('.clock-time').value = `${pad2(next.hour)}:${pad2(next.minute)}`;
  });
  section.addEventListener('change', (e) => {
    const el = e.target;
    const c = calSrc();
    if (el.dataset.calCustom) {
      const [kind, prop] = CUSTOM_TARGET[el.dataset.calCustom] || [];
      const v = parseHex(el.value);
      if (kind && v) return change(kind, { [prop]: v });
      const cur = (kind === 'clock' ? clockSrc() : c)[prop] || '';
      if (el.classList.contains('hex-input')) el.value = cur.toUpperCase(); // mã sai → trả về màu đang dùng
      return;
    }
    if (el.dataset.clockRange) {
      const v = Number(el.value);
      const k = clockSrc();
      return change('clock', el.dataset.clockRange === 'hour' ? { hour: hourFrom(v, k.hour) } : { minute: v });
    }
    if (el.dataset.calInput === 'month') return setMonth(c.year, Number(el.value));
    if (el.dataset.calInput === 'year') {
      const y = Number(el.value);
      if (Number.isInteger(y) && y >= YEAR_MIN && y <= YEAR_MAX) return setMonth(y, c.month);
      el.value = c.year; // năm không hợp lệ → trả về năm cũ
      return;
    }
    if (el.dataset.calNote) {
      const notes = { ...(c.notes || {}) };
      const v = el.value.trim().slice(0, NOTE_MAX);
      if (v) notes[el.dataset.calNote] = v;
      else delete notes[el.dataset.calNote];
      return change('calendar', { notes });
    }
    if (el.dataset.calInput === 'header') return change('calendar', { header: el.checked });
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
