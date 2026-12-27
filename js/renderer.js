import { drawFilteredPhoto } from './filters.js';
import { getStickerImage } from './stickers.js';
import { POSES, COLLAB_FRAMES } from './poses.js';

export const PAPER_STYLES = [
  { id: 'sweater', name: '紅綠針織毛衣', swatch: 'url(./assets/sweater-bg.jpg) center/cover' },
  { id: 'chiikawa-cream', name: '烏薩奇奶油星', swatch: 'radial-gradient(#f4c95d 18%, transparent 20%), #fff6d9' },
  { id: 'chiikawa-sky', name: '小桃粉藍雪花', swatch: 'radial-gradient(#ffffff 18%, transparent 20%), linear-gradient(135deg, #bfe3ff, #e6f4ff)' },
  { id: 'cream-dots', name: '奶油雪花波點', swatch: 'radial-gradient(#d8c3a5 18%, transparent 19%), #fbf5eb' },
  { id: 'candy', name: '拐杖糖紅白條', swatch: 'repeating-linear-gradient(-45deg, #b81d24 0 10px, #fdf7ee 10px 20px)' },
  { id: 'burgundy', name: '酒紅天鵝絨', swatch: 'linear-gradient(135deg, #6b121c, #3d080e)' },
  { id: 'midnight', name: '午夜星空波點', swatch: 'radial-gradient(#f5deb3 15%, transparent 17%), #182338' },
  { id: 'kraft', name: '復古牛皮紙', swatch: 'linear-gradient(135deg, #c9a678, #a98150)' },
];

export const FRAME_COLORS = [
  { id: 'white', name: '經典白', bg: '#fffdf9', text: '#241b17', sub: '#8c7a6e', border: '#e8dfd5' },
  { id: 'pastel-butter', name: '烏薩奇奶油黃', bg: '#fff5cf', text: '#4a3219', sub: '#9e7e56', border: '#f0dc98' },
  { id: 'pastel-sky', name: '小桃粉藍', bg: '#e3f3ff', text: '#233b54', sub: '#6b8aa8', border: '#beddff' },
  { id: 'crimson', name: '聖誕酒紅', bg: '#7d151d', text: '#fff5e6', sub: '#e6b8b0', border: '#5c0e14' },
  { id: 'forest', name: '松木墨綠', bg: '#1d4031', text: '#f8f0dc', sub: '#a8c6b5', border: '#11291f' },
  { id: 'noir', name: '暗黑底片', bg: '#181617', text: '#f4eee6', sub: '#9e958e', border: '#2e2a2c' },
];

export const LAYOUT_PRESETS = {
  'story-9-16': { width: 1080, height: 1920, label: '限時動態 9:16' },
  'post-4-5': { width: 1080, height: 1350, label: '貼文 4:5' },
};

let sweaterImg = null;
export function loadPaperAssets() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      sweaterImg = img;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = './assets/sweater-bg.jpg';
  });
}

function drawPaperBackground(ctx, w, h, paperId) {
  ctx.save();
  if (paperId === 'sweater' && sweaterImg) {
    const tile = Math.min(w, h) * 0.55;
    const patCanvas = document.createElement('canvas');
    patCanvas.width = tile;
    patCanvas.height = tile;
    const pctx = patCanvas.getContext('2d');
    pctx.drawImage(sweaterImg, 0, 0, tile, tile);
    const pattern = ctx.createPattern(patCanvas, 'repeat');
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0.03)');
    vig.addColorStop(1, 'rgba(30,4,8,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  } else if (paperId === 'chiikawa-cream') {
    // Cozy butter-yellow gingham + soft gold sparkles
    ctx.fillStyle = '#fff8de';
    ctx.fillRect(0, 0, w, h);
    const grid = w * 0.075;
    ctx.fillStyle = 'rgba(247, 212, 128, 0.24)';
    for (let x = 0; x < w; x += grid * 2) ctx.fillRect(x, 0, grid, h);
    for (let y = 0; y < h; y += grid * 2) ctx.fillRect(0, y, w, grid);
    // Tiny hand-drawn stars
    ctx.fillStyle = 'rgba(235, 168, 72, 0.52)';
    const step = w * 0.11;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const ox = Math.floor(y / step) % 2 === 0 ? 0 : step / 2;
        const r = w * 0.008;
        ctx.beginPath();
        ctx.moveTo(x + ox, y - r);
        ctx.lineTo(x + ox + r * 0.35, y - r * 0.35);
        ctx.lineTo(x + ox + r, y);
        ctx.lineTo(x + ox + r * 0.35, y + r * 0.35);
        ctx.lineTo(x + ox, y + r);
        ctx.lineTo(x + ox - r * 0.35, y + r * 0.35);
        ctx.lineTo(x + ox - r, y);
        ctx.lineTo(x + ox - r * 0.35, y - r * 0.35);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (paperId === 'chiikawa-sky') {
    // Soft pastel sky blue + white snowflakes & fluffy cloud bokeh
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#c6e7ff');
    grad.addColorStop(0.55, '#dff2ff');
    grad.addColorStop(1, '#fff6fa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const step = w * 0.085;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const ox = Math.floor(y / step) % 2 === 0 ? 0 : step / 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(x + ox, y, w * 0.007, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (paperId === 'cream-dots') {
    ctx.fillStyle = '#fbf5eb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dfc8ab';
    const step = w * 0.048;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const offset = Math.floor(y / step) % 2 === 0 ? 0 : step / 2;
        ctx.beginPath();
        ctx.arc(x + offset, y, w * 0.006, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (paperId === 'burgundy') {
    const grad = ctx.createRadialGradient(w * 0.4, h * 0.3, w * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    grad.addColorStop(0, '#7c1824');
    grad.addColorStop(1, '#34070d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (paperId === 'midnight') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#131d33');
    grad.addColorStop(1, '#1f2d47');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const step = w * 0.065;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const offset = Math.floor(y / step) % 2 === 0 ? 0 : step / 2;
        ctx.fillStyle = Math.floor(x + y) % 3 === 0 ? 'rgba(250, 224, 160, 0.55)' : 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(x + offset, y, w * 0.0045, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (paperId === 'candy') {
    ctx.fillStyle = '#fdf7ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c24';
    const stripe = w * 0.055;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 4);
    const diag = Math.hypot(w, h);
    for (let x = -diag; x < diag; x += stripe * 2) {
      ctx.fillRect(x, -diag, stripe, diag * 2);
    }
  } else if (paperId === 'kraft') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#cfa97a');
    grad.addColorStop(1, '#ad8453');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(70,40,15,0.06)';
    for (let i = 0; i < 650; i++) {
      const rx = (((i * 7919) % 1000) / 1000) * w;
      const ry = (((i * 104729) % 1000) / 1000) * h;
      ctx.fillRect(rx, ry, w * 0.005, 1.5);
    }
  } else {
    ctx.fillStyle = '#7b111b';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export function resolveCollabItems(slotIndex, collabOverrides) {
  const ov = collabOverrides?.[slotIndex];
  if (!ov) return COLLAB_FRAMES[slotIndex % COLLAB_FRAMES.length] || [];
  if (ov.charMode === 'none') return [];

  const size = ov.size || 0.42;
  const isLeft = ov.side === 'left';

  if (ov.charMode === 'duo') {
    return [
      { charId: 'usagi-xmas', x: 0.21, y: 0.78, size: size * 0.9, flip: true, rot: 6 },
      { charId: 'usagi-flower', x: 0.80, y: 0.79, size: size * 0.88, flip: false, rot: -6 },
    ];
  }

  return [
    {
      charId: ov.charMode,
      x: isLeft ? 0.22 : 0.78,
      y: 0.77,
      size,
      flip: isLeft,
      rot: isLeft ? 5 : -5,
    },
  ];
}

function drawCellTemplateOverlay(ctx, x, y, w, h, globalSlotIndex, options, frameIndex) {
  const templateId = options.templateId;
  if (!templateId || templateId === 'classic') return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (templateId === 'lyric-template') {
    const pose = POSES[globalSlotIndex % POSES.length];
    const grad = ctx.createLinearGradient(x, y + h * 0.56, x, y + h);
    grad.addColorStop(0, 'rgba(20, 6, 8, 0)');
    grad.addColorStop(1, 'rgba(18, 4, 6, 0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + h * 0.55, w, h * 0.45);

    ctx.fillStyle = 'rgba(255, 245, 224, 0.85)';
    ctx.font = `500 ${Math.max(8, Math.round(w * 0.056))}px "DM Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`0${globalSlotIndex + 1} ✦`, x + w * 0.05, y + h * 0.045);

    ctx.fillStyle = '#fff9f0';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 6;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.font = `italic 700 ${Math.max(11, Math.round(w * 0.112))}px "Playfair Display", serif`;
    ctx.fillText(pose.title, x + w / 2, y + h * 0.915, w * 0.9);
  } else if (templateId === 'usagi-collab') {
    const items = resolveCollabItems(globalSlotIndex, options.collabOverrides);
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.78)';
    ctx.lineWidth = Math.max(1.5, w * 0.014);
    ctx.strokeRect(x + w * 0.025, y + h * 0.025, w * 0.95, h * 0.95);

    const bob = frameIndex !== null ? Math.sin((frameIndex / 10) * Math.PI * 2 + globalSlotIndex) * h * 0.018 : 0;

    for (const item of items) {
      const charImg = getStickerImage(item.charId);
      if (!charImg) continue;
      const cw = w * item.size;
      const aspect = (charImg.naturalHeight || 1) / (charImg.naturalWidth || 1);
      const ch = cw * aspect;
      const cx = x + w * item.x;
      const cy = y + h * item.y + bob;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((item.rot || 0) * Math.PI) / 180);
      if (item.flip) ctx.scale(-1, 1);
      ctx.shadowColor = 'rgba(30, 12, 10, 0.28)';
      ctx.shadowBlur = 8;
      ctx.drawImage(charImg, -cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
    ctx.font = `700 ${Math.max(8, Math.round(w * 0.055))}px "Caveat", cursive`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 4;
    ctx.fillText('✦ Usagi Xmas', x + w * 0.055, y + h * 0.045);
  }

  ctx.restore();
}

function drawSingleStrip(ctx, photos, startSlotIndex, x, y, stripW, stripH, options, frameIndex) {
  const frameTheme = FRAME_COLORS.find((f) => f.id === options.frameColor) || FRAME_COLORS[0];

  ctx.save();
  ctx.shadowColor = 'rgba(18, 4, 6, 0.38)';
  ctx.shadowBlur = stripW * 0.08;
  ctx.shadowOffsetY = stripW * 0.03;

  ctx.fillStyle = frameTheme.bg;
  ctx.beginPath();
  ctx.roundRect(x, y, stripW, stripH, stripW * 0.025);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = frameTheme.border;
  ctx.lineWidth = Math.max(1, stripW * 0.004);
  ctx.stroke();

  const isSquare = options.photoRatio === '1:1';
  const padX = stripW * 0.068;
  const padTop = stripW * 0.068;
  const gap = stripW * 0.036;
  const photoW = stripW - padX * 2;
  const photoH = isSquare ? photoW : photoW * (2 / 3); // Exact 1:1 or 3:2 matching viewfinder & capture
  const footerH = stripH - padTop - photoH * 4 - gap * 3;

  for (let i = 0; i < 4; i++) {
    const py = y + padTop + i * (photoH + gap);
    const photo = photos[i];
    const globalIdx = startSlotIndex + i;
    const crop = options.slotCrops?.[globalIdx] || null;

    ctx.fillStyle = '#e7e1d9';
    ctx.fillRect(x + padX, py, photoW, photoH);

    if (photo) {
      let source = photo.img;
      if (frameIndex !== null && photo.frames && photo.frames.length > 0) {
        source = photo.frames[frameIndex % photo.frames.length];
      }
      if (source) {
        drawFilteredPhoto(
          ctx,
          source,
          x + padX,
          py,
          photoW,
          photoH,
          options.filterId,
          options.beautyGlow,
          globalIdx + 1 + (frameIndex || 0),
          crop
        );
      }
    }

    drawCellTemplateOverlay(ctx, x + padX, py, photoW, photoH, globalIdx, options, frameIndex);
  }

  const footerY = y + stripH - footerH;
  ctx.fillStyle = frameTheme.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const noteText = (options.note || 'Merry Christmas').trim();
  const fontFamily =
    options.fontStyle === 'handwritten'
      ? '"Caveat", "Noto Serif TC", cursive'
      : '"Playfair Display", "Noto Serif TC", serif';
  const noteSize = Math.round(stripW * (options.fontStyle === 'handwritten' ? 0.115 : 0.082));
  ctx.font = `700 ${noteSize}px ${fontFamily}`;
  ctx.fillText(noteText, x + stripW / 2, footerY + footerH * (options.showDate ? 0.42 : 0.54), stripW - padX * 1.4);

  if (options.showDate && options.dateText) {
    ctx.fillStyle = frameTheme.sub;
    ctx.font = `500 ${Math.round(stripW * 0.044)}px "DM Mono", monospace`;
    ctx.fillText(options.dateText, x + stripW / 2, footerY + footerH * 0.76);
  }

  ctx.restore();
}

export function renderComposition(canvas, state, frameIndex = null, scale = 1) {
  const preset = LAYOUT_PRESETS[state.layout] || LAYOUT_PRESETS['story-9-16'];
  const w = Math.round(preset.width * scale);
  const h = Math.round(preset.height * scale);

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  drawPaperBackground(ctx, w, h, state.paperId);

  const strip1Photos = state.photos.slice(0, 4);
  const strip2Photos = state.photos.slice(4, 8);
  const mode = state.stripMode;

  const isSquare = state.photoRatio === '1:1';
  const STRIP_RATIO = isSquare ? 4.02 : 2.86;

  if (mode === 'both') {
    const isStory = state.layout === 'story-9-16';
    const maxStripH = h * (isStory ? (isSquare ? 0.82 : 0.72) : 0.88);
    const stripW = Math.min(isStory ? w * 0.39 : w * 0.37, maxStripH / STRIP_RATIO);
    const stripH = stripW * STRIP_RATIO;
    const gapX = w * 0.055;
    const startX = (w - (stripW * 2 + gapX)) / 2;
    const startY = (h - stripH) / 2;

    ctx.save();
    ctx.translate(startX + stripW / 2, startY + stripH / 2);
    ctx.rotate(-0.022);
    drawSingleStrip(ctx, strip1Photos, 0, -stripW / 2, -stripH / 2, stripW, stripH, state, frameIndex);
    ctx.restore();

    ctx.save();
    ctx.translate(startX + stripW + gapX + stripW / 2, startY + stripH / 2 + h * 0.012);
    ctx.rotate(0.022);
    drawSingleStrip(ctx, strip2Photos, 4, -stripW / 2, -stripH / 2, stripW, stripH, state, frameIndex);
    ctx.restore();
  } else {
    const isStrip2 = mode === 'strip2';
    const activePhotos = isStrip2 ? strip2Photos : strip1Photos;
    const maxStripH = h * 0.88;
    const stripW = Math.min(w * 0.56, maxStripH / STRIP_RATIO);
    const stripH = stripW * STRIP_RATIO;
    const startX = (w - stripW) / 2;
    const startY = (h - stripH) / 2;
    drawSingleStrip(ctx, activePhotos, isStrip2 ? 4 : 0, startX, startY, stripW, stripH, state, frameIndex);
  }

  if (state.strokes && state.strokes.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of state.strokes) {
      if (!stroke.points || stroke.points.length < 2) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size * w;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  if (state.stickers && state.stickers.length > 0) {
    for (const st of state.stickers) {
      const img = getStickerImage(st.stickerId);
      if (!img) continue;
      const sx = st.x * w;
      const sy = st.y * h;
      const size = st.size * w;
      const aspect = (img.naturalHeight || 1) / (img.naturalWidth || 1);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((st.rotation || 0) * (Math.PI / 180));
      ctx.drawImage(img, -size / 2, (-size * aspect) / 2, size, size * aspect);
      ctx.restore();
    }
  }
}
