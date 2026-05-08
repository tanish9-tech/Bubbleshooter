class BubbleGrid {
  constructor(columns, rows, bubbleRadius, offsetX, offsetY) {
    this.columns = columns;
    this.maxRows = rows;
    this.bubbleRadius = bubbleRadius;
    this.bubbleDiameter = bubbleRadius * 2;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.grid = [];
    this.rowOffset = 0;
    this.rowHeight = this.bubbleDiameter * 0.866; // sqrt(3)/2
  }

  getColumnsInRow(row) {
    return (row + this.rowOffset) % 2 === 0 ? this.columns : this.columns - 1;
  }

  getBubblePosition(row, col) {
    let x = this.offsetX + col * this.bubbleDiameter + this.bubbleRadius;
    if ((row + this.rowOffset) % 2 !== 0) {
      x += this.bubbleRadius;
    }
    let y = this.offsetY + row * this.rowHeight + this.bubbleRadius;
    return { x, y };
  }

  getGridPosition(x, y) {
    let row = Math.round((y - this.offsetY - this.bubbleRadius) / this.rowHeight);
    row = Math.max(0, row);
    
    let xOffset = this.offsetX + this.bubbleRadius;
    if ((row + this.rowOffset) % 2 !== 0) {
      xOffset += this.bubbleRadius;
    }
    
    let col = Math.round((x - xOffset) / this.bubbleDiameter);
    col = Utils.clamp(col, 0, this.getColumnsInRow(row) - 1);
    
    return { row, col };
  }

  getNeighbors(row, col) {
    const isOdd = (row + this.rowOffset) % 2 !== 0;
    const neighbors = [];
    const dirs = isOdd ? [
      [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]
    ] : [
      [-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]
    ];

    for (let d of dirs) {
      const r = row + d[0];
      const c = col + d[1];
      // Only valid rows and columns
      if (r >= 0 && c >= 0 && c < this.getColumnsInRow(r)) {
        neighbors.push({ row: r, col: c });
      }
    }
    return neighbors;
  }

  placeBubble(bubble, row, col) {
    while (this.grid.length <= row) this.grid.push([]);
    this.grid[row][col] = bubble;
    bubble.gridRow = row;
    bubble.gridCol = col;
    const pos = this.getBubblePosition(row, col);
    bubble.x = pos.x;
    bubble.y = pos.y;
    bubble.targetY = pos.y;
    bubble.wobble = 2; // trigger animation
  }

  removeBubble(row, col) {
    if (this.grid[row] && this.grid[row][col]) {
      const b = this.grid[row][col];
      this.grid[row][col] = null;
      return b;
    }
    return null;
  }

  findConnectedSameColor(row, col) {
    const bubble = this.grid[row] && this.grid[row][col];
    if (!bubble || bubble.isBlocker || bubble.isBomb) return [];
    
    const targetColor = bubble.colorIndex;
    const connected = [];
    const queue = [{ row, col }];
    const visited = new Set();
    visited.add(`${row},${col}`);
    
    while (queue.length > 0) {
      const curr = queue.shift();
      connected.push(curr); // connected bubble
      
      const neighbors = this.getNeighbors(curr.row, curr.col);
      for (let n of neighbors) {
        if (!visited.has(`${n.row},${n.col}`) && this.grid[n.row] && this.grid[n.row][n.col]) {
            const neighborBubble = this.grid[n.row][n.col];
            if (neighborBubble.colorIndex === targetColor && !neighborBubble.isBlocker) {
                visited.add(`${n.row},${n.col}`);
                queue.push(n);
            }
        }
      }
    }
    return connected;
  }

  findFloatingBubbles() {
    const visited = new Set();
    const queue = [];
    
    // Start from row 0
    if (this.grid[0]) {
      for (let c = 0; c < this.getColumnsInRow(0); c++) {
        if (this.grid[0][c]) {
          queue.push({ row: 0, col: c });
          visited.add(`0,${c}`);
        }
      }
    }
    
    while (queue.length > 0) {
      const curr = queue.shift();
      const neighbors = this.getNeighbors(curr.row, curr.col);
      for (let n of neighbors) {
        if (!visited.has(`${n.row},${n.col}`) && this.grid[n.row] && this.grid[n.row][n.col]) {
          visited.add(`${n.row},${n.col}`);
          queue.push(n);
        }
      }
    }
    
    const floating = [];
    for (let r = 0; r < this.grid.length; r++) {
      if (!this.grid[r]) continue;
      for (let c = 0; c < this.getColumnsInRow(r); c++) {
        if (this.grid[r][c] && !visited.has(`${r},${c}`)) {
          floating.push({ row: r, col: c });
        }
      }
    }
    return floating;
  }

  addRowAtTop(numColors) {
    this.rowOffset++;
    this.grid.unshift(new Array()); // Add to beginning (row 0)
    
    // Initialize the new array
    for(let c = 0; c < this.getColumnsInRow(0); c++) {
       const colorIndex = Bubble.getRandomColorIndex(numColors);
       const b = new Bubble(0, 0, colorIndex, this.bubbleRadius);
       const pos = this.getBubblePosition(0, c);
       b.x = pos.x;
       b.y = pos.y - this.rowHeight;
       b.targetY = pos.y;
       this.placeBubble(b, 0, c);
       b.y = pos.y - this.rowHeight;
       b.targetY = pos.y;
    }
    
    // Update all subsequent bubbles' rows and pixel coords
    for (let r = 1; r < this.grid.length; r++) {
        if(!this.grid[r]) continue;
        for (let c = 0; c < this.getColumnsInRow(r); c++) {
             if (this.grid[r][c]) {
                 const b = this.grid[r][c];
                 b.gridRow = r;
                 b.gridCol = c;
                 const pos = this.getBubblePosition(r, c);
                 b.x = pos.x;
                 b.targetY = pos.y;
             }
        }
    }
  }

  getLowestBubbleY() {
    let maxY = 0;
    for (let r = 0; r < this.grid.length; r++) {
        if (!this.grid[r]) continue;
        for (let c = 0; c < this.getColumnsInRow(r); c++) {
            if (this.grid[r][c]) {
                const b = this.grid[r][c];
                const bubbleMaxY = b.targetY !== undefined ? Math.max(b.y, b.targetY) : b.y;
                if (bubbleMaxY > maxY) maxY = bubbleMaxY;
            }
        }
    }
    return maxY;
  }

  isEmpty() {
    for (let r = 0; r < this.grid.length; r++) {
        if (!this.grid[r]) continue;
        for (let c = 0; c < this.getColumnsInRow(r); c++) {
            if (this.grid[r][c]) return false;
        }
    }
    return true;
  }

  draw(ctx) {
    for (let r = 0; r < this.grid.length; r++) {
      if (!this.grid[r]) continue;
      for (let c = 0; c < this.getColumnsInRow(r); c++) {
        if (this.grid[r][c]) {
            this.grid[r][c].draw(ctx);
        }
      }
    }
  }

  getAllBubbles() {
    const list = [];
    for (let r = 0; r < this.grid.length; r++) {
        if (!this.grid[r]) continue;
        for (let c = 0; c < this.getColumnsInRow(r); c++) {
            if (this.grid[r][c]) list.push(this.grid[r][c]);
        }
    }
    return list;
  }

  getColorCounts() {
    const counts = {};
    for (let r = 0; r < this.grid.length; r++) {
       if (!this.grid[r]) continue;
       for (let c = 0; c < this.getColumnsInRow(r); c++) {
          const b = this.grid[r][c];
          if (b && !b.isBlocker) {
             counts[b.colorIndex] = (counts[b.colorIndex] || 0) + 1;
          }
       }
    }
    return counts;
  }
}
