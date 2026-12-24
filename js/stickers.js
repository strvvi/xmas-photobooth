// Hand-drawn vector Christmas stickers + Transparent Chiikawa character cutouts
function svgToDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const STICKER_CATALOG = [
  {
    id: 'usagi-xmas',
    label: '聖誕烏薩奇',
    src: './assets/characters/usagi-xmas.png',
  },
  {
    id: 'usagi-flower',
    label: '花環烏薩奇',
    src: './assets/characters/usagi-flower.png',
  },
  {
    id: 'momonga',
    label: '小桃飛鼠',
    src: './assets/characters/momonga.png',
  },
  {
    id: 'santa-hat',
    label: '聖誕帽',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <g transform="rotate(-12 60 60)">
          <path d="M22 76 C28 32, 62 16, 94 42 C84 48, 86 62, 92 74 Z" fill="#C92A2A" stroke="#7A1313" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M36 52 C46 36, 62 30, 74 36" fill="none" stroke="#E85959" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
          <rect x="16" y="70" width="80" height="20" rx="10" fill="#FFF8F0" stroke="#D8C7B8" stroke-width="3"/>
          <circle cx="98" cy="46" r="12" fill="#FFF8F0" stroke="#D8C7B8" stroke-width="3"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'snowflake',
    label: '雪花',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <g stroke="#7EC4E8" stroke-width="6.5" stroke-linecap="round" fill="none">
          <line x1="60" y1="14" x2="60" y2="106"/>
          <line x1="14" y1="60" x2="106" y2="60"/>
          <line x1="27" y1="27" x2="93" y2="93"/>
          <line x1="93" y1="27" x2="27" y2="93"/>
          <path d="M50 24 L60 34 L70 24 M50 96 L60 86 L70 96"/>
          <path d="M24 50 L34 60 L24 70 M96 50 L86 60 L96 70"/>
        </g>
        <g stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none">
          <line x1="60" y1="14" x2="60" y2="106"/>
          <line x1="14" y1="60" x2="106" y2="60"/>
          <line x1="27" y1="27" x2="93" y2="93"/>
          <line x1="93" y1="27" x2="27" y2="93"/>
          <circle cx="60" cy="60" r="9" fill="#E6F6FF" stroke="#7EC4E8" stroke-width="3"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'ribbon',
    label: '紅絲帶',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <path d="M54 62 L32 104 L46 96 L56 108 L60 66" fill="#B81D24" stroke="#6E0F14" stroke-width="3" stroke-linejoin="round"/>
        <path d="M66 62 L88 104 L74 96 L64 108 L60 66" fill="#D62828" stroke="#6E0F14" stroke-width="3" stroke-linejoin="round"/>
        <path d="M58 56 C30 22, 10 42, 24 64 C34 78, 52 68, 58 60 Z" fill="#D62828" stroke="#6E0F14" stroke-width="3"/>
        <path d="M62 56 C90 22, 110 42, 96 64 C86 78, 68 68, 62 60 Z" fill="#E63946" stroke="#6E0F14" stroke-width="3"/>
        <circle cx="60" cy="58" r="10" fill="#A4161A" stroke="#6E0F14" stroke-width="3"/>
      </svg>
    `),
  },
  {
    id: 'holly',
    label: '冬青葉',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <path d="M58 64 C36 42, 14 48, 12 68 C24 70, 26 84, 40 84 C48 84, 54 74, 58 64 Z" fill="#2D6A4F" stroke="#1B4332" stroke-width="3"/>
        <path d="M62 64 C84 42, 106 48, 108 68 C96 70, 94 84, 80 84 C72 84, 66 74, 62 64 Z" fill="#40916C" stroke="#1B4332" stroke-width="3"/>
        <circle cx="60" cy="58" r="9" fill="#D62828" stroke="#7A1313" stroke-width="2.5"/>
        <circle cx="51" cy="69" r="8" fill="#E63946" stroke="#7A1313" stroke-width="2.5"/>
        <circle cx="69" cy="69" r="8" fill="#C92A2A" stroke="#7A1313" stroke-width="2.5"/>
        <circle cx="58" cy="55" r="2.2" fill="#FFF"/>
      </svg>
    `),
  },
  {
    id: 'gingerbread',
    label: '薑餅人',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <g fill="#C68642" stroke="#7F4F24" stroke-width="3.5" stroke-linejoin="round">
          <circle cx="60" cy="34" r="18"/>
          <path d="M44 50 L22 58 C16 60, 18 72, 26 70 L44 64 L40 98 C39 106, 51 108, 54 98 L60 82 L66 98 C69 108, 81 106, 80 98 L76 64 L94 70 C102 72, 104 60, 98 58 L76 50 Z"/>
        </g>
        <circle cx="53" cy="31" r="2.6" fill="#2B1B12"/>
        <circle cx="67" cy="31" r="2.6" fill="#2B1B12"/>
        <path d="M53 40 Q60 46 67 40" fill="none" stroke="#FFF8F0" stroke-width="3" stroke-linecap="round"/>
        <circle cx="60" cy="62" r="3.5" fill="#E63946"/>
        <circle cx="60" cy="73" r="3.5" fill="#2D6A4F"/>
      </svg>
    `),
  },
  {
    id: 'sparkles',
    label: '金星閃爍',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <path d="M56 14 Q58 50 96 54 Q58 58 56 94 Q54 58 16 54 Q54 50 56 14 Z" fill="#F9C74F" stroke="#B57C12" stroke-width="2.5"/>
        <path d="M92 72 Q93 84 106 86 Q93 88 92 100 Q91 88 78 86 Q91 84 92 72 Z" fill="#FFF3B0" stroke="#B57C12" stroke-width="2"/>
        <circle cx="28" cy="28" r="5" fill="#FFF3B0"/>
      </svg>
    `),
  },
  {
    id: 'heart-doodle',
    label: '手繪愛心',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <path d="M60 96 C26 72, 18 46, 32 32 C44 20, 56 30, 60 40 C64 30, 76 20, 88 32 C102 46, 94 72, 60 96 Z" fill="#E63946" stroke="#FFF8F0" stroke-width="4" stroke-linejoin="round"/>
        <path d="M36 42 C34 36, 40 32, 46 34" fill="none" stroke="#FFF8F0" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>
      </svg>
    `),
  },
  {
    id: 'candy-cane',
    label: '拐杖糖',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <g transform="rotate(14 60 60)">
          <path d="M72 104 L72 40 C72 22, 44 22, 44 40 L44 50" fill="none" stroke="#FFFDF9" stroke-width="18" stroke-linecap="round"/>
          <path d="M72 104 L72 40 C72 22, 44 22, 44 40 L44 50" fill="none" stroke="#D62828" stroke-width="16" stroke-dasharray="10 12" stroke-linecap="butt"/>
          <path d="M72 104 L72 40 C72 22, 44 22, 44 40 L44 50" fill="none" stroke="#8E1A1A" stroke-width="2" opacity="0.35"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'xmas-stamp',
    label: '聖誕郵戳',
    src: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
        <g transform="rotate(-14 70 70)">
          <circle cx="70" cy="70" r="54" fill="rgba(255,248,240,0.88)" stroke="#9B1B22" stroke-width="4" stroke-dasharray="6 4"/>
          <circle cx="70" cy="70" r="44" fill="none" stroke="#9B1B22" stroke-width="2"/>
          <text x="70" y="64" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="16" fill="#9B1B22">DEC 25</text>
          <text x="70" y="84" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13" fill="#2D6A4F">North Pole</text>
        </g>
      </svg>
    `),
  },
];

const imageCache = new Map();

export function preloadStickers() {
  return Promise.all(
    STICKER_CATALOG.map(
      (s) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            imageCache.set(s.id, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = s.src;
        })
    )
  );
}

export function getStickerImage(id) {
  return imageCache.get(id) || null;
}
