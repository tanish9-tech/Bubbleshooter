class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.bubbleRadius = 0;
    
    this.state = 'menu'; // 'menu', 'playing', 'paused', 'gameover', 'levelcomplete'
    this.score = 0;
    this.level = 1;
    this.combo = 0;
    this.remainingShots = 0;
    this.totalShots = 0;
    
    this.grid = null;
    this.shooter = null;
    this.animations = new AnimationManager();
    
    this.dangerLineY = 0;
    this.isProcessing = false;
    
    this.lastTime = 0;
    this.animationFrameId = null;
    
    this.gameLoop = this.gameLoop.bind(this);
    this.handleResize = Utils.debounce(this.resize.bind(this), 100);
  }

  init() {
    this.resize();
    window.addEventListener('resize', this.handleResize);
    this.setupInputHandlers();
    this.lastTime = performance.now();
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  }

  updateGameHUD() {
      const config = LevelManager.getLevelConfig(this.level);
      const dropsLeft = Math.max(0, config.ceilingDropInterval - this.shotsSinceLastPop);
      UI.updateHUD(this.score, this.targetScore, this.level, this.remainingShots, dropsLeft);
  }

  resize() {
    const parent = this.canvas.parentElement;
    let containerWidth = parent.clientWidth || window.innerWidth;
    let containerHeight = parent.clientHeight || window.innerHeight;
    
    // Fallback if still 0
    if (containerWidth === 0) containerWidth = 500;
    if (containerHeight === 0) containerHeight = 800;

    this.width = Math.min(containerWidth, 500);
    
    // Subtract HUD height (approx 50px)
    const hud = document.querySelector('.game-hud');
    const hudHeight = hud ? hud.clientHeight : 50;
    this.height = containerHeight - hudHeight;
    
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0); // reset transform
    this.ctx.scale(dpr, dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    
    this.bubbleRadius = Math.max(12, Math.floor(this.width / 24));
    this.dangerLineY = this.height - this.bubbleRadius * 6;
    
    if (this.grid) {
        this.grid.bubbleRadius = this.bubbleRadius;
        this.grid.bubbleDiameter = this.bubbleRadius * 2;
        this.grid.rowHeight = this.grid.bubbleDiameter * 0.866;
        let pad = (this.width - (this.grid.columns * this.grid.bubbleDiameter + this.bubbleRadius)) / 2;
        this.grid.offsetX = pad;
        this.grid.offsetY = 10;
        
        for(let b of this.grid.getAllBubbles()) {
            b.radius = this.bubbleRadius;
            const p = this.grid.getBubblePosition(b.gridRow, b.gridCol);
            b.x = p.x;
            b.y = p.y;
        }
    }
    
    if (this.shooter) {
        this.shooter.x = this.width / 2;
        this.shooter.y = this.height - this.bubbleRadius * 2 - 10;
        this.shooter.bubbleRadius = this.bubbleRadius;
        if(this.shooter.currentBubble) {
           this.shooter.currentBubble.x = this.shooter.x;
           this.shooter.currentBubble.y = this.shooter.y;
           this.shooter.currentBubble.radius = this.bubbleRadius;
        }
        if(this.shooter.nextBubble) {
           this.shooter.nextBubble.x = this.shooter.x + this.bubbleRadius*2.5;
           this.shooter.nextBubble.y = this.shooter.y + this.bubbleRadius;
           this.shooter.nextBubble.radius = this.bubbleRadius * 0.7;
        }
    }
  }

  startLevel(levelNum) {
    this.level = levelNum;
    if(levelNum === 1) this.score = 0;
    
    const config = LevelManager.getLevelConfig(this.level);
    this.remainingShots = config.maxShots;
    this.targetScore = config.targetScore || 1000;
    
    let pad = (this.width - (11 * this.bubbleRadius * 2 + this.bubbleRadius)) / 2;
    this.grid = new BubbleGrid(11, 20, this.bubbleRadius, pad, 10);
    LevelManager.generateGrid(config, this.grid);
    
    this.shooter = new Shooter(this.width, this.height, this.bubbleRadius);
    this.shooter.loadBubble(LevelManager.getSmartBubbleColor(this.grid, config.numColors), LevelManager.getSmartBubbleColor(this.grid, config.numColors));
    
    this.combo = 0;
    this.shotsSinceLastPop = 0;
    this.state = 'playing';
    this.isProcessing = false;
    
    this.updateGameHUD();
  }

  gameLoop(timestamp) {
    let deltaTime = (timestamp - this.lastTime) / 1000;
    if (deltaTime > 0.05) deltaTime = 0.05; // cap jump
    this.lastTime = timestamp;

    this.update(deltaTime);
    
    if (this.state !== 'menu') {
       this.render();
    }

    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  }

  update(deltaTime) {
    this.animations.update(deltaTime);
    if(this.shooter) this.shooter.update(deltaTime);
    
    if(this.grid) {
       for(let b of this.grid.getAllBubbles()) {
           b.update(deltaTime);
       }
    }

    if (this.state === 'playing' && this.shooter && this.shooter.isFiring) {
        const shotBubble = this.shooter.updateShot(deltaTime, this.width);
        if (shotBubble) {
           const res = CollisionDetector.checkCollision(shotBubble, this.grid, this.width);
           if (res.hit) {
               this.shooter.endShot();
               if (res.hitBomb) {
                   this.processBombHit(res.hitBubble);
               } else {
                   this.grid.placeBubble(shotBubble, res.targetToPlace.row, res.targetToPlace.col);
                   this.processPlacement(res.targetToPlace.row, res.targetToPlace.col);
               }
           }
        }
    }
  }

  processBombHit(hitBubble) {
      this.isProcessing = true;
      hitBubble.isIgnited = true;
      
      // small hiss/impact sound
      if (window.sound.playFail) window.sound.playFail(); 
      
      setTimeout(() => {
          this.animations.createPopEffect(hitBubble.x, hitBubble.y, hitBubble.color, 40);
          this.animations.triggerScreenFlash('rgba(255, 68, 68, 0.8)', 0.6);
          this.animations.triggerScreenShake(20, 0.6);
          
          if(window.sound.playExplosion) window.sound.playExplosion();

          this.grid.removeBubble(hitBubble.gridRow, hitBubble.gridCol);
          this.gameOver('exploded');
          this.isProcessing = false;
      }, 1000);
  }

  processPlacement(row, col) {
     this.isProcessing = true;
     const config = LevelManager.getLevelConfig(this.level);
     
     // Check if we placed it directly adjacent to a bomb
     const neighbors = this.grid.getNeighbors(row, col);
     const neighborBomb = neighbors.find(n => n && n.isBomb);
     if (neighborBomb) {
         this.processBombHit(neighborBomb);
         return;
     }
     
     const res = CollisionDetector.processMatch(this.grid, row, col);
     
     if (res.popped.length >= 3) {
         this.combo++;
         this.shotsSinceLastPop = 0;
         
         const popPts = res.popped.length * 10;
         const fallPts = res.fallen.length * 20;
         const comboMult = Math.min(Math.floor(this.combo), 3) * 0.5 + 0.5; // 1x, 1.5x, 2x, 3x
         const totalPts = Math.round((popPts + fallPts) * comboMult);
         this.score += totalPts;
         
         res.popped.forEach(b => {
            b.startPop();
            this.animations.createPopEffect(b.x, b.y, b.color, 6);
         });
         
         res.fallen.forEach(b => {
             b.startFall(0, 50);
             this.grid.grid[b.gridRow][b.gridCol] = b; // Keep in grid to render it falling
         });
         
         const mainPop = res.popped[0];
         this.animations.createScorePopup(mainPop.x, mainPop.y, totalPts, this.combo > 1);
         if (this.combo >= 2) {
             this.animations.createComboText(comboMult || this.combo, this.width);
             window.sound.playCombo(comboMult || this.combo);
         } else {
             window.sound.playPop();
         }
         
         if (Storage.loadSettings().vibration && navigator.vibrate) navigator.vibrate(50);
         
         if(this.grid.isEmpty()) {
             this.score += 1000;
             setTimeout(() => this.levelComplete(), 500);
         } else if (this.score >= this.targetScore) {
             setTimeout(() => this.levelComplete(), 500);
         } else if (this.remainingShots <= 0) {
             setTimeout(() => this.gameOver('shots'), 500);
         }
     } else {
         this.combo = 0;
         this.shotsSinceLastPop++;
         window.sound.playFail();

         if (this.shotsSinceLastPop >= config.ceilingDropInterval) {
             this.grid.addRowAtTop(config.numColors);
             this.shotsSinceLastPop = 0;
             this.animations.triggerScreenShake(8, 0.3);
         }
         
         if (this.remainingShots <= 0) {
             if (this.score >= this.targetScore) {
                 setTimeout(() => this.levelComplete(), 500);
             } else {
                 setTimeout(() => this.gameOver('shots'), 500);
             }
         }
     }
     
     if (CollisionDetector.isGameOver(this.grid, this.dangerLineY)) {
         setTimeout(() => this.gameOver('low'), 500);
         return;
     }
     
     if(this.state === 'playing') {
         if(!this.grid.isEmpty() && this.remainingShots > 0) {
             this.shooter.loadBubble(LevelManager.getSmartBubbleColor(this.grid, config.numColors), LevelManager.getSmartBubbleColor(this.grid, config.numColors));
         }
     }
     
     this.updateGameHUD();
     this.isProcessing = false;
  }

  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    const offset = this.animations.getScreenOffset();
    this.ctx.save();
    this.ctx.translate(offset.x, offset.y);

    if(this.state === 'playing') {
        this.ctx.beginPath();
        this.ctx.setLineDash([10, 10]);
        this.ctx.moveTo(0, this.dangerLineY);
        this.ctx.lineTo(this.width, this.dangerLineY);
        this.ctx.strokeStyle = 'rgba(255, 71, 87, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }

    if (this.grid) this.grid.draw(this.ctx);
    if (this.shooter) {
        this.shooter.draw(this.ctx, this.width);
        
        if (this.state === 'playing') {
            // Render remaining shots small bubbles bottom left
            this.ctx.save();
            const startX = 20;
            const startY = this.height - 20;
            const drawCount = Math.min(this.remainingShots, 10);
            
            for(let i=0; i<drawCount; i++) {
               this.ctx.beginPath();
               this.ctx.arc(startX + i * 16, startY, 6, 0, Math.PI*2);
               this.ctx.fillStyle = '#60A5FA';
               this.ctx.fill();
               this.ctx.strokeStyle = '#2563EB';
               this.ctx.lineWidth = 1;
               this.ctx.stroke();
            }
            
            this.ctx.fillStyle = '#94A3B8';
            this.ctx.font = 'bold 12px Poppins, sans-serif';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(`${this.remainingShots} SHOTS`, 15, startY - 15);
            this.ctx.restore();
        }
    }
    
    this.animations.draw(this.ctx, this.width, this.height);
    
    if (this.shooter && this.shooter.shotBubble) {
       this.shooter.shotBubble.draw(this.ctx);
    }
    
    this.ctx.restore();
  }

  levelComplete() {
    if(this.state === 'levelcomplete') return;
    this.state = 'levelcomplete';
    
    // Calculate stars
    let stars = 1;
    if (this.score >= this.targetScore * 1.5) stars = 2;
    if (this.score >= this.targetScore * 2 || this.grid.isEmpty()) stars = 3;
    
    const shotBonus = this.remainingShots * 100;
    const levelBonus = 500 * this.level;
    const totalBonus = shotBonus + levelBonus;
    this.score += totalBonus;
    
    window.sound.playLevelUp();
    this.animations.triggerScreenFlash('rgba(255,193,7,0.5)', 0.5);
    this.updateGameHUD();
    setTimeout(() => {
       UI.showLevelComplete(this.level, this.score - totalBonus, totalBonus, stars);
    }, 1000);
  }

  gameOver(reason) {
    if(this.state === 'gameover') return;
    this.state = 'gameover';
    this.isProcessing = false; // Add defensively
    window.sound.playGameOver();
    window.sound.stopMusic();
    if (reason !== 'exploded') this.animations.triggerScreenShake(10, 0.5);
    
    const stats = Storage.loadPlayerStats();
    stats.gamesPlayed++;
    stats.lastScore = this.score;
    const isNewBest = this.score > stats.bestScore;
    if(isNewBest) stats.bestScore = this.score;
    if(this.level > stats.bestLevel) stats.bestLevel = this.level;
    Storage.savePlayerStats(stats);

    // Auto submit
    window.leaderboard.submitScore(this.score, this.level).then(r => {
        if (r && r.status === 'error') {
            UI.showToast('Could not save score', 3000, 'error');
        } else {
            UI.showToast(isNewBest ? '🏆 New Best Score!' : 'Score Saved!', 3000, 'success');
        }
    }).catch((e) => {
        UI.showToast('Score saved offline.', 3000, 'success');
    });
    
    setTimeout(() => {
        UI.showGameOver(this.score, stats.bestScore, isNewBest, reason);
    }, 1500);
  }

  pause() {
     if(this.state !== 'playing') return;
     this.state = 'paused';
     window.sound.pauseMusic();
     UI.showPauseMenu();
  }

  resume() {
     if(this.state !== 'paused') return;
     this.state = 'playing';
     this.lastTime = performance.now();
     window.sound.resumeMusic();
     UI.hideOverlay('pause-overlay');
  }

  restart() {
     UI.hideAllOverlays();
     this.startLevel(this.level);
  }
  
  nextLevel() {
     UI.hideAllOverlays();
     this.startLevel(this.level + 1);
  }

  returnToMenu() {
     this.state = 'menu';
     window.sound.stopMusic();
     UI.hideAllOverlays();
     UI.showScreen('menu-screen');
     
     const stats = Storage.loadPlayerStats();
     const bs = document.getElementById('menu-best-score');
     if(bs) bs.textContent = Utils.formatNumber(stats.bestScore);
     const gp = document.getElementById('menu-games-played');
     if(gp) gp.textContent = Utils.formatNumber(stats.gamesPlayed);
  }

  setupInputHandlers() {
    const handleMove = (e) => {
        if(this.state !== 'playing' || this.isProcessing) return;
        if(!this.shooter || this.shooter.isFiring) return;
        const rect = this.canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;
        if(e.touches && e.touches.length > 0) {
           x = e.touches[0].clientX - rect.left;
           y = e.touches[0].clientY - rect.top;
        }
        this.shooter.setAimAngle(x, y);
    };
    
    const handleUp = (e) => {
        if(this.state !== 'playing' || this.isProcessing) return;
        if(this.shooter && this.shooter.isAiming && this.remainingShots > 0) {
            if(this.shooter.fire()) {
                this.remainingShots--;
                window.sound.playShoot();
                this.totalShots++;
                this.updateGameHUD();
            }
        }
    };

    this.canvas.addEventListener('mousemove', handleMove);
    this.canvas.addEventListener('mouseup', handleUp);
    this.canvas.addEventListener('touchmove', (e) => {
        if(e.target === this.canvas) e.preventDefault();
        handleMove(e);
    }, {passive: false});
    this.canvas.addEventListener('touchend', (e) => {
        if(e.target === this.canvas) e.preventDefault();
        handleUp(e);
    }, {passive: false});
  }
}
