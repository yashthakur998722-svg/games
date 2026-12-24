import type { PieceType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private noiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playMove() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm carved wood thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.085);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);

    // Subtle crisp click
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(ctx, 0.03);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.08, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playCheck() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tense brass warning gong
    const freqs = [220, 329.63, 440];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.55);
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.09 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  public playBattleStart(attackerType: PieceType) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (attackerType === 'n') {
      // Galloping hooves rhythm
      [0, 0.14, 0.24, 0.36].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(i % 2 === 0 ? 130 : 155, now + offset);
        osc.frequency.exponentialRampToValueAtTime(52, now + offset + 0.08);
        gain.gain.setValueAtTime(0.2, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
      return;
    }

    if (attackerType === 'b') {
      // Arcane energy charge-up hum
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.42);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
      return;
    }

    // Steel blade unsheathe swoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(ctx, 0.28);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.22);
    filter.Q.value = 4.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playParryClash() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Bright metallic clang ring
    [1320, 2140, 3260].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.26);
      gain.gain.setValueAtTime(0.075 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(ctx, 0.09);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
  }

  public playFatalStrike(attackerType: PieceType, isCheckmate = false) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep sub-bass cinematic hit impact
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    const startFreq = attackerType === 'r' ? 165 : isCheckmate ? 140 : 128;
    sub.frequency.setValueAtTime(startFreq, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + (isCheckmate ? 0.65 : 0.36));
    subGain.gain.setValueAtTime(isCheckmate ? 0.42 : 0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (isCheckmate ? 0.7 : 0.4));
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + (isCheckmate ? 0.72 : 0.42));

    // Heavy slash/crash noise burst
    const burst = ctx.createBufferSource();
    burst.buffer = this.noiseBuffer(ctx, attackerType === 'b' ? 0.38 : 0.24);
    const filter = ctx.createBiquadFilter();
    filter.type = attackerType === 'r' ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(attackerType === 'r' ? 950 : attackerType === 'b' ? 2800 : 1850, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.26);
    filter.Q.value = attackerType === 'b' ? 2.5 : 0.9;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.32, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    burst.connect(filter);
    filter.connect(bg);
    bg.connect(ctx.destination);
    burst.start(now);

    // Metallic death shatter for Queen / King / Checkmate
    if (isCheckmate || attackerType === 'q' || attackerType === 'k') {
      const shimmerFreqs = isCheckmate ? [440, 659.25, 880, 1174.66] : [1760, 2637];
      shimmerFreqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = isCheckmate ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + 0.04 + idx * 0.03);
        g.gain.setValueAtTime(isCheckmate ? 0.09 : 0.05, now + 0.04 + idx * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + (isCheckmate ? 1.15 : 0.45));
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + 0.04 + idx * 0.03);
        osc.stop(now + (isCheckmate ? 1.2 : 0.48));
      });
    }
  }

  public playVictoryFanfare() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.08 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + 1.25);
    });
  }
}

export const soundEngine = new SoundEngine();
