/**
 * ============================================================================
 * levels.js —— 场景表 / 物件表 / 60 关卡表
 * ----------------------------------------------------------------------------
 * 10 幅原创场景 × 6 个难度梯度 = 60 关。每关：
 *   - 4 类目标物，各自 4~10 个，总数 20~38（对齐原作 4 卡片 + 总数计数器）；
 *   - 固定 seed，布局确定性可复现；
 *   - 干扰物 / 遮挡件 / 粒子配置随场景主题变化。
 * 关卡数据纯声明，实际点击坐标由 src/game/engine.js 运行时按 seed 生成。
 * ============================================================================
 */
import { mulberry32, hashString } from '../src/core/prng.js';

export const SCENES = [
  { id: 'lantern', file: 'bg-01-lantern.jpg', particles: ['sparkle', 'petal', 'confetti'], occluders: ['vine', 'rope', 'grass'], tint: '#1b1038' },
  { id: 'winter',  file: 'bg-02-winter.jpg',  particles: ['snow', 'sparkle', 'bubble'],   occluders: ['snowdrift', 'grass', 'vine'],  tint: '#101a3e' },
  { id: 'coral',   file: 'bg-03-coral.jpg',   particles: ['bubble', 'sparkle', 'petal'],  occluders: ['coral', 'monstera', 'rope'],   tint: '#062a3a' },
  { id: 'forest',  file: 'bg-04-forest.jpg',  particles: ['leaf', 'sparkle', 'petal'],    occluders: ['grass', 'vine', 'monstera'],   tint: '#10231b' },
  { id: 'skyport', file: 'bg-05-skyport.jpg', particles: ['confetti', 'sparkle', 'leaf'], occluders: ['rope', 'grass', 'vine'],        tint: '#2a1830' },
  { id: 'candy',   file: 'bg-06-candy.jpg',   particles: ['confetti', 'petal', 'sparkle'],occluders: ['grass', 'coral', 'vine'],       tint: '#3a1330' },
  { id: 'bazaar',  file: 'bg-07-bazaar.jpg',  particles: ['leaf', 'sparkle', 'confetti'],occluders: ['rope', 'grass', 'vine'],        tint: '#2d1a12' },
  { id: 'pirate',  file: 'bg-08-pirate.jpg',  particles: ['bubble', 'sparkle', 'leaf'],   occluders: ['rope', 'coral', 'monstera'],    tint: '#0b2438' },
  { id: 'museum',  file: 'bg-09-museum.jpg',  particles: ['sparkle', 'petal', 'confetti'],occluders: ['vine', 'rope', 'grass'],        tint: '#1d1430' },
  { id: 'sakura',  file: 'bg-10-sakura.jpg',  particles: ['petal', 'sparkle', 'leaf'],    occluders: ['grass', 'vine', 'grass'],       tint: '#2a1630' },
];

/** 30 种原创物件，与 assets/images/obj-<id>.png 一一对应 */
export const OBJECT_IDS = [
  'watch', 'candycane', 'teapot', 'satchel', 'star', 'cupcake',
  'key', 'mushroom', 'potion', 'scarf', 'horse', 'bell',
  'fan', 'honey', 'frog', 'compass', 'quill', 'ring',
  'shell', 'boat', 'lantern', 'acorn', 'knight', 'cookie',
  'kite', 'magnifier', 'crown', 'fish', 'mitten', 'musicbox',
];

/** 每幅场景偏好的道具（让「藏的东西」在主题上说得通；其余作干扰） */
const THEME_POOL = {
  lantern:  ['lantern', 'fan', 'teapot', 'watch', 'ring', 'musicbox', 'kite', 'honey', 'boat'],
  winter:   ['mitten', 'scarf', 'candycane', 'cupcake', 'bell', 'star', 'acorn', 'horse', 'musicbox'],
  coral:    ['shell', 'fish', 'boat', 'potion', 'ring', 'key', 'crown', 'bubble', 'magnifier'],
  forest:   ['mushroom', 'acorn', 'frog', 'leaf', 'honey', 'quill', 'kite', 'lantern', 'key'],
  skyport:  ['compass', 'watch', 'satchel', 'key', 'magnifier', 'quill', 'crown', 'horse', 'bell'],
  candy:    ['cupcake', 'candycane', 'cookie', 'honey', 'star', 'teapot', 'musicbox', 'bell', 'crown'],
  bazaar:   ['ring', 'fan', 'potion', 'key', 'honey', 'teapot', 'quill', 'crown', 'satchel'],
  pirate:   ['key', 'compass', 'boat', 'shell', 'satchel', 'crown', 'coin', 'rope', 'bell'],
  museum:   ['watch', 'knight', 'quill', 'crown', 'ring', 'magnifier', 'musicbox', 'fan', 'star'],
  sakura:   ['fan', 'kite', 'petal', 'teapot', 'fish', 'lantern', 'quill', 'boat', 'honey'],
};

const DIFFICULTY = ['easy', 'easy', 'normal', 'normal', 'tricky', 'expert'];

/** 生成 60 关：第 i 关场景 = i % 10，难度层 = floor(i / 10) */
function buildLevels() {
  const out = [];
  for (let i = 0; i < 60; i++) {
    const scene = SCENES[i % SCENES.length];
    const tier = Math.floor(i / SCENES.length);           // 0..5
    const seed = hashString('hidden-objects/v1/' + i);
    const rng = mulberry32(seed);
    let pool = (THEME_POOL[scene.id] || OBJECT_IDS).filter((x) => OBJECT_IDS.indexOf(x) >= 0);
    // 池子不足时补齐全部物件，避免重复目标
    if (pool.length < 4) pool = OBJECT_IDS.slice();
    const shuffled = pool.slice();
    for (let k = shuffled.length - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      const tmp = shuffled[k]; shuffled[k] = shuffled[j]; shuffled[j] = tmp;
    }
    const targets = shuffled.slice(0, 4).map((id, idx) => ({
      id,
      // 首关约 30 件（对齐原作 32 件的密度），随难度层递增，上限 10/类
      count: Math.min(10, 6 + tier + (idx % 3) + (rng() > 0.72 ? 1 : 0)),
    }));
    out.push({
      index: i,
      number: i + 1,
      sceneId: scene.id,
      sceneFile: scene.file,
      sceneNameKey: 'scene_' + scene.id,
      difficulty: DIFFICULTY[tier],
      difficultyKey: 'diff_' + DIFFICULTY[tier],
      targets,
      total: targets.reduce((s, x) => s + x.count, 0),
      seed,
      hintCost: 50,
      particles: scene.particles,
      occluders: scene.occluders,
      tint: scene.tint,
    });
  }
  return out;
}

export const LEVELS = buildLevels();
export const LEVEL_COUNT = LEVELS.length;

export function getLevel(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index | 0))];
}

export default LEVELS;
