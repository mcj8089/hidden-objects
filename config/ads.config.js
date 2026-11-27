/**
 * ============================================================================
 * ads.config.js —— 广告预设
 * ----------------------------------------------------------------------------
 * 账号未就绪：enabled=false，游戏内不渲染任何广告按钮，所有广告调用自动降级
 * （不弹遮罩、不阻塞流程）。上线拿到广告位 ID 后只改本文件即可。
 * 广告只走 y8bridge / mock / custom，不接 Poki / CrazyGames 等竞品平台 SDK。
 * ============================================================================
 */
export const ADS_CONFIG = Object.freeze({
  enabled: false,
  provider: Object.freeze({
    mode: 'pipysdk',
    sdkUrl: 'https://pipygames.com/sdk/pipysdk.min.js',
    localSource: 'src/sdk/pipysdk.min.js',
    loadTimeoutMs: 2200,
  }),
  /** 广告位（ID 留空 = 未申请；启用前必须填 id） */
  placements: Object.freeze({
    revive: Object.freeze({ id: '', format: 'rewarded', enabled: false, maxPerRun: 1, cooldownMs: 0 }),
    doubleCoins: Object.freeze({ id: '', format: 'rewarded', enabled: false, maxPerRun: 1, cooldownMs: 0 }),
    stageClear: Object.freeze({ id: '', format: 'interstitial', enabled: false, everyNLevels: 3, cooldownMs: 45000 }),
    gameOver: Object.freeze({ id: '', format: 'interstitial', enabled: false, cooldownMs: 60000 }),
    hint: Object.freeze({ id: '', format: 'rewarded', enabled: false, maxPerRun: 2, cooldownMs: 0 }),
  }),
  frequency: Object.freeze({ maxPerGame: 2, cooldownMs: 15000 }),
});

/** 运行时状态（内存态，不落盘） */
export const adState = { shownThisGame: 0, lastShownAt: 0 };

export default ADS_CONFIG;
