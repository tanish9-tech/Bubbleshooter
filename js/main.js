document.addEventListener('DOMContentLoaded', async () => {
   window.sound = window.sound || new SoundManager();
   window.leaderboard = new LeaderboardManager();
   
   await window.leaderboard.init();
   
   const canvas = document.getElementById('game-canvas');
   window.game = new Game(canvas);
   
   UI.initMenuButtons();
   
   const stats = Storage.loadPlayerStats();
   const bs = document.getElementById('menu-best-score');
   if(bs) bs.textContent = Utils.formatNumber(stats.bestScore);
   const gp = document.getElementById('menu-games-played');
   if(gp) gp.textContent = Utils.formatNumber(stats.gamesPlayed);

   UI.updateSettingsUI(Storage.loadSettings());
   
   window.game.init();
   
   setTimeout(() => {
      const loader = document.getElementById('loading-screen');
      if (loader) loader.classList.add('hidden');
      UI.showScreen('menu-screen');
   }, 500);
});
