/**
 * ============================================================================
 * engine.js —— 核心玩法状态机
 * ----------------------------------------------------------------------------
 * 对齐原作循环：进入场景 → 看底部 4 张目标卡 → 在密集插画里点击找物 →
 * 每找到一件更新卡片计数与总数 → 4 张卡清空即过关 → 结算金币 → 下一关。
 * 判定规则：点击落在目标物圆形命中半径内即算找到；点到空白处只给涟漪反馈，
 * 不扣金币、不扣时间（原作无倒计时），保持找物玩法纯粹的观察体验。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { getLevel, LEVEL_COUNT } from '../../config/levels.js';
import { t } from '../../config/locales.js';
import { buildLayout } from './layout.js';
import { SDK } from '../core/sdk.js';
import { Sound } from '../core/audio.js';

export class GameEngine {
  constructor(renderer, hooks) {
    this.r = renderer;
    this.hooks = hooks || {};
    this.state = 'menu';           // menu | playing | win | paused
    this.levelIndex = 0;
    this.level = null;
    this.layout = null;
    this.foundMap = new Map();
    this.totalFound = 0;
    this.coins = GAME_CONFIG.economy.startingCoins;
    this.mistakes = 0;
    this.lastTapAt = 0;
    this.startedAt = 0;
  }

  get total() { return this.level ? this.level.total : 0; }

  /** 读取存档里的金币（有上限钳制，防篡改） */
  setCoins(v) {
    this.coins = Number.isFinite(v) ? Math.max(0, Math.min(1e7, Math.floor(v))) : 0;
  }

  start(index) {
    this.levelIndex = Math.max(0, Math.min(LEVEL_COUNT - 1, index | 0));
    this.level = getLevel(this.levelIndex);
    this.layout = buildLayout(this.level, this.r.visibleRect());
    this.r.setLevel(this.level, this.layout);
    this.foundMap = new Map(this.level.targets.map((x) => [x.id, 0]));
    this.totalFound = 0;
    this.mistakes = 0;
    this.startedAt = performance.now();
    this.state = 'playing';
    SDK.newRun();
    SDK.track('level_start', { level: this.levelIndex + 1, scene: this.level.sceneId,
                              total: this.level.total, difficulty: this.level.difficulty });
    if (this.hooks.onLevelStart) this.hooks.onLevelStart(this.level, this.layout);
    this.emitHud();
  }

  /** 窗口尺寸变化后重新布局（保留已找到的计数与进度） */
  relayout() {
    if (this.state !== 'playing' || !this.level) return;
    const next = buildLayout(this.level, this.r.visibleRect());
    // 已找到的物件数量必须守恒：按目标种类把找回状态迁移到新布局
    const foundByKind = new Map();
    for (const it of this.layout.items) {
      if (!it.decoy && it.found) foundByKind.set(it.id, (foundByKind.get(it.id) || 0) + 1);
    }
    for (const [id, n] of foundByKind) {
      let left = n;
      for (const it of next.items) {
        if (left <= 0) break;
        if (!it.decoy && it.id === id && !it.found) { it.found = true; left--; }
      }
    }
    this.layout = next;
    this.r.setLevel(this.level, next);
    this.r.resetCamera();
    this.emitHud();
  }

  emitHud() {
    if (!this.hooks.onHud || !this.level) return;
    this.hooks.onHud({
      level: this.levelIndex + 1,
      sceneName: t(this.level.sceneNameKey),
      difficulty: t(this.level.difficultyKey),
      targets: this.level.targets.map((x) => ({
        id: x.id, need: x.count, got: this.foundMap.get(x.id) || 0,
        name: t('obj_' + x.id),
      })),
      found: this.totalFound,
      total: this.level.total,
      coins: this.coins,
      hintCost: GAME_CONFIG.economy.hintCost,
      canHint: this.coins >= GAME_CONFIG.economy.hintCost && this.totalFound < this.level.total,
    });
  }

  /** 点击判定主入口 */
  tap(px, py, touch) {
    if (this.state !== 'playing') return false;
    const now = performance.now();
    if (now - this.lastTapAt < GAME_CONFIG.hit.doubleClickGuardMs) return false;
    this.lastTapAt = now;
    const idx = this.r.hitTest(px, py, touch);
    if (idx < 0) {
      this.mistakes++;
      this.r.addWrongEffect(px, py, now);
      Sound.play('wrong', 0.45);
      SDK.track('wrong_tap', { level: this.levelIndex + 1 });
      if (this.hooks.onWrong) this.hooks.onWrong();
      return false;
    }
    this.collect(idx, now);
    return true;
  }

  collect(idx, now) {
    const item = this.layout.items[idx];
    if (!item || item.found) return;
    item.found = true;
    this.foundMap.set(item.id, (this.foundMap.get(item.id) || 0) + 1);
    this.totalFound++;
    const labels = ['perfect', 'great', 'excellent', 'amazing'];
    const label = t(labels[this.totalFound % labels.length]);
    this.r.addFoundEffect(item, label, now || performance.now());
    Sound.play('found', 0.85);
    SDK.track('object_found', { level: this.levelIndex + 1, id: item.id, found: this.totalFound });
    if (this.hooks.onFound) this.hooks.onFound(item, label);
    this.emitHud();
    if (this.totalFound >= this.level.total) this.win();
  }

  /** 提示：扣金币，高亮一个还没找到的目标 */
  hint() {
    if (this.state !== 'playing') return false;
    const cost = GAME_CONFIG.economy.hintCost;
    if (this.coins < cost) {
      if (this.hooks.onToast) this.hooks.onToast(t('noCoins'));
      Sound.play('wrong', 0.4);
      return false;
    }
    const pending = this.layout.items.filter((x) => !x.decoy && !x.found);
    if (!pending.length) return false;
    this.coins -= cost;
    const target = pending[Math.floor(Math.random() * pending.length)];
    this.r.showHint(target, performance.now());
    Sound.play('hint', 0.8);
    Sound.play('coin', 0.5);
    SDK.track('hint_used', { level: this.levelIndex + 1, id: target.id });
    if (this.hooks.onToast) this.hooks.onToast(t('hintUsed'));
    this.emitHud();
    SDK.save({ coins: this.coins });
    return true;
  }

  win() {
    if (this.state !== 'playing') return;
    this.state = 'win';
    const bonus = GAME_CONFIG.economy.coinLevelBonus
      + this.totalFound * GAME_CONFIG.economy.coinPerFound
      + (this.mistakes === 0 ? GAME_CONFIG.economy.coinPerfectBonus : 0);
    this.coins += bonus;
    const elapsed = Math.round((performance.now() - this.startedAt) / 1000);
    const nextIndex = Math.min(LEVEL_COUNT - 1, this.levelIndex + 1);
    SDK.save({ coins: this.coins, level: nextIndex, best: Math.max(this.levelIndex + 1, nextIndex),
               foundTotal: (SDK.load().foundTotal || 0) + this.totalFound,
               levelsCleared: (SDK.load().levelsCleared || 0) + 1 });
    SDK.levelCleared({ level: this.levelIndex + 1, time: elapsed, mistakes: this.mistakes });
    SDK.showInterstitial('stageClear', { level: this.levelIndex + 1 });
    Sound.play('levelup', 0.9);
    if (this.hooks.onWin) {
      this.hooks.onWin({
        level: this.levelIndex + 1, bonus, coins: this.coins, time: elapsed,
        mistakes: this.mistakes, found: this.totalFound,
        isLast: this.levelIndex >= LEVEL_COUNT - 1,
      });
    }
    this.emitHud();
  }

  next() {
    if (this.levelIndex >= LEVEL_COUNT - 1) { this.quit(); return; }
    this.start(this.levelIndex + 1);
  }

  replay() { this.start(this.levelIndex); }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    SDK.track('pause', { level: this.levelIndex + 1 });
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    SDK.track('resume', { level: this.levelIndex + 1 });
  }

  quit() {
    this.state = 'menu';
    this.layout = null;
    this.level = null;
    SDK.track('quit_to_menu', {});
  }

  /** 自动化验收 / GIF 录制用：直接按索引收集一件目标 */
  collectFirstPending() {
    if (this.state !== 'playing') return false;
    const idx = this.layout.items.findIndex((x) => !x.decoy && !x.found);
    if (idx < 0) return false;
    this.collect(idx, performance.now());
    return true;
  }
}

export default GameEngine;
