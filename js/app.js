import { POSES, USER_SAMPLES, TEMPLATES, COLLAB_FRAMES } from './poses.js';
import { boothAudio } from './audio.js';
import { FILTERS, getPreviewCssFilter } from './filters.js';
import { STICKER_CATALOG, preloadStickers } from './stickers.js';
import {
  PAPER_STYLES,
  FRAME_COLORS,
  loadPaperAssets,
  renderComposition,
  resolveCollabItems,
} from './renderer.js';
import { SimpleGifEncoder } from './gif-encoder.js';

// ==================== APP STATE ====================
const state = {
  view: 'envelope', // 'envelope' | 'entrance' | 'capture' | 'printing' | 'studio'
  photos: new Array(8).fill(null), // Each: { dataUrl, img, frames: HTMLCanvasElement[] }
  slotCrops: Array.from({ length: 8 }, () => ({ zoom: 1, offsetX: 0, offsetY: 0 })),
  collabOverrides: new Array(8).fill(null), // Each: null or { charMode, side, size }
  selectedTunerSlot: 0,
  activeSlot: 0,
  retakeReturnToStudio: false,
  isShooting: false,
  autoShootActive: false,
  countdownSeconds: 3,
  mirrored: true,
  facingMode: 'user',
  guideHidden: false,

  // Visual / Studio Options
  photoRatio: '3:2', // '3:2' | '1:1'
  templateId: 'lyric-template', // 'lyric-template' | 'usagi-collab' | 'classic'
  filterId: 'color',
  beautyGlow: false,
  paperId: 'sweater',
  frameColor: 'white',
  layout: 'story-9-16',
  stripMode: 'both',
  note: 'Merry Christmas',
  showDate: true,
  dateText: '2026.12.25',
  fontStyle: 'handwritten',

  // Stickers & Doodles
  stickers: [], // { uid, stickerId, x, y, size, rotation }
  selectedStickerUid: null,
  doodleMode: false,
  doodleColor: '#fffdf9',
  doodleSize: 7,
  strokes: [], // { color, size (normalized), points: [{x,y}] }

  // Live motion playback
  livePlaying: false,
  liveFrameIdx: 0,
  liveTimer: null,

  // Swap/Reorder state for touch/click
  swapSourceIdx: null,
};

let mediaStream = null;
let toastTimer = null;

// ==================== DOM ELEMENTS ====================
const views = {
  envelope: document.getElementById('view-envelope'),
  entrance: document.getElementById('view-entrance'),
  capture: document.getElementById('view-capture'),
  printing: document.getElementById('view-printing'),
  studio: document.getElementById('view-studio'),
};

const els = {
  btnBrandHome: document.getElementById('btn-brand-home'),
  snowLayer: document.getElementById('snow-layer'),
  btnOpenGiftModal: document.getElementById('btn-open-gift-modal'),
  btnToggleBgm: document.getElementById('btn-toggle-bgm'),
  bgmLabel: document.getElementById('bgm-label'),
  btnToggleSfx: document.getElementById('btn-toggle-sfx'),
  sfxLabel: document.getElementById('sfx-label'),
  uploadInput: document.getElementById('photo-upload-input'),

  // Envelope
  envelopeWrapper: document.getElementById('envelope-wrapper'),
  btnOpenEnvelope: document.getElementById('btn-open-envelope'),
  btnEnterFromLetter: document.getElementById('btn-enter-from-letter'),
  btnSkipEnvelope: document.getElementById('btn-skip-envelope'),
  letterToDisplay: document.getElementById('letter-to-display'),
  letterBodyDisplay: document.getElementById('letter-body-display'),
  letterFromDisplay: document.getElementById('letter-from-display'),

  // Export Modal (iOS-friendly long-press & Web Share)
  exportModal: document.getElementById('export-modal'),
  exportModalTitle: document.getElementById('export-modal-title'),
  exportModalDesc: document.getElementById('export-modal-desc'),
  exportPreviewImg: document.getElementById('export-preview-img'),
  btnCloseExportModal: document.getElementById('btn-close-export-modal'),
  btnNativeShare: document.getElementById('btn-native-share'),
  btnDirectDownload: document.getElementById('btn-direct-download'),

  // Gift Modal
  giftModal: document.getElementById('gift-modal'),
  btnCloseGiftModal: document.getElementById('btn-close-gift-modal'),
  giftToInput: document.getElementById('gift-to-input'),
  giftMsgInput: document.getElementById('gift-msg-input'),
  giftFromInput: document.getElementById('gift-from-input'),
  btnPreviewGift: document.getElementById('btn-preview-gift'),
  btnCopyGiftLink: document.getElementById('btn-copy-gift-link'),

  // Entrance
  miniStrip: document.querySelector('.mini-strip'),
  entranceRatioSelector: document.getElementById('entrance-ratio-selector'),
  entranceTemplatePicker: document.getElementById('entrance-template-picker'),
  curtainTrigger: document.getElementById('curtain-trigger'),
  btnUploadDirect: document.getElementById('btn-upload-direct'),
  btnDemoMode: document.getElementById('btn-demo-mode'),

  // Capture
  viewfinderFrame: document.getElementById('viewfinder-frame'),
  btnCaptureRatio: document.getElementById('btn-capture-ratio'),
  captureProgressPill: document.getElementById('capture-progress-pill'),
  poseTitle: document.getElementById('pose-title'),
  poseTip: document.getElementById('pose-tip'),
  captureStage: document.querySelector('.capture-stage'),
  webcamVideo: document.getElementById('webcam-video'),
  liveTemplateOverlay: document.getElementById('live-template-overlay'),
  btnCaptureTemplate: document.getElementById('btn-capture-template'),
  cameraFallback: document.getElementById('camera-fallback'),
  cameraFallbackMsg: document.getElementById('camera-fallback-msg'),
  btnRetryCamera: document.getElementById('btn-retry-camera'),
  btnFallbackUpload: document.getElementById('btn-fallback-upload'),
  btnFallbackDemo: document.getElementById('btn-fallback-demo'),
  recBadge: document.getElementById('rec-badge'),
  retakeBanner: document.getElementById('retake-banner'),
  retakeSlotNum: document.getElementById('retake-slot-num'),
  countdownOverlay: document.getElementById('countdown-overlay'),
  flashOverlay: document.getElementById('flash-overlay'),
  mobilePosePip: document.getElementById('mobile-pose-pip'),
  mobilePoseImg: document.getElementById('mobile-pose-img'),
  captureFilterPills: document.getElementById('capture-filter-pills'),
  btnBeautyToggle: document.getElementById('btn-beauty-toggle'),
  btnMirrorToggle: document.getElementById('btn-mirror-toggle'),
  btnTimerToggle: document.getElementById('btn-timer-toggle'),
  btnSwitchCam: document.getElementById('btn-switch-cam'),
  refPoseImg: document.getElementById('ref-pose-img'),
  refPoseTitle: document.getElementById('ref-pose-title'),
  refPoseSub: document.getElementById('ref-pose-sub'),
  nextPoseCard: document.getElementById('next-pose-card'),
  nextPoseImg: document.getElementById('next-pose-img'),
  nextPoseTitle: document.getElementById('next-pose-title'),
  captureFilmstrip: document.getElementById('capture-filmstrip'),
  btnLeaveBooth: document.getElementById('btn-leave-booth'),
  btnToggleGuide: document.getElementById('btn-toggle-guide'),
  btnUploadSlot: document.getElementById('btn-upload-slot'),
  btnAutoShoot: document.getElementById('btn-auto-shoot'),
  btnSingleShoot: document.getElementById('btn-single-shoot'),
  btnGoPrint: document.getElementById('btn-go-print'),

  // Printing
  printedStripsTray: document.getElementById('printed-strips-tray'),
  printStrip1: document.getElementById('print-strip-1'),
  printStrip2: document.getElementById('print-strip-2'),
  printingStatusPill: document.getElementById('printing-status-pill'),
  btnSkipPrint: document.getElementById('btn-skip-print'),

  // Studio
  btnBackCapture: document.getElementById('btn-back-capture'),
  btnToggleLivePlay: document.getElementById('btn-toggle-live-play'),
  btnDoodleMode: document.getElementById('btn-doodle-mode'),
  canvasContainer: document.getElementById('canvas-container'),
  studioCanvas: document.getElementById('studio-canvas'),
  stickerOverlay: document.getElementById('sticker-overlay'),
  doodleBar: document.getElementById('doodle-bar'),
  doodleColors: document.getElementById('doodle-colors'),
  doodleSize: document.getElementById('doodle-size'),
  btnDoodleUndo: document.getElementById('btn-doodle-undo'),
  btnDoodleClear: document.getElementById('btn-doodle-clear'),
  studioSlotList: document.getElementById('studio-slot-list'),
  tunerSlotTitle: document.getElementById('tuner-slot-title'),
  btnResetSlotCrop: document.getElementById('btn-reset-slot-crop'),
  cropOffsetY: document.getElementById('crop-offset-y'),
  cropOffsetX: document.getElementById('crop-offset-x'),
  cropZoom: document.getElementById('crop-zoom'),
  collabTunerRow: document.getElementById('collab-tuner-row'),
  collabCharSelect: document.getElementById('collab-char-select'),
  btnCollabFlipSide: document.getElementById('btn-collab-flip-side'),
  collabCharSize: document.getElementById('collab-char-size'),
  studioSamplePicker: document.getElementById('studio-sample-picker'),
  studioTemplateGrid: document.getElementById('studio-template-grid'),
  paperGrid: document.getElementById('paper-grid'),
  frameColorRow: document.getElementById('frame-color-row'),
  studioBeautyToggle: document.getElementById('studio-beauty-toggle'),
  studioFilterGrid: document.getElementById('studio-filter-grid'),
  stickerPalette: document.getElementById('sticker-palette'),
  btnClearStickers: document.getElementById('btn-clear-stickers'),
  btnOpenDoodle: document.getElementById('btn-open-doodle'),
  studioRatioSelector: document.getElementById('studio-ratio-selector'),
  layoutSelector: document.getElementById('layout-selector'),
  stripModeSelector: document.getElementById('strip-mode-selector'),
  customNoteInput: document.getElementById('custom-note-input'),
  showDateToggle: document.getElementById('show-date-toggle'),
  customDateInput: document.getElementById('custom-date-input'),
  fontStyleSelector: document.getElementById('font-style-selector'),
  btnExportPng: document.getElementById('btn-export-png'),
  btnExportGif: document.getElementById('btn-export-gif'),
  exportStatus: document.getElementById('export-status'),
  toast: document.getElementById('toast'),
};

// ==================== INITIALIZATION ====================
async function init() {
  initSnowflakes();
  applyGiftParamsFromUrl();
  buildEntranceTemplates();
  buildCaptureFilterPills();
  buildStudioControls();
  bindEvents();

  await Promise.all([loadPaperAssets(), preloadStickers()]);
  updatePoseUI();
  renderCaptureFilmstrip();
}

function applyGiftParamsFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const to = params.get('to');
  const from = params.get('from');
  const msg = params.get('msg');
  const skip = params.get('skipLetter');

  if (to) {
    els.letterToDisplay.textContent = `給 ${to}：`;
    els.giftToInput.value = to;
  }
  if (msg) {
    els.letterBodyDisplay.textContent = msg;
    els.giftMsgInput.value = msg;
  }
  if (from) {
    els.letterFromDisplay.textContent = `— ${from}`;
    els.giftFromInput.value = from;
  }
  if (skip === '1') {
    switchView('entrance');
  }
}

function buildEntranceTemplates() {
  els.entranceTemplatePicker.innerHTML = '';
  TEMPLATES.forEach((tpl) => {
    const btn = document.createElement('button');
    btn.className = `ent-tpl-btn ${tpl.id === state.templateId ? 'active' : ''}`;
    btn.dataset.tpl = tpl.id;
    btn.innerHTML = `
      <div class="ent-tpl-title">
        <span>${tpl.name}</span>
        <span class="ent-tpl-badge">${tpl.badge}</span>
      </div>
      <div class="ent-tpl-desc">${tpl.desc}</div>
    `;
    btn.addEventListener('click', () => {
      boothAudio.playPop(600);
      setTemplate(tpl.id);
    });
    els.entranceTemplatePicker.appendChild(btn);
  });
}

function setTemplate(tplId) {
  state.templateId = tplId;
  // Sync Entrance buttons
  els.entranceTemplatePicker.querySelectorAll('.ent-tpl-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tpl === tplId);
  });
  // Sync Studio buttons
  els.studioTemplateGrid.querySelectorAll('.studio-tpl-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tpl === tplId);
  });
  // Sync Capture quick button
  const activeTpl = TEMPLATES.find((t) => t.id === tplId) || TEMPLATES[0];
  els.btnCaptureTemplate.textContent = activeTpl.shortName;

  // If switching to Usagi collab, switch to warm color filter by default if still on B&W so characters & photos pop!
  if (tplId === 'usagi-collab' && state.filterId === 'bw') {
    state.filterId = 'color';
    syncFilterButtons();
    applyLiveVideoStyle();
  }

  updateLiveViewfinderOverlay();
  if (state.view === 'studio') {
    syncSlotTunerUI();
    redrawStudio();
  }
}

function updateLiveViewfinderOverlay() {
  if (!els.liveTemplateOverlay) return;
  els.liveTemplateOverlay.innerHTML = '';

  if (state.templateId === 'lyric-template') {
    const pose = POSES[state.activeSlot] || POSES[0];
    const badge = document.createElement('div');
    badge.className = 'live-lyric-badge';
    badge.textContent = pose.title;
    els.liveTemplateOverlay.appendChild(badge);
  } else if (state.templateId === 'usagi-collab') {
    const items = COLLAB_FRAMES[state.activeSlot % COLLAB_FRAMES.length] || [];
    items.forEach((item) => {
      const cat = STICKER_CATALOG.find((s) => s.id === item.charId);
      if (!cat) return;
      const img = document.createElement('img');
      img.src = cat.src;
      img.className = 'live-collab-char';
      img.style.left = `${item.x * 100}%`;
      img.style.top = `${item.y * 100}%`;
      img.style.width = `${item.size * 100}%`;
      img.style.transform = `translate(-50%, -50%) rotate(${item.rot || 0}deg) ${item.flip ? 'scaleX(-1)' : ''}`;
      els.liveTemplateOverlay.appendChild(img);
    });
  }
}

function initSnowflakes() {
  const chars = ['❄', '✦', '•', '❅'];
  for (let i = 0; i < 26; i++) {
    const el = document.createElement('span');
    el.className = 'snowflake';
    el.textContent = chars[i % chars.length];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${8 + Math.random() * 10}px`;
    el.style.animationDuration = `${8 + Math.random() * 11}s`;
    el.style.animationDelay = `${-Math.random() * 12}s`;
    els.snowLayer.appendChild(el);
  }
}

function showToast(msg, duration = 2400) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), duration);
}

function switchView(nextView) {
  stopLivePlayback();
  state.view = nextView;
  Object.entries(views).forEach(([k, node]) => {
    node.classList.toggle('active', k === nextView);
  });

  if (nextView === 'capture') {
    startCamera();
    updatePoseUI();
    renderCaptureFilmstrip();
  } else {
    stopCamera();
  }

  if (nextView === 'studio') {
    state.retakeReturnToStudio = false;
    els.retakeBanner.classList.add('hidden');
    renderStudioSlotList();
    syncSlotTunerUI();
    redrawStudio();
    renderStickerOverlay();
  }
}

// ==================== CAMERA & LIVE CAPTURE ====================
async function startCamera() {
  if (mediaStream) return;
  els.cameraFallback.classList.add('hidden');
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('瀏覽器不支援相機 API');
    }
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: state.facingMode,
        width: { ideal: 1080 },
        height: { ideal: 1080 },
      },
      audio: false,
    });
    els.webcamVideo.srcObject = mediaStream;
    applyLiveVideoStyle();
  } catch (err) {
    els.cameraFallbackMsg.textContent = '無法存取相機（可允許權限，或直接上傳照片 / 使用範例照）';
    els.cameraFallback.classList.remove('hidden');
  }
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  els.webcamVideo.srcObject = null;
}

function applyLiveVideoStyle() {
  els.webcamVideo.classList.toggle('mirrored', state.mirrored);
  els.webcamVideo.style.filter = getPreviewCssFilter(state.filterId, state.beautyGlow);
}

function setPhotoRatio(ratio) {
  state.photoRatio = ratio === '1:1' ? '1:1' : '3:2';
  const isSquare = state.photoRatio === '1:1';

  els.miniStrip?.classList.toggle('ratio-square', isSquare);
  els.viewfinderFrame?.classList.toggle('ratio-square', isSquare);
  if (els.btnCaptureRatio) {
    els.btnCaptureRatio.textContent = `比例 ${state.photoRatio}`;
  }
  els.entranceRatioSelector?.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.ratio === state.photoRatio);
  });
  els.studioRatioSelector?.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.ratio === state.photoRatio);
  });
  if (state.view === 'studio') redrawStudio();
}

function captureVideoFrame(targetWidth = 960) {
  const video = els.webcamVideo;
  if (!video.videoWidth || !video.videoHeight) return null;

  const isSquare = state.photoRatio === '1:1';
  const targetRatio = isSquare ? 1 : 3 / 2;
  const w = isSquare ? Math.min(targetWidth, 720) : targetWidth;
  const h = Math.round(w / targetRatio);
  const sw = video.videoWidth;
  const sh = video.videoHeight;
  const srcRatio = sw / sh;

  let sx = 0, sy = 0, cropW = sw, cropH = sh;
  if (srcRatio > targetRatio) {
    cropW = sh * targetRatio;
    sx = (sw - cropW) / 2;
  } else {
    cropH = sw / targetRatio;
    sy = (sh - cropH) / 2;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (state.mirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, w, h);
  return canvas;
}

function imageToPhotoEntry(img, liveFrames = null) {
  // Preserve full original aspect ratio (up to 960px) so per-slot vertical/horizontal crop panning works cleanly!
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const c = document.createElement('canvas');
  c.width = dw;
  c.height = dh;
  c.getContext('2d').drawImage(img, 0, 0, dw, dh);

  // If no live frames (e.g. uploaded photo), generate gentle zoom/tilt motion frames for GIF export!
  let frames = liveFrames;
  if (!frames || frames.length === 0) {
    frames = [];
    const fScale = Math.min(1, 360 / Math.max(sw, sh));
    const fw = Math.max(1, Math.round(sw * fScale));
    const fh = Math.max(1, Math.round(sh * fScale));
    for (let f = 0; f < 10; f++) {
      const fc = document.createElement('canvas');
      fc.width = fw;
      fc.height = fh;
      const fctx = fc.getContext('2d');
      const t = Math.sin((f / 10) * Math.PI * 2);
      const zoom = 1.03 + t * 0.025;
      fctx.save();
      fctx.translate(fw / 2, fh / 2);
      fctx.scale(zoom, zoom);
      fctx.rotate(t * 0.015);
      fctx.drawImage(c, -fw / 2, -fh / 2, fw, fh);
      fctx.restore();
      frames.push(fc);
    }
  }

  return {
    dataUrl: c.toDataURL('image/jpeg', 0.92),
    img: c,
    frames,
  };
}

async function runCountdownAndSnap(slotIndex) {
  if (!mediaStream) {
    showToast('請先開啟相機，或使用「上傳照片」功能喔！');
    return false;
  }

  state.isShooting = true;
  state.activeSlot = slotIndex;
  updatePoseUI();
  renderCaptureFilmstrip();

  const liveFrames = [];
  let frameRecorder = null;

  const totalSec = state.countdownSeconds;
  els.countdownOverlay.classList.remove('hidden');

  for (let sec = totalSec; sec >= 1; sec--) {
    if (state.view !== 'capture') {
      clearInterval(frameRecorder);
      state.isShooting = false;
      return false;
    }

    // Start silent live-motion capture during the last 2 seconds (~1.5s clip)
    if (sec === Math.min(2, totalSec) && !frameRecorder) {
      els.recBadge.classList.remove('hidden');
      frameRecorder = setInterval(() => {
        const frame = captureVideoFrame(320);
        if (frame && liveFrames.length < 14) {
          liveFrames.push(frame);
        }
      }, 135);
    }

    els.countdownOverlay.textContent = String(sec);
    els.countdownOverlay.style.animation = 'none';
    void els.countdownOverlay.offsetWidth;
    els.countdownOverlay.style.animation = 'popCount 0.45s ease';
    boothAudio.playCountdownBeep(sec === 1);

    await sleep(950);
  }

  clearInterval(frameRecorder);
  els.recBadge.classList.add('hidden');
  els.countdownOverlay.classList.add('hidden');

  // Flash + Shutter sound
  boothAudio.playShutter();
  els.flashOverlay.classList.remove('firing');
  void els.flashOverlay.offsetWidth;
  els.flashOverlay.classList.add('firing');

  const finalCanvas = captureVideoFrame(960);
  if (finalCanvas) {
    // Append final crisp frame at end of live clip (matching active 3:2 or 1:1 ratio)
    const isSquare = state.photoRatio === '1:1';
    const fw = isSquare ? 320 : 360;
    const fh = isSquare ? 320 : 240;
    const smallFinal = document.createElement('canvas');
    smallFinal.width = fw;
    smallFinal.height = fh;
    smallFinal.getContext('2d').drawImage(finalCanvas, 0, 0, fw, fh);
    liveFrames.push(smallFinal, smallFinal);

    state.photos[slotIndex] = {
      dataUrl: finalCanvas.toDataURL('image/jpeg', 0.92),
      img: finalCanvas,
      frames: liveFrames,
    };
  }

  state.isShooting = false;
  renderCaptureFilmstrip();

  // If this was a single-slot retake triggered from Studio, return smoothly!
  if (state.retakeReturnToStudio) {
    state.retakeReturnToStudio = false;
    showToast(`第 ${slotIndex + 1} 張重拍完成！`);
    await sleep(450);
    switchView('studio');
    return true;
  }

  // Advance to next empty slot
  const nextEmpty = state.photos.findIndex((p, idx) => idx > slotIndex && !p);
  const anyEmpty = state.photos.findIndex((p) => !p);
  if (nextEmpty !== -1) {
    state.activeSlot = nextEmpty;
  } else if (anyEmpty !== -1) {
    state.activeSlot = anyEmpty;
  }
  updatePoseUI();
  renderCaptureFilmstrip();
  return true;
}

async function runAutoShootSequence() {
  if (state.isShooting) return;
  if (!mediaStream) {
    showToast('偵測不到鏡頭，請允許相機權限或改用「上傳照片」');
    return;
  }

  state.autoShootActive = true;
  els.btnAutoShoot.textContent = '停止連拍';

  while (state.autoShootActive && state.view === 'capture') {
    const targetSlot = state.photos[state.activeSlot]
      ? state.photos.findIndex((p) => !p)
      : state.activeSlot;

    if (targetSlot === -1) break;

    const ok = await runCountdownAndSnap(targetSlot);
    if (!ok) break;

    const remaining = state.photos.some((p) => !p);
    if (!remaining) {
      state.autoShootActive = false;
      els.btnAutoShoot.textContent = '開始自動連拍';
      showToast('8 張全部拍完，正在送去沖印');
      await sleep(700);
      startPrintingSequence();
      return;
    }

    await sleep(750);
  }

  state.autoShootActive = false;
  els.btnAutoShoot.textContent = '開始自動連拍';
}

function updatePoseUI() {
  const pose = POSES[state.activeSlot] || POSES[0];
  const nextPose = POSES[(state.activeSlot + 1) % POSES.length];

  els.captureProgressPill.textContent = `第 ${pose.id} 張，共 8 張`;
  els.poseTitle.textContent = pose.title;
  els.poseTip.textContent = `${pose.lyric} ${pose.tip}`;

  els.refPoseImg.src = pose.image;
  els.refPoseTitle.textContent = pose.title;
  els.refPoseSub.textContent = pose.tip;
  els.mobilePoseImg.src = pose.image;

  els.nextPoseImg.src = nextPose.image;
  els.nextPoseTitle.textContent = nextPose.title;

  const takenCount = state.photos.filter(Boolean).length;
  els.btnGoPrint.classList.toggle('hidden', takenCount === 0);
  els.btnGoPrint.textContent = takenCount === 8 ? '8 張完成，開始沖印' : `先用 ${takenCount} 張沖印`;
  updateLiveViewfinderOverlay();
}

function renderCaptureFilmstrip() {
  els.captureFilmstrip.innerHTML = '';
  for (let i = 0; i < 8; i++) {
    const slot = document.createElement('button');
    slot.className = `film-slot ${i === state.activeSlot ? 'active' : ''}`;
    slot.title = `第 ${i + 1} 格：${POSES[i].title}`;

    if (state.photos[i]) {
      const img = document.createElement('img');
      img.src = state.photos[i].dataUrl;
      img.style.filter = getPreviewCssFilter(state.filterId, state.beautyGlow);
      slot.appendChild(img);
    } else {
      slot.textContent = String(i + 1);
    }

    const idxTag = document.createElement('span');
    idxTag.className = 'slot-idx';
    idxTag.textContent = String(i + 1);
    slot.appendChild(idxTag);

    slot.addEventListener('click', () => {
      if (state.isShooting) return;
      boothAudio.playPop(520);
      state.activeSlot = i;
      updatePoseUI();
      renderCaptureFilmstrip();
      showToast(`已切換到第 ${i + 1} 格（${POSES[i].title}）`);
    });

    els.captureFilmstrip.appendChild(slot);
  }
}

// ==================== PRINTING ANIMATION ====================
async function fillMissingWithExistingOrDemo() {
  // If user printed with < 8 photos, duplicate taken photos gracefully so strips look complete
  const taken = state.photos.filter(Boolean);
  if (taken.length === 0) {
    await loadDemoPhotos();
    return;
  }
  for (let i = 0; i < 8; i++) {
    if (!state.photos[i]) {
      state.photos[i] = taken[i % taken.length];
    }
  }
}

async function startPrintingSequence() {
  await fillMissingWithExistingOrDemo();
  switchView('printing');

  // Render preview canvases for strip 1 and strip 2 inside dispenser
  const stripPreviewState = { ...state, layout: 'story-9-16', paperId: 'burgundy' };
  renderStripCanvasOnly(els.printStrip1, state.photos.slice(0, 4), stripPreviewState);
  renderStripCanvasOnly(els.printStrip2, state.photos.slice(4, 8), stripPreviewState);

  els.printedStripsTray.classList.remove('extruded');
  els.btnSkipPrint.classList.add('hidden');
  els.printingStatusPill.textContent = '兩條聖誕拍貼正在緩慢印出';

  // Trigger CSS slide-out + realistic printer sound
  requestAnimationFrame(() => {
    setTimeout(() => {
      boothAudio.playPrinterWhir(3000);
      els.printedStripsTray.classList.add('extruded');
    }, 120);
  });

  setTimeout(() => {
    if (state.view === 'printing') {
      els.printingStatusPill.textContent = '沖印完成，可以開始挑選底紙與裝飾';
      els.btnSkipPrint.classList.remove('hidden');
    }
  }, 3150);
}

function renderStripCanvasOnly(canvas, photos4, opts) {
  const isSquare = opts.photoRatio === '1:1';
  const stripRatio = isSquare ? 4.02 : 2.86;
  canvas.width = 320;
  canvas.height = Math.round(320 * stripRatio);
  const ctx = canvas.getContext('2d');
  const tmpState = {
    ...opts,
    photos: [...photos4, ...photos4],
    stripMode: 'strip1',
    layout: 'story-9-16',
  };
  const off = document.createElement('canvas');
  renderComposition(off, tmpState, null, 0.55);
  const maxStripH = off.height * 0.88;
  const sw = Math.min(off.width * 0.56, maxStripH / stripRatio);
  const sh = sw * stripRatio;
  const sx = (off.width - sw) / 2;
  const sy = (off.height - sh) / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(off, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
}

// ==================== STUDIO: FILTERS, PAPERS, STICKERS, DOODLES, REORDER ====================
function buildCaptureFilterPills() {
  els.captureFilterPills.innerHTML = '';
  FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.className = `filter-chip ${f.id === state.filterId ? 'active' : ''}`;
    btn.textContent = f.name;
    btn.dataset.filter = f.id;
    btn.addEventListener('click', () => {
      boothAudio.playPop(600);
      state.filterId = f.id;
      syncFilterButtons();
      applyLiveVideoStyle();
      renderCaptureFilmstrip();
    });
    els.captureFilterPills.appendChild(btn);
  });
}

function buildStudioControls() {
  // Templates
  els.studioTemplateGrid.innerHTML = '';
  TEMPLATES.forEach((tpl) => {
    const btn = document.createElement('button');
    btn.className = `studio-tpl-btn ${tpl.id === state.templateId ? 'active' : ''}`;
    btn.dataset.tpl = tpl.id;
    btn.innerHTML = `
      <div>
        <strong>${tpl.name}</strong>
        <small>${tpl.desc}</small>
      </div>
    `;
    btn.addEventListener('click', () => {
      boothAudio.playPop(620);
      setTemplate(tpl.id);
      showToast(`已切換為「${tpl.name}」`);
    });
    els.studioTemplateGrid.appendChild(btn);
  });

  // Sample Photo Picker in Studio
  els.studioSamplePicker.innerHTML = '';
  USER_SAMPLES.forEach((sample) => {
    const btn = document.createElement('button');
    btn.className = 'sample-thumb-btn';
    btn.title = `套用${sample.label}`;
    btn.innerHTML = `<img src="${sample.src}" alt="${sample.label}" />`;
    btn.addEventListener('click', async () => {
      boothAudio.playPop(620);
      const entry = await loadImageUrlAsEntry(sample.src);
      if (!entry) return;
      const targetIdx = state.swapSourceIdx !== null ? state.swapSourceIdx : 0;
      state.photos[targetIdx] = entry;
      state.swapSourceIdx = (targetIdx + 1) % 8;
      renderStudioSlotList();
      redrawStudio();
      showToast(`已將「${sample.label}」放入第 ${targetIdx + 1} 格！`);
    });
    els.studioSamplePicker.appendChild(btn);
  });

  const applyAllBtn = document.createElement('button');
  applyAllBtn.type = 'button';
  applyAllBtn.className = 'btn-mini';
  applyAllBtn.textContent = '全部套用範例照';
  applyAllBtn.addEventListener('click', async () => {
    boothAudio.playPop(680);
    await loadDemoPhotos();
    renderStudioSlotList();
    redrawStudio();
    showToast('已套用你的 4 張範例照到全部 8 格！');
  });
  els.studioSamplePicker.appendChild(applyAllBtn);

  // Papers
  els.paperGrid.innerHTML = '';
  PAPER_STYLES.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = `paper-swatch ${p.id === state.paperId ? 'active' : ''}`;
    btn.dataset.paper = p.id;
    btn.innerHTML = `
      <div class="paper-swatch-preview" style="background:${p.swatch}; background-size:${p.id === 'sweater' ? 'cover' : '16px 16px'}"></div>
      <span>${p.name}</span>
    `;
    btn.addEventListener('click', () => {
      boothAudio.playPop(540);
      state.paperId = p.id;
      els.paperGrid.querySelectorAll('.paper-swatch').forEach((n) => n.classList.toggle('active', n.dataset.paper === p.id));
      redrawStudio();
    });
    els.paperGrid.appendChild(btn);
  });

  // Frame colors
  els.frameColorRow.innerHTML = '';
  FRAME_COLORS.forEach((fc) => {
    const btn = document.createElement('button');
    btn.className = `frame-dot-btn ${fc.id === state.frameColor ? 'active' : ''}`;
    btn.dataset.frame = fc.id;
    btn.innerHTML = `<span class="frame-dot-circle" style="background:${fc.bg}"></span>${fc.name}`;
    btn.addEventListener('click', () => {
      boothAudio.playPop(580);
      state.frameColor = fc.id;
      els.frameColorRow.querySelectorAll('.frame-dot-btn').forEach((n) => n.classList.toggle('active', n.dataset.frame === fc.id));
      redrawStudio();
    });
    els.frameColorRow.appendChild(btn);
  });

  // Studio Filters
  els.studioFilterGrid.innerHTML = '';
  FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.className = `studio-filter-btn ${f.id === state.filterId ? 'active' : ''}`;
    btn.dataset.filter = f.id;
    btn.innerHTML = `<span>${f.name}</span><small>${f.badge}</small>`;
    btn.addEventListener('click', () => {
      boothAudio.playPop(620);
      state.filterId = f.id;
      syncFilterButtons();
      redrawStudio();
    });
    els.studioFilterGrid.appendChild(btn);
  });

  // Sticker Palette
  els.stickerPalette.innerHTML = '';
  STICKER_CATALOG.forEach((st) => {
    const btn = document.createElement('button');
    btn.className = 'sticker-pick-btn';
    btn.innerHTML = `<img src="${st.src}" alt="${st.label}" /><span>${st.label}</span>`;
    btn.addEventListener('click', () => {
      boothAudio.playPop(700);
      if (state.doodleMode) toggleDoodleMode(false);
      const uid = `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      state.stickers.push({
        uid,
        stickerId: st.id,
        x: 0.35 + Math.random() * 0.3,
        y: 0.25 + Math.random() * 0.45,
        size: 0.16,
        rotation: Math.round((Math.random() - 0.5) * 20),
      });
      state.selectedStickerUid = uid;
      renderStickerOverlay();
      redrawStudio();
      showToast(`已加入「${st.label}」，可直接拖曳調整位置`);
    });
    els.stickerPalette.appendChild(btn);
  });
}

function syncFilterButtons() {
  els.captureFilterPills.querySelectorAll('.filter-chip').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === state.filterId);
  });
  els.studioFilterGrid.querySelectorAll('.studio-filter-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === state.filterId);
  });
}

function redrawStudio() {
  // Draw composition WITHOUT stickers on canvas when showing DOM sticker handles, OR draw full composition:
  // Drawing without stickers on preview canvas while DOM overlay renders crisp interactive stickers avoids double-rendering!
  const previewState = {
    ...state,
    stickers: [], // rendered via interactive DOM overlay in studio
  };
  const frameIdx = state.livePlaying ? state.liveFrameIdx : null;
  renderComposition(els.studioCanvas, previewState, frameIdx, 0.72);
}

// ==================== INTERACTIVE STICKERS OVERLAY ====================
function renderStickerOverlay() {
  els.stickerOverlay.innerHTML = '';
  els.stickerOverlay.style.pointerEvents = state.doodleMode ? 'none' : 'auto';

  state.stickers.forEach((st) => {
    const cat = STICKER_CATALOG.find((c) => c.id === st.stickerId);
    if (!cat) return;

    const el = document.createElement('div');
    el.className = `placed-sticker ${st.uid === state.selectedStickerUid ? 'selected' : ''}`;
    el.style.left = `${st.x * 100}%`;
    el.style.top = `${st.y * 100}%`;
    el.style.width = `${st.size * 100}%`;
    el.style.aspectRatio = '1 / 1';
    el.style.transform = `translate(-50%, -50%) rotate(${st.rotation}deg)`;

    el.innerHTML = `
      <img src="${cat.src}" alt="${cat.label}" draggable="false" />
      <button class="sticker-del-btn" title="刪除">×</button>
      <button class="sticker-handle-btn" title="縮放與旋轉">⤢</button>
    `;

    // Delete
    el.querySelector('.sticker-del-btn').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      state.stickers = state.stickers.filter((item) => item.uid !== st.uid);
      if (state.selectedStickerUid === st.uid) state.selectedStickerUid = null;
      boothAudio.playPop(380);
      renderStickerOverlay();
    });

    // Resize & Rotate handle
    const handle = el.querySelector('.sticker-handle-btn');
    handle.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const rect = els.canvasContainer.getBoundingClientRect();
      const cx = rect.left + st.x * rect.width;
      const cy = rect.top + st.y * rect.height;

      const onMove = (ev) => {
        const dx = ev.clientX - cx;
        const dy = ev.clientY - cy;
        const dist = Math.hypot(dx, dy);
        st.size = Math.min(0.42, Math.max(0.07, (dist * 1.45) / rect.width));
        st.rotation = Math.round((Math.atan2(dy, dx) * 180) / Math.PI - 45);
        el.style.width = `${st.size * 100}%`;
        el.style.transform = `translate(-50%, -50%) rotate(${st.rotation}deg)`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    // Drag to move
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.stopPropagation();
      e.preventDefault();
      state.selectedStickerUid = st.uid;
      renderStickerOverlay();

      const rect = els.canvasContainer.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = st.x;
      const origY = st.y;

      const onMove = (ev) => {
        st.x = Math.min(0.96, Math.max(0.04, origX + (ev.clientX - startX) / rect.width));
        st.y = Math.min(0.96, Math.max(0.04, origY + (ev.clientY - startY) / rect.height));
        const activeNode = els.stickerOverlay.querySelector('.placed-sticker.selected');
        if (activeNode) {
          activeNode.style.left = `${st.x * 100}%`;
          activeNode.style.top = `${st.y * 100}%`;
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    els.stickerOverlay.appendChild(el);
  });
}

// ==================== FREEHAND DOODLE ====================
function toggleDoodleMode(forceVal) {
  state.doodleMode = typeof forceVal === 'boolean' ? forceVal : !state.doodleMode;
  els.btnDoodleMode.classList.toggle('active', state.doodleMode);
  els.btnDoodleMode.textContent = state.doodleMode ? '手繪塗鴉：開' : '手繪塗鴉：關';
  els.doodleBar.classList.toggle('hidden', !state.doodleMode);
  els.canvasContainer.classList.toggle('doodle-active', state.doodleMode);
  if (state.doodleMode) {
    state.selectedStickerUid = null;
    showToast('直接在拍貼畫面上滑動即可塗鴉 ✏️');
  }
  renderStickerOverlay();
}

let activeStroke = null;

function initDoodlePointerEvents() {
  els.canvasContainer.addEventListener('pointerdown', (e) => {
    if (!state.doodleMode) {
      if (e.target === els.studioCanvas || e.target === els.stickerOverlay) {
        state.selectedStickerUid = null;
        renderStickerOverlay();
      }
      return;
    }
    e.preventDefault();
    const rect = els.studioCanvas.getBoundingClientRect();
    const pt = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
    activeStroke = {
      color: state.doodleColor,
      size: state.doodleSize / 1080,
      points: [pt],
    };
    state.strokes.push(activeStroke);
    els.canvasContainer.setPointerCapture(e.pointerId);
  });

  els.canvasContainer.addEventListener('pointermove', (e) => {
    if (!activeStroke) return;
    const rect = els.studioCanvas.getBoundingClientRect();
    activeStroke.points.push({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
    redrawStudio();
  });

  const endStroke = () => {
    if (!activeStroke) return;
    activeStroke = null;
    redrawStudio();
  };

  els.canvasContainer.addEventListener('pointerup', endStroke);
  els.canvasContainer.addEventListener('pointercancel', endStroke);
}

// ==================== STUDIO SLOT REORDER & SINGLE RETAKE ====================
function renderStudioSlotList() {
  els.studioSlotList.innerHTML = '';
  let dragFromIdx = null;

  state.photos.forEach((photo, idx) => {
    const item = document.createElement('div');
    item.className = `studio-slot-item ${state.swapSourceIdx === idx ? 'swap-selected' : ''}`;
    item.draggable = true;
    item.title = `第 ${idx + 1} 張（拖曳或點選兩張互換順序）`;

    if (photo) {
      const img = document.createElement('img');
      img.src = photo.dataUrl;
      img.draggable = false;
      item.appendChild(img);
    }

    const num = document.createElement('span');
    num.className = 'slot-num-tag';
    num.textContent = String(idx + 1);
    item.appendChild(num);

    const retakeBtn = document.createElement('button');
    retakeBtn.type = 'button';
    retakeBtn.className = 'slot-retake-btn';
    retakeBtn.innerHTML = '<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
    retakeBtn.title = `單獨重拍第 ${idx + 1} 張`;
    retakeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      boothAudio.playPop(560);
      state.activeSlot = idx;
      state.retakeReturnToStudio = true;
      els.retakeSlotNum.textContent = String(idx + 1);
      els.retakeBanner.classList.remove('hidden');
      switchView('capture');
      showToast(`準備單獨重拍第 ${idx + 1} 張，拍完自動返回編輯器`);
    });
    item.appendChild(retakeBtn);

    // Click selects slot for crop/Usagi fine-tuning (or swaps if clicking another slot while swap active)
    item.addEventListener('click', () => {
      state.selectedTunerSlot = idx;
      syncSlotTunerUI();
      if (state.swapSourceIdx === null) {
        state.swapSourceIdx = idx;
        boothAudio.playPop(500);
        renderStudioSlotList();
      } else if (state.swapSourceIdx === idx) {
        state.swapSourceIdx = null;
        renderStudioSlotList();
      } else {
        swapPhotos(state.swapSourceIdx, idx);
        state.swapSourceIdx = null;
        boothAudio.playPop(680);
        renderStudioSlotList();
        syncSlotTunerUI();
        redrawStudio();
        showToast('已交換照片順序！');
      }
    });

    // HTML5 Drag & Drop (smooth on desktop)
    item.addEventListener('dragstart', () => {
      dragFromIdx = idx;
      state.swapSourceIdx = null;
    });

    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      item.classList.add('drag-over');
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('drag-over');
    });

    item.addEventListener('drop', (e) => {
      e.preventDefault();
      item.classList.remove('drag-over');
      if (dragFromIdx !== null && dragFromIdx !== idx) {
        swapPhotos(dragFromIdx, idx);
        boothAudio.playPop(680);
        renderStudioSlotList();
        redrawStudio();
        showToast(`已互換第 ${dragFromIdx + 1} 張與第 ${idx + 1} 張`);
      }
      dragFromIdx = null;
    });

    els.studioSlotList.appendChild(item);
  });
}

function swapPhotos(a, b) {
  const tmp = state.photos[a];
  state.photos[a] = state.photos[b];
  state.photos[b] = tmp;

  const tmpCrop = state.slotCrops[a];
  state.slotCrops[a] = state.slotCrops[b];
  state.slotCrops[b] = tmpCrop;
}

function syncSlotTunerUI() {
  const idx = state.selectedTunerSlot;
  const crop = state.slotCrops[idx] || { zoom: 1, offsetX: 0, offsetY: 0 };
  els.tunerSlotTitle.textContent = `正在微調：第 ${idx + 1} 格`;
  els.cropOffsetY.value = String(Math.round(crop.offsetY * 100));
  els.cropOffsetX.value = String(Math.round(crop.offsetX * 100));
  els.cropZoom.value = String(Math.round(crop.zoom * 100));

  const isCollab = state.templateId === 'usagi-collab';
  els.collabTunerRow.classList.toggle('hidden', !isCollab);
  if (isCollab) {
    const ov = state.collabOverrides[idx];
    els.collabCharSelect.value = ov ? ov.charMode : 'default';
    const resolved = resolveCollabItems(idx, state.collabOverrides);
    const currentSize = ov?.size || resolved[0]?.size || 0.42;
    els.collabCharSize.value = String(Math.round(currentSize * 100));
  }
}

// ==================== LIVE MOTION PLAYBACK & EXPORTS ====================
function toggleLivePlayback() {
  if (state.livePlaying) {
    stopLivePlayback();
  } else {
    state.livePlaying = true;
    state.liveFrameIdx = 0;
    els.btnToggleLivePlay.classList.add('active');
    els.btnToggleLivePlay.textContent = '暫停動態預覽';
    state.liveTimer = setInterval(() => {
      state.liveFrameIdx = (state.liveFrameIdx + 1) % 12;
      redrawStudio();
    }, 135);
  }
}

function stopLivePlayback() {
  if (state.liveTimer) {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
  }
  state.livePlaying = false;
  els.btnToggleLivePlay.classList.remove('active');
  els.btnToggleLivePlay.textContent = '預覽動態四格';
  if (state.view === 'studio') redrawStudio();
}

let lastExportObjectUrl = null;
let lastExportFile = null;

function isMobileOrIOS() {
  return /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function openExportModal(blob, filename, title) {
  if (lastExportObjectUrl) {
    URL.revokeObjectURL(lastExportObjectUrl);
  }
  const url = URL.createObjectURL(blob);
  lastExportObjectUrl = url;
  lastExportFile = new File([blob], filename, { type: blob.type });

  els.exportModalTitle.textContent = title;
  els.exportPreviewImg.src = url;
  els.btnDirectDownload.href = url;
  els.btnDirectDownload.download = filename;

  const canShareFiles =
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    navigator.canShare({ files: [lastExportFile] });

  els.btnNativeShare.classList.toggle('hidden', !canShareFiles);
  els.exportModal.classList.remove('hidden');

  // On desktop browsers, also trigger automatic file download directly via Blob URL
  if (!isMobileOrIOS()) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

async function exportStaticPng() {
  boothAudio.playPop(640);
  els.btnExportPng.disabled = true;
  els.exportStatus.classList.remove('hidden');
  els.exportStatus.textContent = '正在合成高解析度 PNG...';

  await sleep(40);
  const outCanvas = document.createElement('canvas');
  renderComposition(outCanvas, state, null, 1.0);

  const blob = await new Promise((resolve) => outCanvas.toBlob(resolve, 'image/png'));
  const filename = `christmas-photobooth-${Date.now()}.png`;

  if (blob) {
    openExportModal(blob, filename, '高畫質照片已準備完成 (PNG)');
  }

  els.btnExportPng.disabled = false;
  els.exportStatus.textContent = '高畫質聖誕拍貼已準備完成 (PNG)';
  showToast(isMobileOrIOS() ? '可長按圖片儲存到相簿，或點下方分享按鈕' : '下載完成，可以分享到限時動態');
}

async function exportAnimatedGif() {
  boothAudio.playPop(700);
  els.btnExportGif.disabled = true;
  els.btnExportPng.disabled = true;
  els.exportStatus.classList.remove('hidden');
  els.exportStatus.textContent = '正在編碼動態四格 GIF（0%）...';

  await sleep(30);
  const scale = 0.42; // Crisp ~454px wide GIF that encodes fast and shares cleanly on IG/LINE
  const outCanvas = document.createElement('canvas');
  renderComposition(outCanvas, state, 0, scale);

  const encoder = new SimpleGifEncoder(outCanvas.width, outCanvas.height, 135);
  const totalFrames = 10;

  for (let i = 0; i < totalFrames; i++) {
    renderComposition(outCanvas, state, i, scale);
    encoder.addFrame(outCanvas.getContext('2d'));
    els.exportStatus.textContent = `正在編碼動態四格 GIF（${Math.round(((i + 1) / totalFrames) * 100)}%）...`;
    await sleep(16); // Yield to UI thread
  }

  const blob = encoder.finish();
  const filename = `christmas-live-photobooth-${Date.now()}.gif`;
  openExportModal(blob, filename, '動態四格已準備完成 (GIF)');

  els.btnExportGif.disabled = false;
  els.btnExportPng.disabled = false;
  els.exportStatus.textContent = '動態四格 GIF 匯出成功';
  showToast(isMobileOrIOS() ? '可長按動態圖片儲存，或點下方分享按鈕' : '動態四格 GIF 已下載');
}

// ==================== UPLOAD & DEMO PHOTOS ====================
async function handleUploadedFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (files.length === 0) return;

  showToast(`正在載入 ${files.length} 張照片...`);
  const loadedEntries = [];
  for (const file of files.slice(0, 8)) {
    const img = await loadImageFromFile(file);
    if (img) loadedEntries.push(imageToPhotoEntry(img));
  }

  if (state.view === 'entrance') {
    state.photos = new Array(8).fill(null);
    for (let i = 0; i < 8; i++) {
      state.photos[i] = loadedEntries[i % loadedEntries.length];
    }
    startPrintingSequence();
  } else {
    // Fill starting from activeSlot
    loadedEntries.forEach((entry, offset) => {
      const target = (state.activeSlot + offset) % 8;
      state.photos[target] = entry;
    });
    renderCaptureFilmstrip();
    updatePoseUI();
    if (state.retakeReturnToStudio) {
      state.retakeReturnToStudio = false;
      switchView('studio');
    } else if (state.photos.every(Boolean)) {
      showToast('8 張照片已就緒！點「完成並沖印」即可編輯');
    }
  }
  els.uploadInput.value = '';
}

function loadImageFromFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function loadImageUrlAsEntry(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(imageToPhotoEntry(img));
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadDemoPhotos() {
  const sampleEntries = await Promise.all(USER_SAMPLES.map((s) => loadImageUrlAsEntry(s.src)));
  const valid = sampleEntries.filter(Boolean);
  if (valid.length > 0) {
    state.photos = Array.from({ length: 8 }, (_, i) => valid[i % valid.length]);
    return;
  }
  const fallback = await Promise.all(POSES.map((p) => loadImageUrlAsEntry(p.image)));
  state.photos = fallback;
}

// ==================== EVENT BINDINGS ====================
function bindEvents() {
  // Brand home
  els.btnBrandHome.addEventListener('click', () => {
    state.autoShootActive = false;
    switchView('entrance');
  });

  // Audio pills
  els.btnToggleBgm.addEventListener('click', () => {
    const on = boothAudio.toggleBGM();
    els.btnToggleBgm.classList.toggle('active', on);
    els.bgmLabel.textContent = on ? '聖誕鋼琴：開' : '聖誕鋼琴：關';
  });

  // Envelope View Events
  els.btnOpenEnvelope.addEventListener('click', () => {
    boothAudio.playEnvelopeOpen();
    els.envelopeWrapper.classList.add('opened');
  });

  els.btnEnterFromLetter.addEventListener('click', () => {
    boothAudio.playPop(640);
    switchView('entrance');
  });

  els.btnSkipEnvelope.addEventListener('click', () => {
    boothAudio.playPop(540);
    switchView('entrance');
  });

  // Export Modal Events
  els.btnCloseExportModal.addEventListener('click', () => {
    els.exportModal.classList.add('hidden');
  });

  els.exportModal.addEventListener('click', (e) => {
    if (e.target === els.exportModal) els.exportModal.classList.add('hidden');
  });

  els.btnNativeShare.addEventListener('click', async () => {
    if (!lastExportFile || !navigator.share) return;
    try {
      await navigator.share({
        files: [lastExportFile],
        title: 'Christmas Photobooth',
      });
    } catch {
      // User cancelled share sheet
    }
  });

  // Gift Link Builder Modal
  els.btnOpenGiftModal.addEventListener('click', () => {
    boothAudio.playPop(600);
    els.giftModal.classList.remove('hidden');
  });

  els.btnCloseGiftModal.addEventListener('click', () => {
    els.giftModal.classList.add('hidden');
  });

  els.giftModal.addEventListener('click', (e) => {
    if (e.target === els.giftModal) els.giftModal.classList.add('hidden');
  });

  const buildGiftUrl = () => {
    const url = new URL(window.location.href.split('?')[0]);
    const to = els.giftToInput.value.trim();
    const msg = els.giftMsgInput.value.trim();
    const from = els.giftFromInput.value.trim();
    if (to) url.searchParams.set('to', to);
    if (msg) url.searchParams.set('msg', msg);
    if (from) url.searchParams.set('from', from);
    return url.toString();
  };

  els.btnPreviewGift.addEventListener('click', () => {
    const to = els.giftToInput.value.trim();
    const msg = els.giftMsgInput.value.trim();
    const from = els.giftFromInput.value.trim();
    if (to) els.letterToDisplay.textContent = `給 ${to}：`;
    if (msg) els.letterBodyDisplay.textContent = msg;
    if (from) els.letterFromDisplay.textContent = `— ${from}`;
    els.giftModal.classList.add('hidden');
    els.envelopeWrapper.classList.remove('opened');
    switchView('envelope');
  });

  els.btnCopyGiftLink.addEventListener('click', async () => {
    const link = buildGiftUrl();
    try {
      await navigator.clipboard.writeText(link);
      boothAudio.playPop(720);
      showToast('已複製專屬聖誕送禮連結！快傳給對方吧 💌');
    } catch {
      prompt('複製下方專屬連結：', link);
    }
  });

  // Per-slot Crop & Usagi Tuner Events
  const updateCurrentCrop = () => {
    const idx = state.selectedTunerSlot;
    state.slotCrops[idx] = {
      offsetY: Number(els.cropOffsetY.value) / 100,
      offsetX: Number(els.cropOffsetX.value) / 100,
      zoom: Number(els.cropZoom.value) / 100,
    };
    redrawStudio();
  };

  els.cropOffsetY.addEventListener('input', updateCurrentCrop);
  els.cropOffsetX.addEventListener('input', updateCurrentCrop);
  els.cropZoom.addEventListener('input', updateCurrentCrop);

  els.btnResetSlotCrop.addEventListener('click', () => {
    const idx = state.selectedTunerSlot;
    state.slotCrops[idx] = { zoom: 1, offsetX: 0, offsetY: 0 };
    state.collabOverrides[idx] = null;
    syncSlotTunerUI();
    redrawStudio();
    showToast(`已重設第 ${idx + 1} 格構圖與角色`);
  });

  const ensureCollabOverride = (idx) => {
    if (!state.collabOverrides[idx]) {
      const base = resolveCollabItems(idx, null)[0];
      state.collabOverrides[idx] = {
        charMode: base ? base.charId : 'usagi-xmas',
        side: base && base.x < 0.5 ? 'left' : 'right',
        size: base ? base.size : 0.42,
      };
    }
    return state.collabOverrides[idx];
  };

  els.collabCharSelect.addEventListener('change', (e) => {
    const idx = state.selectedTunerSlot;
    const val = e.target.value;
    if (val === 'default') {
      state.collabOverrides[idx] = null;
    } else {
      const ov = ensureCollabOverride(idx);
      ov.charMode = val;
    }
    boothAudio.playPop(620);
    redrawStudio();
  });

  els.btnCollabFlipSide.addEventListener('click', () => {
    const idx = state.selectedTunerSlot;
    const ov = ensureCollabOverride(idx);
    ov.side = ov.side === 'left' ? 'right' : 'left';
    boothAudio.playPop(580);
    redrawStudio();
  });

  els.collabCharSize.addEventListener('input', (e) => {
    const idx = state.selectedTunerSlot;
    const ov = ensureCollabOverride(idx);
    ov.size = Number(e.target.value) / 100;
    redrawStudio();
  });

  els.btnToggleSfx.addEventListener('click', () => {
    const next = !boothAudio.sfxEnabled;
    boothAudio.setSfxEnabled(next);
    els.btnToggleSfx.classList.toggle('active', next);
    els.sfxLabel.textContent = next ? '音效：開' : '音效：關';
    if (next) boothAudio.playPop(620);
  });

  // Entrance Curtain
  const openCurtainAndEnter = () => {
    if (els.curtainTrigger.classList.contains('opening')) return;
    boothAudio.playCurtainSwish();
    els.curtainTrigger.classList.add('opening');
    setTimeout(() => {
      switchView('capture');
      els.curtainTrigger.classList.remove('opening');
    }, 1050);
  };
  els.curtainTrigger.addEventListener('click', openCurtainAndEnter);
  els.curtainTrigger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') openCurtainAndEnter();
  });

  els.btnUploadDirect.addEventListener('click', () => {
    boothAudio.playPop();
    els.uploadInput.click();
  });

  els.btnDemoMode.addEventListener('click', async () => {
    boothAudio.playPop(640);
    showToast('載入聖誕範例四格中...');
    await loadDemoPhotos();
    startPrintingSequence();
  });

  els.uploadInput.addEventListener('change', (e) => handleUploadedFiles(e.target.files));

  // Entrance & Studio & Capture Photo Ratio Selectors (3:2 vs 1:1)
  els.entranceRatioSelector?.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      boothAudio.playPop(580);
      setPhotoRatio(btn.dataset.ratio);
    });
  });

  els.studioRatioSelector?.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      boothAudio.playPop(580);
      setPhotoRatio(btn.dataset.ratio);
    });
  });

  els.btnCaptureRatio?.addEventListener('click', () => {
    boothAudio.playPop(580);
    const next = state.photoRatio === '3:2' ? '1:1' : '3:2';
    setPhotoRatio(next);
    showToast(`已切換為 ${next} 比例`);
  });

  // Capture Controls
  els.btnCaptureTemplate.addEventListener('click', () => {
    const idx = TEMPLATES.findIndex((t) => t.id === state.templateId);
    const next = TEMPLATES[(idx + 1) % TEMPLATES.length];
    boothAudio.playPop(600);
    setTemplate(next.id);
    showToast(`切換拍貼模板：${next.name}`);
  });

  els.btnRetryCamera.addEventListener('click', () => startCamera());
  els.btnFallbackUpload.addEventListener('click', () => els.uploadInput.click());
  els.btnFallbackDemo.addEventListener('click', async () => {
    await loadDemoPhotos();
    startPrintingSequence();
  });

  els.btnBeautyToggle.addEventListener('click', () => {
    state.beautyGlow = !state.beautyGlow;
    els.btnBeautyToggle.classList.toggle('active', state.beautyGlow);
    els.studioBeautyToggle.checked = state.beautyGlow;
    applyLiveVideoStyle();
  });

  els.btnMirrorToggle.addEventListener('click', () => {
    state.mirrored = !state.mirrored;
    els.btnMirrorToggle.classList.toggle('active', state.mirrored);
    applyLiveVideoStyle();
  });

  els.btnTimerToggle.addEventListener('click', () => {
    state.countdownSeconds = state.countdownSeconds === 3 ? 5 : 3;
    els.btnTimerToggle.textContent = `倒數 ${state.countdownSeconds} 秒`;
    boothAudio.playPop(540);
  });

  els.btnSwitchCam.addEventListener('click', async () => {
    state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
    state.mirrored = state.facingMode === 'user';
    els.btnMirrorToggle.classList.toggle('active', state.mirrored);
    stopCamera();
    await startCamera();
  });

  els.btnLeaveBooth.addEventListener('click', () => {
    state.autoShootActive = false;
    state.retakeReturnToStudio = false;
    els.retakeBanner.classList.add('hidden');
    switchView('entrance');
  });

  els.btnToggleGuide.addEventListener('click', () => {
    state.guideHidden = !state.guideHidden;
    els.captureStage.classList.toggle('guide-hidden', state.guideHidden);
    els.mobilePosePip.classList.toggle('hidden', state.guideHidden);
    els.btnToggleGuide.textContent = state.guideHidden ? '顯示姿勢範例' : '隱藏姿勢範例';
  });

  els.btnUploadSlot.addEventListener('click', () => els.uploadInput.click());

  els.btnAutoShoot.addEventListener('click', () => {
    if (state.autoShootActive) {
      state.autoShootActive = false;
      els.btnAutoShoot.textContent = '開始自動連拍';
    } else {
      runAutoShootSequence();
    }
  });

  els.btnSingleShoot.addEventListener('click', () => {
    if (!state.isShooting) {
      runCountdownAndSnap(state.activeSlot);
    }
  });

  els.btnGoPrint.addEventListener('click', () => {
    state.autoShootActive = false;
    startPrintingSequence();
  });

  // Printing
  els.btnSkipPrint.addEventListener('click', () => {
    boothAudio.playPop(640);
    switchView('studio');
  });

  // Studio Navigation & Tabs
  els.btnBackCapture.addEventListener('click', () => {
    state.retakeReturnToStudio = false;
    els.retakeBanner.classList.add('hidden');
    switchView('capture');
  });

  els.btnToggleLivePlay.addEventListener('click', () => {
    boothAudio.playPop(600);
    toggleLivePlayback();
  });

  els.btnDoodleMode.addEventListener('click', () => toggleDoodleMode());
  els.btnOpenDoodle.addEventListener('click', () => toggleDoodleMode());

  document.querySelectorAll('.panel-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.panel-tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.tab-content').forEach((c) => c.classList.toggle('active', c.id === `tab-${target}`));
    });
  });

  // Studio Controls
  els.studioBeautyToggle.addEventListener('change', (e) => {
    state.beautyGlow = e.target.checked;
    els.btnBeautyToggle.classList.toggle('active', state.beautyGlow);
    redrawStudio();
  });

  els.doodleColors.querySelectorAll('.color-dot').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.doodleColor = btn.dataset.color;
      els.doodleColors.querySelectorAll('.color-dot').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  els.doodleSize.addEventListener('input', (e) => {
    state.doodleSize = Number(e.target.value);
  });

  els.btnDoodleUndo.addEventListener('click', () => {
    state.strokes.pop();
    redrawStudio();
  });

  els.btnDoodleClear.addEventListener('click', () => {
    state.strokes = [];
    redrawStudio();
  });

  els.btnClearStickers.addEventListener('click', () => {
    state.stickers = [];
    state.selectedStickerUid = null;
    renderStickerOverlay();
    showToast('已清除全部貼紙');
  });

  els.layoutSelector.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.layout = btn.dataset.layout;
      els.layoutSelector.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      redrawStudio();
    });
  });

  els.stripModeSelector.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.stripMode = btn.dataset.mode;
      els.stripModeSelector.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      redrawStudio();
    });
  });

  els.fontStyleSelector.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontStyle = btn.dataset.font;
      els.fontStyleSelector.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      redrawStudio();
    });
  });

  els.customNoteInput.addEventListener('input', (e) => {
    state.note = e.target.value;
    redrawStudio();
  });

  els.customDateInput.addEventListener('input', (e) => {
    state.dateText = e.target.value;
    redrawStudio();
  });

  els.showDateToggle.addEventListener('change', (e) => {
    state.showDate = e.target.checked;
    redrawStudio();
  });

  els.btnExportPng.addEventListener('click', exportStaticPng);
  els.btnExportGif.addEventListener('click', exportAnimatedGif);

  initDoodlePointerEvents();
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

init();
