/**
 * ============================================================================
 * layout.js —— 关卡布局生成（确定性）
 * ----------------------------------------------------------------------------
 * 同一关 seed + 同一可见矩形 => 完全相同的物件位置，续玩/回放不会变。
 * 目标物与干扰物用最小间距拒绝采样，避免重叠导致点击判定歧义；
 * 前景遮挡件刻意偏心地压住一部分目标，只遮一角，不做「完全看不见」的恶意隐藏。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { OBJECT_IDS } from '../../config/levels.js';
import { mulberry32 } from '../core/prng.js';

const C = GAME_CONFIG.objects;

function rand(rng, a, b) { return a + rng() * (b - a); }

export function buildLayout(level, rect) {
  const rng = mulberry32(level.seed);
  const padX = rect.w * C.safeArea.x;
  const padY = rect.h * C.safeArea.y;
  const x0 = rect.x0 + padX, x1 = rect.x1 - padX;
  const y0 = rect.y0 + padY, y1 = rect.y1 - padY;
  const items = [];

  function place(id, decoy) {
    const size = rand(rng, C.minSizePx, C.maxSizePx) * (decoy ? rand(rng, 0.72, 0.95) : 1);
    const radius = size * GAME_CONFIG.hit.radiusScale;
    let x = 0, y = 0, ok = false;
    for (let tries = 0; tries < 90; tries++) {
      x = rand(rng, x0, x1);
      y = rand(rng, y0, y1);
      ok = true;
      for (const it of items) {
        const dx = it.x - x, dy = it.y - y;
        if (dx * dx + dy * dy < C.minGapPx * C.minGapPx) { ok = false; break; }
      }
      if (ok) break;
    }
    // 极端窄屏兜底：允许更近一点，但绝不放到屏幕外
    if (!ok) { x = rand(rng, x0, x1); y = rand(rng, y0, y1); }
    items.push({
      id, x, y, size, radius, decoy, found: false,
      rot: rand(rng, -C.maxRotationDeg, C.maxRotationDeg) * Math.PI / 180,
      alpha: rand(rng, C.minAlpha, C.maxAlpha),
    });
  }

  const targetIds = level.targets.map((x) => x.id);
  for (const tg of level.targets) {
    for (let i = 0; i < tg.count; i++) place(tg.id, false);
  }
  const decoyPool = OBJECT_IDS.filter((id) => targetIds.indexOf(id) < 0);
  for (let i = 0; i < C.decoysPerLevel; i++) {
    place(decoyPool[Math.floor(rng() * decoyPool.length)], true);
  }

  /* 前景遮挡：偏心地压住一些目标的一角 */
  const occluders = [];
  for (let i = 0; i < C.occludersPerLevel; i++) {
    const anchor = items[Math.floor(rng() * items.length)] || { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    const ang = rng() * Math.PI * 2;
    const dist = rand(rng, 26, 72);
    occluders.push({
      id: level.occluders[Math.floor(rng() * level.occluders.length)],
      x: Math.max(rect.x0, Math.min(rect.x1, anchor.x + Math.cos(ang) * dist)),
      y: Math.max(rect.y0, Math.min(rect.y1, anchor.y + Math.sin(ang) * dist)),
      size: rand(rng, 68, 122),
      rot: rand(rng, -0.7, 0.7),
    });
  }

  /* 环境漂浮粒子 */
  const particles = [];
  for (let i = 0; i < C.particlesPerLevel; i++) {
    particles.push({
      id: level.particles[Math.floor(rng() * level.particles.length)],
      x: rand(rng, rect.x0, rect.x1),
      y: rand(rng, rect.y0, rect.y1),
      size: rand(rng, 16, 38),
      alpha: rand(rng, 0.35, 0.8),
      phase: rng() * Math.PI * 2,
      amp: rand(rng, 6, 26),
      speed: rand(rng, 0.4, 1.4),
      offset: rng(),
      range: rand(rng, 60, 190),
    });
  }

  return { items, occluders, particles, targetIds, rect };
}

export default buildLayout;
