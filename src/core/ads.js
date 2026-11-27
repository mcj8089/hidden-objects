/**
 * ============================================================================
 * ads.js —— 广告预设接线（游戏侧）
 * ----------------------------------------------------------------------------
 * 账号未就绪时 ADS_CONFIG.enabled=false：
 *   - 不渲染任何广告按钮；
 *   - 所有调用直接返回「不可用」，流程自动降级（不弹遮罩、不等待、不阻塞）；
 *   - 仍然保留完整频控 / 冷却 / 广告位配置，填 ID 并打开开关即可上线。
 * 只接 y8bridge / mock / custom，不接 Poki / CrazyGames 等竞品 SDK。
 * ============================================================================
 */
import { ADS_CONFIG, adState } from '../../config/ads.config.js';

class AdsManager {
  constructor() {
    this.pipy = null;
    this.onStart = null;
    this.onEnd = null;
  }

  bind(pipy) {
    this.pipy = pipy || null;
    if (!this.available) return;
    try {
      this.pipy.onAdStart(() => { if (this.onStart) this.onStart(); });
      this.pipy.onAdEnd(() => { if (this.onEnd) this.onEnd(); });
    } catch (e) { /* ignore */ }
  }

  /** 总开关 + 广告位开关 + 频率，三者全过才算可用 */
  get available() {
    return !!(ADS_CONFIG.enabled && this.pipy);
  }

  canShow(name) {
    if (!this.available) return false;
    const p = ADS_CONFIG.placements[name];
    if (!p || !p.enabled || !p.id) return false;
    if (adState.shownThisGame >= ADS_CONFIG.frequency.maxPerGame) return false;
    if (Date.now() - adState.lastShownAt < ADS_CONFIG.frequency.cooldownMs) return false;
    try { return !!this.pipy.canShowAd(name); } catch (e) { return false; }
  }

  async showRewarded(name) {
    if (!this.canShow(name)) return false;
    try {
      const ok = await this.pipy.showRewarded(name);
      this._mark();
      return ok === true;
    } catch (e) { return false; }
  }

  async showInterstitial(name, ctx) {
    if (!this.canShow(name)) return false;
    try {
      await this.pipy.showInterstitial(name, ctx || {});
      this._mark();
      return true;
    } catch (e) { return false; }
  }

  newRun() {
    adState.shownThisGame = 0;
    if (this.pipy) { try { this.pipy.newRun(); } catch (e) { /* ignore */ } }
  }

  levelCleared(payload) {
    if (this.pipy) { try { this.pipy.levelCleared(payload); } catch (e) { /* ignore */ } }
  }

  gameOver(payload) {
    if (this.pipy) { try { this.pipy.gameOver(payload); } catch (e) { /* ignore */ } }
  }

  _mark() {
    adState.shownThisGame++;
    adState.lastShownAt = Date.now();
  }
}

export const Ads = new AdsManager();
export default Ads;
