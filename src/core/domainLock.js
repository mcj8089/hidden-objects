/**
 * ============================================================================
 * domainLock.js —— 域名锁（第一道，也是最硬的一道）
 * ----------------------------------------------------------------------------
 * 未授权域名：不初始化游戏逻辑，直接盖一层风格统一的提示 + 3 秒倒计时跳转。
 * 配置只读（Object.freeze），无 debugBypass、无端口白名单等可被利用的旁路。
 * SDK 侧还会再调一次 protect.guardDomain() 做纵深防御。
 * ============================================================================
 */
import { DOMAIN_CONFIG, isAllowedHost } from '../../config/domains.config.js';
import { t } from '../../config/locales.js';

class DomainLockImpl {
  /** 当前环境是否被授权 */
  check() {
    if (!DOMAIN_CONFIG.enabled) return true;
    if (DOMAIN_CONFIG.allowFileProtocol && location.protocol === 'file:') return true;
    return isAllowedHost(location.hostname);
  }

  /** 未授权时拦截。返回 true 表示放行 */
  guard(report) {
    if (this.check()) return true;
    const seconds = Math.max(1, Math.round((DOMAIN_CONFIG.redirectDelay || 3000) / 1000));
    if (typeof report === 'function') {
      try { report({ host: location.host, seconds }); } catch (e) { /* ignore */ }
    }
    this.showOverlay(seconds);
    return false;
  }

  showOverlay(seconds) {
    const el = document.createElement('div');
    el.className = 'lock-screen';
    el.innerHTML = `
      <div class="lock-card">
        <div class="lock-emblem"></div>
        <div class="lock-title"></div>
        <div class="lock-body"></div>
        <div class="lock-count"></div>
        <div class="lock-brand">pipygames.com</div>
      </div>`;
    // 全部走 textContent，绝不拼未经转义的字符串进 innerHTML
    el.querySelector('.lock-title').textContent = t('lockTitle');
    el.querySelector('.lock-body').textContent = t('lockBody');
    const cnt = el.querySelector('.lock-count');
    cnt.textContent = t('lockRedirect', { n: seconds });
    document.body.appendChild(el);
    let left = seconds;
    const timer = setInterval(() => {
      left--;
      cnt.textContent = t('lockRedirect', { n: Math.max(0, left) });
      if (left <= 0) clearInterval(timer);
    }, 1000);
    setTimeout(() => {
      try { location.replace(DOMAIN_CONFIG.redirectUrl); }
      catch (e) { location.href = DOMAIN_CONFIG.redirectUrl; }
    }, DOMAIN_CONFIG.redirectDelay);
  }
}

export const DomainLock = new DomainLockImpl();
export default DomainLock;
