/**
 * LEGO Audio Engine (lego-audio.js) v3.0（完全上位互換＋リアルタイム8-bit/16-bitチップチューンBGM内蔵版）
 * - BGM デフォルトOFF / SE デフォルトON の独立制御
 * - MP3指定があれば従来のMP3再生、未指定なら完全自作・容量ゼロのWeb AudioチップチューンBGMを自動演奏
 * - 5テーマ（hero / adventure / puzzle / chill / boss）切替＋タイトル文字コードによる自動振り分け
 * - window.LEGO_ENHANCE_CFG?.bgmTheme を自動参照
 * - preload="none" による軽量ロード
 * - 完全後方互換メソッド＋playStamp / playConfetti 追加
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

        this.bgmTheme = options.bgmTheme || null;
        this._synthTimer = null;
        this._synthStep = 0;
        this._synthPausedByVis = false;
        this._noiseBuf = null;

        this._onVisChange = () => {
            if (!this.bgmEnabled || this._hasMp3()) return;
            if (document.hidden) {
                this._stopSynthTimer();
                this._synthPausedByVis = true;
            } else if (this._synthPausedByVis) {
                this._synthPausedByVis = false;
                this._startSynthTimer();
            }
        };
        if (typeof document !== 'undefined' && document.addEventListener) {
            document.addEventListener('visibilitychange', this._onVisChange);
        }
    }

    _hasMp3(scene) {
        if (scene === 'main') return Boolean(this.bgmMain);
        if (scene === 'title') return Boolean(this.bgmTitle);
        return Boolean(this.bgmTitle || this.bgmMain);
    }

    _resolveTheme() {
        const themes = ['hero', 'adventure', 'puzzle', 'chill', 'boss'];
        if (this.bgmTheme && themes.includes(this.bgmTheme)) return this.bgmTheme;
        if (typeof window !== 'undefined' && window.LEGO_ENHANCE_CFG && themes.includes(window.LEGO_ENHANCE_CFG.bgmTheme)) {
            return window.LEGO_ENHANCE_CFG.bgmTheme;
        }
        const title = (typeof document !== 'undefined' && document.title) ? document.title : 'joho1';
        let sum = 0;
        for (let i = 0; i < title.length; i++) sum += title.charCodeAt(i);
        return themes[sum % themes.length];
    }

    setBgmTheme(theme) {
        this.bgmTheme = theme;
        this._synthStep = 0;
        if (this.bgmEnabled && !this._hasMp3()) {
            this._stopSynthTimer();
            this._startSynthTimer();
        }
    }

    _getThemeScore(theme) {
        // 0 は休符。すべて完全自作オリジナル8小節/2小節フレーズ
        const SCORES = {
            // Cメジャー 136 BPM 快活ヒーロー行進曲
            hero: {
                bpm: 136,
                melType: 'square',
                basType: 'triangle',
                melVol: 0.045,
                basVol: 0.055,
                hatVol: 0.014,
                mel: [
                    523.25, 0, 659.25, 783.99, 1046.5, 0, 783.99, 659.25,
                    587.33, 0, 698.46, 880.0, 987.77, 880.0, 783.99, 0,
                    659.25, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 523.25,
                    587.33, 0, 783.99, 0, 659.25, 0, 523.25, 0
                ],
                bas: [
                    130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
                    146.83, 0, 220.0, 0, 196.0, 0, 146.83, 0,
                    164.81, 0, 196.0, 0, 174.61, 0, 196.0, 0,
                    196.0, 0, 146.83, 0, 130.81, 0, 130.81, 0
                ]
            },
            // Gメジャー 124 BPM SFC風冒険ループ
            adventure: {
                bpm: 124,
                melType: 'square',
                basType: 'triangle',
                melVol: 0.042,
                basVol: 0.056,
                hatVol: 0.012,
                mel: [
                    392.0, 493.88, 587.33, 0, 783.99, 0, 739.99, 659.25,
                    587.33, 0, 493.88, 587.33, 659.25, 0, 0, 0,
                    523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 493.88,
                    440.0, 0, 587.33, 0, 392.0, 0, 493.88, 0
                ],
                bas: [
                    196.0, 0, 146.83, 0, 196.0, 0, 146.83, 0,
                    164.81, 0, 123.47, 0, 130.81, 0, 164.81, 0,
                    130.81, 0, 196.0, 0, 146.83, 0, 220.0, 0,
                    146.83, 0, 110.0, 0, 196.0, 0, 196.0, 0
                ]
            },
            // Fメジャー 118 BPM 軽快ピコピコパズル
            puzzle: {
                bpm: 118,
                melType: 'triangle',
                basType: 'square',
                melVol: 0.055,
                basVol: 0.030,
                hatVol: 0.012,
                mel: [
                    349.23, 0, 440.0, 523.25, 698.46, 0, 587.33, 523.25,
                    466.16, 0, 523.25, 440.0, 392.0, 0, 440.0, 0,
                    523.25, 659.25, 698.46, 0, 783.99, 698.46, 587.33, 0,
                    523.25, 440.0, 392.0, 523.25, 349.23, 0, 0, 0
                ],
                bas: [
                    174.61, 0, 130.81, 0, 174.61, 0, 130.81, 0,
                    116.54, 0, 174.61, 0, 130.81, 0, 196.0, 0,
                    174.61, 0, 146.83, 0, 116.54, 0, 174.61, 0,
                    130.81, 0, 196.0, 0, 174.61, 0, 130.81, 0
                ]
            },
            // Dメジャー 104 BPM 脱力ポップ喫茶ループ
            chill: {
                bpm: 104,
                melType: 'triangle',
                basType: 'sine',
                melVol: 0.052,
                basVol: 0.060,
                hatVol: 0.009,
                mel: [
                    587.33, 0, 0, 493.88, 554.37, 0, 440.0, 0,
                    392.0, 0, 493.88, 0, 440.0, 0, 0, 0,
                    392.0, 0, 440.0, 493.88, 587.33, 0, 659.25, 0,
                    554.37, 0, 493.88, 440.0, 587.33, 0, 0, 0
                ],
                bas: [
                    146.83, 0, 0, 146.83, 123.47, 0, 0, 123.47,
                    196.0, 0, 0, 196.0, 220.0, 0, 164.81, 0,
                    196.0, 0, 0, 146.83, 123.47, 0, 0, 123.47,
                    220.0, 0, 164.81, 0, 146.83, 0, 0, 0
                ]
            },
            // Aマイナー 148 BPM 緊迫8-bitボス戦ループ
            boss: {
                bpm: 148,
                melType: 'square',
                basType: 'sawtooth',
                melVol: 0.040,
                basVol: 0.028,
                hatVol: 0.016,
                mel: [
                    440.0, 440.0, 523.25, 440.0, 659.25, 0, 587.33, 523.25,
                    493.88, 0, 523.25, 587.33, 659.25, 0, 493.88, 0,
                    440.0, 523.25, 659.25, 783.99, 698.46, 659.25, 587.33, 523.25,
                    493.88, 440.0, 415.30, 493.88, 440.0, 0, 329.63, 0
                ],
                bas: [
                    110.0, 110.0, 164.81, 110.0, 110.0, 110.0, 164.81, 110.0,
                    123.47, 123.47, 146.83, 123.47, 164.81, 164.81, 123.47, 123.47,
                    110.0, 110.0, 174.61, 174.61, 146.83, 146.83, 196.0, 196.0,
                    123.47, 123.47, 103.83, 123.47, 110.0, 110.0, 164.81, 0
                ]
            }
        };
        return SCORES[theme] || SCORES.hero;
    }

    _getNoiseBuffer() {
        if (this._noiseBuf || !this.ctx) return this._noiseBuf;
        try {
            const len = Math.floor(this.ctx.sampleRate * 0.04);
            const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
            this._noiseBuf = buf;
        } catch (e) {}
        return this._noiseBuf;
    }

    _playSynthNote(freq, dur, type, vol) {
        if (!this.ctx || !freq) return;
        try {
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(vol, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + dur + 0.01);
        } catch (e) {}
    }

    _playHat(vol) {
        if (!this.ctx) return;
        const buf = this._getNoiseBuffer();
        if (!buf) return;
        try {
            const now = this.ctx.currentTime;
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            const hp = this.ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(6500, now);
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
            src.connect(hp);
            hp.connect(gain);
            gain.connect(this.ctx.destination);
            src.start(now);
            src.stop(now + 0.04);
        } catch (e) {}
    }

    _startSynthTimer() {
        this._stopSynthTimer();
        if (!this.bgmEnabled || document.hidden) return;
        this.initCtx();
        if (!this.ctx) return;
        const score = this._getThemeScore(this._resolveTheme());
        const stepMs = Math.round((60 / score.bpm / 2) * 1000); // 8分音符ステップ
        const stepSec = stepMs / 1000;

        const tick = () => {
            if (!this.bgmEnabled || !this.ctx) return;
            const idx = this._synthStep % score.mel.length;
            const m = score.mel[idx];
            const b = score.bas[idx];
            if (m) this._playSynthNote(m, stepSec * 0.86, score.melType, score.melVol);
            if (b) this._playSynthNote(b, stepSec * 0.90, score.basType, score.basVol);
            if (idx % 2 === 1) this._playHat(score.hatVol);
            this._synthStep = (this._synthStep + 1) % score.mel.length;
        };
        tick();
        this._synthTimer = setInterval(tick, stepMs);
    }

    _stopSynthTimer() {
        if (this._synthTimer !== null) {
            clearInterval(this._synthTimer);
            this._synthTimer = null;
        }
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
        if (target) {
            this._stopSynthTimer();
            if (this.currentTrack === target && !target.paused) return;
            this.stopAllBgm();
            this.currentTrack = target;
            if (this.bgmEnabled) {
                target.play().catch(() => {});
            }
            return;
        }
        // MP3未設定のアプリはリアルタイムチップチューンBGMを自動再生
        if (this.bgmEnabled) {
            this._startSynthTimer();
        }
    }

    stopAllBgm() {
        [this.bgmTitle, this.bgmMain].forEach(a => {
            if (a && !a.paused) a.pause();
        });
        this._stopSynthTimer();
        this._synthPausedByVis = false;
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
    playStamp() {
        this.playTone(150, 0.09, 'triangle', 0.22);
        setTimeout(() => this.playTone(95, 0.14, 'square', 0.13), 25);
        setTimeout(() => this.playTone(520, 0.06, 'sine', 0.08), 50);
    }
    playConfetti() {
        this.playTone(523.25, 0.08, 'triangle', 0.16);
        setTimeout(() => this.playTone(659.25, 0.09, 'triangle', 0.16), 60);
        setTimeout(() => this.playTone(783.99, 0.11, 'triangle', 0.17), 120);
        setTimeout(() => this.playTone(1046.5, 0.28, 'sine', 0.19), 185);
        setTimeout(() => this.playTone(1318.5, 0.34, 'triangle', 0.16), 250);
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
