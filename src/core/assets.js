/**
 * ============================================================================
 * assets.js —— 素材清单 / 预加载 / 运行时 URL 解析
 * ----------------------------------------------------------------------------
 * 开发版：读 assets/images/ 与 assets/audio/ 的相对路径；
 * 单文件版：build 脚本把全部素材编成 data URI 注入 window.__HO_INLINE /
 *           window.__HO_AUDIO（file:// 下相对路径会污染 canvas，分享卡片读不出像素，
 *           音频 fetch 更会被 CORS 拦死，必须内联）。
 * 所有图片原创：AI 绘制 + 连通域抠白底 + despill，透明通道干净。
 * ============================================================================
 */
import { SCENES, OBJECT_IDS } from '../../config/levels.js';

const DIR = 'assets/images/';
const AUDIO_DIR = 'assets/audio/';

export const IMAGE_LIST = [
  ...SCENES.map((s) => s.file),
  ...OBJECT_IDS.map((id) => `obj-${id}.png`),
  ...['sparkle', 'leaf', 'snow', 'bubble', 'petal', 'confetti'].map((n) => `fx-${n}.png`),
  'fx-found.png',
  ...['grass', 'monstera', 'snowdrift', 'coral', 'rope', 'vine'].map((n) => `oc-${n}.png`),
  ...['panel', 'btn-primary', 'btn-secondary', 'icon-round', 'card', 'progress'].map((n) => `ui-${n}.png`),
  'emblem.png', 'hand.png', 'favicon.png',
  'menu-bg.jpg', 'splash-bg.jpg', 'og-cover.jpg',
];

export const AUDIO_LIST = ['click', 'hint', 'found', 'coin', 'wrong', 'share', 'levelup'];

const INLINE = (typeof window !== 'undefined' && window.__HO_INLINE) || {};
const INLINE_AUDIO = (typeof window !== 'undefined' && window.__HO_AUDIO) || {};

export function url(name) {
  if (/^(data:|https?:|blob:)/i.test(name)) return name;
  return INLINE[name] || DIR + name;
}

export function audioUrl(name) {
  const key = name.endsWith('.wav') ? name : name + '.wav';
  return INLINE_AUDIO[key.replace('.wav', '')] || AUDIO_DIR + key;
}

const _cache = new Map();

/** 统一取图（未加载也返回 Image，drawImage 前检查 complete） */
export function image(name) {
  if (!_cache.has(name)) {
    const im = new Image();
    im.decoding = 'async';
    im.src = url(name);
    _cache.set(name, im);
  }
  return _cache.get(name);
}

export function imageReady(name) {
  const im = _cache.get(name);
  return !!(im && im.complete && im.naturalWidth > 0);
}

/** 真实加载进度驱动开屏动画；单张失败不阻塞（渲染层有降级绘制） */
export function preload(onProgress) {
  const total = IMAGE_LIST.length;
  let done = 0;
  return Promise.all(IMAGE_LIST.map((name) => new Promise((resolve) => {
    const im = image(name);
    const finish = () => { done++; if (onProgress) onProgress(done / total); resolve(); };
    if (im.complete) { finish(); return; }
    im.onload = im.onerror = finish;
  }))).then(() => ({ total, ok: IMAGE_LIST.filter(imageReady).length }));
}

export const Assets = { IMAGE_LIST, AUDIO_LIST, url, audioUrl, image, imageReady, preload };
export default Assets;
