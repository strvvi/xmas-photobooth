export const POSES = [
  {
    id: 1,
    strip: 1,
    title: 'gave you my heart',
    lyric: '"Last Christmas, I gave you my heart..."',
    tip: '雙手在胸前比出愛心，給鏡頭一個溫暖微笑',
    image: './assets/poses/pose-1.jpg',
  },
  {
    id: 2,
    strip: 1,
    title: 'twice shy',
    lyric: '"Once bitten and twice shy..."',
    tip: '雙手輕觸臉頰兩側，害羞甜笑看鏡頭',
    image: './assets/poses/pose-2.jpg',
  },
  {
    id: 3,
    strip: 1,
    title: 'push me away',
    lyric: '"I keep my distance..."',
    tip: '張開手掌朝向鏡頭輕輕推開，微微歪頭調皮微笑',
    image: './assets/poses/pose-3.jpg',
  },
  {
    id: 4,
    strip: 1,
    title: 'peek through',
    lyric: '"...but you still catch my eye"',
    tip: '手指比圈放在單眼前，俏皮偷看鏡頭',
    image: './assets/poses/pose-4.jpg',
  },
  {
    id: 5,
    strip: 2,
    title: 'recognize me?',
    lyric: '"Tell me baby, do you recognize me?"',
    tip: '雙手托下巴微微往前傾，好奇又可愛地看著鏡頭',
    image: './assets/poses/pose-5.jpg',
  },
  {
    id: 6,
    strip: 2,
    title: 'a crowded room',
    lyric: '"A crowded room, friends with tired eyes..."',
    tip: '在臉頰旁比出耶（V手勢），對鏡頭俏皮眨眼',
    image: './assets/poses/pose-6.jpg',
  },
  {
    id: 7,
    strip: 2,
    title: 'winter daydream',
    lyric: '"Wrapped it up and sent it..."',
    tip: '單手托腮微傾頭部，露出夢幻溫柔的微笑',
    image: './assets/poses/pose-7.jpg',
  },
  {
    id: 8,
    strip: 2,
    title: 'someone special',
    lyric: '"I\'ll give it to someone special"',
    tip: '對鏡頭送出飛吻，展現最開心的聖誕笑容！',
    image: './assets/poses/pose-8.jpg',
  },
];

// User-provided portrait sample gallery
export const USER_SAMPLES = [
  { id: 'sample-1', label: '範例照 1', src: './assets/samples/sample-1.jpg' },
  { id: 'sample-2', label: '範例照 2', src: './assets/samples/sample-2.jpg' },
  { id: 'sample-3', label: '範例照 3', src: './assets/samples/sample-3.jpg' },
  { id: 'sample-4', label: '範例照 4', src: './assets/samples/sample-4.jpg' },
];

// Booth Templates
export const TEMPLATES = [
  {
    id: 'lyric-template',
    name: 'Last Christmas 歌詞模板',
    shortName: '歌詞模板',
    badge: 'twice shy • push me away',
    desc: '每格印上復古英文歌詞標題與底片編號',
  },
  {
    id: 'usagi-collab',
    name: '跟烏薩奇＆小桃合照',
    shortName: '烏薩奇合照',
    badge: 'Chiikawa 角色同框',
    desc: '拍照即時同框！聖誕烏薩奇、花環烏薩奇與小桃陪你拍四格',
  },
  {
    id: 'classic',
    name: '經典純淨聖誕框',
    shortName: '經典無字',
    badge: 'Classic Strip',
    desc: '純粹復古拍貼質感，無疊加文字或角色',
  },
];

// Per-slot character overlay definitions for 'usagi-collab' mode
// x, y are normalized anchor positions (0..1) inside each square photo cell; size is width ratio
export const COLLAB_FRAMES = [
  [{ charId: 'usagi-xmas', x: 0.78, y: 0.76, size: 0.44, flip: false, rot: -6 }],
  [{ charId: 'momonga', x: 0.23, y: 0.77, size: 0.44, flip: false, rot: 5 }],
  [{ charId: 'usagi-flower', x: 0.79, y: 0.77, size: 0.42, flip: false, rot: -4 }],
  [{ charId: 'usagi-xmas', x: 0.22, y: 0.76, size: 0.43, flip: true, rot: 6 }],
  [{ charId: 'usagi-flower', x: 0.22, y: 0.77, size: 0.42, flip: true, rot: 5 }],
  [{ charId: 'usagi-xmas', x: 0.78, y: 0.76, size: 0.44, flip: false, rot: -5 }],
  [{ charId: 'momonga', x: 0.77, y: 0.77, size: 0.44, flip: true, rot: -5 }],
  [
    { charId: 'usagi-xmas', x: 0.21, y: 0.78, size: 0.39, flip: true, rot: 6 },
    { charId: 'usagi-flower', x: 0.80, y: 0.79, size: 0.38, flip: false, rot: -6 },
  ],
];
