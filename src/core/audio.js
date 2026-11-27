/**
 * ============================================================================
 * audio.js —— 音效与背景音乐
 * ----------------------------------------------------------------------------
 * 音效：assets/audio/*.wav（两枚直接复用 local/audio 素材，其余程序合成，全原创）；
 *       HTMLAudioElement 池化，短音可并发，不用 Web Audio 解码，file:// 也能播。
 * 背景乐：Web Audio 实时合成的柔和循环（不落盘，避免把 MB 级 wav 塞进单文件版）。
 * 首次用户手势后才启动，遵守浏览器自动播放策略。
 * ============================================================================
 */
import { audioUrl, AUDIO_LIST } from './assets.js';

class AudioManager {
  constructor() {
    this.muted = false;
    this.pool = new Map();
    this.ctx = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.started = false;
  }

  /** 首次点击时调用：解锁 AudioContext + 预热音效 */
  unlock() {
    if (this.started) return;
    this.started = true;
    try {
      for (const n of AUDIO_LIST) {
        const a = new Audio(audioUrl(n));
        a.preload = 'auto';
        a.volume = 0.7;
        this.pool.set(n, a);
      }
    } catch (e) { /* 音频不可用时静默降级 */ }
    this.startMusic();
  }

  play(name, volume = 1) {
    if (this.muted || !this.started) return;
    const base = this.pool.get(name);
    if (!base) return;
    try {
      const node = base.cloneNode();
      node.volume = Math.min(1, volume);
      const p = node.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.muted ? 0 : 0.055, this.ctx.currentTime, 0.15);
    }
    return this.muted;
  }

  /** 柔和的八音盒循环：C 大调五声音阶，每 420ms 一个音，4 小节循环 */
  startMusic() {
    if (this.musicTimer) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.muted ? 0 : 0.055;
      this.musicGain.connect(this.ctx.destination);
    } catch (e) { return; }
    const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 880.00, 783.99,
                   659.25, 587.33, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25];
    const tick = () => {
      if (this.ctx && !this.muted) {
        const now = this.ctx.currentTime;
        const f = scale[this.musicStep % scale.length];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.5, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        osc.connect(g); g.connect(this.musicGain);
        osc.start(now); osc.stop(now + 1.15);
        if (this.musicStep % 4 === 0) {
          const bass = this.ctx.createOscillator();
          const bg = this.ctx.createGain();
          bass.type = 'triangle';
          bass.frequency.value = f / 4;
          bg.gain.setValueAtTime(0.0001, now);
          bg.gain.exponentialRampToValueAtTime(0.25, now + 0.05);
          bg.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
          bass.connect(bg); bg.connect(this.musicGain);
          bass.start(now); bass.stop(now + 1.65);
        }
      }
      this.musicStep++;
    };
    tick();
    this.musicTimer = setInterval(tick, 420);
  }

  /** 广告期间静音 / 恢复 */
  duck(on) {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(on || this.muted ? 0 : 0.055, this.ctx.currentTime, 0.1);
    }
  }
}

export const Sound = new AudioManager();
export default Sound;
