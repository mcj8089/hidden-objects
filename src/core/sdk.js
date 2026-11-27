/**
 * ============================================================================
 * sdk.js —— 站点 SDK 门面（启动链）
 * ----------------------------------------------------------------------------
 * ① 域名锁（本作自己实现，不依赖远程脚本是否加载成功）
 * ② 线上 pipysdk.min.js（带 data-app-id，加载失败自动落本地 src/sdk 源码）
 * ③ 校验线上全局对象形状 + 把域名白名单重新锁死（防止远程下发被放宽）
 * ④ 埋点 / 广告 / 存档 / 分享 统一出口
 *
 * 安全要点：所有 SDK 调用都包在 try/catch 里，SDK 挂了游戏照常跑；
 * 不从 URL / localStorage / 远程配置读取任何可执行代码或跳转地址。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { ADS_CONFIG } from '../../config/ads.config.js';
import { DOMAIN_CONFIG } from '../../config/domains.config.js';
import { DomainLock } from './domainLock.js';
import { Ads } from './ads.js';
import { Save } from './save.js';

const EXPECTED_API = ['ready', 'showRewarded', 'showInterstitial', 'canShowAd',
                      'onAdStart', 'onAdEnd', 'newRun', 'levelCleared', 'gameOver', 'track'];

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/** 等待线上 SDK；超时则注入本地源码（同一份 SDK 的可读源码放在 src/sdk/） */
async function ensurePipySDK() {
  const waitMs = ADS_CONFIG.provider.loadTimeoutMs || 2200;
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline) {
    if (window.PipyGames) return 'remote';
    await sleep(60);
  }
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = ADS_CONFIG.provider.localSource;
    s.setAttribute('data-app-id', GAME_CONFIG.meta.id);
    s.setAttribute('data-app-name', GAME_CONFIG.meta.title);
    s.async = false;
    s.onload = () => resolve(window.PipyGames ? 'local' : 'none');
    s.onerror = () => resolve('none');
    document.head.appendChild(s);
    setTimeout(() => resolve(window.PipyGames ? 'local' : 'none'), 1500);
  });
}

/** 线上脚本只信任约定好的方法集合；缺方法一律降级为空实现 */
function validate(pipy) {
  if (!pipy || typeof pipy !== 'object') return false;
  return EXPECTED_API.every((k) => typeof pipy[k] !== 'undefined');
}

/** 把 SDK 里的域名白名单重新钉死，避免远程/热更新配置把它放宽 */
function pinDomainWhitelist(pipy) {
  try {
    const cfg = pipy.sdk && pipy.sdk.config;
    if (!cfg || !cfg.domain) return;
    const hosts = DOMAIN_CONFIG.allowExact.slice();
    Object.defineProperty(cfg.domain, 'allowedHosts', {
      value: Object.freeze(hosts), writable: false, configurable: false, enumerable: true,
    });
    cfg.domain.redirectUrl = DOMAIN_CONFIG.redirectUrl;
    cfg.domain.redirectDelayMs = DOMAIN_CONFIG.redirectDelay;
    cfg.domain.allowIframe = true;   // 平台详情页用 iframe 承载游戏
    cfg.domain.allowFileProtocol = true;
  } catch (e) { /* 属性不可重定义时忽略 */ }
}

const NOOP = {
  ready: Promise.resolve(), showRewarded: async () => false, showInterstitial: async () => false,
  canShowAd: () => false, onAdStart: () => {}, onAdEnd: () => {}, newRun: () => {},
  levelCleared: () => {}, gameOver: () => {}, track: () => {},
  sdk: { protect: { guardDomain: () => false }, shield: null },
};

class SDKFacade {
  constructor() {
    this.pipy = NOOP;
    this.source = 'none';
    this.ready = false;
    this.events = [];
  }

  async init() {
    const allowed = DomainLock.guard((info) => {
      this.events.push({ event: 'sdk_blocked', ...info, t: Date.now() });
    });
    if (!allowed) return false;

    this.source = await ensurePipySDK();
    if (validate(window.PipyGames)) {
      this.pipy = window.PipyGames;
      pinDomainWhitelist(this.pipy);
      try { this.pipy.sdk.protect.guardDomain(); } catch (e) { /* ignore */ }
      // 广告回调：游戏静音 / 暂停
      try {
        this.pipy.onAdStart(() => Ads.onStart && Ads.onStart());
        this.pipy.onAdEnd(() => Ads.onEnd && Ads.onEnd());
      } catch (e) { /* ignore */ }
    } else {
      this.pipy = NOOP;
      this.source = 'none';
    }
    Ads.bind(ADS_CONFIG.enabled ? this.pipy : null);
    Save.onTamper = (info) => this.track('tamper', info);
    this.ready = true;
    this.track('boot', {
      app: GAME_CONFIG.meta.id, version: GAME_CONFIG.meta.version,
      sdk: this.source, host: location.host || 'file',
    });
    return true;
  }

  /** 埋点：本地环形缓冲 + 转发线上 SDK，任何异常都不冒泡 */
  track(event, data = {}) {
    const rec = { app: GAME_CONFIG.meta.id, event, data, t: Date.now() };
    this.events.push(rec);
    if (this.events.length > 200) this.events.shift();
    try { this.pipy.track(event, data); } catch (e) { /* ignore */ }
    return rec;
  }

  recent(n = 30) { return this.events.slice(-n); }
  newRun() { try { this.pipy.newRun(); } catch (e) { /* ignore */ } Ads.newRun(); }
  levelCleared(p) { try { this.pipy.levelCleared(p); } catch (e) { /* ignore */ } Ads.levelCleared(p); }
  gameOver(p) { try { this.pipy.gameOver(p); } catch (e) { /* ignore */ } Ads.gameOver(p); }
  showRewarded(n) { return Ads.showRewarded(n); }
  showInterstitial(n, c) { return Ads.showInterstitial(n, c); }
  canShowAd(n) { return Ads.canShow(n); }
  save(patch) { return Save.set(patch); }
  load() { return Save.get(); }
}

export const SDK = new SDKFacade();
export default SDK;
