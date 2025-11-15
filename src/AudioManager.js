export class AudioManager {
    constructor() {
        this.audioContext = null;
        this.engineOscillator = null;
        this.engineGain = null;
        this.masterGain = null;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;

        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // Master gain
            this.masterGain = this.audioContext.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.audioContext.destination);

            // Engine sound setup
            this.engineGain = this.audioContext.createGain();
            this.engineGain.gain.value = 0;
            this.engineGain.connect(this.masterGain);

            this.engineOscillator = this.audioContext.createOscillator();
            this.engineOscillator.type = 'sawtooth';
            this.engineOscillator.frequency.value = 80;
            this.engineOscillator.connect(this.engineGain);
            this.engineOscillator.start();

            this.initialized = true;
        } catch (error) {
            console.warn('Audio initialization failed:', error);
        }
    }

    updateEngine(speed, rpm) {
        if (!this.initialized) {
            this.init();
        }

        if (!this.audioContext || !this.engineOscillator) return;

        // Update engine sound based on RPM
        const baseFreq = 80;
        const maxFreq = 400;
        const targetFreq = baseFreq + (rpm / 8000) * (maxFreq - baseFreq);

        this.engineOscillator.frequency.linearRampToValueAtTime(
            targetFreq,
            this.audioContext.currentTime + 0.1
        );

        // Update volume based on speed
        const targetVolume = Math.min(0.3, (speed / 200) * 0.3);
        this.engineGain.gain.linearRampToValueAtTime(
            targetVolume,
            this.audioContext.currentTime + 0.1
        );
    }

    playCountdown() {
        if (!this.initialized) {
            this.init();
        }

        if (!this.audioContext) return;

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.frequency.value = 440;
        gain.gain.value = 0.2;

        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
        osc.stop(this.audioContext.currentTime + 0.2);
    }

    playGo() {
        if (!this.initialized) {
            this.init();
        }

        if (!this.audioContext) return;

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.frequency.value = 880;
        gain.gain.value = 0.3;

        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
        osc.stop(this.audioContext.currentTime + 0.5);
    }

    playLapComplete() {
        if (!this.initialized) {
            this.init();
        }

        if (!this.audioContext) return;

        const frequencies = [523.25, 659.25, 783.99]; // C, E, G

        frequencies.forEach((freq, index) => {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();

            osc.connect(gain);
            gain.connect(this.masterGain);

            osc.frequency.value = freq;
            gain.gain.value = 0.2;

            const startTime = this.audioContext.currentTime + index * 0.15;
            osc.start(startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3);
            osc.stop(startTime + 0.3);
        });
    }

    playCollision() {
        if (!this.initialized) {
            this.init();
        }

        if (!this.audioContext) return;

        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.type = 'square';
        osc.frequency.value = 100;
        gain.gain.value = 0.3;

        osc.start();
        osc.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
        osc.stop(this.audioContext.currentTime + 0.1);
    }
}
