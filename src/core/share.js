/**
 * ============================================================================
 * share.js —— 海外主流社媒分享
 * ----------------------------------------------------------------------------
 * 平台：Facebook / X / Reddit / Discord / WhatsApp / Telegram / LinkedIn /
 *       YouTube / TikTok / Instagram（共 10 个）
 * 三条通路：
 *   ① 移动端优先 Web Share API（navigator.share）拉起系统面板；
 *   ② 桌面端打开官方分享 URL，带游戏链接 + 分裂文案；
 *   ③ 无通用网页分享接口的平台：Canvas 合成分享卡片（游戏截图 + 昵称 +
 *      logo + pipygames.com）+ 复制链接 + 自动下载 PNG。
 * 安全：昵称统一清洗并只用于 textContent / fillText / encodeURIComponent，
 *       绝不拼进 innerHTML；链接与文案全部来自配置，不取 location / 查询参数。
 * 所有动作走 SDK 埋点。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { t, getLang } from '../../config/locales.js';
import { image } from './assets.js';
import { SDK } from './sdk.js';
import { Sound } from './audio.js';

export const PLATFORMS = [
  { id: 'facebook', name: 'Facebook', color: '#1877F2', card: false,
    url: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { id: 'x', name: 'X', color: '#15161b', card: false,
    url: (u, txt) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: 'reddit', name: 'Reddit', color: '#FF4500', card: false,
    url: (u, txt) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(txt)}` },
  { id: 'discord', name: 'Discord', color: '#5865F2', card: true },
  { id: 'whatsapp', name: 'WhatsApp', color: '#25D366', card: false,
    url: (u, txt) => `https://api.whatsapp.com/send?text=${encodeURIComponent(txt + ' ' + u)}` },
  { id: 'telegram', name: 'Telegram', color: '#229ED9', card: false,
    url: (u, txt) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: 'linkedin', name: 'LinkedIn', color: '#0A66C2', card: false,
    url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: 'youtube', name: 'YouTube', color: '#FF0000', card: true },
  { id: 'tiktok', name: 'TikTok', color: '#010101', card: true },
  { id: 'instagram', name: 'Instagram', color: '#E4405F', card: true },
];

/** 品牌矢量图标（完整造型 path，非几何占位图形） */
export const ICON_PATHS = {
  facebook: 'M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z',
  x: 'M17.53 3H20.5l-6.52 7.45L21.5 21h-6.04l-4.73-6.18L5.36 21H2.38l6.97-7.97L2.5 3h6.2l4.28 5.66L17.53 3Zm-1.06 16.2h1.67L7.68 4.7H5.9l10.57 14.5Z',
  reddit: 'M22 12.14c0-1.1-.9-2-2-2-.55 0-1.04.22-1.4.58a9.8 9.8 0 0 0-5.14-1.5l.95-3.02 2.6.61a1.72 1.72 0 1 0 .17-1.02l-3-.7a.5.5 0 0 0-.58.33l-1.16 3.7a9.9 9.9 0 0 0-5.4 1.5 2 2 0 0 0-1.35-.53 1.99 1.99 0 0 0-.9 3.77c-.05.26-.09.52-.09.8 0 3.3 3.72 6 8.3 6s8.3-2.7 8.3-6c0-.27-.03-.53-.09-.79.48-.35.79-.9.79-1.53Zm-13.97 1.4a1.4 1.4 0 1 1 2.8 0 1.4 1.4 0 0 1-2.8 0Zm8.1 4.32c-1.02 1.02-2.98 1.1-3.56 1.1-.58 0-2.54-.08-3.56-1.1a.39.39 0 0 1 .55-.55c.64.64 2.02.87 3 .87.99 0 2.37-.23 3.01-.87a.39.39 0 0 1 .55.55Zm-.24-2.9a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Z',
  discord: 'M20.32 5.36A19.8 19.8 0 0 0 15.44 3.8a.06.06 0 0 0-.07.03c-.2.37-.43.85-.59 1.23a18.3 18.3 0 0 0-5.5 0c-.16-.39-.4-.86-.6-1.23a.06.06 0 0 0-.07-.03A19.7 19.7 0 0 0 3.68 5.36a.05.05 0 0 0-.03.02C1.56 8.46 1 11.5 1.26 14.5c0 .02.02.04.03.05a19.9 19.9 0 0 0 6.02 3.05.07.07 0 0 0 .07-.03c.46-.63.87-1.3 1.22-2a.06.06 0 0 0-.03-.09c-.65-.24-1.27-.54-1.86-.87a.06.06 0 0 1-.03-.08l.37-.29a.05.05 0 0 1 .06-.01 14.2 14.2 0 0 0 12.06 0 .05.05 0 0 1 .05 0l.38.3a.06.06 0 0 1-.03.1c-.6.33-1.22.62-1.87.86a.06.06 0 0 0-.03.09c.36.7.78 1.37 1.23 2a.06.06 0 0 0 .07.02 19.7 19.7 0 0 0 6.04-3.04.06.06 0 0 0 .03-.05c.32-3.45-.55-6.46-2.32-9.12a.04.04 0 0 0-.02-.02ZM8.02 12.34c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.2 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.38 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.2 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z',
  whatsapp: 'M12.04 2a9.9 9.9 0 0 0-8.5 14.94L2 22l5.2-1.5A9.9 9.9 0 1 0 12.04 2Zm5.77 14.06c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-2.92-.61a11.2 11.2 0 0 1-4.54-4.03c-.6-.94-.9-1.94-.9-2.55 0-.62.32-1.2.7-1.55.36-.35.6-.44.86-.44h.62c.2 0 .47-.07.7.55l.94 2.3c.08.18.13.4-.02.6l-.42.56c-.14.17-.29.28-.13.55.17.28.75 1.24 1.6 2 1.1.99 2.03 1.3 2.32 1.44.29.15.46.12.63-.07l.9-1.05c.2-.24.4-.17.65-.08l1.9.9c.28.13.46.2.53.32.06.11.06.66-.18 1.32Z',
  telegram: 'M21.94 4.6 18.9 19.2c-.23 1.02-.84 1.27-1.7.79l-4.7-3.47-2.27 2.19c-.25.25-.46.46-.94.46l.34-4.79 8.72-7.88c.38-.34-.08-.53-.59-.19L7.05 13.11l-4.64-1.45c-1.01-.32-1.03-1.01.21-1.5L20.63 3.1c.84-.3 1.58.2 1.31 1.5Z',
  linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13Zm1.78 13.02H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
  youtube: 'M23 12s0-3.4-.43-5.02a2.51 2.51 0 0 0-1.77-1.77C19.18 4.78 12 4.78 12 4.78s-7.18 0-8.8.43A2.51 2.51 0 0 0 1.43 6.98C1 8.6 1 12 1 12s0 3.4.43 5.02c.24.87.9 1.54 1.77 1.77 1.62.43 8.8.43 8.8.43s7.18 0 8.8-.43a2.51 2.51 0 0 0 1.77-1.77C23 15.4 23 12 23 12Zm-13 3.27V8.73L15.5 12 10 15.27Z',
  tiktok: 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.9 2.9 0 1 1-2.9-2.9c.3 0 .59.05.86.13V9.35a6.34 6.34 0 0 0-.86-.06 6.34 6.34 0 1 0 6.34 6.34V9.53a8.16 8.16 0 0 0 4.78 1.52v-3.4a4.85 4.85 0 0 1-1-.96Z',
  instagram: 'M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16Zm0 3.68a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32Zm0 10.16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z',
};

/** 昵称清洗：去掉控制字符、裁长度，只用于安全输出通道 */
export function cleanNickname(v) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, 24);
}

class ShareManager {
  constructor() {
    this.snapshotProvider = null;
    this.cardDataProvider = null;
    this.onToast = null;
  }

  hook(fn) { this.onToast = fn; }
  setSnapshot(fn) { this.snapshotProvider = fn; }
  setCardData(fn) { this.cardDataProvider = fn; }

  get pageUrl() { return GAME_CONFIG.meta.shareUrl; }
  get title() { return getLang() === 'zh' ? GAME_CONFIG.meta.titleZh : GAME_CONFIG.meta.title; }

  buildText(nickname) {
    const n = cleanNickname(nickname);
    return n ? t('shareText', { name: n }) : t('shareTextNoName');
  }

  _track(event, data) { SDK.track(event, data); }
  _toast(key) { if (this.onToast) this.onToast(t(key)); }

  _isTouch() { return ('ontouchstart' in window) || navigator.maxTouchPoints > 0; }

  /** 分享主入口：'native' | 'url' | 'card' | 'fail' */
  async share(platformId, nickname) {
    const p = PLATFORMS.find((x) => x.id === platformId);
    if (!p) return 'fail';
    const text = this.buildText(nickname);
    this._track('share_click', { platform: platformId, hasNick: !!cleanNickname(nickname) });
    Sound.play('share', 0.7);

    if (this._isTouch() && navigator.share && !p.card) {
      try {
        await navigator.share({ title: this.title, text, url: this.pageUrl });
        this._track('share_result', { platform: platformId, result: 'native' });
        return 'native';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'native';
      }
    }

    if (p.card) {
      try { await this.makeCard(nickname, true); } catch (e) { /* 卡片失败也要把链接复制出去 */ }
      await this.copy(`${text} ${this.pageUrl}`);
      this._track('share_result', { platform: platformId, result: 'card' });
      this._toast('shareCardSaved');
      return 'card';
    }

    try {
      window.open(p.url(this.pageUrl, text), '_blank', 'noopener,noreferrer,width=680,height=640');
      this._track('share_result', { platform: platformId, result: 'url' });
      return 'url';
    } catch (e) {
      await this.copy(`${text} ${this.pageUrl}`);
      return 'fail';
    }
  }

  async copy(text) {
    const done = () => {
      this._track('share_result', { platform: 'clipboard', result: 'copied' });
      this._toast('shareCopied');
    };
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        done();
        return true;
      }
    } catch (e) { /* 落到 execCommand */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      done();
      return true;
    } catch (e) { return false; }
  }

  _loadImg(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }

  _roundRect(g, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  /** 900x1200 分享卡片：真实游戏截图 + 昵称 + logo + 站点 + 战绩 */
  async makeCard(nickname, autoDownload = false) {
    const CW = 900, CH = 1200;
    const cv = document.createElement('canvas');
    cv.width = CW; cv.height = CH;
    const g = cv.getContext('2d');

    const bg = g.createLinearGradient(0, 0, CW, CH);
    bg.addColorStop(0, '#241145'); bg.addColorStop(0.5, '#123453'); bg.addColorStop(1, '#3a1638');
    g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
    // 光斑（程序绘制的氛围层，不用纯色背景）
    for (let i = 0; i < 22; i++) {
      const x = (i * 173) % CW, y = (i * 277) % CH;
      const r = 40 + (i % 5) * 26;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(255,214,120,0.10)');
      rg.addColorStop(1, 'rgba(255,214,120,0)');
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.font = '900 78px Impact, "Arial Black", sans-serif';
    g.strokeStyle = 'rgba(12,8,34,0.9)'; g.lineWidth = 14;
    g.strokeText(this.title.toUpperCase(), CW / 2, 128);
    const tg = g.createLinearGradient(0, 70, 0, 140);
    tg.addColorStop(0, '#fff2c6'); tg.addColorStop(1, '#ffb53e');
    g.fillStyle = tg; g.fillText(this.title.toUpperCase(), CW / 2, 128);

    /* 游戏截图 */
    let snap = null;
    try {
      const data = this.snapshotProvider && this.snapshotProvider();
      if (data) snap = await this._loadImg(data);
    } catch (e) { /* 画布被污染时跳过截图，卡片照样生成 */ }
    const ix = 52, iy = 190, iw = CW - 104, ih = 560;
    g.save();
    this._roundRect(g, ix, iy, iw, ih, 32); g.clip();
    if (snap) {
      const s = Math.max(iw / snap.width, ih / snap.height);
      g.drawImage(snap, ix + (iw - snap.width * s) / 2, iy + (ih - snap.height * s) / 2,
                  snap.width * s, snap.height * s);
    } else {
      const bgIm = image('bg-02-winter.jpg');
      if (bgIm && bgIm.complete && bgIm.naturalWidth) {
        const s = Math.max(iw / bgIm.width, ih / bgIm.height);
        g.drawImage(bgIm, ix + (iw - bgIm.width * s) / 2, iy + (ih - bgIm.height * s) / 2,
                    bgIm.width * s, bgIm.height * s);
      }
    }
    g.restore();
    g.strokeStyle = '#f5c86a'; g.lineWidth = 9;
    this._roundRect(g, ix, iy, iw, ih, 32); g.stroke();

    /* 徽章 logo */
    try {
      const em = image('emblem.png');
      if (em && em.complete && em.naturalWidth) {
        g.drawImage(em, CW / 2 - 88, 752, 176, 176);
      }
    } catch (e) { /* ignore */ }

    /* 分裂文案 */
    const n = cleanNickname(nickname);
    const invite = n ? `@${n}` : this.title;
    g.font = '800 44px "Trebuchet MS", Arial, sans-serif';
    g.strokeStyle = 'rgba(12,8,34,0.95)'; g.lineWidth = 9;
    g.strokeText(invite, CW / 2, 986);
    g.fillStyle = '#ffd977'; g.fillText(invite, CW / 2, 986);

    /* 战绩 */
    const d = (this.cardDataProvider && this.cardDataProvider()) || {};
    const stat = getLang() === 'zh'
      ? `第 ${d.level || 1} 关 · 已找到 ${d.found || 0} 件`
      : `Level ${d.level || 1} · ${d.found || 0} found`;
    g.font = '700 34px "Trebuchet MS", Arial, sans-serif';
    g.fillStyle = '#dff1ff'; g.fillText(stat, CW / 2, 1042);

    /* 站点条 */
    g.fillStyle = '#f3c05a';
    this._roundRect(g, 120, 1080, CW - 240, 78, 39); g.fill();
    g.fillStyle = '#241145';
    g.font = '900 42px "Trebuchet MS", Arial, sans-serif';
    g.fillText('pipygames.com', CW / 2, 1133);

    const dataURL = cv.toDataURL('image/png');
    if (autoDownload) {
      const a = document.createElement('a');
      a.href = dataURL;
      a.download = `${GAME_CONFIG.meta.id}-share-card.png`;
      a.click();
    }
    this._track('share_card', { hasNick: !!n });
    return dataURL;
  }
}

export const Share = new ShareManager();
export default Share;
