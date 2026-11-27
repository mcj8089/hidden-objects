/**
 * ============================================================================
 * scene.js —— 场景渲染器（Canvas 2D）
 * ----------------------------------------------------------------------------
 * 逻辑坐标系固定 1600x900，按 cover 适配任意横屏窗口；关卡布局按
 * visibleRect() 生成，保证任何宽高比下目标物都不会被裁出屏幕。
 * 绘制层次：场景底图 → 暗角 → 干扰物/目标物 → 前景遮挡件 → 漂浮粒子
 *          → 命中光环 / 提示光圈 / 错误涟漪 / 飘字 → 边缘压暗。
 * 支持滚轮 / 双指缩放 + 拖拽平移，命中判定用逆变换回逻辑坐标，和绘制严格同源。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { image } from '../core/assets.js';
import { mulberry32 } from '../core/prng.js';

const W = GAME_CONFIG.view.width;    // 1600
const H = GAME_CONFIG.view.height;   // 900

export class SceneRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.viewW = 1; this.viewH = 1; this.dpr = 1;
    this.scale = 1; this.offX = 0; this.offY = 0;
    this.zoom = 1; this.panX = 0; this.panY = 0;
    this.level = null;
    this.layout = null;
    this.effects = [];       // 命中涟漪 / 飘字
    this.hintItem = null;
    this.hintUntil = 0;
    this.t = 0;
  }

  resize(cssW, cssH, dpr) {
    this.viewW = Math.max(1, cssW);
    this.viewH = Math.max(1, cssH);
    this.dpr = Math.min(2, Math.max(1, dpr || 1));
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.canvas.style.width = this.viewW + 'px';
    this.canvas.style.height = this.viewH + 'px';
    this.scale = Math.max(this.viewW / W, this.viewH / H);
    this.offX = (this.viewW - W * this.scale) / 2;
    this.offY = (this.viewH - H * this.scale) / 2;
    this.clampPan();
  }

  /** 当前可见的逻辑矩形（关卡布局只在其中放东西） */
  visibleRect() {
    return {
      x0: -this.offX / this.scale,
      y0: -this.offY / this.scale,
      x1: (this.viewW - this.offX) / this.scale,
      y1: (this.viewH - this.offY) / this.scale,
      w: this.viewW / this.scale,
      h: this.viewH / this.scale,
    };
  }

  setLevel(level, layout) {
    this.level = level;
    this.layout = layout;
    this.effects.length = 0;
    this.hintItem = null;
    this.hintUntil = 0;
    if (GAME_CONFIG.camera.resetOnLevelStart) this.resetCamera();
  }

  resetCamera() {
    this.zoom = 1; this.panX = 0; this.panY = 0;
  }

  clampPan() {
    const mx = Math.max(0, this.viewW * (this.zoom - 1) / 2);
    const my = Math.max(0, this.viewH * (this.zoom - 1) / 2);
    this.panX = Math.max(-mx, Math.min(mx, this.panX));
    this.panY = Math.max(-my, Math.min(my, this.panY));
  }

  setZoom(z, anchorX, anchorY) {
    const old = this.zoom;
    const next = Math.max(GAME_CONFIG.camera.minZoom, Math.min(GAME_CONFIG.camera.maxZoom, z));
    if (next === old) return;
    // 以锚点为中心缩放：保持锚点下的逻辑坐标不动
    const ax = anchorX == null ? this.viewW / 2 : anchorX;
    const ay = anchorY == null ? this.viewH / 2 : anchorY;
    const k = next / old;
    this.panX = ax - this.viewW / 2 - (ax - this.viewW / 2 - this.panX) * k;
    this.panY = ay - this.viewH / 2 - (ay - this.viewH / 2 - this.panY) * k;
    this.zoom = next;
    this.clampPan();
  }

  pan(dx, dy) {
    this.panX += dx;
    this.panY += dy;
    this.clampPan();
  }

  /** 屏幕 CSS 像素 -> 逻辑坐标 */
  screenToWorld(px, py) {
    const x = (px - this.viewW / 2 - this.panX) / this.zoom + this.viewW / 2;
    const y = (py - this.viewH / 2 - this.panY) / this.zoom + this.viewH / 2;
    return { x: (x - this.offX) / this.scale, y: (y - this.offY) / this.scale };
  }

  worldToScreen(wx, wy) {
    const x = this.offX + wx * this.scale;
    const y = this.offY + wy * this.scale;
    return {
      x: (x - this.viewW / 2) * this.zoom + this.viewW / 2 + this.panX,
      y: (y - this.viewH / 2) * this.zoom + this.viewH / 2 + this.panY,
    };
  }

  /** 命中检测：返回最上层（后画的优先）未找到的目标物 */
  hitTest(px, py, touch) {
    if (!this.layout) return -1;
    const p = this.screenToWorld(px, py);
    const extra = touch ? GAME_CONFIG.hit.touchExtraPx / this.scale : 0;
    let best = -1, bestD = Infinity;
    const items = this.layout.items;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.found || it.decoy) continue;
      const r = it.radius + extra;
      const dx = p.x - it.x, dy = p.y - it.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r * r && d2 < bestD) { best = i; bestD = d2; }
    }
    return best;
  }

  addFoundEffect(item, label, now) {
    this.effects.push({ kind: 'found', x: item.x, y: item.y, r: item.radius, at: now, label });
  }

  addWrongEffect(px, py, now) {
    const p = this.screenToWorld(px, py);
    this.effects.push({ kind: 'wrong', x: p.x, y: p.y, r: 26, at: now });
  }

  showHint(item, now) {
    this.hintItem = item;
    this.hintUntil = now + GAME_CONFIG.economy.hintRevealMs;
  }

  /** 应用基础变换，之后绘制都用逻辑坐标 */
  _begin(ctx) {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#0d0a20';
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ctx.translate(this.viewW / 2 + this.panX, this.viewH / 2 + this.panY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.viewW / 2, -this.viewH / 2);
    ctx.translate(this.offX, this.offY);
    ctx.scale(this.scale, this.scale);
  }

  _drawImageFit(ctx, im, x, y, size, rot, alpha) {
    if (!im || !im.complete || !im.naturalWidth) return { w: size, h: size };
    const ar = im.width / im.height;
    let w, h;
    if (ar >= 1) { w = size; h = size / ar; } else { h = size; w = size * ar; }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
    return { w, h };
  }

  render(now) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.t = now;
    this._begin(ctx);

    /* 1) 场景底图（cover 铺满，细节丰富，不是纯色背景） */
    const bgName = this.level ? this.level.sceneFile : 'bg-01-lantern.jpg';
    const bg = image(bgName);
    if (bg && bg.complete && bg.naturalWidth) {
      ctx.drawImage(bg, 0, 0, W, H);
    } else {
      const grd = ctx.createLinearGradient(0, 0, W, H);
      grd.addColorStop(0, '#173057'); grd.addColorStop(1, '#3b1a4b');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    }

    if (!this.layout) { this._edgeShade(ctx); return; }

    /* 2) 干扰物（先画，压在目标下面） */
    for (const it of this.layout.items) {
      if (!it.decoy) continue;
      this._drawImageFit(ctx, image('obj-' + it.id + '.png'), it.x, it.y, it.size, it.rot, 0.9);
    }

    /* 3) 目标物 */
    for (const it of this.layout.items) {
      if (it.decoy) continue;
      const found = it.found;
      if (found) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = 'rgba(255,226,140,0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(it.x, it.y, it.radius + 7, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      this._drawImageFit(ctx, image('obj-' + it.id + '.png'), it.x, it.y, it.size, it.rot,
                         found ? 0.55 : it.alpha);
    }

    /* 4) 前景遮挡件：部分压住目标，制造「藏起来」的观感 */
    for (const oc of this.layout.occluders) {
      this._drawImageFit(ctx, image('oc-' + oc.id + '.png'), oc.x, oc.y, oc.size, oc.rot, 0.72);
    }

    /* 5) 漂浮粒子 */
    for (const p of this.layout.particles) {
      const drift = Math.sin(now * 0.0006 + p.phase) * p.amp;
      const fall = ((now * p.speed * 0.001 + p.offset) % 1) * p.range - p.range * 0.5;
      this._drawImageFit(ctx, image('fx-' + p.id + '.png'),
                         p.x + drift, p.y + fall, p.size, drift * 0.01, p.alpha);
    }

    /* 6) 提示光圈 */
    if (this.hintItem && now < this.hintUntil) {
      const k = (now - (this.hintUntil - GAME_CONFIG.economy.hintRevealMs)) / 420;
      const pulse = 1 + Math.sin(now * 0.012) * 0.16;
      ctx.save();
      ctx.strokeStyle = 'rgba(120,240,255,0.95)';
      ctx.lineWidth = 7;
      ctx.shadowColor = '#5de8ff'; ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(this.hintItem.x, this.hintItem.y, (this.hintItem.radius + 18) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, 0.38 - k * 0.1);
      ctx.fillStyle = '#8ff0ff';
      ctx.beginPath(); ctx.arc(this.hintItem.x, this.hintItem.y, this.hintItem.radius + 16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (this.hintItem) {
      this.hintItem = null;
    }

    /* 7) 命中 / 错误特效与飘字 */
    this.effects = this.effects.filter((e) => now - e.at < 1000);
    for (const e of this.effects) {
      const age = (now - e.at);
      if (e.kind === 'found') {
        const k = Math.min(1, age / GAME_CONFIG.fx.foundBurstMs);
        const burst = image('fx-found.png');
        if (burst && burst.complete) {
          this._drawImageFit(ctx, burst, e.x, e.y, e.r * (2.6 + k * 1.8), 0, (1 - k) * 0.9);
        }
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.7 + k * 1.9), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        if (e.label) {
          const tk = Math.min(1, age / GAME_CONFIG.fx.perfectTextMs);
          ctx.save();
          ctx.globalAlpha = 1 - tk;
          ctx.translate(e.x, e.y - e.r - 26 - tk * 42);
          ctx.textAlign = 'center';
          ctx.font = '900 34px Impact, "Arial Black", sans-serif';
          ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(28,14,52,0.9)';
          ctx.strokeText(e.label, 0, 0);
          ctx.fillStyle = '#ffe27a'; ctx.fillText(e.label, 0, 0);
          ctx.restore();
        }
      } else {
        const k = Math.min(1, age / GAME_CONFIG.fx.wrongRippleMs);
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.85;
        ctx.strokeStyle = '#ff7a86'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(e.x, e.y, 12 + k * 38, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    this._edgeShade(ctx);
  }

  /** 四边压暗：让顶部按钮和底部 HUD 始终清晰 */
  _edgeShade(ctx) {
    const g1 = ctx.createLinearGradient(0, 0, 0, 120);
    g1.addColorStop(0, 'rgba(8,6,24,0.55)'); g1.addColorStop(1, 'rgba(8,6,24,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, 120);
    const g2 = ctx.createLinearGradient(0, H - 150, 0, H);
    g2.addColorStop(0, 'rgba(8,6,24,0)'); g2.addColorStop(1, 'rgba(8,6,24,0.5)');
    ctx.fillStyle = g2; ctx.fillRect(0, H - 150, W, 150);
    /* 恢复设备变换，避免影响下一帧 */
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /** 分享卡片用的画面截图（只截场景区，不含 HUD） */
  snapshot() {
    try { return this.canvas.toDataURL('image/png'); }
    catch (e) { return null; }
  }
}

export default SceneRenderer;
