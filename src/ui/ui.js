/**
 * ============================================================================
 * ui.js —— 全部 DOM 界面控制
 * ----------------------------------------------------------------------------
 * 单语言渲染（applyI18n 只刷当前字典）、目标卡片、弹窗、分享面板、
 * 开屏动画、竖屏提示、Toast。用户可控文本一律走 textContent / value /
 * encodeURIComponent，绝不拼进 innerHTML（防 XSS）。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { LEVELS } from '../../config/levels.js';
import { t, getLang, applyI18n } from '../../config/locales.js';
import { url, image } from '../core/assets.js';
import { PLATFORMS, ICON_PATHS, Share, cleanNickname } from '../core/share.js';
import { Sound } from '../core/audio.js';
import { SDK } from '../core/sdk.js';

const $ = (id) => document.getElementById(id);

class UIController {
  constructor() {
    this.el = {
      splash: $('splash'), splashCanvas: $('splash-canvas'),
      menu: $('menu'), menuProgress: $('menu-progress'),
      sceneView: $('scene-view'), canvas: $('scene'), hud: $('hud'),
      hudScene: $('hud-scene'), hudDiff: $('hud-diff'), hudCards: $('hud-cards'),
      hudCoins: $('hud-coins'), hudFound: $('hud-found'), hudTotal: $('hud-total'),
      hintCost: $('hud-hint-cost'), btnHint: $('btn-hint'),
      badge: $('scene-badge'), toast: $('toast'),
      modalPause: $('modal-pause'), modalWin: $('modal-win'),
      modalHowto: $('modal-howto'), modalLevels: $('modal-levels'),
      winBonus: $('win-bonus'), levelGrid: $('level-grid'),
      sharePanel: $('share-panel'), shareBackdrop: $('share-backdrop'),
      sharePlatforms: $('share-platforms'), shareNick: $('share-nick'),
      btnSound: $('btn-sound'), rotate: $('rotate'),
      guideLayer: $('guide-layer'), guideHand: $('guide-hand'),
      guideBubble: $('guide-bubble'), guideTitle: $('guide-title'),
      guideBody: $('guide-body'), guideSkip: $('guide-skip'), btnGuide: $('btn-guide'),
    };
    this.selectedPlatform = 'facebook';
    this.cards = [];
    this.toastTimer = null;
    this.onAction = null;    // main.js 注入
    this.splashProgress = 0;
    this.splashStart = performance.now();
    this._buildSharePlatforms();
    applyI18n(document);
    this._patchPlaceholders();
    this._buildLevelGrid();
    this._bindStatic();
    this._startSplashAnimation();
  }

  _patchPlaceholders() {
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    this.el.shareNick.setAttribute('placeholder', t('sharePlaceholder'));
  }

  _buildSharePlatforms() {
    const frag = document.createDocumentFragment();
    for (const p of PLATFORMS) {
      const b = document.createElement('button');
      b.className = 'platform-btn';
      b.type = 'button';
      b.dataset.platform = p.id;
      b.setAttribute('aria-label', p.name);
      // 静态 SVG 路径常量，不含任何用户输入
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${p.color}" d="${ICON_PATHS[p.id]}"/></svg><span></span>`;
      b.querySelector('span').textContent = p.name;
      b.addEventListener('click', () => this._selectPlatform(p.id));
      frag.appendChild(b);
    }
    this.el.sharePlatforms.appendChild(frag);
    this._selectPlatform('facebook');
  }

  _selectPlatform(id) {
    this.selectedPlatform = id;
    this.el.sharePlatforms.querySelectorAll('.platform-btn').forEach((b) => {
      b.style.outline = b.dataset.platform === id ? '2px solid #f7c75e' : 'none';
      b.style.background = b.dataset.platform === id
        ? 'linear-gradient(180deg, rgba(120,84,190,.95), rgba(48,28,104,.95))' : '';
    });
  }

  _buildLevelGrid() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < LEVELS.length; i++) {
      const b = document.createElement('button');
      b.className = 'level-cell';
      b.type = 'button';
      b.textContent = String(i + 1);
      b.dataset.index = String(i);
      b.addEventListener('click', () => {
        if (b.classList.contains('locked')) return;
        Sound.play('click', 0.7);
        this.hideModal('modalLevels');
        if (this.onAction) this.onAction('selectLevel', i);
      });
      frag.appendChild(b);
    }
    this.el.levelGrid.appendChild(frag);
  }

  refreshLevelGrid(save) {
    const best = save.best || 0;
    this.el.levelGrid.querySelectorAll('.level-cell').forEach((b) => {
      const i = Number(b.dataset.index);
      b.classList.toggle('locked', i > best);
      b.classList.toggle('cleared', i < best);
      b.title = i > best ? t('locked') : t('scene_' + LEVELS[i].sceneId);
    });
  }

  _bindStatic() {
    const A = (name, fn) => {
      const el = $(name);
      if (el) el.addEventListener('click', () => { Sound.play('click', 0.7); fn(); });
    };
    A('btn-play', () => this.onAction && this.onAction('play'));
    A('btn-levels', () => this.showModal('modalLevels'));
    A('btn-howto', () => this.showModal('modalHowto'));
    A('btn-howto-close', () => this.hideModal('modalHowto'));
    A('btn-levels-close', () => this.hideModal('modalLevels'));
    A('btn-back', () => this.onAction && this.onAction('back'));
    A('btn-pause', () => this.onAction && this.onAction('pause'));
    A('btn-resume', () => this.onAction && this.onAction('resume'));
    A('btn-restart', () => this.onAction && this.onAction('restart'));
    A('btn-quit', () => this.onAction && this.onAction('quit'));
    A('btn-next', () => this.onAction && this.onAction('next'));
    A('btn-replay', () => this.onAction && this.onAction('replay'));
    A('btn-win-menu', () => this.onAction && this.onAction('quit'));
    A('btn-hint', () => this.onAction && this.onAction('hint'));
    A('btn-win-share', () => this.openShare());
    A('btn-share-menu', () => this.openShare());
    A('btn-share-hud', () => this.openShare());
    A('btn-sound', () => {
      const muted = Sound.toggleMute();
      this.el.btnSound.textContent = muted ? t('soundOff') : t('soundOn');
      SDK.save({ soundOff: muted });
    });
    A('btn-reset', () => {
      if (window.confirm(t('resetConfirm'))) this.onAction && this.onAction('reset');
    });
    A('share-toggle', () => this.toggleShare());
    $('share-backdrop').addEventListener('click', () => this.closeShare());
    A('btn-share-go', async () => {
      await Share.share(this.selectedPlatform, this.el.shareNick.value);
    });
    A('btn-share-card', async () => {
      await Share.makeCard(this.el.shareNick.value, true);
      this.toast(t('shareCardSaved'));
    });
  }

  /* ------------------------------------------------------------ 开屏动画 */
  _startSplashAnimation() {
    const cv = this.el.splashCanvas;
    const g = cv.getContext('2d');
    const sparkle = image('fx-sparkle.png');
    const emblem = image('emblem.png');
    const draw = (now) => {
      if (this.el.splash.classList.contains('hidden')) return;
      requestAnimationFrame(draw);
      const S = cv.width, C = S / 2;
      g.clearRect(0, 0, S, S);
      const p = Math.max(0, Math.min(1, this.splashProgress));
      // 外圈轨道 + 刻度宝石
      g.save();
      g.translate(C, C);
      g.rotate((now - this.splashStart) * 0.00022);
      g.strokeStyle = 'rgba(247,199,94,.28)'; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 206, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2;
        g.fillStyle = i % 3 === 0 ? '#8ff0e0' : 'rgba(247,199,94,.6)';
        g.beginPath(); g.arc(Math.cos(a) * 206, Math.sin(a) * 206, i % 3 === 0 ? 5 : 3, 0, Math.PI * 2); g.fill();
      }
      g.restore();
      // 进度圆环（圆形，不是静态进度条）
      g.save();
      g.lineCap = 'round';
      g.lineWidth = 13;
      g.strokeStyle = 'rgba(255,255,255,.09)';
      g.beginPath(); g.arc(C, C, 168, 0, Math.PI * 2); g.stroke();
      const grad = g.createLinearGradient(0, 0, S, S);
      grad.addColorStop(0, '#ffe8a8'); grad.addColorStop(.5, '#f7c75e'); grad.addColorStop(1, '#8ff0e0');
      g.strokeStyle = grad;
      g.shadowColor = 'rgba(255,200,90,.85)'; g.shadowBlur = 18;
      g.beginPath(); g.arc(C, C, 168, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.03, p)); g.stroke();
      g.restore();
      // 中心徽章
      if (emblem && emblem.complete && emblem.naturalWidth) {
        g.drawImage(emblem, C - 104, C - 104, 208, 208);
      }
      // 扫描放大镜光斑
      const a = (now - this.splashStart) * 0.0011;
      const lx = C + Math.cos(a) * 168, ly = C + Math.sin(a) * 168;
      const rg = g.createRadialGradient(lx, ly, 0, lx, ly, 62);
      rg.addColorStop(0, 'rgba(140,240,255,.55)');
      rg.addColorStop(.65, 'rgba(140,240,255,.14)');
      rg.addColorStop(1, 'rgba(140,240,255,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(lx, ly, 62, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(200,250,255,.8)'; g.lineWidth = 4;
      g.beginPath(); g.arc(lx, ly, 26, 0, Math.PI * 2); g.stroke();
      // 漂浮星屑
      if (sparkle && sparkle.complete) {
        for (let i = 0; i < 10; i++) {
          const ang = a * (0.5 + i * 0.06) + i * 1.7;
          const rr = 120 + (i % 4) * 30;
          const x = C + Math.cos(ang) * rr, y = C + Math.sin(ang) * rr;
          const s = 16 + (i % 3) * 8;
          g.globalAlpha = .45 + .4 * Math.sin(now * 0.003 + i);
          g.drawImage(sparkle, x - s / 2, y - s / 2, s, s);
        }
        g.globalAlpha = 1;
      }
      // 百分比数字
      g.textAlign = 'center';
      g.font = '900 30px Impact, "Arial Black", sans-serif';
      g.fillStyle = '#fff2c8';
      g.shadowColor = '#1a0d34'; g.shadowBlur = 8;
      g.fillText(Math.round(p * 100) + '%', C, C + 12);
      g.shadowBlur = 0;
    };
    requestAnimationFrame(draw);
  }

  setSplashProgress(p) { this.splashProgress = p; }

  hideSplash() { this.el.splash.classList.add('hidden'); }

  /* ------------------------------------------------------------ 界面切换 */
  showMenu(save) {
    this.el.menu.classList.remove('hidden');
    this.el.sceneView.classList.add('hidden');
    this.el.hud.classList.add('hidden');
    this.hideAllModals();
    this.closeShare();
    this.el.menuProgress.textContent = `${t('level')} ${Math.min(LEVELS.length, (save.best || 0) + 1)} / ${LEVELS.length}`;
    this.el.btnSound.textContent = Sound.muted ? t('soundOff') : t('soundOn');
    this.refreshLevelGrid(save);
  }

  showGame() {
    this.el.menu.classList.add('hidden');
    this.el.sceneView.classList.remove('hidden');
    this.el.hud.classList.remove('hidden');
    this.hideAllModals();
  }

  showModal(id) {
    const m = this.el[id];
    if (!m) return;
    this.closeShare();
    this.el.sharePanel.classList.add('hidden');
    m.classList.remove('hidden');
    if (id === 'modalLevels') this.refreshLevelGrid(SDK.load());
  }

  hideModal(id) {
    const m = this.el[id];
    if (m) m.classList.add('hidden');
    const anyOpen = ['modalPause', 'modalWin', 'modalHowto', 'modalLevels']
      .some((k) => !this.el[k].classList.contains('hidden'));
    if (!anyOpen && this.el.splash.classList.contains('hidden')) {
      this.el.sharePanel.classList.remove('hidden');
    }
  }

  hideAllModals() {
    ['modalPause', 'modalWin', 'modalHowto', 'modalLevels'].forEach((k) => this.hideModal(k));
    if (!this.el.splash.classList.contains('hidden')) return;
    this.el.sharePanel.classList.remove('hidden');
  }

  toast(msg) {
    const el = this.el.toast;
    el.textContent = String(msg || '');
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 1700);
  }

  /* ------------------------------------------------------------ HUD */
  buildCards(targets) {
    this.el.hudCards.textContent = '';
    this.cards = targets.map((tg) => {
      const card = document.createElement('div');
      card.className = 'target-card';
      card.setAttribute('aria-label', tg.name);
      const im = document.createElement('img');
      im.src = url('obj-' + tg.id + '.png');
      im.alt = '';
      const cnt = document.createElement('span');
      cnt.className = 'cnt';
      card.appendChild(im); card.appendChild(cnt);
      this.el.hudCards.appendChild(card);
      return { card, cnt, id: tg.id };
    });
  }

  updateHud(s) {
    this.el.hudScene.textContent = s.sceneName;
    this.el.hudDiff.textContent = s.difficulty;
    this.el.badge.textContent = `${t('level')} ${s.level} · ${s.difficulty}`;
    this.el.hudCoins.textContent = String(s.coins);
    this.el.hudFound.textContent = String(s.found);
    this.el.hudTotal.textContent = String(s.total);
    this.el.hintCost.textContent = String(s.hintCost);
    this.el.btnHint.disabled = !s.canHint;
    if (this.cards.length !== s.targets.length || this.cards.some((c, i) => c.id !== s.targets[i].id)) {
      this.buildCards(s.targets);
    }
    s.targets.forEach((tg, i) => {
      const c = this.cards[i];
      if (!c) return;
      c.cnt.textContent = `${tg.got}/${tg.need}`;
      c.card.classList.toggle('done', tg.got >= tg.need);
    });
  }

  popCard(id) {
    const c = this.cards.find((x) => x.id === id);
    if (!c) return;
    c.card.classList.remove('pop');
    void c.card.offsetWidth;
    c.card.classList.add('pop');
  }

  showWin(result) {
    this.el.winBonus.textContent = '+' + result.bonus;
    this.showModal('modalWin');
    if (result.isLast) $('btn-next').textContent = t('menu');
    else $('btn-next').textContent = t('nextLevel');
  }

  /* ------------------------------------------------------------ 分享面板 */
  openShare() {
    this.el.sharePanel.classList.remove('hidden');
    this.el.shareBackdrop.classList.remove('hidden');
    this.el.sharePanel.classList.remove('collapsed');
    this.el.sharePanel.setAttribute('aria-hidden', 'false');
    SDK.track('share_panel_open', {});
  }

  closeShare() {
    this.el.sharePanel.classList.add('collapsed');
    this.el.sharePanel.setAttribute('aria-hidden', 'true');
    this.el.shareBackdrop.classList.add('hidden');
  }

  toggleShare() {
    if (this.el.sharePanel.classList.contains('collapsed')) this.openShare();
    else this.closeShare();
  }

  getNickname() { return cleanNickname(this.el.shareNick.value); }

  /* ------------------------------------------------------------ 其它 */
  checkOrientation() {
    const portrait = window.innerHeight > window.innerWidth * 1.02;
    this.el.rotate.classList.toggle('hidden', !portrait);
    return portrait;
  }

  refreshLanguage() {
    applyI18n(document);
    this._patchPlaceholders();
    this.el.btnSound.textContent = Sound.muted ? t('soundOff') : t('soundOn');
  }

  get guideDom() {
    return {
      layer: this.el.guideLayer, hand: this.el.guideHand, bubble: this.el.guideBubble,
      title: this.el.guideTitle, body: this.el.guideBody,
      skip: this.el.guideSkip, button: this.el.btnGuide,
    };
  }
}

export const UI = new UIController();
export default UI;
