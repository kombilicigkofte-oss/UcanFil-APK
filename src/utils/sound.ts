export type LevelCompleteSoundStyle =
  | 'random'
  | 'imperial_brass'
  | 'tropical_marimba'
  | 'arcade_synth'
  | 'celestial_harp'
  | 'royal_taiko';

export const LEVEL_COMPLETE_SOUND_OPTIONS: {
  id: LevelCompleteSoundStyle;
  label: string;
  desc: string;
}[] = [
  { id: 'random', label: 'Karışık (5 Tema)', desc: 'Her bölümde sırayla değişir' },
  { id: 'imperial_brass', label: 'İmparatorluk', desc: 'Görkemli zafer fanfarı' },
  { id: 'tropical_marimba', label: 'Savan Karnavalı', desc: 'Neşeli marimba ritmi' },
  { id: 'arcade_synth', label: 'Neon Arcade', desc: 'Retro synth & lazer zili' },
  { id: 'celestial_harp', label: 'Gök Arpi', desc: 'Büyülü arp & çan esintisi' },
  { id: 'royal_taiko', label: 'Destansı Davul', desc: 'Güçlü taiko & zafer akoru' },
];

export interface AudioSettings {
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  levelCompleteStyle?: LevelCompleteSoundStyle;
}

const AUDIO_SETTINGS_KEY = 'ucan_fil_audio_settings_v1';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  sfxEnabled: true,
  sfxVolume: 0.75,
  musicEnabled: true,
  musicVolume: 0.4,
  levelCompleteStyle: 'random',
};

function isValidLevelCompleteStyle(v: unknown): v is LevelCompleteSoundStyle {
  return (
    v === 'random' ||
    v === 'imperial_brass' ||
    v === 'tropical_marimba' ||
    v === 'arcade_synth' ||
    v === 'celestial_harp' ||
    v === 'royal_taiko'
  );
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Math.max(0, Math.min(1, v));
}

function loadStoredAudioSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      sfxVolume: clamp01(typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : 0.75),
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      musicVolume: clamp01(typeof parsed.musicVolume === 'number' ? parsed.musicVolume : 0.4),
      levelCompleteStyle: isValidLevelCompleteStyle(parsed.levelCompleteStyle)
        ? parsed.levelCompleteStyle
        : 'random',
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

function saveAudioSettings(settings: AudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMasterGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private settings: AudioSettings = loadStoredAudioSettings();
  private muted: boolean = false;
  private musicTimerId: number | null = null;
  private musicStep: number = 0;
  private userUnlocked: boolean = false;
  private levelCompleteCycleIdx: number = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopMusicLoop();
        } else if (this.userUnlocked && this.settings.musicEnabled && !this.muted) {
          this.startMusicLoop();
        }
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }

      if (!this.sfxMasterGain && this.ctx) {
        this.sfxMasterGain = this.ctx.createGain();
        this.sfxMasterGain.gain.value =
          this.muted || !this.settings.sfxEnabled ? 0 : this.settings.sfxVolume;
        this.sfxMasterGain.connect(this.ctx.destination);
      }

      if (!this.musicMasterGain && this.ctx) {
        this.musicMasterGain = this.ctx.createGain();
        this.musicMasterGain.gain.value =
          this.muted || !this.settings.musicEnabled ? 0 : this.settings.musicVolume * 0.24;
        this.musicMasterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      return this.ctx;
    } catch {
      return null;
    }
  }

  private syncGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxMasterGain) {
      const targetSfx = this.muted || !this.settings.sfxEnabled ? 0 : this.settings.sfxVolume;
      this.sfxMasterGain.gain.setTargetAtTime(targetSfx, now, 0.02);
    }
    if (this.musicMasterGain) {
      const targetMusic =
        this.muted || !this.settings.musicEnabled ? 0 : this.settings.musicVolume * 0.24;
      this.musicMasterGain.gain.setTargetAtTime(targetMusic, now, 0.04);
    }
  }

  private safePlay(fn: (ctx: AudioContext, now: number, dest: AudioNode) => void) {
    if (this.muted || !this.settings.sfxEnabled || this.settings.sfxVolume <= 0.001) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxMasterGain) return;
      this.userUnlocked = true;
      if (this.settings.musicEnabled && !this.musicTimerId && typeof document !== 'undefined' && !document.hidden) {
        this.startMusicLoop();
      }
      fn(ctx, ctx.currentTime, this.sfxMasterGain);
    } catch {
      // Mobile WebViews / restricted iframes may block or interrupt WebAudio; never throw on tap
    }
  }

  public unlockAndStartMusic() {
    this.userUnlocked = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.syncGains();
    if (this.settings.musicEnabled && !this.muted) {
      this.startMusicLoop();
    }
  }

  public getAudioSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateAudioSettings(partial: Partial<AudioSettings>): AudioSettings {
    this.settings = {
      sfxEnabled:
        typeof partial.sfxEnabled === 'boolean' ? partial.sfxEnabled : this.settings.sfxEnabled,
      sfxVolume:
        typeof partial.sfxVolume === 'number' ? clamp01(partial.sfxVolume) : this.settings.sfxVolume,
      musicEnabled:
        typeof partial.musicEnabled === 'boolean'
          ? partial.musicEnabled
          : this.settings.musicEnabled,
      musicVolume:
        typeof partial.musicVolume === 'number'
          ? clamp01(partial.musicVolume)
          : this.settings.musicVolume,
      levelCompleteStyle: isValidLevelCompleteStyle(partial.levelCompleteStyle)
        ? partial.levelCompleteStyle
        : this.settings.levelCompleteStyle || 'random',
    };
    saveAudioSettings(this.settings);
    if (!this.settings.sfxEnabled && !this.settings.musicEnabled) {
      this.muted = true;
    } else if (this.muted && (partial.sfxEnabled || partial.musicEnabled)) {
      this.muted = false;
    }
    this.syncGains();

    if (this.settings.musicEnabled && !this.muted && this.userUnlocked) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }

    return { ...this.settings };
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncGains();
    if (muted) {
      this.stopMusicLoop();
    } else if (this.userUnlocked && this.settings.musicEnabled) {
      this.startMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted || (!this.settings.sfxEnabled && !this.settings.musicEnabled);
  }

  private startMusicLoop() {
    if (typeof window === 'undefined') return;
    if (this.musicTimerId !== null) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (this.muted || !this.settings.musicEnabled || this.settings.musicVolume <= 0.001) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.musicMasterGain) return;

    // Gentle upbeat savanna marimba pentatonic groove (16-step bar)
    const melodyPattern: (number | null)[] = [
      523.25, // C5
      null,
      659.25, // E5
      783.99, // G5
      659.25, // E5
      null,
      587.33, // D5
      523.25, // C5
      587.33, // D5
      null,
      659.25, // E5
      880.0, // A5
      783.99, // G5
      659.25, // E5
      587.33, // D5
      null,
    ];
    const bassPattern: (number | null)[] = [
      130.81, // C3
      null,
      null,
      null,
      196.0, // G3
      null,
      null,
      null,
      146.83, // D3
      null,
      null,
      null,
      196.0, // G3
      null,
      164.81, // E3
      null,
    ];

    const playStep = () => {
      if (this.muted || !this.settings.musicEnabled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const audioCtx = this.ctx;
      const dest = this.musicMasterGain;
      if (!audioCtx || !dest || audioCtx.state !== 'running') return;

      const idx = this.musicStep % melodyPattern.length;
      this.musicStep = (this.musicStep + 1) % melodyPattern.length;
      const now = audioCtx.currentTime;

      const mFreq = melodyPattern[idx];
      if (mFreq) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(mFreq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.25);
      }

      const bFreq = bassPattern[idx];
      if (bFreq) {
        const bass = audioCtx.createOscillator();
        const bGain = audioCtx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        bass.connect(bGain);
        bGain.connect(dest);
        bass.start(now);
        bass.stop(now + 0.4);
      }
    };

    this.musicTimerId = window.setInterval(playStep, 260);
  }

  private stopMusicLoop() {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  public playFlap() {
    this.safePlay((ctx, now, dest) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.09);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);

      const bufferSize = Math.floor(ctx.sampleRate * 0.08);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(dest);
      whiteNoise.start(now);
    });
  }

  public playScore() {
    this.safePlay((ctx, now, dest) => {
      const notes = [659.25, 987.77];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const startTime = now + idx * 0.065;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.14, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(startTime);
        osc.stop(startTime + 0.19);
      });
    });
  }

  public playPeanut() {
    this.safePlay((ctx, now, dest) => {
      const notes = [783.99, 987.77, 1174.66];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const startTime = now + idx * 0.05;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.15, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.16);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(startTime);
        osc.stop(startTime + 0.17);
      });
    });
  }

  public playCrateUnlock() {
    this.safePlay((ctx, now, dest) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const startTime = now + idx * 0.065;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.18, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.28);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(startTime);
        osc.stop(startTime + 0.3);
      });
    });
  }

  public playRouletteTick() {
    this.safePlay((ctx, now, dest) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.03);
    });
  }

  public playCrash() {
    this.safePlay((ctx, now, dest) => {
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'triangle';
      thudOsc.frequency.setValueAtTime(150, now);
      thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      thudGain.gain.setValueAtTime(0.28, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      thudOsc.connect(thudGain);
      thudGain.connect(dest);
      thudOsc.start(now);
      thudOsc.stop(now + 0.21);

      const trumpOsc1 = ctx.createOscillator();
      const trumpOsc2 = ctx.createOscillator();
      const trumpFilter = ctx.createBiquadFilter();
      const trumpGain = ctx.createGain();

      trumpOsc1.type = 'sawtooth';
      trumpOsc2.type = 'sawtooth';

      trumpOsc1.frequency.setValueAtTime(340, now + 0.04);
      trumpOsc1.frequency.linearRampToValueAtTime(520, now + 0.12);
      trumpOsc1.frequency.exponentialRampToValueAtTime(260, now + 0.42);

      trumpOsc2.frequency.setValueAtTime(345, now + 0.04);
      trumpOsc2.frequency.linearRampToValueAtTime(528, now + 0.12);
      trumpOsc2.frequency.exponentialRampToValueAtTime(264, now + 0.42);

      trumpFilter.type = 'bandpass';
      trumpFilter.frequency.setValueAtTime(950, now + 0.04);
      trumpFilter.Q.setValueAtTime(2.5, now + 0.04);

      trumpGain.gain.setValueAtTime(0.001, now + 0.04);
      trumpGain.gain.linearRampToValueAtTime(0.18, now + 0.09);
      trumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

      trumpOsc1.connect(trumpFilter);
      trumpOsc2.connect(trumpFilter);
      trumpFilter.connect(trumpGain);
      trumpGain.connect(dest);

      trumpOsc1.start(now + 0.04);
      trumpOsc2.start(now + 0.04);
      trumpOsc1.stop(now + 0.45);
      trumpOsc2.stop(now + 0.45);
    });
  }

  public playRareDropCelebration() {
    this.safePlay((ctx, now, dest) => {
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(160, now);
      boomOsc.frequency.exponentialRampToValueAtTime(36, now + 0.48);
      boomGain.gain.setValueAtTime(0.42, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      boomOsc.connect(boomGain);
      boomGain.connect(dest);
      boomOsc.start(now);
      boomOsc.stop(now + 0.55);

      const noiseLen = Math.floor(ctx.sampleRate * 0.45);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / noiseLen, 1.8);
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(2400, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(280, now + 0.44);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.28, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(dest);
      noiseSrc.start(now);

      const chords: { freqs: number[]; start: number; dur: number }[] = [
        { freqs: [261.63, 329.63, 392.0], start: 0.08, dur: 0.72 },
        { freqs: [293.66, 369.99, 440.0], start: 0.75, dur: 0.65 },
        { freqs: [392.0, 493.88, 587.33], start: 1.35, dur: 0.65 },
        { freqs: [523.25, 659.25, 783.99], start: 1.95, dur: 1.35 },
      ];
      chords.forEach((chord) => {
        chord.freqs.forEach((f) => {
          const pad = ctx.createOscillator();
          const padFilter = ctx.createBiquadFilter();
          const padGain = ctx.createGain();
          pad.type = 'sawtooth';
          pad.frequency.setValueAtTime(f, now + chord.start);
          padFilter.type = 'lowpass';
          padFilter.frequency.setValueAtTime(1400, now + chord.start);

          padGain.gain.setValueAtTime(0.001, now + chord.start);
          padGain.gain.linearRampToValueAtTime(0.055, now + chord.start + 0.08);
          padGain.gain.exponentialRampToValueAtTime(0.001, now + chord.start + chord.dur);

          pad.connect(padFilter);
          padFilter.connect(padGain);
          padGain.connect(dest);
          pad.start(now + chord.start);
          pad.stop(now + chord.start + chord.dur + 0.03);
        });
      });

      const melody: { freq: number; time: number; dur: number; type: OscillatorType; vol: number }[] = [
        { freq: 523.25, time: 0.08, dur: 0.18, type: 'triangle', vol: 0.2 },
        { freq: 659.25, time: 0.22, dur: 0.18, type: 'triangle', vol: 0.2 },
        { freq: 783.99, time: 0.36, dur: 0.22, type: 'triangle', vol: 0.22 },
        { freq: 1046.5, time: 0.56, dur: 0.36, type: 'triangle', vol: 0.25 },
        { freq: 987.77, time: 0.92, dur: 0.16, type: 'triangle', vol: 0.2 },
        { freq: 1174.66, time: 1.08, dur: 0.22, type: 'triangle', vol: 0.22 },
        { freq: 1318.51, time: 1.35, dur: 0.26, type: 'triangle', vol: 0.24 },
        { freq: 1567.98, time: 1.62, dur: 0.3, type: 'triangle', vol: 0.24 },
        { freq: 2093.0, time: 1.95, dur: 1.15, type: 'sine', vol: 0.22 },
        { freq: 1046.5, time: 1.95, dur: 1.15, type: 'triangle', vol: 0.18 },
      ];

      melody.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, now + n.time);

        gain.gain.setValueAtTime(0.001, now + n.time);
        gain.gain.linearRampToValueAtTime(n.vol, now + n.time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + n.time);
        osc.stop(now + n.time + n.dur + 0.03);
      });
    });
  }

  public playLaserBolt() {
    this.safePlay((ctx, now, dest) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.09);
    });
  }

  public playBossHit() {
    this.safePlay((ctx, now, dest) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.075);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.09);
    });
  }

  public playBossWarning() {
    this.safePlay((ctx, now, dest) => {
      [0, 0.28].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now + offset);

        osc.frequency.setValueAtTime(165, now + offset);
        osc.frequency.linearRampToValueAtTime(245, now + offset + 0.14);
        osc.frequency.linearRampToValueAtTime(140, now + offset + 0.24);

        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.16, now + offset + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.25);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(now + offset);
        osc.stop(now + offset + 0.27);
      });
    });
  }

  public playBossDefeat() {
    this.safePlay((ctx, now, dest) => {
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(180, now);
      boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.55);
      boomGain.gain.setValueAtTime(0.38, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      boomOsc.connect(boomGain);
      boomGain.connect(dest);
      boomOsc.start(now);
      boomOsc.stop(now + 0.62);

      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + 0.08 + idx * 0.08;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    });
  }

  public playLevelComplete(
    isBoss = false,
    overrideStyle?: Exclude<LevelCompleteSoundStyle, 'random'>
  ) {
    const styles: Exclude<LevelCompleteSoundStyle, 'random'>[] = [
      'imperial_brass',
      'tropical_marimba',
      'arcade_synth',
      'celestial_harp',
      'royal_taiko',
    ];
    let chosen: Exclude<LevelCompleteSoundStyle, 'random'>;
    if (overrideStyle) {
      chosen = overrideStyle;
    } else if (
      this.settings.levelCompleteStyle &&
      this.settings.levelCompleteStyle !== 'random'
    ) {
      chosen = this.settings.levelCompleteStyle;
    } else {
      chosen = styles[this.levelCompleteCycleIdx % styles.length];
      this.levelCompleteCycleIdx = (this.levelCompleteCycleIdx + 1) % styles.length;
    }

    this.safePlay((ctx, now, dest) => {
      if (chosen === 'tropical_marimba') {
        // 2. Savan Marimba Karnavalı: bouncy calypso marimba + sub-bass + sunny flute sparkle
        const marimbaRiff: { freq: number; time: number; dur: number; vol: number }[] = [
          { freq: 523.25, time: 0.0, dur: 0.14, vol: 0.22 },
          { freq: 659.25, time: 0.11, dur: 0.14, vol: 0.22 },
          { freq: 783.99, time: 0.22, dur: 0.16, vol: 0.24 },
          { freq: 1046.5, time: 0.34, dur: 0.22, vol: 0.26 },
          { freq: 880.0, time: 0.54, dur: 0.14, vol: 0.21 },
          { freq: 987.77, time: 0.66, dur: 0.14, vol: 0.22 },
          { freq: 1046.5, time: 0.78, dur: 0.28, vol: 0.25 },
          { freq: 783.99, time: 1.06, dur: 0.14, vol: 0.2 },
          { freq: 1046.5, time: 1.18, dur: 0.14, vol: 0.23 },
          { freq: 1318.51, time: 1.3, dur: 0.22, vol: 0.25 },
          { freq: 1567.98, time: 1.5, dur: 0.55, vol: 0.27 },
          { freq: 2093.0, time: 1.62, dur: 0.65, vol: 0.17 },
        ];
        marimbaRiff.forEach((n) => {
          const osc = ctx.createOscillator();
          const harm = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          harm.type = 'triangle';
          osc.frequency.setValueAtTime(n.freq, now + n.time);
          harm.frequency.setValueAtTime(n.freq * 2, now + n.time);
          gain.gain.setValueAtTime(0.001, now + n.time);
          gain.gain.linearRampToValueAtTime(n.vol, now + n.time + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);
          osc.connect(gain);
          harm.connect(gain);
          gain.connect(dest);
          osc.start(now + n.time);
          harm.start(now + n.time);
          osc.stop(now + n.time + n.dur + 0.03);
          harm.stop(now + n.time + n.dur + 0.03);
        });
        [
          { f: 130.81, t: 0.0, d: 0.34 },
          { f: 196.0, t: 0.34, d: 0.34 },
          { f: 174.61, t: 0.78, d: 0.34 },
          { f: 130.81, t: 1.5, d: 0.72 },
        ].forEach((b) => {
          const bass = ctx.createOscillator();
          const bg = ctx.createGain();
          bass.type = 'triangle';
          bass.frequency.setValueAtTime(b.f, now + b.t);
          bg.gain.setValueAtTime(0.001, now + b.t);
          bg.gain.linearRampToValueAtTime(0.18, now + b.t + 0.02);
          bg.gain.exponentialRampToValueAtTime(0.001, now + b.t + b.d);
          bass.connect(bg);
          bg.connect(dest);
          bass.start(now + b.t);
          bass.stop(now + b.t + b.d + 0.03);
        });
        return;
      }

      if (chosen === 'arcade_synth') {
        // 3. Neon Arcade Zaferi: crisp retro synthwave arpeggio + power chords
        const lead: { freq: number; time: number; dur: number; vol: number }[] = [
          { freq: 440.0, time: 0.0, dur: 0.11, vol: 0.16 },
          { freq: 554.37, time: 0.09, dur: 0.11, vol: 0.16 },
          { freq: 659.25, time: 0.18, dur: 0.11, vol: 0.17 },
          { freq: 880.0, time: 0.27, dur: 0.2, vol: 0.19 },
          { freq: 739.99, time: 0.48, dur: 0.12, vol: 0.17 },
          { freq: 880.0, time: 0.6, dur: 0.12, vol: 0.18 },
          { freq: 987.77, time: 0.72, dur: 0.22, vol: 0.2 },
          { freq: 1174.66, time: 0.96, dur: 0.14, vol: 0.19 },
          { freq: 1318.51, time: 1.1, dur: 0.14, vol: 0.2 },
          { freq: 1760.0, time: 1.24, dur: 0.68, vol: 0.22 },
        ];
        lead.forEach((n) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(n.freq, now + n.time);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2600, now + n.time);
          filter.frequency.exponentialRampToValueAtTime(1100, now + n.time + n.dur);
          gain.gain.setValueAtTime(0.001, now + n.time);
          gain.gain.linearRampToValueAtTime(n.vol, now + n.time + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(dest);
          osc.start(now + n.time);
          osc.stop(now + n.time + n.dur + 0.03);
        });
        [440.0, 554.37, 659.25, 880.0].forEach((cf) => {
          const pad = ctx.createOscillator();
          const pg = ctx.createGain();
          pad.type = 'triangle';
          pad.frequency.setValueAtTime(cf, now + 1.24);
          pg.gain.setValueAtTime(0.001, now + 1.24);
          pg.gain.linearRampToValueAtTime(0.08, now + 1.28);
          pg.gain.exponentialRampToValueAtTime(0.001, now + 2.05);
          pad.connect(pg);
          pg.connect(dest);
          pad.start(now + 1.24);
          pad.stop(now + 2.08);
        });
        return;
      }

      if (chosen === 'celestial_harp') {
        // 4. Gök Tapınağı Arpi: dreamy shimmering pentatonic harp + ethereal choir chord
        const harpScale = [
          523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 2093.0,
        ];
        harpScale.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const bell = ctx.createOscillator();
          const g = ctx.createGain();
          const t = now + idx * 0.085;
          osc.type = 'sine';
          bell.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          bell.frequency.setValueAtTime(f * 2, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.16, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
          osc.connect(g);
          bell.connect(g);
          g.connect(dest);
          osc.start(t);
          bell.start(t);
          osc.stop(t + 0.75);
          bell.stop(t + 0.75);
        });
        // Warm celestial pad swell underneath
        [261.63, 392.0, 523.25, 659.25].forEach((pf) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(pf, now + 0.1);
          g.gain.setValueAtTime(0.001, now + 0.1);
          g.gain.linearRampToValueAtTime(0.075, now + 0.55);
          g.gain.exponentialRampToValueAtTime(0.001, now + 2.15);
          osc.connect(g);
          g.connect(dest);
          osc.start(now + 0.1);
          osc.stop(now + 2.2);
        });
        return;
      }

      if (chosen === 'royal_taiko') {
        // 5. Destansı Davul & Koro: ceremonial drum hits + heroic victory horn blast
        const drumHits = [0.0, 0.24, 0.48, 0.62, 0.92, 1.32];
        drumHits.forEach((tOff, i) => {
          const drum = ctx.createOscillator();
          const dg = ctx.createGain();
          drum.type = 'sine';
          const baseF = i === drumHits.length - 1 ? 165 : 132;
          drum.frequency.setValueAtTime(baseF, now + tOff);
          drum.frequency.exponentialRampToValueAtTime(42, now + tOff + 0.22);
          dg.gain.setValueAtTime(i === drumHits.length - 1 ? 0.34 : 0.25, now + tOff);
          dg.gain.exponentialRampToValueAtTime(0.001, now + tOff + 0.25);
          drum.connect(dg);
          dg.connect(dest);
          drum.start(now + tOff);
          drum.stop(now + tOff + 0.27);
        });
        const brassNotes: { freqs: number[]; t: number; dur: number; vol: number }[] = [
          { freqs: [392.0, 493.88, 587.33], t: 0.0, dur: 0.38, vol: 0.09 },
          { freqs: [440.0, 554.37, 659.25], t: 0.48, dur: 0.38, vol: 0.09 },
          { freqs: [523.25, 659.25, 783.99], t: 0.92, dur: 0.34, vol: 0.1 },
          { freqs: [587.33, 739.99, 880.0, 1174.66], t: 1.32, dur: 1.05, vol: 0.11 },
        ];
        brassNotes.forEach((bn) => {
          bn.freqs.forEach((f) => {
            const osc = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now + bn.t);
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1750, now + bn.t);
            g.gain.setValueAtTime(0.001, now + bn.t);
            g.gain.linearRampToValueAtTime(bn.vol, now + bn.t + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, now + bn.t + bn.dur);
            osc.connect(filter);
            filter.connect(g);
            g.connect(dest);
            osc.start(now + bn.t);
            osc.stop(now + bn.t + bn.dur + 0.03);
          });
        });
        return;
      }

      // 1. Imperial Brass Fanfare (default / imperial_brass)
      const chords: { freqs: number[]; bass: number; start: number; dur: number }[] = [
        { freqs: [349.23, 440.0, 523.25], bass: 174.61, start: 0.0, dur: 0.56 },
        { freqs: [392.0, 493.88, 587.33], bass: 196.0, start: 0.54, dur: 0.56 },
        { freqs: [329.63, 392.0, 493.88], bass: 164.81, start: 1.08, dur: 0.54 },
        { freqs: [440.0, 523.25, 659.25], bass: 220.0, start: 1.6, dur: 0.54 },
        { freqs: [349.23, 440.0, 523.25], bass: 174.61, start: 2.12, dur: 0.44 },
        { freqs: [392.0, 493.88, 587.33], bass: 196.0, start: 2.54, dur: 0.44 },
        { freqs: [523.25, 659.25, 783.99, 987.77], bass: 130.81, start: 2.96, dur: 1.35 },
      ];

      chords.forEach((ch) => {
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(ch.bass, now + ch.start);
        bassGain.gain.setValueAtTime(0.001, now + ch.start);
        bassGain.gain.linearRampToValueAtTime(isBoss ? 0.16 : 0.13, now + ch.start + 0.04);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + ch.start + ch.dur);
        bassOsc.connect(bassGain);
        bassGain.connect(dest);
        bassOsc.start(now + ch.start);
        bassOsc.stop(now + ch.start + ch.dur + 0.03);

        ch.freqs.forEach((freq) => {
          const pad = ctx.createOscillator();
          const padFilter = ctx.createBiquadFilter();
          const padGain = ctx.createGain();
          pad.type = isBoss ? 'sawtooth' : 'triangle';
          pad.frequency.setValueAtTime(freq, now + ch.start);
          padFilter.type = 'lowpass';
          padFilter.frequency.setValueAtTime(1600, now + ch.start);

          padGain.gain.setValueAtTime(0.001, now + ch.start);
          padGain.gain.linearRampToValueAtTime(isBoss ? 0.055 : 0.065, now + ch.start + 0.05);
          padGain.gain.exponentialRampToValueAtTime(0.001, now + ch.start + ch.dur);

          pad.connect(padFilter);
          padFilter.connect(padGain);
          padGain.connect(dest);
          pad.start(now + ch.start);
          pad.stop(now + ch.start + ch.dur + 0.04);
        });
      });

      const melody: { freq: number; time: number; dur: number; vol: number }[] = [
        { freq: 523.25, time: 0.0, dur: 0.17, vol: 0.19 },
        { freq: 659.25, time: 0.16, dur: 0.17, vol: 0.19 },
        { freq: 783.99, time: 0.32, dur: 0.22, vol: 0.21 },
        { freq: 880.0, time: 0.54, dur: 0.18, vol: 0.21 },
        { freq: 987.77, time: 0.72, dur: 0.34, vol: 0.23 },
        { freq: 783.99, time: 1.08, dur: 0.18, vol: 0.19 },
        { freq: 1046.5, time: 1.26, dur: 0.28, vol: 0.23 },
        { freq: 1174.66, time: 1.6, dur: 0.2, vol: 0.22 },
        { freq: 1318.51, time: 1.8, dur: 0.3, vol: 0.24 },
        { freq: 1174.66, time: 2.12, dur: 0.2, vol: 0.21 },
        { freq: 1046.5, time: 2.32, dur: 0.2, vol: 0.2 },
        { freq: 1174.66, time: 2.54, dur: 0.18, vol: 0.22 },
        { freq: 1318.51, time: 2.72, dur: 0.22, vol: 0.23 },
        { freq: 1567.98, time: 2.96, dur: 0.95, vol: 0.25 },
        { freq: 2093.0, time: 3.16, dur: 1.05, vol: 0.16 },
      ];

      melody.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.time);
        gain.gain.setValueAtTime(0.001, now + n.time);
        gain.gain.linearRampToValueAtTime(n.vol, now + n.time + 0.022);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + n.time);
        osc.stop(now + n.time + n.dur + 0.03);

        const bell = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(n.freq, now + n.time);
        bellGain.gain.setValueAtTime(0.001, now + n.time);
        bellGain.gain.linearRampToValueAtTime(n.vol * 0.45, now + n.time + 0.015);
        bellGain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur * 0.85);
        bell.connect(bellGain);
        bellGain.connect(dest);
        bell.start(now + n.time);
        bell.stop(now + n.time + n.dur + 0.03);
      });

      const arpNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      arpNotes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + 2.98 + i * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    });
  }

  public playAchievementUnlock() {
    this.safePlay((ctx, now, dest) => {
      const notes = [880, 1174.66, 1567.98];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const startTime = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.16, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.26);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(startTime);
        osc.stop(startTime + 0.28);
      });
    });
  }

  public playEntryAnimation(entryId: string) {
    this.safePlay((ctx, now, dest) => {
      if (
        entryId === 'ea_bp_prem_47' ||
        entryId === 'ea_trophy_legend' ||
        entryId === 'ea_league_legend' ||
        entryId === 'ea_trophy_eternal' ||
        entryId === 'ea_shop_cosmic_rift'
      ) {
        // Dimensional imperial portal swell + prismatic arpeggio
        const swell = ctx.createOscillator();
        const swellGain = ctx.createGain();
        swell.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + 0.38);
        swell.frequency.setValueAtTime(95, now);
        swell.frequency.exponentialRampToValueAtTime(290, now + 0.36);
        swellGain.gain.setValueAtTime(0.001, now);
        swellGain.gain.linearRampToValueAtTime(0.16, now + 0.08);
        swellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
        swell.connect(filter);
        filter.connect(swellGain);
        swellGain.connect(dest);
        swell.start(now);
        swell.stop(now + 0.58);

        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          const t = now + 0.06 + i * 0.048;
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.14, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.36);
        });
        return;
      }

      if (entryId === 'ea_bp_prem_30' || entryId === 'ea_shop_crimson_inferno') {
        // Blazing meteor drop + deep impact sub boom
        const drop = ctx.createOscillator();
        const dropGain = ctx.createGain();
        drop.type = 'sawtooth';
        drop.frequency.setValueAtTime(920, now);
        drop.frequency.exponentialRampToValueAtTime(110, now + 0.22);
        dropGain.gain.setValueAtTime(0.11, now);
        dropGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        drop.connect(dropGain);
        dropGain.connect(dest);
        drop.start(now);
        drop.stop(now + 0.25);

        const impact = ctx.createOscillator();
        const impactGain = ctx.createGain();
        impact.type = 'sine';
        const impStart = now + 0.19;
        impact.frequency.setValueAtTime(170, impStart);
        impact.frequency.exponentialRampToValueAtTime(38, impStart + 0.38);
        impactGain.gain.setValueAtTime(0.32, impStart);
        impactGain.gain.exponentialRampToValueAtTime(0.001, impStart + 0.42);
        impact.connect(impactGain);
        impactGain.connect(dest);
        impact.start(impStart);
        impact.stop(impStart + 0.44);

        [587.33, 880, 1174.66].forEach((freq, i) => {
          const chime = ctx.createOscillator();
          const cg = ctx.createGain();
          chime.type = 'triangle';
          const t = impStart + i * 0.045;
          chime.frequency.setValueAtTime(freq, t);
          cg.gain.setValueAtTime(0.001, t);
          cg.gain.linearRampToValueAtTime(0.12, t + 0.015);
          cg.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
          chime.connect(cg);
          cg.connect(dest);
          chime.start(t);
          chime.stop(t + 0.28);
        });
        return;
      }

      if (
        entryId === 'ea_bp_prem_15' ||
        entryId === 'ea_league_diamond' ||
        entryId === 'ea_league_master'
      ) {
        // Cyber hologram warp sweep + dual sci-fi ping
        const warp = ctx.createOscillator();
        const warpGain = ctx.createGain();
        warp.type = 'sine';
        warp.frequency.setValueAtTime(240, now);
        warp.frequency.exponentialRampToValueAtTime(1280, now + 0.22);
        warpGain.gain.setValueAtTime(0.001, now);
        warpGain.gain.linearRampToValueAtTime(0.16, now + 0.04);
        warpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        warp.connect(warpGain);
        warpGain.connect(dest);
        warp.start(now);
        warp.stop(now + 0.28);

        [740, 1108.73, 1480].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          const t = now + 0.1 + i * 0.055;
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.12, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.22);
        });
        return;
      }

      if (entryId === 'ea_plasma_thunder') {
        // Electric snap + thunder crack
        [0, 0.07].forEach((off, idx) => {
          const zap = ctx.createOscillator();
          const zg = ctx.createGain();
          zap.type = 'sawtooth';
          zap.frequency.setValueAtTime(1400 - idx * 280, now + off);
          zap.frequency.exponentialRampToValueAtTime(190, now + off + 0.11);
          zg.gain.setValueAtTime(0.14, now + off);
          zg.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
          zap.connect(zg);
          zg.connect(dest);
          zap.start(now + off);
          zap.stop(now + off + 0.13);
        });
        const boom = ctx.createOscillator();
        const bg = ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(135, now + 0.06);
        boom.frequency.exponentialRampToValueAtTime(42, now + 0.36);
        bg.gain.setValueAtTime(0.24, now + 0.06);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        boom.connect(bg);
        bg.connect(dest);
        boom.start(now + 0.06);
        boom.stop(now + 0.4);
        return;
      }

      if (entryId === 'ea_cloud_burst' || entryId === 'ea_shop_sakura_wind') {
        // Energetic golden cyclone / sakura wind chime
        const notes = entryId === 'ea_shop_sakura_wind'
          ? [523.25, 659.25, 783.99, 1046.5]
          : [440, 554.37, 659.25, 880];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          const t = now + i * 0.045;
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.13, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          osc.connect(g);
          g.connect(dest);
          osc.start(t);
          osc.stop(t + 0.22);
        });
        return;
      }

      // Default subtle wind glide whoosh
      const glide = ctx.createOscillator();
      const gg = ctx.createGain();
      glide.type = 'sine';
      glide.frequency.setValueAtTime(320, now);
      glide.frequency.exponentialRampToValueAtTime(560, now + 0.14);
      gg.gain.setValueAtTime(0.001, now);
      gg.gain.linearRampToValueAtTime(0.09, now + 0.025);
      gg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      glide.connect(gg);
      gg.connect(dest);
      glide.start(now);
      glide.stop(now + 0.2);
    });
  }

  public playSelect() {
    this.safePlay((ctx, now, dest) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
    });
  }
}

export const soundEngine = new SoundEngine();
