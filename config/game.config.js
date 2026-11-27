/**
 * ============================================================================
 * game.config.js —— 全局数值与运行参数（唯一真源）
 * ----------------------------------------------------------------------------
 * 手感、判定、经济、动画时长全部集中在这里，游戏逻辑只读不写。
 * 改这里即可调难度，不用碰 src/。
 * ============================================================================
 */
export const GAME_CONFIG = {
  meta: {
    id: 'hidden-objects',
    version: '1.0.0',
    title: 'Hidden Objects',
    titleZh: '寻物奇境',
    site: 'pipygames.com',
    siteUrl: 'https://pipygames.com/game/hidden-objects',
    shareUrl: 'https://pipygames.com/game/hidden-objects',
    cover: 'https://pipygames.com/game/hidden-objects/assets/images/og-cover.jpg',
  },

  /* 语言：默认英文；仅由本配置 + 可选 URL 参数控制，游戏内不出现语言切换按钮 */
  language: 'en',
  allowUrlLang: true,

  /* 舞台逻辑分辨率（画布按这个坐标系布局，再等比缩放到窗口） */
  view: { width: 1600, height: 900 },
  /* 场景区占屏幕高度比例，其余给底部 HUD */
  sceneHeightRatio: 0.735,

  /* 判定：命中半径 = 物件外接半径 × 该系数；触屏额外放宽 */
  hit: {
    radiusScale: 0.62,
    touchExtraPx: 14,
    /** 拖动超过该像素数视为平移而不是点击 */
    dragThresholdPx: 9,
    /** 同一物件被连续点击的防抖 */
    doubleClickGuardMs: 180,
  },

  /* 缩放 / 平移手感（对齐原作双指缩放 + 滚轮） */
  camera: {
    minZoom: 1,
    maxZoom: 2.6,
    wheelStep: 0.0016,
    pinchLerp: 0.22,
    panDamping: 0.82,
    resetOnLevelStart: true,
  },

  /* 隐藏物件在场景中的尺寸（相对 1600x900 逻辑画布） */
  objects: {
    minSizePx: 42,
    maxSizePx: 70,
    minAlpha: 0.92,
    maxAlpha: 1,
    maxRotationDeg: 26,
    /** 两个物件中心最小间距（px），避免重叠导致判定歧义 */
    minGapPx: 68,
    /** 边缘安全带，防止被裁切 */
    safeArea: { x: 0.055, y: 0.075 },
    /** 每关额外撒的干扰物（非目标种类） */
    decoysPerLevel: 14,
    /** 前景遮挡件数量，部分压住目标物形成「藏」的感觉 */
    occludersPerLevel: 6,
    /** 环境漂浮粒子数量 */
    particlesPerLevel: 24,
  },

  /* 经济与提示 */
  economy: {
    startingCoins: 120,
    hintCost: 50,
    hintRevealMs: 2600,
    coinPerFound: 2,
    coinLevelBonus: 20,
    coinPerfectBonus: 15,
  },

  /* 动画 / 反馈时长 */
  fx: {
    foundRingMs: 620,
    foundBurstMs: 520,
    perfectTextMs: 900,
    wrongRippleMs: 420,
    hudPopMs: 260,
    levelFadeMs: 420,
    splashMinMs: 1900,
  },

  /* 引导 */
  guide: {
    enabled: true,
    storageKey: 'ho_guide_done',
    steps: 2,
  },

  debug: {
    showConsole: false,
    /** 挂载 window.__HO_DEV__ 便于自动化验收，不影响正常玩家 */
    exposeDevApi: true,
  },
};

export default GAME_CONFIG;
