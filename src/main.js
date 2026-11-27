/**
 * ============================================================================
 * main.js —— 启动与总装
 * ----------------------------------------------------------------------------
 * 启动链：语言 → 域名锁 / SDK → 素材预加载（驱动开屏动画）→ 渲染器 / 引擎 /
 * 引导 / 分享 → 主菜单。核心玩法只读 config，不在这里塞数值。
 * 交互：Pointer Events 统一鼠标 / 触屏，拖动平移、双指与滚轮缩放，
 *       未拖动才算点击（避免平移误触），判定与绘制共用同一套逆变换。
 * ============================================================================
 */
import { GAME_CONFIG } from '../config/game.config.js';
import { LEVEL_COUNT } from '../config/levels.js';
import { t, getLang } from '../config/locales.js';
import { preload } from './core/assets.js';
import { Sound } from './core/audio.js';
import { SDK } from './core/sdk.js';
import { Ads } from './core/ads.js';
import { Save } from './core/save.js';
import { Share } from './core/share.js';
import { SceneRenderer } from './art/scene.js';
import { GameEngine } from './game/engine.js';
import { Tutorial } from './game/tutorial.js';
import { UI } from './ui/ui.js';

const canvas = document.getElementById('scene');
const renderer = new SceneRenderer(canvas);
let engine = null;
let tutorial = null;
let rafPending = false;

/* ---------------------------------------------------------------- 尺寸 */
function resize() {
  const view = document.getElementById('scene-view');
  const w = view.clientWidth || window.innerWidth;
  const h = view.clientHeight || Math.round(window.innerHeight * GAME_CONFIG.sceneHeightRatio);
  renderer.resize(w, h, window.devicePixelRatio || 1);
  if (engine && engine.state === 'playing') engine.relayout();
  UI.checkOrientation();
}

function scheduleResize() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => { rafPending = false; resize(); });
}

/* ---------------------------------------------------------------- 渲染循环 */
function frame(now) {
  requestAnimationFrame(frame);
  if (document.getElementById('scene-view').classList.contains('hidden')) return;
  renderer.render(now);
}

/* ---------------------------------------------------------------- 交互 */
const pointers = new Map();
let drag = null;
let pinch = null;

function localPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function onPointerDown(e) {
  Sound.unlock();
  if (!engine || engine.state !== 'playing') return;
  const p = localPoint(e);
  pointers.set(e.pointerId, p);
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (pointers.size === 1) {
    drag = { id: e.pointerId, x0: p.x, y0: p.y, lastX: p.x, lastY: p.y, moved: false, t0: performance.now() };
    pinch = null;
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: renderer.zoom };
    drag = null;
  }
}

function onPointerMove(e) {
  if (!pointers.has(e.pointerId)) return;
  const p = localPoint(e);
  pointers.set(e.pointerId, p);
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch.dist > 4) renderer.setZoom(pinch.zoom * (d / pinch.dist), (a.x + b.x) / 2, (a.y + b.y) / 2);
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const dx = p.x - drag.lastX, dy = p.y - drag.lastY;
  if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > GAME_CONFIG.hit.dragThresholdPx) drag.moved = true;
  if (drag.moved) renderer.pan(dx, dy);
  drag.lastX = p.x; drag.lastY = p.y;
}

function onPointerUp(e) {
  const p = pointers.get(e.pointerId) || localPoint(e);
  pointers.delete(e.pointerId);
  try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (pinch && pointers.size < 2) pinch = null;
  if (drag && drag.id === e.pointerId) {
    const quick = performance.now() - drag.t0 < 600;
    if (!drag.moved && quick && engine && engine.state === 'playing') {
      engine.tap(p.x, p.y, e.pointerType !== 'mouse');
    }
    drag = null;
  }
}

function onWheel(e) {
  if (!engine || engine.state !== 'playing') return;
  e.preventDefault();
  const p = localPoint(e);
  const k = Math.exp(-e.deltaY * GAME_CONFIG.camera.wheelStep);
  renderer.setZoom(renderer.zoom * k, p.x, p.y);
}

/* ---------------------------------------------------------------- 装配 */
function wire() {
  engine = new GameEngine(renderer, {
    onLevelStart: (level, layout) => {
      UI.showGame();
      UI.buildCards(level.targets.map((x) => ({ id: x.id, name: t('obj_' + x.id) })));
      UI.closeShare();
      resize();
      if (tutorial) tutorial.maybeAutoStart(engine.levelIndex);
      Share.setCardData(() => ({
        level: engine ? engine.levelIndex + 1 : 1,
        found: engine ? engine.totalFound : 0,
      }));
    },
    onHud: (s) => UI.updateHud(s),
    onFound: (item, label) => {
      UI.popCard(item.id);
      if (tutorial) tutorial.onFound();
    },
    onWrong: () => {},
    onToast: (msg) => UI.toast(msg),
    onWin: (r) => UI.showWin(r),
  });
  engine.setCoins(SDK.load().coins);

  tutorial = new Tutorial(renderer, UI.guideDom);

  Share.setSnapshot(() => renderer.snapshot());
  Share.hook((msg) => UI.toast(msg));
  Share.setCardData(() => ({ level: engine ? engine.levelIndex + 1 : 1, found: 0 }));

  Ads.onStart = () => Sound.duck(true);
  Ads.onEnd = () => Sound.duck(false);

  UI.onAction = (action, arg) => {
    switch (action) {
      case 'play':
      case 'selectLevel': {
        const idx = action === 'selectLevel' ? arg : (SDK.load().level || 0);
        startLevel(idx);
        break;
      }
      case 'back':
      case 'quit':
        engine.quit();
        UI.showMenu(SDK.load());
        break;
      case 'pause':
        engine.pause();
        UI.showModal('modalPause');
        break;
      case 'resume':
        UI.hideModal('modalPause');
        engine.resume();
        break;
      case 'restart':
      case 'replay':
        UI.hideAllModals();
        engine.replay();
        break;
      case 'next':
        UI.hideAllModals();
        engine.next();
        break;
      case 'hint':
        engine.hint();
        break;
      case 'reset': {
        Save.reset();
        engine.setCoins(Save.get().coins);
        UI.showMenu(Save.get());
        UI.toast(t('resetSave'));
        break;
      }
      default: break;
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', scheduleResize);
  document.addEventListener('pointerdown', () => Sound.unlock(), { once: true });
}

function startLevel(index) {
  UI.showGame();
  resize();
  engine.setCoins(SDK.load().coins);
  engine.start(index);
  SDK.track('play_click', { level: index + 1, lang: getLang() });
}

/* ---------------------------------------------------------------- 启动 */
async function boot() {
  UI.setSplashProgress(0.04);
  UI.checkOrientation();

  // 域名锁 + SDK 与素材预加载并行；未授权域名会立刻被锁屏盖住并停止后续流程
  const [allowed] = await Promise.all([
    SDK.init(),
    preload((p) => UI.setSplashProgress(0.05 + p * 0.9)),
  ]);
  if (!allowed) return;

  UI.setSplashProgress(1);
  const wait = Math.max(0, GAME_CONFIG.fx.splashMinMs - (performance.now() - (window.__HO_BOOT_T__ || performance.now())));
  await new Promise((r) => setTimeout(r, Math.min(wait, 900)));

  wire();
  resize();
  requestAnimationFrame(frame);
  UI.hideSplash();
  UI.el.sharePanel.classList.remove('hidden');
  UI.showMenu(SDK.load());
  Sound.muted = !!SDK.load().soundOff;
  UI.el.btnSound.textContent = Sound.muted ? t('soundOff') : t('soundOn');

  /* 自动化验收 / GIF 录制接口（不影响普通玩家） */
  if (GAME_CONFIG.debug.exposeDevApi) {
    window.__HO_DEV__ = {
      get lang() { return getLang(); },
      get state() { return engine ? engine.state : 'menu'; },
      get level() { return engine ? engine.levelIndex + 1 : 0; },
      get found() { return engine ? engine.totalFound : 0; },
      get total() { return engine ? engine.total : 0; },
      get coins() { return engine ? engine.coins : 0; },
      get sdkSource() { return SDK.source; },
      get levelCount() { return LEVEL_COUNT; },
      engine, renderer, UI, SDK, Share,
      start: (i) => startLevel(i),
      collectOne: () => engine && engine.collectFirstPending(),
      collectAll: () => { if (engine) while (engine.collectFirstPending()) { /* drain */ } },
      hint: () => engine && engine.hint(),
      snapshot: () => renderer.snapshot(),
      recent: () => SDK.recent(40),
      shareCard: () => Share.makeCard('', false),
    };
  }
  SDK.track('ready', { lang: getLang(), levels: LEVEL_COUNT });
}

window.__HO_BOOT_T__ = performance.now();
boot().catch((e) => {
  console.error('[HiddenObjects] 启动失败', e);
  UI.toast('Startup error');
});
