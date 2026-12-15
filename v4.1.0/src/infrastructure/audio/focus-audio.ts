export type AmbientNoiseMode = 'off' | 'brown' | 'white';

class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private activeMode: AmbientNoiseMode = 'off';
  private volume = 0.16;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getMode(): AmbientNoiseMode {
    return this.activeMode;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0.02, Math.min(0.6, nextVolume));
    if (this.gainNode && this.ctx && this.activeMode !== 'off') {
      this.gainNode.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public startNoise(mode: Exclude<AmbientNoiseMode, 'off'>, volume = this.volume): void {
    if (this.activeMode === mode && this.noiseSource) return;
    this.stopNoiseImmediate();

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.volume = Math.max(0.02, Math.min(0.6, volume));
    const bufferSize = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (mode === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        const sample = (lastOut + 0.02 * white) / 1.02;
        lastOut = sample;
        data[i] = sample * 3.5;
      }
    } else {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'brown' ? 420 : 2800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.005, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 0.8);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(0);

    this.noiseSource = source;
    this.gainNode = gain;
    this.activeMode = mode;
  }

  private stopNoiseImmediate(): void {
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // already stopped
      }
      this.noiseSource = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // ignore
      }
      this.gainNode = null;
    }
    this.activeMode = 'off';
  }

  public stopNoise(): void {
    if (this.activeMode === 'off' || !this.noiseSource || !this.ctx || !this.gainNode) {
      this.stopNoiseImmediate();
      return;
    }
    const sourceToStop = this.noiseSource;
    const gainToStop = this.gainNode;
    this.noiseSource = null;
    this.gainNode = null;
    this.activeMode = 'off';

    try {
      gainToStop.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
      window.setTimeout(() => {
        try {
          sourceToStop.stop();
          sourceToStop.disconnect();
          gainToStop.disconnect();
        } catch {
          // ignore
        }
      }, 380);
    } catch {
      try {
        sourceToStop.stop();
      } catch {
        // ignore
      }
    }
  }

  public notifySessionComplete(): void {
    this.stopNoise();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);

      noteGain.gain.setValueAtTime(0.001, now + idx * 0.11);
      noteGain.gain.linearRampToValueAtTime(0.15, now + idx * 0.11 + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.75);

      osc.connect(noteGain);
      noteGain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.8);
    });
  }
}

export const focusAudio = new FocusAudioEngine();
