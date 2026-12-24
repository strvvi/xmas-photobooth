// Unified film filter definitions for both live preview CSS and Canvas 2D export
export const FILTERS = [
  {
    id: 'color',
    name: '彩色原色',
    badge: 'Color',
    css: 'contrast(1.04) saturate(1.08) brightness(1.02)',
    grain: 0.04,
    vignette: 0.1,
    tint: null,
  },
  {
    id: 'bw',
    name: '黑白底片',
    badge: 'B&W',
    css: 'grayscale(100%) contrast(1.14) brightness(1.03)',
    grain: 0.14,
    vignette: 0.25,
    tint: null,
  },
  {
    id: 'kodak',
    name: '柯達暖調',
    badge: 'Warm',
    css: 'sepia(0.24) saturate(1.22) contrast(1.08) brightness(1.03) hue-rotate(-6deg)',
    grain: 0.12,
    vignette: 0.22,
    tint: 'rgba(255, 196, 128, 0.09)',
  },
  {
    id: 'polaroid',
    name: '拍立得柔焦',
    badge: 'Soft',
    css: 'contrast(0.92) brightness(1.08) saturate(0.86) sepia(0.14)',
    grain: 0.08,
    vignette: 0.18,
    tint: 'rgba(240, 224, 255, 0.08)',
  },
  {
    id: 'snow',
    name: '雪花顆粒',
    badge: 'Winter',
    css: 'contrast(1.06) brightness(1.06) saturate(0.82) hue-rotate(8deg)',
    grain: 0.16,
    vignette: 0.2,
    tint: 'rgba(205, 232, 255, 0.10)',
    snowflakes: true,
  },
];

export function getFilterById(id) {
  return FILTERS.find((f) => f.id === id) || FILTERS[0];
}

export function getPreviewCssFilter(filterId, beautyGlow = false) {
  const f = getFilterById(filterId);
  if (!beautyGlow) return f.css;
  return `${f.css} brightness(1.04) contrast(0.96)`;
}

/**
 * Draw an image/canvas onto target ctx with cover-crop, custom pan/zoom, film filter, optional beauty glow, grain, and vignette.
 * @param {Object} crop - optional { zoom: 1..1.8, offsetX: -1..1, offsetY: -1..1 }
 */
export function drawFilteredPhoto(ctx, source, x, y, w, h, filterId, beautyGlow = false, seed = 1, crop = null) {
  const f = getFilterById(filterId);
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  if (!sw || !sh) return;

  const zoom = Math.max(1, Math.min(2.0, crop?.zoom || 1));
  const offsetX = Math.max(-1, Math.min(1, crop?.offsetX || 0));
  const offsetY = Math.max(-1, Math.min(1, crop?.offsetY || 0));

  // Base cover crop
  const srcRatio = sw / sh;
  const dstRatio = w / h;
  let baseCropW = sw;
  let baseCropH = sh;
  if (srcRatio > dstRatio) {
    baseCropW = sh * dstRatio;
  } else {
    baseCropH = sw / dstRatio;
  }

  const cropW = baseCropW / zoom;
  const cropH = baseCropH / zoom;
  const maxShiftX = Math.max(0, (sw - cropW) / 2);
  const maxShiftY = Math.max(0, (sh - cropH) / 2);

  // offsetY < 0 pans up (shows forehead/top), offsetY > 0 pans down (shows chin/bottom)
  const sx = (sw - cropW) / 2 + offsetX * maxShiftX;
  const sy = (sh - cropH) / 2 + offsetY * maxShiftY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.filter = getPreviewCssFilter(filterId, beautyGlow);
  ctx.drawImage(source, sx, sy, cropW, cropH, x, y, w, h);

  if (beautyGlow) {
    ctx.globalAlpha = 0.22;
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = `${f.css} blur(6px) brightness(1.12)`;
    ctx.drawImage(source, sx, sy, cropW, cropH, x, y, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  ctx.filter = 'none';

  if (f.tint) {
    ctx.fillStyle = f.tint;
    ctx.fillRect(x, y, w, h);
  }

  if (f.grain > 0) {
    ctx.fillStyle = `rgba(255,255,255,${f.grain * 0.45})`;
    let s = seed * 9301 + 49297;
    const count = Math.floor((w * h) / 420);
    for (let i = 0; i < count; i++) {
      s = (s * 9301 + 49297) % 233280;
      const rx = (s / 233280) * w;
      s = (s * 9301 + 49297) % 233280;
      const ry = (s / 233280) * h;
      ctx.fillRect(x + rx, y + ry, 1.3, 1.3);
    }
  }

  if (f.snowflakes) {
    let s = seed * 1337 + 19;
    for (let i = 0; i < 24; i++) {
      s = (s * 48271) % 2147483647;
      const rx = x + (s % Math.max(1, Math.floor(w)));
      s = (s * 48271) % 2147483647;
      const ry = y + (s % Math.max(1, Math.floor(h)));
      const rad = 1.2 + (s % 3);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (f.vignette > 0) {
    const grad = ctx.createRadialGradient(
      x + w / 2,
      y + h / 2,
      Math.min(w, h) * 0.3,
      x + w / 2,
      y + h / 2,
      Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${f.vignette})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}
