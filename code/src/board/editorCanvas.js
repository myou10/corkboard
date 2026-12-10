// Bảng ở chế độ Trang trí: vẽ các vật, chọn vật, kéo / xoay / phóng to.
// Không tự sửa dữ liệu: báo ra ngoài qua onChange(id, patch) để màn hình ghi lịch sử hoàn tác.
import Konva from 'konva';
import { createBoardStage } from './stage.js';
import { buildItemNode, placeSlotPic, placeStretchedPic, readSlotView, SLOT_ZOOM_MAX } from './items.js';
import { BOOTHS, slotPath } from './booths.js';
import { SUN_SHIFT, SUN_SCALE_MIN, SUN_SCALE_MAX } from './sunlight.js';

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;
const PINK = '#d4789b';
const ROTATE_SIZE = 26; // nút xoay to hơn nút góc, có icon ↻ để dễ nhận ra
const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
// Ảnh có thêm nút giữa cạnh: kéo để đổi kích thước khung (ảnh tự cắt cho vừa, không méo)
const WITH_EDGES = [...CORNERS, 'top-center', 'middle-left', 'middle-right', 'bottom-center'];
const MIN_BOX = 60; // cạnh khung ảnh nhỏ nhất (đơn vị bảng)
const MAX_BOX = 3000;
const isEdge = (a) => !!a && /center|middle/.test(a);
const SNAP_PX = 6; // khoảng cách (pixel trên màn hình) để vật tự "hít" vào đường gióng

/** Vẽ icon mũi tên xoay vòng (↻) màu trắng trên nền tròn hồng. */
function drawRotateIcon(ctx, shape) {
  const s = shape.width();
  const c = s / 2;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStrokeShape(shape);
  // cung tròn ~3/4 vòng + đầu mũi tên
  const r = s * 0.24;
  const start = -Math.PI * 0.35;
  const end = Math.PI * 1.25;
  ctx.beginPath();
  ctx.arc(c, c, r, start, end);
  ctx.setAttr('strokeStyle', '#fff');
  ctx.setAttr('lineWidth', 2.4);
  ctx.setAttr('lineCap', 'round');
  ctx.stroke();
  const ex = c + r * Math.cos(start);
  const ey = c + r * Math.sin(start);
  const h = s * 0.17;
  ctx.beginPath();
  ctx.moveTo(ex - h * 0.15, ey - h);
  ctx.lineTo(ex + h * 0.25, ey + h * 0.1);
  ctx.lineTo(ex - h, ey + h * 0.15);
  ctx.closePath();
  ctx.setAttr('fillStyle', '#fff');
  ctx.fill();
}

function styleAnchor(anchor) {
  if (!anchor.hasName('rotater')) {
    // nút góc / cạnh nhỏ gọn, bóng nhẹ; vùng chạm rộng hơn hình vẽ để ngón tay vẫn dễ bấm
    anchor.hitStrokeWidth(18);
    anchor.shadowColor('#3d2f33');
    anchor.shadowBlur(3);
    anchor.shadowOpacity(0.18);
    anchor.shadowOffsetY(1);
    return;
  }
  anchor.width(ROTATE_SIZE);
  anchor.height(ROTATE_SIZE);
  anchor.offsetX(ROTATE_SIZE / 2);
  anchor.offsetY(ROTATE_SIZE / 2);
  anchor.fill(PINK);
  anchor.stroke('#fff');
  anchor.strokeWidth(2);
  anchor.shadowColor('#3d2f33');
  anchor.shadowBlur(6);
  anchor.shadowOpacity(0.18);
  anchor.shadowOffsetY(1);
  anchor.sceneFunc(drawRotateIcon);
}

export function createEditorCanvas(host, board, { onSelect, onChange, onMove, onEdit, onSlot, onSlotView, onSlotEdit, onView, labels }) {
  const view = createBoardStage(host, board);
  const { stage, itemLayer, topLayer, size } = view;
  const drawItems = () => {
    itemLayer.batchDraw();
    topLayer.batchDraw();
  };
  let selectedId = null;

  const tr = new Konva.Transformer({
    keepRatio: true,
    enabledAnchors: CORNERS,
    rotationSnaps: [0, 90, 180, 270],
    flipEnabled: false, // kéo góc qua mặt bên kia không lật ngược vật (chữ bị ngược)
    rotationSnapTolerance: 4,
    anchorSize: 12,
    anchorCornerRadius: 6,
    anchorStroke: '#d4789b',
    anchorStrokeWidth: 1.5,
    anchorFill: '#fff',
    borderStroke: '#d4789b',
    borderStrokeWidth: 1.25, // viền liền nét mảnh
    rotateAnchorOffset: 40,
    rotateAnchorCursor: 'grab',
    padding: 6,
    ignoreStroke: true,
    anchorStyleFunc: styleAnchor,
    // Không cho vật nhỏ/lớn quá mức
    boundBoxFunc(oldBox, newBox) {
      const node = tr.nodes()[0];
      if (!node) return newBox;
      if (isEdge(tr.getActiveAnchor())) {
        const s = stage.scaleX();
        const w = Math.abs(newBox.width) / s;
        const h = Math.abs(newBox.height) / s;
        return w < MIN_BOX || h < MIN_BOX || w > MAX_BOX || h > MAX_BOX ? oldBox : newBox;
      }
      const k = Math.abs(newBox.width) / (node.getAttr('baseW') * stage.scaleX());
      return k < MIN_SCALE || k > MAX_SCALE ? oldBox : newBox;
    },
  });

  // Giữ tâm vật nằm trong hình nền
  const clamp = (v, max) => Math.max(0, Math.min(max, v));

  function wire(node) {
    const id = node.id();
    let wasSelected = false;
    let photoTap = 0;
    node.on('mousedown touchstart', () => {
      wasSelected = selectedId === id;
      select(id);
    });
    // Khung photobooth đã được chọn → chạm vào 1 ô: ô trống → thêm ảnh; ô có ảnh → chỉnh ảnh trong ô
    node.on('click tap', (e) => {
      if (slotEdit) return;
      // ảnh thường / polaroid đã được chọn → chạm vào vùng ảnh: chỉnh ảnh trong khung
      if (node.getAttr('itemType') === 'photo') {
        // chờ một chút: chạm 2 lần (mở ghi chú mặt sau) thì không vào chế độ chỉnh
        clearTimeout(photoTap);
        if (wasSelected && e.target.name() === 'pic' && e.target.image()) photoTap = setTimeout(() => startSlotEdit(id, null), 300);
        return;
      }
      const slot = e.target.findAncestor('.booth-slot', true);
      if (!slot) return;
      const index = slot.getAttr('slotIndex');
      const filled = !!slot.findOne('.slot-pic')?.image();
      // ô trống "+" → thêm ảnh ngay (không cần chọn khung trước); ô có ảnh → chỉ khi khung đã được chọn
      if (!filled) onSlot?.(id, index);
      else if (wasSelected) startSlotEdit(id, index);
    });
    node.on('dragstart', () => select(id));
    node.on('dblclick dbltap', () => {
      clearTimeout(photoTap);
      onEdit?.(id);
    }); // chạm 2 lần → sửa (vd. chữ)
    node.on('dragmove', (e) => {
      snapToGuides(node, e.evt);
      onMove?.();
    });
    let edgeAnchor = null;
    node.on('transform', () => {
      onMove?.();
      const a = tr.getActiveAnchor();
      if (!isEdge(a) || node.getAttr('itemType') !== 'photo') return;
      edgeAnchor = a;
      // Đang kéo cạnh: khung bị giãn tạm thời → cắt lại ảnh theo tỷ lệ mới để ảnh không méo
      const pic = node.findOne('.pic');
      const el = pic?.image();
      const inner = node.getAttr('inner');
      const item = board.items.find((i) => i.id === id);
      const k = /left|right/.test(a) ? node.scaleY() : node.scaleX(); // độ phóng giữ nguyên (trục không bị kéo)
      if (el && inner) placeStretchedPic(pic, el, inner, item?.view, node.scaleX() / k, node.scaleY() / k);
    });
    node.on('dragend', () => {
      clearGuides();
      if (gestureCancel) return; // cú kéo bị huỷ vì đặt ngón thứ 2 (đã trả vật về chỗ cũ)
      node.position({ x: clamp(node.x(), size.width), y: clamp(node.y(), size.height) });
      onChange(id, { x: Math.round(node.x()), y: Math.round(node.y()) });
    });
    node.on('transformend', () => {
      if (gestureCancel) {
        edgeAnchor = null;
        return;
      }
      if (edgeAnchor) {
        // Đổi kích thước khung: giữ độ phóng cũ (trục không bị kéo), lưu kích thước vùng ảnh mới
        const sx = node.scaleX();
        const sy = node.scaleY();
        const s = /left|right/.test(edgeAnchor) ? sy : sx;
        edgeAnchor = null;
        const inner = node.getAttr('inner');
        const W = node.getAttr('baseW');
        const H = node.getAttr('baseH');
        const clampBox = (v) => Math.round(Math.max(MIN_BOX, Math.min(MAX_BOX, v)));
        const box = {
          w: clampBox((W * sx) / s - (W - inner.w)),
          h: clampBox((H * sy) / s - (H - inner.h)),
        };
        onChange(id, {
          x: Math.round(node.x()),
          y: Math.round(node.y()),
          rotation: Math.round(node.rotation() * 10) / 10,
          scale: Math.round(s * 1000) / 1000,
          box,
        }, { rerender: true });
        return;
      }
      onChange(id, {
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        rotation: Math.round(node.rotation() * 10) / 10,
        scale: Math.round(Math.abs(node.scaleX()) * 1000) / 1000,
      });
    });
  }

  // ---------- Đường gióng: căn giữa / căn lề theo mặt bảng và theo các vật khác ----------
  let guides = [];
  function clearGuides() {
    if (!guides.length) return;
    guides.forEach((g) => g.destroy());
    guides = [];
    drawItems();
  }

  /** Đang kéo vật: nếu mép / tâm vật gần đường gióng thì hít vào và vẽ đường nét đứt. Giữ Alt = tắt. */
  function snapToGuides(node, evt) {
    clearGuides();
    if (evt?.altKey) return;
    const tol = SNAP_PX / stage.scaleX();
    const s = view.surface;
    const xs = [s.x, s.x + s.width / 2, s.x + s.width];
    const ys = [s.y, s.y + s.height / 2, s.y + s.height];
    for (const other of view.itemNodes()) {
      if (other === node) continue;
      const r = other.getClientRect({ relativeTo: itemLayer, skipShadow: true });
      xs.push(r.x, r.x + r.width / 2, r.x + r.width);
      ys.push(r.y, r.y + r.height / 2, r.y + r.height);
    }
    const box = node.getClientRect({ relativeTo: itemLayer, skipShadow: true });
    const best = (targets, start, len) => {
      let hit = null;
      for (const edge of [start, start + len / 2, start + len]) {
        for (const tg of targets) {
          const d = tg - edge;
          if (Math.abs(d) <= tol && (!hit || Math.abs(d) < Math.abs(hit.d))) hit = { d, at: tg };
        }
      }
      return hit;
    };
    const hx = best(xs, box.x, box.width);
    const hy = best(ys, box.y, box.height);
    if (hx) node.x(node.x() + hx.d);
    if (hy) node.y(node.y() + hy.d);
    const line = (points) => {
      const g = new Konva.Line({
        points, stroke: PINK, strokeWidth: 1.5, dash: [6, 5], strokeScaleEnabled: false, listening: false, name: 'guide',
      });
      node.getLayer().add(g);
      guides.push(g);
    };
    if (hx) line([hx.at, 0, hx.at, size.height]);
    if (hy) line([0, hy.at, size.width, hy.at]);
    if (guides.length) drawItems();
  }

  // ---------- Chỉnh ảnh trong 1 ô khung photobooth (kéo để dời, phóng to / thu nhỏ) ----------
  let slotEdit = null; // { id, index, node, pic, s, frame } – index = null: ảnh thường / polaroid

  /** Ô đang chỉnh: khung photobooth → ô thứ index; ảnh thường → vùng ảnh trong khung. */
  function findSlot(node, item, index) {
    if (item?.type === 'photo') {
      const win = node.findOne('.photo-win');
      const inner = node.getAttr('inner');
      return win && inner ? { slotNode: win, pic: win.findOne('.pic'), s: { w: inner.w, h: inner.h } } : {};
    }
    const slotNode = node?.find('.booth-slot').find((n) => n.getAttr('slotIndex') === index);
    return { slotNode, pic: slotNode?.findOne('.slot-pic'), s: BOOTHS[item?.template]?.slots[index] };
  }

  function startSlotEdit(id, index) {
    endSlotEdit();
    const node = stage.findOne(`#${id}`);
    const item = board.items.find((i) => i.id === id);
    if (!node || !item) return;
    const { slotNode, pic, s } = findSlot(node, item, index);
    if (!pic?.image() || !s) return;
    node.draggable(false); // kéo lúc này là dời ảnh, không dời cả khung
    tr.nodes([]);
    pic.draggable(true);
    pic.on('dragmove.slotedit', () => {
      pic.x(Math.min(0, Math.max(s.w - pic.width(), pic.x())));
      pic.y(Math.min(0, Math.max(s.h - pic.height(), pic.y())));
    });
    pic.on('dragend.slotedit', () => saveSlotView());
    // viền nét đứt quanh ô đang chỉnh
    const frame = new Konva.Shape({
      x: slotNode.x(), y: slotNode.y(), listening: false,
      stroke: PINK, strokeWidth: 4, dash: [12, 8], strokeScaleEnabled: false,
      sceneFunc(ctx, shape) {
        slotPath(ctx, s);
        ctx.strokeShape(shape);
      },
    });
    node.add(frame);
    slotEdit = { id, index, node, pic, s, frame };
    drawItems();
    onSlotEdit?.({ id, index, zoom: readSlotView(pic, s)?.z || 1, max: SLOT_ZOOM_MAX });
  }

  function saveSlotView() {
    if (!slotEdit) return;
    const { id, index, pic, s } = slotEdit;
    onSlotView?.(id, index, readSlotView(pic, s));
  }

  /** Phóng to / thu nhỏ ảnh trong ô, giữ nguyên điểm đang nằm giữa ô. save: ghi lại (lịch sử). */
  function setSlotZoom(z, save = false) {
    if (!slotEdit) return;
    const { pic, s } = slotEdit;
    const v = readSlotView(pic, s);
    placeSlotPic(pic, pic.image(), s, { ...v, z: Math.max(1, Math.min(SLOT_ZOOM_MAX, z)) });
    drawItems();
    if (save) saveSlotView();
    return readSlotView(pic, s).z;
  }

  function endSlotEdit() {
    if (!slotEdit) return;
    const { id, node, pic, frame } = slotEdit;
    slotEdit = null;
    pic.draggable(false);
    pic.off('.slotedit');
    frame.destroy();
    const locked = !!node.getAttr('locked');
    node.draggable(!locked);
    if (selectedId === id && !locked) tr.nodes([node]);
    drawItems();
    onSlotEdit?.(null);
  }

  // Con lăn chuột: đang chỉnh ảnh trong ô → phóng ảnh trong ô (như cũ);
  // Ctrl + con lăn / chụm touchpad → phóng bảng; đã phóng to thì con lăn dời khung nhìn.
  stage.on('wheel', (e) => {
    const evt = e.evt;
    if (slotEdit) {
      evt.preventDefault();
      const z = readSlotView(slotEdit.pic, slotEdit.s).z;
      const nz = setSlotZoom(z * (evt.deltaY < 0 ? 1.1 : 1 / 1.1));
      onSlotEdit?.({ id: slotEdit.id, index: slotEdit.index, zoom: nz, max: SLOT_ZOOM_MAX });
      clearTimeout(wheelSave);
      wheelSave = setTimeout(saveSlotView, 400);
      return;
    }
    if (evt.ctrlKey || evt.metaKey) {
      evt.preventDefault();
      // chụm touchpad cho delta nhỏ, con lăn chuột ~100/nấc → giới hạn để mỗi nấc phóng ~1.2 lần
      const d = Math.max(-18, Math.min(18, evt.deltaY));
      view.setZoom(view.getZoom() * Math.exp(-d * 0.01), localPoint(evt));
    } else if (view.getZoom() > 1) {
      evt.preventDefault();
      view.panBy(-(evt.shiftKey ? evt.deltaY : evt.deltaX), -(evt.shiftKey ? 0 : evt.deltaY));
    }
  });
  let wheelSave = 0;

  /** Vẽ lại toàn bộ vật theo dữ liệu bảng (sau khi thêm, xóa, hoàn tác…). */
  function render() {
    endSlotEdit();
    view.itemNodes().forEach((n) => n.destroy());
    for (const item of board.items) {
      const node = buildItemNode(item, { labels });
      if (item.locked) {
        node.draggable(false); // khóa vị trí: chọn được (để mở khóa / sửa) nhưng không kéo, xoay
        node.setAttr('locked', true);
      }
      wire(node);
      view.layerFor(item).add(node);
    }
    tr.moveToTop();
    select(board.items.some((i) => i.id === selectedId) ? selectedId : null);
  }

  function select(id) {
    if (slotEdit && slotEdit.id !== id) endSlotEdit();
    selectedId = id;
    const node = id ? stage.findOne(`#${id}`) : null;
    // khung chọn phải nằm cùng lớp với vật (dưới rèm / trên rèm)
    const layer = node?.getLayer() || itemLayer;
    if (tr.getLayer() !== layer) layer.add(tr);
    tr.moveToTop();
    tr.enabledAnchors(node?.getAttr('itemType') === 'photo' && !node.getAttr('cutout') ? WITH_EDGES : CORNERS); // ảnh tách nền: không kéo cạnh (sẽ cắt mất nhân vật)
    tr.nodes(node && !slotEdit && !node.getAttr('locked') ? [node] : []);
    drawItems();
    onSelect?.(id);
  }

  // Chạm vào chỗ trống → bỏ chọn; đang chỉnh ảnh trong ô mà chạm ra ngoài ô → xong
  stage.on('mousedown touchstart', (e) => {
    if (slotEdit && e.target !== slotEdit.pic) endSlotEdit();
    if (e.target === stage) select(null);
  });

  // ---------- Góc nhìn: 2 ngón chụm / kéo để phóng, dời; chuột kéo chỗ trống để dời khi đã phóng ----------
  const content = stage.content;
  content.style.touchAction = 'none'; // chỉ ô bảng: trình duyệt không tự phóng trang khi chụm trên bảng
  /** Toạ độ sự kiện so với góc khung canvas. */
  const localPoint = (evt) => {
    const r = content.getBoundingClientRect();
    return { x: evt.clientX - r.left, y: evt.clientY - r.top };
  };
  const touches = new Map(); // pointerId -> {x, y} (chỉ ngón tay)
  let gesture = null; // { dist, mid } khi đang dùng 2 ngón
  let gestureCancel = false; // đang huỷ cú kéo / biến đổi của ngón thứ nhất
  let panDrag = null; // { x, y } khi kéo chỗ trống để dời khung nhìn
  const twoFinger = () => {
    const [a, b] = [...touches.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  /** Ngón thứ 2 chạm vào: huỷ mọi thao tác đang dở của ngón thứ nhất, trả vật về chỗ cũ. */
  function cancelFirstFinger() {
    gestureCancel = true;
    try {
      if (tr.isTransforming()) tr.stopTransform();
      view.itemNodes().forEach((n) => n.isDragging() && n.stopDrag());
    } finally {
      gestureCancel = false;
    }
    clearGuides();
    if (slotEdit) {
      // đang dời ảnh trong ô: chỉ dừng kéo, giữ chế độ chỉnh
      slotEdit.pic.isDragging() && slotEdit.pic.stopDrag();
    } else {
      render(); // vẽ lại theo dữ liệu → vật về đúng chỗ trước khi kéo
    }
  }

  const stopKonva = (e) => {
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  };

  function onPointerDown(e) {
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, localPoint(e));
      if (touches.size === 2) {
        panDrag = null;
        cancelFirstFinger();
        gesture = twoFinger();
      }
      if (gesture) return stopKonva(e);
    }
    // Đã phóng to: chạm / bấm vào chỗ trống (không trúng vật) rồi kéo → dời khung nhìn
    if (view.getZoom() > 1 && !slotEdit && (e.pointerType !== 'mouse' || e.button === 0)) {
      stage.setPointersPositions(e);
      if (!stage.getIntersection(stage.getPointerPosition())) panDrag = localPoint(e);
    }
  }
  function onPointerMove(e) {
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) touches.set(e.pointerId, localPoint(e));
    if (gesture) {
      if (touches.size === 2) {
        const now = twoFinger();
        view.panBy(now.mid.x - gesture.mid.x, now.mid.y - gesture.mid.y);
        view.setZoom(view.getZoom() * (now.dist / gesture.dist), now.mid);
        gesture = now;
      }
      return stopKonva(e);
    }
    if (panDrag) {
      const p = localPoint(e);
      view.panBy(p.x - panDrag.x, p.y - panDrag.y);
      panDrag = p;
      content.style.cursor = 'grabbing';
    }
  }
  function onPointerUp(e) {
    touches.delete(e.pointerId);
    if (panDrag && (e.pointerType !== 'touch' || !touches.size)) {
      panDrag = null;
      content.style.cursor = '';
    }
    if (gesture) {
      // nhấc hết ngón mới kết thúc: ngón còn lại không bị hiểu thành chạm / kéo vật
      if (!touches.size) gesture = null;
      stopKonva(e);
    }
  }
  // Chặn sự kiện chạm kiểu cũ (touch*) trong lúc dùng 2 ngón để Konva không chọn / kéo / bấm nhầm
  const onTouch = (e) => {
    if (gesture || e.touches.length > 1) stopKonva(e);
  };
  const capture = { capture: true, passive: false };
  content.addEventListener('pointerdown', onPointerDown, capture);
  window.addEventListener('pointermove', onPointerMove, capture);
  window.addEventListener('pointerup', onPointerUp, capture);
  window.addEventListener('pointercancel', onPointerUp, capture);
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach((t) => content.addEventListener(t, onTouch, capture));
  const offView = view.onViewChange((z) => {
    onView?.(z);
    onMove?.(); // thanh nhỏ đi theo vật
  });

  itemLayer.add(tr);
  render();

  // ---------- Dời / phóng bóng nắng ----------
  // Bật chế độ này: lớp phủ trong suốt che khung canvas, nhận kéo (dời bóng), lăn chuột / chụm 2 ngón (phóng bóng).
  // Trong lúc kéo chỉ dời / phóng các lớp nắng đã vẽ (rất nhẹ); thả tay mới ghi vào bảng và vẽ lại cho đúng.
  let sunOverlay = null;
  /** opts: get() → {sunX, sunY, sunScale} hiện tại; commit(patch) khi thả tay. */
  function setSunEdit(on, opts) {
    if (sunOverlay) {
      sunOverlay.remove();
      sunOverlay = null;
    }
    if (!on) return;
    select(null);
    const { width: W, height: H } = size;
    const el = document.createElement('div');
    el.className = 'sun-edit';
    el.style.touchAction = 'none';
    content.appendChild(el);
    sunOverlay = el;
    const fxLayers = () => stage.getLayers().filter((l) => l.getAttr('blend'));
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    let base = null; // thông số lúc bắt đầu thao tác
    let cur = null;
    const pts = new Map();
    let pinch = null;
    /** Dời / phóng lớp nắng đã vẽ (theo base) cho khớp cur: A_cur · A_base⁻¹. */
    const preview = () => {
      const r = cur.sunScale / base.sunScale;
      const x = W / 2 + cur.sunX * W - r * (W / 2 + base.sunX * W);
      const y = H / 2 + cur.sunY * H - r * (H / 2 + base.sunY * H);
      fxLayers().forEach((l) => { l.position({ x, y }); l.scale({ x: r, y: r }); l.batchDraw(); });
    };
    const start = () => {
      if (base) return;
      const g = opts.get();
      base = { sunX: g.sunX || 0, sunY: g.sunY || 0, sunScale: g.sunScale || 1 };
      cur = { ...base };
    };
    let wheelTimer = 0;
    const finish = () => {
      if (!base) return;
      const changed = cur.sunX !== base.sunX || cur.sunY !== base.sunY || cur.sunScale !== base.sunScale;
      fxLayers().forEach((l) => { l.position({ x: 0, y: 0 }); l.scale({ x: 1, y: 1 }); });
      const out = cur;
      base = cur = null;
      if (changed) opts.commit(out);
      else stage.batchDraw();
    };
    const setScale = (sc) => { cur.sunScale = clamp(sc, SUN_SCALE_MIN, SUN_SCALE_MAX); };
    const k = () => stage.scaleX(); // pixel màn hình / đơn vị bảng
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      start();
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: cur.sunScale };
      }
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', (e) => {
      e.stopPropagation();
      const p = pts.get(e.pointerId);
      if (!p || !base) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size >= 2 && pinch) {
        const [a, b] = [...pts.values()];
        setScale(pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
        // 2 ngón cùng dời: dời theo trung điểm (mỗi ngón góp một nửa)
        cur.sunX = clamp(cur.sunX + dx / 2 / k() / W, -SUN_SHIFT, SUN_SHIFT);
        cur.sunY = clamp(cur.sunY + dy / 2 / k() / H, -SUN_SHIFT, SUN_SHIFT);
      } else {
        cur.sunX = clamp(cur.sunX + dx / k() / W, -SUN_SHIFT, SUN_SHIFT);
        cur.sunY = clamp(cur.sunY + dy / k() / H, -SUN_SHIFT, SUN_SHIFT);
      }
      preview();
    });
    const up = (e) => {
      e.stopPropagation();
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (!pts.size) {
        el.classList.remove('dragging');
        finish();
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (pts.size) return;
      start();
      setScale(cur.sunScale * Math.exp(-e.deltaY * 0.0015));
      preview();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(finish, 250); // ngừng lăn một chút mới ghi (1 bước hoàn tác)
    }, { passive: false });
  }

  return {
    render,
    select,
    startSlotEdit,
    setSlotZoom,
    endSlotEdit,
    getSelectedId: () => selectedId,
    /** Khung bao vật đang chọn, tính theo pixel trên màn hình (dùng đặt thanh công cụ nhỏ). */
    getSelectedScreenRect() {
      const node = selectedId && stage.findOne(`#${selectedId}`);
      if (!node) return null;
      // Gộp khung vật với nút xoay → thanh nhỏ đặt ra ngoài, không che nút xoay
      const r = node.getClientRect();
      const rot = tr.nodes().length ? tr.findOne('.rotater')?.getClientRect() : null;
      // Đang phóng to: chỉ tính phần vật còn nhìn thấy trong khung; khuất hẳn → không hiện thanh nhỏ
      // (vừa khung thì giữ như cũ: nút xoay có thể ló ra ngoài canvas)
      const zoomed = view.getZoom() > 1;
      const W = zoomed ? stage.width() : Infinity;
      const H = zoomed ? stage.height() : Infinity;
      const lo = zoomed ? 0 : -Infinity;
      const x1 = Math.max(lo, Math.min(r.x, rot?.x ?? r.x));
      const y1 = Math.max(lo, Math.min(r.y, rot?.y ?? r.y));
      const x2 = Math.min(W, Math.max(r.x + r.width, rot ? rot.x + rot.width : 0));
      const y2 = Math.min(H, Math.max(r.y + r.height, rot ? rot.y + rot.height : 0));
      if (x2 <= x1 || y2 <= y1) return null;
      // stage.content = khung canvas thật (nằm giữa khung chứa), getClientRect tính từ đó
      const box = stage.content.getBoundingClientRect();
      return { left: box.left + x1, top: box.top + y1, width: x2 - x1, height: y2 - y1 };
    },
    surface: view.surface,
    size,
    restyle: (b) => view.restyle(b),
    getZoom: () => view.getZoom(),
    /** Phóng theo hệ số k quanh giữa khung (nút +/−). */
    zoomBy: (k) => view.setZoom(view.getZoom() * k),
    resetView: () => view.resetView(),
    setSunEdit,
    destroy() {
      setSunEdit(false);
      offView();
      window.removeEventListener('pointermove', onPointerMove, capture);
      window.removeEventListener('pointerup', onPointerUp, capture);
      window.removeEventListener('pointercancel', onPointerUp, capture);
      view.destroy();
    },
  };
}
