const LevelManager = {
    currentLevel: 1,
    maxLevel: 50,
    levels: [],

    generateLevelConfigs() {
        for (let i = 1; i <= 50; i++) {
            let config = { level: i };
            config.maxShots = 20 + Math.floor(i * 2); // Increase shots progressively
            config.targetScore = 1500 + ((i - 1) * 500); // Target score to win level

            if (i <= 5) {
                config.numColors = 3; config.rows = 4; config.ceilingDropInterval = 6;
                config.hasBlockers = false; config.blockerChance = 0;
                config.hasBombs = true; config.bombChance = 0.05; // Even level 1 has a bomb for testing
            } else if (i <= 10) {
                config.numColors = 4; config.rows = 5; config.ceilingDropInterval = 6;
                config.hasBlockers = false; config.blockerChance = 0;
                config.hasBombs = i >= 8; config.bombChance = 0.02;
            } else if (i <= 20) {
                config.numColors = 5; config.rows = 6; config.ceilingDropInterval = 5;
                config.hasBlockers = true; config.blockerChance = 0.05;
                config.hasBombs = true; config.bombChance = 0.05;
            } else if (i <= 35) {
                config.numColors = 6; config.rows = 7; config.ceilingDropInterval = 5;
                config.hasBlockers = true; config.blockerChance = 0.08;
                config.hasBombs = true; config.bombChance = 0.08;
            } else {
                config.numColors = Math.min(8, 6 + Math.floor((i-20)/10)); 
                config.rows = Math.min(12, 8 + Math.floor((i-20)/5));
                config.hasBlockers = true; config.blockerChance = Math.min(0.15, 0.05 + i*0.002);
                config.hasBombs = true; config.bombChance = Math.min(0.12, 0.05 + i*0.002);
            }
            
            const patterns = ['random', 'flat', 'vshape', 'diamond', 'checkerboard'];
            config.pattern = patterns[(i-1) % patterns.length];
            this.levels.push(config);
        }
    },

    getLevelConfig(levelNum) {
        if (this.levels.length === 0) this.generateLevelConfigs();
        
        if (levelNum > this.maxLevel) {
            return {
                level: levelNum, numColors: 8, rows: 10, ceilingDropInterval: 999, maxShots: 60,
                hasBlockers: true, blockerChance: 0.15, hasBombs: true, bombChance: 0.15, pattern: 'random'
            };
        }
        return this.levels[levelNum - 1];
    },

    generateGrid(config, grid) {
        grid.grid = []; // Clear
        grid.rowOffset = 0;
        
        for (let r = 0; r < config.rows; r++) {
            grid.grid.push([]);
            const cols = grid.getColumnsInRow(r);
            for (let c = 0; c < cols; c++) {
                let placeBubble = true;
                
                // Pattern application
                if (config.pattern === 'vshape') {
                    if (c < r / 2 || c > cols - 1 - r / 2) placeBubble = false;
                } else if (config.pattern === 'diamond') {
                    const midR = config.rows / 2;
                    const midC = cols / 2;
                    if (Math.abs(r - midR) + Math.abs(c - midC) > config.rows / 2) placeBubble = false;
                }

                if (placeBubble) {
                    let colorIndex = Bubble.getRandomColorIndex(config.numColors);
                    if (config.hasBlockers && Math.random() < config.blockerChance) {
                        colorIndex = -1; // Blocker
                    } else if (config.hasBombs && Math.random() < config.bombChance) {
                        colorIndex = -2; // Bomb
                    }
                    const b = new Bubble(0, 0, colorIndex, grid.bubbleRadius);
                    grid.placeBubble(b, r, c);
                }
            }
        }
        
        // Ensure playable
        if(grid.getAllBubbles().length > 0) {
           let hasConnection = false;
           for(let r=0; r<grid.grid.length; r++) {
               if(!grid.grid[r]) continue;
               for(let c=0; c<grid.getColumnsInRow(r); c++){
                   if(grid.grid[r][c] && grid.findConnectedSameColor(r, c).length >= 2){
                       hasConnection = true;
                       break;
                   }
               }
           }
           if(!hasConnection) {
               // Give them at least a pair
               let b = grid.getAllBubbles()[0];
               let n = grid.getNeighbors(b.gridRow, b.gridCol);
               if(n.length > 0) {
                  let nCell = n[0];
                  grid.placeBubble(new Bubble(0, 0, b.colorIndex, grid.bubbleRadius), nCell.row, nCell.col);
               }
           }
        }
    },

    getSmartBubbleColor(grid, numColors) {
        const counts = grid.getColorCounts();
        
        // Filter out bombs and blockers (negative color index)
        const availableColors = Object.keys(counts).map(Number).filter(k => k >= 0);
        
        if (availableColors.length > 0) {
            // Give 80% weight to purely random from available colors, so it's not the same often
            if (Math.random() < 0.8) {
                return Utils.randomFromArray(availableColors);
            }
        }
        return Bubble.getRandomColorIndex(numColors);
    }
};
