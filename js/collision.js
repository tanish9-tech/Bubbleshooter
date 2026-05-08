const CollisionDetector = {
  checkCollision(shotBubble, grid, canvasWidth) {
    if (shotBubble.y - shotBubble.radius <= grid.offsetY + grid.bubbleRadius) {
       // hit ceiling
       let rawCol = Math.round((shotBubble.x - grid.offsetX - grid.bubbleRadius) / grid.bubbleDiameter);
       let col = Utils.clamp(rawCol, 0, grid.getColumnsInRow(0) - 1);
       if (grid.grid[0] && grid.grid[0][col]) {
           // Cell occupied, fallback to neighbor find
           return { hit: true, targetToPlace: this.findSnapPosition(shotBubble, grid.grid[0][col], grid) };
       }
       return { hit: true, targetToPlace: { row: 0, col: col } };
    }

    const allBubbles = grid.getAllBubbles();
    let hitBubble = null;
    let minDistance = Infinity;

    for (const gridBubble of allBubbles) {
       const dist = Utils.distance(shotBubble.x, shotBubble.y, gridBubble.x, gridBubble.y);
       // Check if collision occurs
       if (dist < shotBubble.radius + gridBubble.radius - 2) {
           // Prioritize hitting bombs if we touch them at all
           if (gridBubble.isBomb) {
               return { hit: true, hitBomb: true, hitBubble: gridBubble };
           }
           if (dist < minDistance) {
               minDistance = dist;
               hitBubble = gridBubble;
           }
       }
    }

    if (hitBubble) {
       return { hit: true, targetToPlace: this.findSnapPosition(shotBubble, hitBubble, grid) };
    }

    return { hit: false };
  },

  findSnapPosition(shotBubble, hitBubble, grid) {
     const neighbors = grid.getNeighbors(hitBubble.gridRow, hitBubble.gridCol);
     let bestCell = null;
     let minDistance = Infinity;

     for (let n of neighbors) {
         if (!grid.grid[n.row] || !grid.grid[n.row][n.col]) {
              const pos = grid.getBubblePosition(n.row, n.col);
              const dist = Utils.distance(shotBubble.x, shotBubble.y, pos.x, pos.y);
              if (dist < minDistance) {
                  minDistance = dist;
                  bestCell = n;
              }
         }
     }
     
     if (bestCell) return bestCell;
     
     // Fallback: nearest grid pos
     const fallback = grid.getGridPosition(shotBubble.x, shotBubble.y);
     if (!grid.grid[fallback.row] || !grid.grid[fallback.row][fallback.col]) {
         return fallback;
     }

     return { row: hitBubble.gridRow + 1, col: hitBubble.gridCol }; // extremely unlikely fallback
  },

  processMatch(grid, row, col) {
      const popped = grid.findConnectedSameColor(row, col);
      const poppedBubbles = [];
      const fallenBubbles = [];

      if (popped.length >= 3) {
          // Remove popped
          for (let p of popped) {
              const b = grid.removeBubble(p.row, p.col);
              if (b) poppedBubbles.push(b);
          }
          
          // Find floating
          const floating = grid.findFloatingBubbles();
          for (let f of floating) {
              const b = grid.removeBubble(f.row, f.col);
              if (b) fallenBubbles.push(b);
          }
      }

      return { popped: poppedBubbles, fallen: fallenBubbles };
  },

  isGameOver(grid, dangerLineY) {
      if (grid.getLowestBubbleY() + grid.bubbleRadius >= dangerLineY) {
          return true;
      }
      return false;
  }
};
