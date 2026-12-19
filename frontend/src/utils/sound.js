import startSlotUrl from '../../audio/start_slot.ogg';
import columnStopUrl from '../../audio/slot_column_stop.ogg';
import stopColumnUrl from '../../audio/slot_stop_column.ogg';
import slotSpinUrl from '../../audio/slot_spin.ogg';
import slotWinUrl from '../../audio/slot_win.ogg';
import clickUrl from '../../audio/click.ogg';
import sweetSoundUrl from '../../audio/candy_crush_sweet.mp3';
import tastySoundUrl from '../../audio/tasty-candy-crush.mp3';
import divineSoundUrl from '../../audio/divine-candy-crush.mp3';
import bgMusicUrl from '../../audio/bg_music.mpeg';

const VOICE_CALLOUT_SOURCES = {
  sweet: sweetSoundUrl,
  tasty: tastySoundUrl,
  divine: divineSoundUrl,
};

const AUDIO_SOURCES = {
  start: startSlotUrl,
  stop: columnStopUrl,
  stopFinal: stopColumnUrl,
  spin: slotSpinUrl,
  win: slotWinUrl,
  click: clickUrl,
  ...VOICE_CALLOUT_SOURCES,
};

class CandySoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.buffers = {};
    this.rawPromises = {};
    this.decodePromises = {};
    this.failedDecode = {};
    this.lastStartTime = 0;
    this.lastSweetTime = 0;
    this.lastWinTime = 0;
    this.lastCascadeWinTime = 0;
    this.spinLoopSource = null;
    this.spinLoopGain = null;
    this.spinLoopAudio = null;
    this.spinLoopToken = 0;
    this.bgAudio = null;
    this.bgSource = null;
    this.bgGain = null;
    this.bgStarted = false;
    this.bgDucked = false;

    if (typeof window !== 'undefined') {
      Object.entries(AUDIO_SOURCES).forEach(([key, url]) => this.prefetch(key, url));
      this.prefetch('bg', bgMusicUrl);
      this.setupAudioUnlock();
    }
  }

  setupAudioUnlock() {
    const unlock = () => {
      this.ensureContext();
      if (!this.muted && !this.musicMuted) {
        this.startBgMusic();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseBgPlayback();
        this.stopSpinLoop();
      } else if (!this.muted && !this.musicMuted && this.bgStarted) {
        this.startBgMusic();
      }
    });
  }

  prefetch(key, url) {
    this.rawPromises[key] = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx) {
      Object.keys(AUDIO_SOURCES).forEach((k) => this.decodePending(k));
    }
    return this.ctx;
  }

  decodePending(key) {
    if (!this.ctx || this.buffers[key] || this.failedDecode[key]) return Promise.resolve(this.buffers[key] || null);
    if (this.decodePromises[key]) return this.decodePromises[key];

    const rawPromise = this.rawPromises[key];
    if (!rawPromise) return Promise.resolve(null);

    this.decodePromises[key] = rawPromise
      .then((arrayBuf) => {
        if (!arrayBuf || !this.ctx) return null;
        return this.ctx.decodeAudioData(arrayBuf.slice(0));
      })
      .then((decoded) => {
        if (decoded) {
          this.buffers[key] = decoded;
        } else {
          this.failedDecode[key] = true;
        }
        return decoded || null;
      })
      .catch(() => {
        this.failedDecode[key] = true;
        return null;
      });

    return this.decodePromises[key];
  }

  withReadyContext(fn) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      fn(ctx);
    } else {
      ctx.resume()
        .then(() => {
          if (!this.muted) fn(ctx);
        })
        .catch(() => {});
    }
  }

  ensureBgAudio() {
    if (!this.bgAudio && typeof window !== 'undefined') {
      const audio = new Audio(bgMusicUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.bgDucked ? 0.12 : 0.22;
      audio.addEventListener('error', () => {
        // Fallback to Web Audio decoded buffer if <audio> rejects .mpeg MIME
        this.bgAudioFailed = true;
        this.startBgViaWebAudio();
      });
      this.bgAudio = audio;
    }
    return this.bgAudio;
  }

  startBgViaWebAudio() {
    if (this.muted || this.musicMuted || this.bgSource) return;
    this.decodePending('bg').then((buf) => {
      if (!buf || this.muted || this.musicMuted || this.bgSource) return;
      this.withReadyContext((ctx) => {
        if (this.bgSource || this.muted || this.musicMuted) return;
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        src.loop = true;
        gain.gain.value = this.bgDucked ? 0.12 : 0.22;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        this.bgSource = src;
        this.bgGain = gain;
        this.bgStarted = true;
      });
    });
  }

  startBgMusic() {
    if (this.muted || this.musicMuted) return;
    if (this.bgAudioFailed) {
      this.startBgViaWebAudio();
      return;
    }
    const bg = this.ensureBgAudio();
    if (!bg) return;
    if (bg.paused) {
      bg.play()
        .then(() => {
          this.bgStarted = true;
        })
        .catch(() => {
          // Will retry on next user gesture
        });
    }
  }

  pauseBgPlayback() {
    if (this.bgAudio && !this.bgAudio.paused) {
      this.bgAudio.pause();
    }
    if (this.bgSource) {
      try {
        this.bgSource.stop();
        this.bgSource.disconnect();
        this.bgGain?.disconnect();
      } catch {
        // Ignore
      }
      this.bgSource = null;
      this.bgGain = null;
    }
  }

  duckBgMusic(ducked) {
    this.bgDucked = ducked;
    const targetVol = ducked ? 0.11 : 0.22;
    if (this.bgAudio) {
      this.bgAudio.volume = targetVol;
    }
    if (this.bgGain && this.ctx) {
      this.bgGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.08);
    }
  }

  playSynthFallback(key, playbackRate = 1.0) {
    switch (key) {
      case 'click':
        this.playTone(720 * playbackRate, 0.055, 'triangle', 0.11, 0, 960 * playbackRate);
        break;
      case 'start':
        this.playTone(280, 0.14, 'triangle', 0.14, 0, 520);
        break;
      case 'stop':
      case 'stopFinal':
        this.playTone(key === 'stopFinal' ? 240 : 190 * playbackRate, 0.09, 'sine', 0.16, 0, 110);
        break;
      case 'win':
      case 'sweet':
      case 'tasty':
      case 'divine':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this.playTone(freq, 0.18, 'triangle', 0.12, i * 0.055);
        });
        break;
      default:
        break;
    }
  }

  playBufferOrAudio(key, fallbackUrl, volume = 0.75, playbackRate = 1.0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const buf = this.buffers[key];

    if (ctx && buf) {
      this.withReadyContext((readyCtx) => {
        const src = readyCtx.createBufferSource();
        const gain = readyCtx.createGain();
        src.buffer = buf;
        src.playbackRate.value = playbackRate;
        gain.gain.value = volume;
        src.connect(gain);
        gain.connect(readyCtx.destination);
        src.onended = () => {
          try {
            src.disconnect();
            gain.disconnect();
          } catch {
            // Ignore cleanup errors
          }
        };
        src.start(0);
      });
      return;
    }

    // If still decoding, wait briefly and play via Web Audio once decoded (avoids mobile autoplay blocks inside rAF!)
    if (ctx && !this.failedDecode[key] && this.decodePromises[key]) {
      this.decodePromises[key].then((decoded) => {
        if (decoded && !this.muted) {
          this.playBufferOrAudio(key, fallbackUrl, volume, playbackRate);
        } else if (!decoded && !this.muted) {
          this.playHtmlAudioWithSynthFallback(key, fallbackUrl, volume, playbackRate);
        }
      });
      return;
    }

    this.playHtmlAudioWithSynthFallback(key, fallbackUrl, volume, playbackRate);
  }

  playHtmlAudioWithSynthFallback(key, fallbackUrl, volume, playbackRate) {
    if (this.muted) return;
    try {
      const audio = new Audio(fallbackUrl);
      audio.volume = volume;
      audio.playbackRate = playbackRate;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          this.playSynthFallback(key, playbackRate);
        });
      }
    } catch {
      this.playSynthFallback(key, playbackRate);
    }
  }

  startSpinLoop() {
    if (this.muted) return;
    this.stopSpinLoop();
    const token = ++this.spinLoopToken;
    this.duckBgMusic(true);

    const startWithBuffer = (buf) => {
      if (this.muted || token !== this.spinLoopToken) return;
      this.withReadyContext((ctx) => {
        if (this.muted || token !== this.spinLoopToken) return;
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        src.loop = true;
        gain.gain.value = 0.4;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        this.spinLoopSource = src;
        this.spinLoopGain = gain;
      });
    };

    const ctx = this.ensureContext();
    if (ctx && this.buffers.spin) {
      startWithBuffer(this.buffers.spin);
      return;
    }

    if (ctx && !this.failedDecode.spin) {
      this.decodePending('spin').then((buf) => {
        if (buf) {
          startWithBuffer(buf);
        } else if (token === this.spinLoopToken && !this.muted) {
          this.startHtmlSpinLoop(token);
        }
      });
      return;
    }

    this.startHtmlSpinLoop(token);
  }

  startHtmlSpinLoop(token) {
    if (this.muted || token !== this.spinLoopToken) return;
    try {
      const audio = new Audio(slotSpinUrl);
      audio.loop = true;
      audio.volume = 0.4;
      this.spinLoopAudio = audio;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (token !== this.spinLoopToken || this.muted) {
            audio.pause();
            audio.currentTime = 0;
          }
        }).catch(() => {});
      }
    } catch {
      // Ignore
    }
  }

  stopSpinLoop() {
    this.spinLoopToken++;
    this.duckBgMusic(false);
    if (this.spinLoopSource) {
      try {
        this.spinLoopSource.stop();
        this.spinLoopSource.disconnect();
        this.spinLoopGain?.disconnect();
      } catch {
        // Ignore
      }
      this.spinLoopSource = null;
      this.spinLoopGain = null;
    }
    if (this.spinLoopAudio) {
      try {
        this.spinLoopAudio.pause();
        this.spinLoopAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.spinLoopAudio = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopSpinLoop();
      this.pauseBgPlayback();
    } else if (!this.musicMuted) {
      this.startBgMusic();
    }
  }

  setMusicMuted(musicMuted) {
    this.musicMuted = musicMuted;
    if (musicMuted) {
      this.pauseBgPlayback();
    } else if (!this.muted) {
      this.startBgMusic();
    }
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
    if (this.muted) return;
    this.withReadyContext((ctx) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore
        }
      };
    });
  }

  playClick() {
    this.startBgMusic();
    this.playBufferOrAudio('click', clickUrl, 0.58, 1.0);
  }

  playLeverPull() {
    this.startBgMusic();
    const now = performance.now();
    if (now - this.lastStartTime < 450) return;
    this.lastStartTime = now;
    this.playBufferOrAudio('start', startSlotUrl, 0.72, 1.0);
    this.startSpinLoop();
  }

  playReelTick() {
    // Soft Web Audio fallback tick only when loop audio couldn't start
    if (!this.spinLoopSource && !this.spinLoopAudio && !this.muted) {
      this.playTone(420, 0.025, 'triangle', 0.035);
    }
  }

  playReelStop(colIndex = 0) {
    if (colIndex >= 4) {
      this.playBufferOrAudio('stopFinal', stopColumnUrl, 0.85, 1.0);
    } else {
      const rate = 0.96 + colIndex * 0.025;
      this.playBufferOrAudio('stop', columnStopUrl, 0.75, rate);
    }
  }

  playVoiceCallout(key, fallbackUrl) {
    const now = performance.now();
    if (now - this.lastSweetTime < 450) return;
    this.lastSweetTime = now;
    this.playBufferOrAudio(key, fallbackUrl, 0.85, 1.0);
  }

  playSweet() {
    this.playVoiceCallout('sweet', sweetSoundUrl);
  }

  playTasty() {
    this.playVoiceCallout('tasty', tastySoundUrl);
  }

  playDivine() {
    this.playVoiceCallout('divine', divineSoundUrl);
  }

  playWinSfx(volume = 0.8) {
    const now = performance.now();
    if (now - this.lastWinTime < 450) return;
    this.lastWinTime = now;
    this.playBufferOrAudio('win', slotWinUrl, volume, 1.0);
  }

  playCascadeCrush() {
    this.lastCascadeWinTime = performance.now();
    this.playWinSfx(0.8);
  }

  playWinFanfare(isBig = false, voice = 'sweet') {
    const now = performance.now();
    // Play win chime if it didn't just play on cascade highlight, then voice ("Sweet!" / "Tasty!" / "Divine!") right with the modal
    if (now - this.lastCascadeWinTime > 1500) {
      this.playWinSfx(isBig ? 0.88 : 0.76);
    }
    const voiceKey = VOICE_CALLOUT_SOURCES[voice] ? voice : 'sweet';
    this.playVoiceCallout(voiceKey, VOICE_CALLOUT_SOURCES[voiceKey]);
    if (isBig) {
      [587.33, 783.99, 987.77, 1174.66].forEach((n, idx) => {
        this.playTone(n, 0.25, 'triangle', 0.11, idx * 0.07);
      });
    }
  }

  playJackpot() {
    this.playWinSfx(0.92);
    this.playSweet();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.35, 'triangle', 0.14, idx * 0.09);
    });
  }

  playBonusPop() {
    this.startBgMusic();
    this.playBufferOrAudio('click', clickUrl, 0.65, 1.15);
    this.playTone(960, 0.2, 'triangle', 0.12, 0.05, 1440);
  }
}

export const soundFX = new CandySoundEngine();
