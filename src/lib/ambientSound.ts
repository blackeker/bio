/**
 * Procedural Rain & Ambient Sound Generator using Web Audio API.
 * Generates continuous soothing rain soundscapes with zero external assets or bandwidth.
 */

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private isPlaying: boolean = false;
  private volume: number = 0.35;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  // Generates 5 seconds of pink noise in a buffer (loopable)
  private createRainBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let rb0 = 0, rb1 = 0, rb2 = 0, rb3 = 0, rb4 = 0, rb5 = 0, rb6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const whiteL = Math.random() * 2 - 1;
      const whiteR = Math.random() * 2 - 1;

      // Pink noise algorithm for warm soothing rain
      b0 = 0.99886 * b0 + whiteL * 0.0555179;
      b1 = 0.99332 * b1 + whiteL * 0.0750759;
      b2 = 0.96900 * b2 + whiteL * 0.1538520;
      b3 = 0.86650 * b3 + whiteL * 0.3104856;
      b4 = 0.55000 * b4 + whiteL * 0.5329522;
      b5 = -0.7616 * b5 - whiteL * 0.0168980;
      left[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + whiteL * 0.5362) * 0.04;
      b6 = whiteL * 0.115926;

      rb0 = 0.99886 * rb0 + whiteR * 0.0555179;
      rb1 = 0.99332 * rb1 + whiteR * 0.0750759;
      rb2 = 0.96900 * rb2 + whiteR * 0.1538520;
      rb3 = 0.86650 * rb3 + whiteR * 0.3104856;
      rb4 = 0.55000 * rb4 + whiteR * 0.5329522;
      rb5 = -0.7616 * rb5 - whiteR * 0.0168980;
      right[i] = (rb0 + rb1 + rb2 + rb3 + rb4 + rb5 + rb6 + whiteR * 0.5362) * 0.04;
      rb6 = whiteR * 0.115926;
    }

    return buffer;
  }

  public play() {
    if (typeof window === "undefined") return;
    this.initContext();
    if (!this.ctx) return;

    if (this.isPlaying) return;

    const buffer = this.createRainBuffer(this.ctx);
    this.noiseNode = this.ctx.createBufferSource();
    this.noiseNode.buffer = buffer;
    this.noiseNode.loop = true;

    // Filter shaping for soft window rain
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(880, this.ctx.currentTime);

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.setValueAtTime(60, this.ctx.currentTime);

    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.gainNode.gain.linearRampToValueAtTime(this.volume, this.ctx.currentTime + 1.2);

    this.noiseNode.connect(lowpass);
    lowpass.connect(highpass);
    highpass.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);

    this.noiseNode.start();
    this.isPlaying = true;
  }

  public stop() {
    if (!this.isPlaying || !this.gainNode || !this.ctx) return;

    this.gainNode.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.8);
    setTimeout(() => {
      try {
        this.noiseNode?.stop();
        this.noiseNode?.disconnect();
        this.noiseNode = null;
      } catch {}
      this.isPlaying = false;
    }, 850);
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.play();
      return true;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx && this.isPlaying) {
      this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const ambientSound = new AmbientSoundEngine();

