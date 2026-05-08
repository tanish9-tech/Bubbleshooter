const UI = {
  activeScreen: null,

  showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => {
      el.classList.add('hidden');
      el.classList.remove('fade-in');
    });
    const target = document.getElementById(screenId);
    if (target) {
        target.classList.remove('hidden');
        target.classList.add('fade-in');
        this.activeScreen = screenId;
    }
  },

  showOverlay(overlayId) {
    const target = document.getElementById(overlayId);
    if (target) {
        target.classList.remove('hidden');
        target.classList.add('fade-in');
    }
  },

  hideOverlay(overlayId) {
    const target = document.getElementById(overlayId);
    if (target) {
        target.classList.add('hidden');
    }
  },

  hideAllOverlays() {
    document.querySelectorAll('.overlay').forEach(el => {
      el.classList.add('hidden');
    });
  },

  updateHUD(score, target, level, shots, dropsLeft) {
    const scoreEl = document.getElementById('hud-score');
    if (scoreEl) scoreEl.textContent = Utils.formatNumber(score);
    const targetEl = document.getElementById('hud-target');
    if (targetEl) targetEl.textContent = Utils.formatNumber(target);
    const levelEl = document.getElementById('hud-level');
    if (levelEl) levelEl.textContent = level;
    const shotsEl = document.getElementById('hud-shots');
    if (shotsEl && shots !== undefined) shotsEl.textContent = shots;
    const dropsEl = document.getElementById('hud-drops');
    if (dropsEl && dropsLeft !== undefined) dropsEl.textContent = dropsLeft;
  },

  showGameOver(score, bestScore, isNewBest, reason = 'shots') {
    document.getElementById('go-score').textContent = Utils.formatNumber(score);
    document.getElementById('go-best').textContent = Utils.formatNumber(Math.max(score, bestScore));
    
    const goTitle = document.getElementById('go-title');
    if (goTitle) {
        if (reason === 'exploded') goTitle.textContent = "BOMB HIT! 💥";
        else if (reason === 'low') goTitle.textContent = "TOO LOW! 👇";
        else goTitle.textContent = "OUT OF SHOTS! 🚫";
    }
    
    const playerNameEl = document.getElementById('go-player-name');
    if (playerNameEl) {
        playerNameEl.textContent = `Player: ${window.leaderboard.playerName || "Anonymous"}`;
    }
    
    const newBestEl = document.getElementById('go-new-best');
    if (newBestEl) {
        newBestEl.style.display = isNewBest ? 'block' : 'none';
    }
    
    this.showOverlay('gameover-overlay');
  },

  showLevelComplete(level, score, bonus, starsEarned = 3) {
    document.getElementById('lc-level').textContent = level;
    document.getElementById('lc-score').textContent = `+${Utils.formatNumber(score)}`;
    document.getElementById('lc-bonus').textContent = `+${Utils.formatNumber(bonus)}`;
    
    // reset stars
    document.querySelectorAll('.star').forEach(s => {
        s.classList.remove('active');
        s.style = ""; 
    });
    
    this.showOverlay('levelcomplete-overlay');
    
    // Animate stars sequentially
    for (let i = 0; i < starsEarned; i++) {
        setTimeout(() => {
            const starEl = document.getElementById(`star-${i+1}`);
            if (starEl) starEl.classList.add('active');
        }, 500 + (i * 300));
    }
  },

  showPauseMenu() {
    this.updateSettingsUI(Storage.loadSettings());
    this.showOverlay('pause-overlay');
  },

  populateLeaderboard(data) {
    const container = document.getElementById('leaderboard-list');
    if (!container) return;
    container.innerHTML = '';
    
    if (data.leaderboard.length === 0) {
        container.innerHTML = '<div class="p-4 text-center">No scores yet!</div>';
        return;
    }

    const shortId = window.leaderboard.getDeviceIdShort();
    
    data.leaderboard.forEach(entry => {
       const row = document.createElement('div');
       row.className = 'leaderboard-row' + (entry.deviceIdShort === shortId ? ' highlight' : '');
       if(entry.rank <= 3) row.classList.add('rank-' + entry.rank);
       
       const rankBadge = ['🥇','🥈','🥉'][entry.rank-1] || entry.rank;
       
       row.innerHTML = `
          <div class="lb-rank rank-badge">${rankBadge}</div>
          <div class="lb-name">${entry.playerName}</div>
          <div class="lb-score">${Utils.formatNumber(entry.bestScore)}</div>
       `;
       container.appendChild(row);
    });
  },

  showLeaderboardLoading() {
    const container = document.getElementById('leaderboard-list');
    if (container) container.innerHTML = '<div class="p-4 text-center">Loading...</div>';
  },

  showLeaderboardError() {
    const container = document.getElementById('leaderboard-list');
    if (container) container.innerHTML = '<div class="p-4 text-center text-red-500">Failed to load leaderboard.</div>';
  },

  showToast(message, duration = 3000, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    
    toast.className = 'toast hidden';
    if (type === 'error') {
       toast.classList.add('error');
    } else {
       toast.classList.add('success');
    }
    
    toast.classList.remove('hidden');
    
    // Force reflow
    void toast.offsetWidth;
    
    toast.classList.add('show');
    setTimeout(() => {
       toast.classList.remove('show');
       setTimeout(() => toast.classList.add('hidden'), 400); // Wait for transition
    }, duration);
  },

  updateSettingsUI(settings) {
    const sfxSliders = document.querySelectorAll('.sfx-slider');
    sfxSliders.forEach(s => s.value = settings.sfxVolume * 100);
    
    const musicSliders = document.querySelectorAll('.music-slider');
    musicSliders.forEach(s => s.value = settings.musicVolume * 100);
    
    const vibToggle = document.getElementById('vib-toggle');
    if(vibToggle) vibToggle.checked = settings.vibration;
    
    document.body.className = `theme-${settings.theme}`;
  },

  initMenuButtons() {
    const s = window.sound;
    const playClick = () => s && s.playClick();

    document.querySelectorAll('.btn-play').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       s && s.init();
       s && s.startMusic();
       this.showScreen('game-screen');
       setTimeout(() => {
          window.game.resize();
          window.game.startLevel(1);
       }, 50);
    }));

    document.querySelectorAll('.btn-leaderboard').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       this.showScreen('leaderboard-screen');
       this.showLeaderboardLoading();
       window.leaderboard.getLeaderboard()
         .then(data => this.populateLeaderboard(data))
         .catch(() => this.showLeaderboardError());
    }));

    document.querySelectorAll('.btn-settings').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       this.updateSettingsUI(Storage.loadSettings());
       this.showScreen('settings-screen');
    }));

    document.querySelectorAll('.btn-help').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       this.showScreen('howtoplay-screen');
    }));

    document.querySelectorAll('.btn-back').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       this.showScreen('menu-screen');
    }));
    
    document.querySelectorAll('.btn-pause').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       window.game.pause();
    }));

    document.querySelectorAll('.btn-resume').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       window.game.resume();
    }));

    document.querySelectorAll('.btn-restart').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       window.game.restart();
    }));

    document.querySelectorAll('.btn-menu').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       window.game.returnToMenu();
    }));

    document.querySelectorAll('.btn-next-level').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       window.game.nextLevel();
    }));

    document.querySelectorAll('.btn-retry').forEach(btn => btn.addEventListener('click', () => {
       playClick();
       window.game.startLevel(window.game.level);
       this.hideAllOverlays();
       this.showScreen('game-screen');
    }));

    const nameInput = document.getElementById('settings-name-input');
    if(nameInput) {
        nameInput.value = window.leaderboard.playerName || '';
        nameInput.addEventListener('input', (e) => {
            window.leaderboard.setPlayerName(e.target.value);
        });
    }

    // Settings
    document.querySelectorAll('.sfx-slider').forEach(s => s.addEventListener('input', e => {
        const val = e.target.value / 100;
        const set = Storage.loadSettings();
        set.sfxVolume = val;
        Storage.saveSettings(set);
        this.updateSettingsUI(set);
        s && window.sound.setSFXVolume(val);
    }));

    document.querySelectorAll('.music-slider').forEach(s => s.addEventListener('input', e => {
        const val = e.target.value / 100;
        const set = Storage.loadSettings();
        set.musicVolume = val;
        Storage.saveSettings(set);
        this.updateSettingsUI(set);
        s && window.sound.setMusicVolume(val);
    }));

    const btnReset = document.getElementById('btn-reset-progress');
    if(btnReset) {
        btnReset.addEventListener('click', () => {
            if(confirm("Are you sure you want to reset all progress?")) {
                Storage.clearAll();
                location.reload();
            }
        });
    }
  }
};
