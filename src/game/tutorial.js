/**
 * ============================================================================
 * tutorial.js —— 新手引导动画
 * ----------------------------------------------------------------------------
 * 两步引导：① 手指指向一个真实目标物，玩家点中后进入下一步；
 *          ② 指向底部目标卡片，再点中一件即完成。
 * 用原创绘制的手部精灵（不是几何占位图形）+ 呼吸光圈 + 文案气泡。
 * 跳过 / 完成后，右上角常驻引导按钮，随时可重看（符合交付规范）。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { t } from '../../config/locales.js';
import { url } from '../core/assets.js';
import { SDK } from '../core/sdk.js';

export class Tutorial {
  constructor(renderer, dom) {
    this.r = renderer;
    this.layer = dom.layer;
    this.hand = dom.hand;
    this.bubble = dom.bubble;
    this.title = dom.title;
    this.body = dom.body;
    this.skip = dom.skip;
    this.button = dom.button;
    this.step = -1;
    this.active = false;
    this.done = false;
    try { this.done = localStorage.getItem(GAME_CONFIG.guide.storageKey) === '1'; } catch (e) { /* ignore */ }
    this.hand.style.backgroundImage = `url("${url('hand.png')}")`;
    this.skip.addEventListener('click', () => this.skipGuide());
    this.button.addEventListener('click', () => this.begin());
    this.refreshButton();
    this._tick = this._tick.bind(this);
    requestAnimationFrame(this._tick);
  }

  refreshButton() {
    this.button.classList.toggle('hidden', !this.done || this.active);
    this.button.textContent = t('guideBtn');
    this.button.setAttribute('aria-label', t('guide'));
    this.button.setAttribute('title', t('guide'));
  }

  /** 首次进入第一关自动开始（跳过过 / 完成过就不再自动弹） */
  maybeAutoStart(levelIndex) {
    if (!GAME_CONFIG.guide.enabled) { this.refreshButton(); return; }
    if (levelIndex === 0 && !this.done) this.begin();
    else this.refreshButton();
  }

  begin() {
    if (this.active) return;
    this.active = true;
    this.step = 0;
    this.layer.classList.remove('hidden');
    this.renderStep();
    this.refreshButton();
    SDK.track('guide_start', {});
  }

  renderStep() {
    const s = this.step;
    this.title.textContent = t(s === 0 ? 'guide1Title' : 'guide2Title');
    this.body.textContent = t(s === 0 ? 'guide1Body' : 'guide2Body');
    this.skip.textContent = t('guideSkip');
    this.layer.dataset.step = String(s);
  }

  /** 每次成功找到物件推进引导 */
  onFound() {
    if (!this.active) return;
    if (this.step === 0) {
      this.step = 1;
      this.renderStep();
      SDK.track('guide_step', { step: 1 });
    } else {
      this.finish(true);
    }
  }

  finish(completed) {
    this.active = false;
    this.layer.classList.add('hidden');
    this.done = true;
    try { localStorage.setItem(GAME_CONFIG.guide.storageKey, '1'); } catch (e) { /* ignore */ }
    this.refreshButton();
    SDK.track(completed ? 'guide_complete' : 'guide_skip', {});
  }

  skipGuide() { this.finish(false); }

  /** 把手部精灵贴到当前目标物 / 目标卡片上（每帧跟随缩放平移） */
  _tick() {
    requestAnimationFrame(this._tick);
    if (!this.active || !this.layer || this.layer.classList.contains('hidden')) return;
    let x, y;
    if (this.step === 0) {
      const item = this.r.layout && this.r.layout.items.find((it) => !it.decoy && !it.found);
      if (!item) return;
      const p = this.r.worldToScreen(item.x, item.y);
      x = p.x + 26; y = p.y + 30;
    } else {
      x = this.r.viewW * 0.24; y = this.r.viewH * 0.93;
    }
    const w = this.layer.clientWidth || this.r.viewW;
    const h = this.layer.clientHeight || this.r.viewH;
    x = Math.max(60, Math.min(w - 90, x));
    y = Math.max(70, Math.min(h - 90, y));
    this.hand.style.left = x + 'px';
    this.hand.style.top = y + 'px';
    this.bubble.style.left = Math.max(14, Math.min(w - 300, x - 118)) + 'px';
    this.bubble.style.top = Math.max(12, y - 132) + 'px';
  }
}

export default Tutorial;
