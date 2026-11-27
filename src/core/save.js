/**
 * ============================================================================
 * save.js —— 本地存档 + 防篡改校验
 * ----------------------------------------------------------------------------
 * 存档结构 { v, d, s }：s = 带盐混淆的校验和。读档时校验不通过即视为被改，
 * 丢弃并回到默认值，同时通过 SDK 上报 tamper 事件（不弹窗打断玩家）。
 * 另做数值合法性钳制：等级 / 金币 / 关卡进度都有硬上限，防直接改内存刷值。
 * 说明：纯前端存档不可能做到密码学级防作弊，真正的强校验需要服务端；
 *       这里的目标是挡住「打开 DevTools 随手改 localStorage」这一类低成本篡改。
 * ============================================================================
 */
const KEY = 'ho_save_v1';
const SALT = 'H0-4t1as-v1-9f3c';   // 构建期常量，非密钥，仅提高随手篡改成本

export const DEFAULT_SAVE = Object.freeze({
  level: 0,
  coins: 120,
  best: 0,
  foundTotal: 0,
  levelsCleared: 0,
  soundOff: false,
});

const GUARD = Object.freeze({ level: 59, best: 59, coins: 1e7, foundTotal: 1e8, levelsCleared: 1e6 });

function sign(obj) {
  let h1 = 2166136261 >>> 0;
  let h2 = 0x9e3779b9 >>> 0;
  const s = SALT + JSON.stringify(obj);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 2246822519) >>> 0;
    h2 = ((h2 << 13) | (h2 >>> 19)) >>> 0;
  }
  h1 ^= h1 >>> 16; h1 = Math.imul(h1, 0x85ebca6b) >>> 0; h1 ^= h1 >>> 13;
  return (h1 ^ h2).toString(36);
}

function clamp(data) {
  const out = { ...DEFAULT_SAVE };
  for (const k of Object.keys(DEFAULT_SAVE)) {
    const v = data[k];
    if (typeof DEFAULT_SAVE[k] === 'boolean') {
      if (typeof v === 'boolean') out[k] = v;
    } else if (Number.isFinite(v) && v >= 0) {
      out[k] = Math.min(GUARD[k] != null ? GUARD[k] : v, Math.floor(v));
    }
  }
  out.level = Math.min(out.level, out.best, 59);
  return out;
}

class SaveManager {
  constructor() {
    this.onTamper = null;
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const box = JSON.parse(raw);
      if (!box || box.v !== 1 || !box.d || typeof box.s !== 'string') return { ...DEFAULT_SAVE };
      if (sign(box.d) !== box.s) {
        if (this.onTamper) this.onTamper({ type: 'save' });
        return { ...DEFAULT_SAVE };
      }
      return clamp(box.d);
    } catch (e) {
      return { ...DEFAULT_SAVE };
    }
  }

  get() { return { ...this.data }; }

  set(patch) {
    this.data = clamp({ ...this.data, ...(patch || {}) });
    this.flush();
    return this.get();
  }

  flush() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, d: this.data, s: sign(this.data) }));
    } catch (e) { /* 隐私模式 / 配额满：静默降级为内存存档 */ }
  }

  reset() {
    this.data = { ...DEFAULT_SAVE };
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    return this.get();
  }
}

export const Save = new SaveManager();
export default Save;
