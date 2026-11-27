/**
 * ============================================================================
 * locales.js —— 双语文案（en / zh）
 * ----------------------------------------------------------------------------
 * 语言只由 config/game.config.js 的 language 决定（可选 ?lang= 覆盖），
 * 同一页面只渲染一种语言；游戏内没有任何语言切换按钮。
 * t() 只查当前字典，找不到就返回键名，绝不回退到另一种语言造成混排。
 * ============================================================================
 */
import { GAME_CONFIG } from './game.config.js';

export const LOCALES = {
  en: {
    brand: 'pipygames.com',
    titleLine1: 'HIDDEN',
    titleLine2: 'OBJECTS',
    splashHint: 'Opening the atlas...',
    splashLoading: 'Preparing hidden worlds',
    menuTagline: 'A world of secrets in every scene',
    play: 'PLAY',
    continue: 'CONTINUE',
    howto: 'HOW TO PLAY',
    share: 'SHARE',
    levels: 'LEVELS',
    soundOn: 'Sound: ON',
    soundOff: 'Sound: OFF',
    resetSave: 'Reset progress',
    resetConfirm: 'Reset all progress?',

    back: 'Back',
    pause: 'Pause',
    guide: 'Guide',
    level: 'Level',
    coins: 'Coins',
    hint: 'Hint',
    found: 'Found',
    targetLabel: 'Find',

    diff_easy: 'Easy',
    diff_normal: 'Normal',
    diff_tricky: 'Tricky',
    diff_expert: 'Expert',

    guide1Title: 'Tap what you see',
    guide1Body: 'Spot an item from the list below and tap it in the scene.',
    guide2Title: 'Watch the cards',
    guide2Body: 'Each card counts how many are still hidden. Clear them all to win.',
    guideSkip: 'Skip',
    guideDone: 'Nice! You are ready.',
    guideBtn: '?',

    howtoTitle: 'HOW TO PLAY',
    howto1: 'Look at the four item cards at the bottom of the screen.',
    howto2: 'Find every matching object hidden in the illustrated scene and tap it.',
    howto3: 'Pinch or scroll to zoom in, then drag to pan around busy areas.',
    howto4: 'Stuck? Spend coins on a hint to reveal one hidden object.',
    howto5: 'Clear all four cards to finish the level and unlock the next scene.',
    howtoClose: 'GOT IT',

    perfect: 'Perfect!',
    great: 'Great!',
    excellent: 'Excellent!',
    amazing: 'Amazing!',
    wrong: 'Not here',
    noCoins: 'Not enough coins',
    hintUsed: 'One item revealed',
    levelComplete: 'LEVEL COMPLETE',
    allFound: 'You found every hidden object!',
    reward: 'Reward',
    nextLevel: 'NEXT LEVEL',
    replay: 'REPLAY',
    menu: 'MAIN MENU',
    paused: 'PAUSED',
    resume: 'RESUME',
    restart: 'RESTART',
    quit: 'QUIT TO MENU',
    levelSelect: 'SELECT LEVEL',
    locked: 'Locked',

    shareTitle: 'SHARE & CHALLENGE',
    shareSubtitle: 'Invite a friend to beat your score',
    shareNickname: 'Your nickname (optional)',
    sharePlaceholder: 'e.g. Alex',
    shareGo: 'SHARE NOW',
    shareCard: 'SAVE SHARE CARD',
    shareCopied: 'Link copied!',
    shareCardSaved: 'Card saved!',
    shareText: '@{name} invites you to play Hidden Objects!',
    shareTextNoName: 'Come play Hidden Objects with me!',
    shareExpand: 'More platforms',
    close: 'CLOSE',
    cancel: 'CANCEL',

    lockTitle: 'This game is only available on pipygames.com',
    lockBody: 'You will be redirected to the official site shortly.',
    lockRedirect: 'Redirecting in {n}s',

    rotateTitle: 'Please rotate your device',
    rotateBody: 'Hidden Objects is designed for landscape screens.',

    /* 场景名 */
    scene_lantern: 'Lantern Night Market',
    scene_winter: 'Frost Carnival',
    scene_coral: 'Coral Ruins',
    scene_forest: 'Forest Faire',
    scene_skyport: 'Cloud Skyport',
    scene_candy: 'Confection Town',
    scene_bazaar: 'Desert Bazaar',
    scene_pirate: 'Pirate Cove',
    scene_museum: 'Curio Museum',
    scene_sakura: 'Sakura Gardens',

    /* 物件名 */
    obj_watch: 'Pocket Watch', obj_candycane: 'Candy Cane', obj_teapot: 'Teapot',
    obj_satchel: 'Satchel', obj_star: 'Star Badge', obj_cupcake: 'Cupcake',
    obj_key: 'Brass Key', obj_mushroom: 'Toadstool', obj_potion: 'Potion Bottle',
    obj_scarf: 'Knit Scarf', obj_horse: 'Rocking Horse', obj_bell: 'Silver Bell',
    obj_fan: 'Paper Fan', obj_honey: 'Honey Jar', obj_frog: 'Tree Frog',
    obj_compass: 'Compass', obj_quill: 'Feather Quill', obj_ring: 'Ruby Ring',
    obj_shell: 'Seashell', obj_boat: 'Paper Boat', obj_lantern: 'Paper Lantern',
    obj_acorn: 'Acorn', obj_knight: 'Chess Knight', obj_cookie: 'Cookie',
    obj_kite: 'Kite', obj_magnifier: 'Magnifier', obj_crown: 'Crown',
    obj_fish: 'Goldfish', obj_mitten: 'Mitten', obj_musicbox: 'Music Box',
  },

  zh: {
    brand: 'pipygames.com',
    titleLine1: '寻物',
    titleLine2: '奇境',
    splashHint: '正在翻开图鉴……',
    splashLoading: '正在准备隐藏世界',
    menuTagline: '每一幅画里，都藏着一个世界',
    play: '开始游戏',
    continue: '继续游戏',
    howto: '玩法说明',
    share: '分享',
    levels: '关卡',
    soundOn: '声音：开',
    soundOff: '声音：关',
    resetSave: '重置进度',
    resetConfirm: '确定清空全部进度吗？',

    back: '返回',
    pause: '暂停',
    guide: '引导',
    level: '关卡',
    coins: '金币',
    hint: '提示',
    found: '已找到',
    targetLabel: '寻找',

    diff_easy: '轻松',
    diff_normal: '普通',
    diff_tricky: '进阶',
    diff_expert: '专家',

    guide1Title: '点到你看见的东西',
    guide1Body: '在画面里找到下方清单中的物品，轻点它即可。',
    guide2Title: '留意目标卡片',
    guide2Body: '每张卡片会显示还差几个没找到，全部找齐即过关。',
    guideSkip: '跳过',
    guideDone: '很好，出发吧！',
    guideBtn: '？',

    howtoTitle: '玩法说明',
    howto1: '先看屏幕下方的四张物品卡片。',
    howto2: '在插画场景中找到所有对应物品并轻点它们。',
    howto3: '双指捏合或滚轮可以放大，拖动可以查看画面各处。',
    howto4: '找不到？花一点金币用提示，高亮一个隐藏物品。',
    howto5: '清空四张卡片即可过关，解锁下一幅场景。',
    howtoClose: '知道了',

    perfect: '完美！',
    great: '漂亮！',
    excellent: '太棒了！',
    amazing: '厉害！',
    wrong: '这里没有',
    noCoins: '金币不足',
    hintUsed: '已高亮一个物品',
    levelComplete: '关卡完成',
    allFound: '所有隐藏物都找到了！',
    reward: '奖励',
    nextLevel: '下一关',
    replay: '再玩一次',
    menu: '返回主菜单',
    paused: '已暂停',
    resume: '继续',
    restart: '重新开始',
    quit: '退出到主菜单',
    levelSelect: '选择关卡',
    locked: '未解锁',

    shareTitle: '分享并挑战',
    shareSubtitle: '邀请好友来超越你的成绩',
    shareNickname: '你的昵称（可选）',
    sharePlaceholder: '例如：小明',
    shareGo: '立即分享',
    shareCard: '保存分享卡片',
    shareCopied: '链接已复制！',
    shareCardSaved: '卡片已保存！',
    shareText: '@{name} 邀请你来玩《寻物奇境》！',
    shareTextNoName: '快来和我一起玩《寻物奇境》！',
    shareExpand: '更多平台',
    close: '关闭',
    cancel: '取消',

    lockTitle: '本游戏仅在 pipygames.com 提供',
    lockBody: '即将为你跳转到官方站点。',
    lockRedirect: '{n} 秒后跳转',

    rotateTitle: '请横屏游玩',
    rotateBody: '《寻物奇境》为横屏画面设计。',

    scene_lantern: '灯夜集市',
    scene_winter: '冰雪嘉年华',
    scene_coral: '珊瑚遗迹',
    scene_forest: '森林秘市',
    scene_skyport: '云港空站',
    scene_candy: '甜糖小镇',
    scene_bazaar: '沙漠集市',
    scene_pirate: '海盗港湾',
    scene_museum: '奇珍博物馆',
    scene_sakura: '樱庭花园',

    obj_watch: '怀表', obj_candycane: '拐杖糖', obj_teapot: '茶壶',
    obj_satchel: '皮挎包', obj_star: '金星章', obj_cupcake: '纸杯蛋糕',
    obj_key: '铜钥匙', obj_mushroom: '红蘑菇', obj_potion: '药水瓶',
    obj_scarf: '针织围巾', obj_horse: '摇摇木马', obj_bell: '银铃',
    obj_fan: '折扇', obj_honey: '蜂蜜罐', obj_frog: '树蛙',
    obj_compass: '罗盘', obj_quill: '羽毛笔', obj_ring: '红宝石戒指',
    obj_shell: '海螺', obj_boat: '纸船', obj_lantern: '红灯笼',
    obj_acorn: '橡果', obj_knight: '白马棋子', obj_cookie: '曲奇',
    obj_kite: '风筝', obj_magnifier: '放大镜', obj_crown: '王冠',
    obj_fish: '金鱼', obj_mitten: '毛线手套', obj_musicbox: '音乐盒',
  },
};

let _lang = 'en';

/** 初始化语言：配置优先，URL 参数仅在 allowUrlLang 开启时生效 */
export function initLang() {
  let l = String(GAME_CONFIG.language || 'en').toLowerCase();
  if (GAME_CONFIG.allowUrlLang) {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q && LOCALES[q.toLowerCase()]) l = q.toLowerCase();
    } catch (e) { /* file:// 下 URLSearchParams 仍可用；异常忽略 */ }
  }
  _lang = LOCALES[l] ? l : 'en';
  try { document.documentElement.lang = _lang === 'zh' ? 'zh-CN' : 'en'; } catch (e) { /* ignore */ }
  return _lang;
}

/** 模块加载即确定语言，保证 UI 单例构造时拿到的就是最终语言（不会混排） */
export const ACTIVE_LANG = initLang();

export function getLang() { return _lang; }

/** 只查当前语言字典；{name} 形式占位符替换 */
export function t(key, params) {
  const dict = LOCALES[_lang] || LOCALES.en;
  let s = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
  if (params) {
    for (const k in params) {
      if (Object.prototype.hasOwnProperty.call(params, k)) {
        s = s.split('{' + k + '}').join(String(params[k]));
      }
    }
  }
  return s;
}

/** 把页面内所有 data-i18n 元素刷成当前语言（textContent，杜绝 HTML 注入） */
export function applyI18n(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
  });
  scope.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });
}
