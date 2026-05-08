const LeaderboardManager = class {
  constructor() {
    this.API_URL = 'https://script.google.com/macros/s/AKfycbz_1234567890/exec'; // Placeholder, user sets this in real deployment
    this.deviceId = null;
    this.playerName = '';
    this.isSubmitting = false;
    this.cachedLeaderboard = null;
    this.cacheTimestamp = 0;
    this.CACHE_DURATION = 60000;
  }

  async init() {
    this.deviceId = await Utils.generateDeviceId();
    this.playerName = Storage.loadSettings().playerName || '';
    
    try {
        await this.getPlayerData();
    } catch (e) {
        // silent fail
    }
  }

  async submitScore(score, level) {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    
    const stats = Storage.loadPlayerStats();
    stats.gamesPlayed++;
    stats.lastScore = score;
    let isNewBest = false;
    
    if (score > stats.bestScore) {
       stats.bestScore = score;
       isNewBest = true;
    }
    if (level > stats.bestLevel) {
       stats.bestLevel = level;
    }
    Storage.savePlayerStats(stats);
    
    let result = { action: isNewBest ? 'new_best_score' : 'score_not_beaten' };

    try {
      const response = await fetch(this.API_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          deviceId: this.deviceId,
          playerName: this.playerName || 'Anonymous',
          score: score,
          level: level
        })
      });
      if(response.type !== 'opaque') {
          result = await response.json();
      }
    } catch(e) {
      console.warn("Failed to submit score via API, saved locally.", e);
    } finally {
      this.isSubmitting = false;
    }
    
    return result;
  }

  async getLeaderboard() {
    if (this.cachedLeaderboard && (Date.now() - this.cacheTimestamp < this.CACHE_DURATION)) {
       return { leaderboard: this.cachedLeaderboard, totalPlayers: this.cachedLeaderboard.length };
    }

    try {
       const response = await fetch(this.API_URL + '?action=getLeaderboard');
       if(response.type === 'opaque') throw new Error("CORS Opaque");
       const data = await response.json();
       if (data.status === 'success') {
          this.cachedLeaderboard = data.leaderboard;
          this.cacheTimestamp = Date.now();
          return data;
       }
    } catch(e) {
       console.warn("Leaderboard fetch failed", e);
       return { leaderboard: this.cachedLeaderboard || [], totalPlayers: 0 };
    }
  }

  async getPlayerData() {
     try {
         const response = await fetch(this.API_URL + '?action=getPlayerData&deviceId=' + this.deviceId);
         const data = await response.json();
         if (data.status === 'success' && data.found) {
             const stats = Storage.loadPlayerStats();
             stats.bestScore = Math.max(stats.bestScore, data.playerData.bestScore);
             stats.bestLevel = Math.max(stats.bestLevel, data.playerData.bestLevel);
             stats.gamesPlayed = Math.max(stats.gamesPlayed, data.playerData.gamesPlayed);
             Storage.savePlayerStats(stats);
             
             if(data.playerData.playerName !== 'Anonymous') {
                 this.setPlayerName(data.playerData.playerName);
             }
             return data.playerData;
         }
     } catch(e) {
         // silent fail
     }
     return null;
  }

  setPlayerName(name) {
      name = name.replace(/<[^>]*>?/gm, '').trim().substring(0, 20);
      this.playerName = name;
      const settings = Storage.loadSettings();
      settings.playerName = name;
      Storage.saveSettings(settings);
  }
  
  getDeviceIdShort() {
      return this.deviceId ? this.deviceId.substring(0, 8) : '';
  }
};
