// ============================================================
// AUDIO.JS — Sound effects manager using Web Audio API
// ============================================================

const AudioManager = {
    ctx: null,
    masterGain: null,
    sounds: {},
    initialized: false,

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5;
        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
        this._generateSounds();
    },

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    _generateSounds() {
        // Pre-generate sound buffers
        this.sounds.pistol = this._createShootSound(800, 0.08, 0.6);
        this.sounds.shotgun = this._createShootSound(200, 0.15, 0.9);
        this.sounds.rifle = this._createShootSound(600, 0.06, 0.7);
        this.sounds.hit = this._createHitSound();
        this.sounds.enemyDie = this._createExplosionSound(0.3);
        this.sounds.playerHurt = this._createPlayerHurtSound();
        this.sounds.reload = this._createReloadSound();
        this.sounds.pickup = this._createPickupSound();
        this.sounds.empty = this._createEmptySound();
        this.sounds.levelComplete = this._createLevelCompleteSound();
        this.sounds.explosion = this._createExplosionSound(0.6);
    },

    play(name, volume = 1.0) {
        if (!this.initialized || !this.sounds[name]) return;
        this.resume();
        const source = this.ctx.createBufferSource();
        source.buffer = this.sounds[name];
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(this.masterGain);
        source.start(0);
    },

    _createBuffer(duration, fn) {
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            const t = i / sampleRate;
            data[i] = fn(t, duration);
        }
        return buffer;
    },

    _createShootSound(freq, duration, intensity) {
        return this._createBuffer(duration, (t, d) => {
            const env = Math.exp(-t * 30) * intensity;
            const noise = (Math.random() * 2 - 1) * 0.5;
            const tone = Math.sin(2 * Math.PI * freq * t * (1 - t / d));
            return (tone * 0.5 + noise) * env;
        });
    },

    _createHitSound() {
        return this._createBuffer(0.1, (t) => {
            const env = Math.exp(-t * 40);
            return Math.sin(2 * Math.PI * 1200 * t) * env * 0.4;
        });
    },

    _createExplosionSound(intensity) {
        return this._createBuffer(0.5, (t) => {
            const env = Math.exp(-t * 6) * intensity;
            const noise = (Math.random() * 2 - 1);
            const low = Math.sin(2 * Math.PI * 60 * t);
            return (noise * 0.6 + low * 0.4) * env;
        });
    },

    _createPlayerHurtSound() {
        return this._createBuffer(0.2, (t) => {
            const env = Math.exp(-t * 15);
            return Math.sin(2 * Math.PI * 300 * t * (1 + t * 5)) * env * 0.5;
        });
    },

    _createReloadSound() {
        return this._createBuffer(0.4, (t) => {
            const click1 = t < 0.05 ? Math.sin(2 * Math.PI * 2000 * t) * (1 - t / 0.05) : 0;
            const slide = (t > 0.15 && t < 0.25) ? (Math.random() * 2 - 1) * 0.3 * (1 - (t - 0.15) / 0.1) : 0;
            const click2 = (t > 0.3 && t < 0.35) ? Math.sin(2 * Math.PI * 2500 * t) * (1 - (t - 0.3) / 0.05) : 0;
            return (click1 + slide + click2) * 0.6;
        });
    },

    _createPickupSound() {
        return this._createBuffer(0.3, (t) => {
            const env = Math.exp(-t * 10);
            const freq = 600 + t * 2000;
            return Math.sin(2 * Math.PI * freq * t) * env * 0.3;
        });
    },

    _createEmptySound() {
        return this._createBuffer(0.05, (t) => {
            return Math.sin(2 * Math.PI * 3000 * t) * (1 - t / 0.05) * 0.3;
        });
    },

    _createLevelCompleteSound() {
        return this._createBuffer(1.0, (t) => {
            const env = Math.exp(-t * 2);
            const f1 = Math.sin(2 * Math.PI * 523 * t); // C5
            const f2 = t > 0.15 ? Math.sin(2 * Math.PI * 659 * t) : 0; // E5
            const f3 = t > 0.3 ? Math.sin(2 * Math.PI * 784 * t) : 0; // G5
            const f4 = t > 0.5 ? Math.sin(2 * Math.PI * 1047 * t) : 0; // C6
            return (f1 + f2 + f3 + f4) * env * 0.15;
        });
    },

    // Ambient drone 
    _ambientOsc: null,
    startAmbient(level) {
        if (!this.initialized) return;
        this.stopAmbient();
        this.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.value = level === 3 ? 55 : level === 2 ? 45 : 40;
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        gain.gain.value = 0.03;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        this._ambientOsc = { osc, gain };
    },

    stopAmbient() {
        if (this._ambientOsc) {
            this._ambientOsc.osc.stop();
            this._ambientOsc = null;
        }
    },

    setMasterVolume(v) {
        if (this.masterGain) this.masterGain.gain.value = UTILS.clamp(v, 0, 1);
    }
};
