/**
 * Web Audio Arcade Sound & Cheerful Marimba BGM Synthesizer
 * Zero external audio assets needed — crisp, instant, low-latency game juice.
 */

let sharedCtx = null;

const getAudioCtx = () => {
    if (typeof window === 'undefined') return null;
    try {
        if (!sharedCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            sharedCtx = new Ctx();
        }
        if (sharedCtx.state === 'suspended') {
            sharedCtx.resume().catch(() => {});
        }
        return sharedCtx;
    } catch {
        return null;
    }
};

const playTone = (freq, duration = 0.14, type = 'triangle', gainVal = 0.16, delay = 0, slideTo = null) => {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
        }
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    } catch {
        // Ignore audio errors
    }
};

const playNoiseBurst = (duration = 0.12, gainVal = 0.12, highpass = 800, delay = 0) => {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
        const now = ctx.currentTime + delay;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(highpass, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start(now);
    } catch {
        // Ignore
    }
};

// Pentatonic combo ascending chime (C5 -> D5 -> E5 -> G5 -> A5 -> C6)
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export const sfxComboHit = (combo = 1) => {
    const base = PENTATONIC[Math.min(Math.max(0, combo - 1), PENTATONIC.length - 1)];
    playTone(base, 0.16, 'triangle', 0.18, 0);
    playTone(base * 1.5, 0.18, 'sine', 0.11, 0.05);
};

export const sfxGoldClink = () => {
    playTone(1046.5, 0.11, 'sine', 0.18, 0);
    playTone(1396.9, 0.18, 'triangle', 0.16, 0.06);
    playTone(2093.0, 0.2, 'sine', 0.1, 0.12);
};

export const sfxArrowTwang = () => {
    playTone(260, 0.14, 'sawtooth', 0.09, 0, 620);
    playNoiseBurst(0.1, 0.1, 1400, 0.02);
};

export const sfxBellDing = () => {
    playTone(1318.5, 0.28, 'sine', 0.18, 0);
    playTone(2637.0, 0.22, 'sine', 0.08, 0.02);
};

export const sfxCannonBoom = () => {
    playTone(165, 0.26, 'sine', 0.26, 0, 42);
    playNoiseBurst(0.22, 0.16, 260, 0);
};

export const sfxBrickPop = (combo = 1) => {
    const freq = PENTATONIC[Math.min(Math.max(0, combo - 1), PENTATONIC.length - 1)];
    playTone(freq, 0.12, 'square', 0.08, 0, freq * 1.25);
};

export const sfxPaddleBounce = () => {
    playTone(440, 0.07, 'triangle', 0.14, 0, 520);
};

export const sfxSnakeEat = (combo = 1) => {
    const freq = PENTATONIC[Math.min(Math.max(0, combo - 1), PENTATONIC.length - 1)];
    playTone(freq * 0.85, 0.08, 'sine', 0.16, 0, freq * 1.3);
    playTone(freq * 1.3, 0.1, 'triangle', 0.12, 0.06);
};

export const sfxSplash = () => {
    playNoiseBurst(0.16, 0.12, 950, 0);
    playTone(320, 0.12, 'sine', 0.1, 0.02, 540);
};

export const sfxTrainSwitch = () => {
    playTone(380, 0.08, 'triangle', 0.12, 0, 560);
    playTone(560, 0.08, 'triangle', 0.1, 0.05);
};

export const sfxDialClick = () => {
    playTone(760, 0.05, 'triangle', 0.12, 0, 920);
};

export const sfxCraneDrop = () => {
    playTone(210, 0.14, 'triangle', 0.18, 0, 110);
    playTone(523.25, 0.15, 'sine', 0.14, 0.07);
};

export const sfxFailThud = () => {
    playTone(195, 0.22, 'sawtooth', 0.13, 0, 105);
    playTone(145, 0.24, 'triangle', 0.12, 0.08, 88);
};

export const sfxVictoryFanfare = () => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
        playTone(n, idx === notes.length - 1 ? 0.42 : 0.14, 'triangle', 0.16, idx * 0.09);
    });
};

// Gentle cheerful pentatonic Marimba BGM Loop
class ArcadeBgmPlayer {
    constructor() {
        this.timer = null;
        this.step = 0;
        this.running = false;
        this.melody = [
            523.25, 659.25, 783.99, 659.25,
            587.33, 783.99, 880.0, 783.99,
            659.25, 783.99, 1046.5, 880.0,
            783.99, 659.25, 587.33, 0,
        ];
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.step = 0;
        this.timer = setInterval(() => {
            if (!this.running) return;
            const note = this.melody[this.step % this.melody.length];
            if (note > 0) {
                playTone(note, 0.22, 'sine', 0.035, 0);
            }
            if (this.step % 4 === 0) {
                playTone(261.63, 0.26, 'triangle', 0.028, 0);
            }
            this.step += 1;
        }, 320);
    }

    stop() {
        this.running = false;
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
}

export const arcadeBgm = new ArcadeBgmPlayer();
