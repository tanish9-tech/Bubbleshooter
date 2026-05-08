const Storage = {
  getPrefix() { return 'bubble_'; },
  
  save(key, value) {
    try {
      localStorage.setItem(this.getPrefix() + key, JSON.stringify(value));
    } catch (e) {
      console.warn('Storage save failed', e);
    }
  },
  
  load(key, defaultValue) {
    try {
      const item = localStorage.getItem(this.getPrefix() + key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.warn('Storage load failed', e);
      return defaultValue;
    }
  },
  
  remove(key) {
    localStorage.removeItem(this.getPrefix() + key);
  },
  
  saveGameState(state) {
    this.save('gamestate', state);
  },
  
  loadGameState() {
    return this.load('gamestate', null);
  },
  
  saveSettings(settings) {
    this.save('settings', settings);
  },
  
  loadSettings() {
    return this.load('settings', {
      sfxVolume: 0.8,
      musicVolume: 0.6,
      vibration: true,
      theme: 'classic',
      playerName: ''
    });
  },
  
  savePlayerStats(stats) {
    this.save('stats', stats);
  },
  
  loadPlayerStats() {
    return this.load('stats', {
      bestScore: 0,
      bestLevel: 1,
      gamesPlayed: 0,
      lastScore: 0
    });
  },
  
  clearAll() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.getPrefix())) {
            keys.push(key);
        }
    }
    keys.forEach(k => localStorage.removeItem(k));
  }
};
