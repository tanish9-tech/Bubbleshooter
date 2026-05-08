class SoundManager {
  constructor() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      this.ctx = new AudioContext();
    }
    this.masterVolume = 1.0;
    this.sfxVolume = 0.8;
    this.musicVolume = 0.6;
    this.isInitialized = false;
    this.musicNode = null;
    this.musicGain = null;
    
    document.addEventListener('visibilitychange', () => this.handleVisibilityChange());
  }

  init() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isInitialized = true;
  }

  setSFXVolume(val) {
    this.sfxVolume = Utils.clamp(val, 0, 1);
  }

  setMusicVolume(val) {
    this.musicVolume = Utils.clamp(val, 0, 1);
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume * this.masterVolume, this.ctx.currentTime, 0.1);
    }
  }

  playOscillator(type, freqStart, freqEnd, duration, vol, type2 = null) {
    if (!this.isInitialized || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
    if (freqEnd && freqStart !== freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, this.ctx.currentTime + duration);
    }
    
    gain.gain.setValueAtTime(vol * this.sfxVolume * this.masterVolume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playShoot() {
    this.playOscillator('sine', 800, 400, 0.15, 0.3);
  }

  playPop() {
    if (!this.isInitialized || !this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.08;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2000;
    filter.Q.value = 1;
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4 * this.sfxVolume * this.masterVolume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    noise.start();
  }

  playCombo(multiplier) {
    if (!this.isInitialized || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    const numNotes = Math.min(Math.floor(multiplier), 4);
    
    for (let i = 0; i < numNotes; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      
      const startTime = this.ctx.currentTime + (i * 0.1);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2 * this.sfxVolume * this.masterVolume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    }
  }

  playFail() {
    this.playOscillator('sine', 150, 100, 0.2, 0.4);
  }

  playExplosion() {
    if (!this.isInitialized || !this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // deeper noise for explosion
    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.1));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8 * this.sfxVolume * this.masterVolume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    noise.start();
  }

  playLevelUp() {
    if (!this.isInitialized || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // Arpeggio
    
    notes.forEach((freq, i) => {
      const startTime = this.ctx.currentTime + (i * 0.12);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2 * this.sfxVolume * this.masterVolume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + 0.3);
    });
  }

  playGameOver() {
    if (!this.isInitialized || !this.ctx) return;
    const notes = [329.63, 293.66, 261.63]; // E4, D4, C4
    
    notes.forEach((freq, i) => {
      const startTime = this.ctx.currentTime + (i * 0.4);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      if(i === notes.length -1) {
        osc.frequency.exponentialRampToValueAtTime(freq - 20, startTime + 0.8);
      }
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.3 * this.sfxVolume * this.masterVolume, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.6);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + 0.8);
    });
  }

  playClick() {
    this.playOscillator('sine', 1000, 1000, 0.05, 0.1);
  }

  startMusic() {
    if (!this.isInitialized || !this.ctx) return;
    if (this.musicNode) this.stopMusic();

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume * this.masterVolume;
    this.musicGain.connect(this.ctx.destination);

    const chords = [
      [261.63, 329.63, 392.00], // C
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63], // F
      [196.00, 246.94, 293.66]  // G
    ];

    let chordIndex = 0;
    this.musicInterval = setInterval(() => {
      if(this.ctx.state === 'suspended') return;
      const chord = chords[chordIndex % chords.length];
      chordIndex++;
      
      chord.forEach(freq => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq / 2; // lower octave
        
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.05, this.ctx.currentTime + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 2.0);
        
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 2.0);
      });
    }, 2000);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
  }

  pauseMusic() {
    if(this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend();
    }
  }

  resumeMusic() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.pauseMusic();
    } else {
      setTimeout(() => {
          if (document.getElementById('game-screen') && !document.getElementById('game-screen').classList.contains('hidden')) {
              if (document.getElementById('pause-overlay') && document.getElementById('pause-overlay').classList.contains('hidden')) {
                 this.resumeMusic();
              }
          }
      }, 100);
    }
  }
}
window.sound = new SoundManager();
