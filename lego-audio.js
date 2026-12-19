/**
 * LEGO Audio Engine (lego-audio.js) v2.1（完全上位互換版）
 * - BGM デフォルトOFF / SE デフォルトON の独立制御（v2.0準拠）
 * - preload="none" による軽量ロード
 * - 旧v1.0互換（toggleMute / isMuted / playClick / playLightOn / playHarisen / playAlert / playArpeggio / playSuccess / playFanfare）
 * - 専用シンセSE統合（playBeep / playChain / playScratch）
 */
class LegoSoundEngine {
    constructor(options = {}) {
        this.ctx = null;
        this.bgmEnabled = false;
        this.seEnabled = true;
        this.isMuted = true;
        this.currentTrack = null;
        this.bgmTitle = options.bgmTitleSrc ? this._createAudio(options.bgmTitleSrc, options.titleVol ?? 0.28) : null;
        this.bgmMain = options.bgmMainSrc ? this._createAudio(options.bgmMainSrc, options.mainVol ?? 0.24) : null;
    }

    _createAudio(src, vol) {
        try {
            const a = new Audio();
            a.preload = 'none';
            a.src = src;
            a.loop = true;
            a.volume = vol;
            return a;
        } catch (e) {
            return null;
        }
    }

    initCtx() {
        try {
            if (!this.ctx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (Ctx) this.ctx = new Ctx();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
        } catch (e) {}
    }

    syncButtons(bgmBtnEl, seBtnEl) {
        const bgmEl = bgmBtnEl || document.getElementById('btn-bgm');
        const seEl = seBtnEl || document.getElementById('btn-se');
        if (bgmEl) {
            bgmEl.textContent = this.bgmEnabled ? '🎵 BGM ON' : '🎵 BGM OFF';
            bgmEl.classList.toggle('is-on', this.bgmEnabled);
            bgmEl.classList.toggle('is-off', !this.bgmEnabled);
        }
        if (seEl) {
            seEl.textContent = this.seEnabled ? '🔊 SE ON' : '🔇 SE OFF';
            seEl.classList.toggle('is-on', this.seEnabled);
            seEl.classList.toggle('is-off', !this.seEnabled);
        }
    }

    toggleBgm(activeScene = 'title', bgmBtnEl = null) {
        this.bgmEnabled = !this.bgmEnabled;
        this.isMuted = !this.bgmEnabled;
        if (this.bgmEnabled) {
            this.initCtx();
            this.playBgm(activeScene);
            this.playClick();
        } else {
            this.stopAllBgm();
        }
        this.syncButtons(bgmBtnEl, null);
        return this.bgmEnabled;
    }

    toggleSe(seBtnEl = null) {
        this.seEnabled = !this.seEnabled;
        if (this.seEnabled) {
            this.initCtx();
            this.playClick();
        }
        this.syncButtons(null, seBtnEl);
        return this.seEnabled;
    }

    toggleMute(buttonEl, activeScene = 'title') {
        const on = this.toggleBgm(activeScene, buttonEl);
        if (buttonEl && buttonEl.id === 'btn-audio') {
            buttonEl.textContent = on ? '🔊 音声ON' : '🔇 消音中';
        }
        return on;
    }

    playBgm(scene) {
        const target = scene === 'main' ? this.bgmMain : this.bgmTitle;
        if (!target) return;
        if (this.currentTrack === target && !target.paused) return;
        this.stopAllBgm();
        this.currentTrack = target;
        if (this.bgmEnabled) {
            target.play().catch(() => {});
        }
    }

    stopAllBgm() {
        [this.bgmTitle, this.bgmMain].forEach(a => {
            if (a && !a.paused) a.pause();
        });
    }

    playTone(freq, duration = 0.14, type = 'triangle', gainVal = 0.16) {
        if (!this.seEnabled) return;
        this.initCtx();
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(gainVal, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {}
    }

    playClick() { this.playTone(640, 0.055, 'sine', 0.14); }
    playLightOn() { this.playTone(880, 0.09, 'triangle', 0.16); }
    playBeep() { this.playTone(1180, 0.06, 'square', 0.12); }
    playChain(chainNum = 1) {
        const baseScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
        const f = baseScale[Math.min(baseScale.length - 1, Math.max(0, chainNum - 1))];
        this.playTone(f, 0.10, 'triangle', 0.17);
        setTimeout(() => this.playTone(f * 1.25, 0.13, 'sine', 0.16), 55);
    }
    playScratch() {
        this.playTone(280, 0.06, 'sawtooth', 0.11);
        setTimeout(() => this.playTone(540, 0.07, 'sawtooth', 0.10), 45);
    }
    playHarisen() {
        this.playTone(170, 0.08, 'sawtooth', 0.19);
        setTimeout(() => this.playTone(540, 0.11, 'square', 0.14), 45);
    }
    playAlert() {
        this.playTone(240, 0.16, 'sawtooth', 0.21);
        setTimeout(() => this.playTone(180, 0.22, 'sawtooth', 0.22), 130);
    }
    playArpeggio(notes = [440, 554.37, 659.25, 880]) {
        notes.forEach((f, idx) => setTimeout(() => this.playTone(f, 0.11, 'triangle', 0.16), idx * 55));
    }
    playSuccess() {
        this.playArpeggio([523.25, 659.25, 783.99, 1046.5]);
    }
    playFanfare() {
        const seq = [
            { f: 523.25, t: 0, d: 0.13 },
            { f: 523.25, t: 130, d: 0.13 },
            { f: 523.25, t: 260, d: 0.13 },
            { f: 659.25, t: 390, d: 0.32 },
            { f: 783.99, t: 690, d: 0.24 },
            { f: 1046.5, t: 920, d: 0.50 }
        ];
        seq.forEach(n => setTimeout(() => this.playTone(n.f, n.d, 'triangle', 0.20), n.t));
    }
}
window.LegoSoundEngine = LegoSoundEngine;
