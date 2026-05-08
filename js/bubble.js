class Bubble {
  constructor(x, y, colorIndex, radius) {
    this.x = x;
    this.y = y;
    this.colorIndex = colorIndex;
    this.isBlocker = colorIndex === -1;
    this.isBomb = colorIndex === -2;
    this.color = this.isBomb ? BOMB_COLOR : (this.isBlocker ? BLOCKER_COLOR : BUBBLE_COLORS[colorIndex]);
    this.radius = radius;
    
    this.isIgnited = false;
    this.igniteTimer = 0;
    
    this.gridRow = -1;
    this.gridCol = -1;
    
    this.isPopping = false;
    this.isFalling = false;
    this.popProgress = 0;
    this.fallVelocityY = 0;
    this.fallVelocityX = 0;
    this.opacity = 1;
    this.scale = 1;
    this.wobble = 0;
    this.targetY = y;
  }

  draw(ctx) {
    if (this.opacity <= 0) return;
    
    ctx.save();
    ctx.translate(this.x, this.y);
    
    if (this.isPopping) {
        ctx.scale(this.scale, this.scale);
    } else if (this.wobble > 0) {
        const wobbleAmount = Math.sin(Date.now() / 30) * this.wobble;
        ctx.scale(1 + wobbleAmount/20, 1 - wobbleAmount/20);
    }

    ctx.globalAlpha = this.opacity;

    // Drop shadow
    if (!this.isFalling && !this.isPopping) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 3;
    }

    // Main base with radial gradient 
    // Shift the center of the gradient offset top-left for a 3D lit effect
    const grad = ctx.createRadialGradient(
      -this.radius * 0.3, -this.radius * 0.3, this.radius * 0.1, 
      0, 0, this.radius
    );
    grad.addColorStop(0, this.color.light);
    grad.addColorStop(0.7, this.color.fill);
    grad.addColorStop(1, this.color.stroke);
    
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    
    // Smooth inner highlight
    // Creates a glassy reflection on the top left
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    
    const highlightRad = this.radius * 0.6;
    const highlightGrad = ctx.createRadialGradient(
      -this.radius * 0.4, -this.radius * 0.4, 0,
      -this.radius * 0.4, -this.radius * 0.4, highlightRad
    );
    highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.beginPath();
    ctx.arc(-this.radius * 0.3, -this.radius * 0.3, highlightRad, 0, Math.PI * 2);
    ctx.fillStyle = highlightGrad;
    ctx.fill();

    // Secondary rim light on bottom right
    const rimGrad = ctx.createRadialGradient(
      this.radius * 0.4, this.radius * 0.4, this.radius * 0.2,
      0, 0, this.radius
    );
    rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    if (this.isBlocker) {
       ctx.strokeStyle = 'rgba(20,20,20,0.8)';
       ctx.lineWidth = 4;
       ctx.lineCap = 'round';
       ctx.beginPath();
       ctx.moveTo(-this.radius*0.4, -this.radius*0.4);
       ctx.lineTo(this.radius*0.4, this.radius*0.4);
       ctx.moveTo(this.radius*0.4, -this.radius*0.4);
       ctx.lineTo(-this.radius*0.4, this.radius*0.4);
       ctx.stroke();
    } else if (this.isBomb) {
       // Draw classic black bomb top fuse
       const fuseEndX = this.radius*0.4;
       const fuseEndY = -this.radius*1.5;
       
       ctx.strokeStyle = '#555';
       ctx.lineWidth = 3;
       ctx.beginPath();
       ctx.moveTo(0, -this.radius*0.8);
       ctx.quadraticCurveTo(this.radius*0.5, -this.radius*1.2, fuseEndX, fuseEndY);
       ctx.stroke();

       if (this.isIgnited) {
           const sparkSize = 4 + Math.random() * 5 + Math.sin(this.igniteTimer * 50) * 3;
           const hue = (Math.random() * 40 + 10); // Oranges and yellows
           ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
           ctx.shadowBlur = 15;
           ctx.fillStyle = `hsl(${hue}, 100%, 60%)`;
           
           ctx.beginPath();
           ctx.arc(fuseEndX, fuseEndY, Math.max(1, sparkSize), 0, Math.PI*2);
           ctx.fill();
           
           // small inner white core
           ctx.shadowBlur = 0;
           ctx.fillStyle = '#fff';
           ctx.beginPath();
           ctx.arc(fuseEndX, fuseEndY, Math.max(1, sparkSize * 0.4), 0, Math.PI*2);
           ctx.fill();
           
           // random lines acting as sparks
           for(let i=0; i<3; i++) {
               const angle = Math.random() * Math.PI * 2;
               const len = Math.random() * 8 + 4;
               ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
               ctx.lineWidth = 1.5;
               ctx.beginPath();
               ctx.moveTo(fuseEndX, fuseEndY);
               ctx.lineTo(fuseEndX + Math.cos(angle)*len, fuseEndY + Math.sin(angle)*len);
               ctx.stroke();
           }
           
       } else {
           // draw just the cap
           ctx.fillStyle = '#333';
           ctx.fillRect(-this.radius*0.2, -this.radius*0.9, this.radius*0.4, this.radius*0.2);
       }
       
       ctx.shadowColor = '#000';
       ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  update(deltaTime) {
    if (this.isIgnited) {
        this.igniteTimer += deltaTime;
    }
    
    // Smooth grid shift down
    if (!this.isFalling && !this.isPopping && this.y < this.targetY) {
        this.y += 300 * deltaTime; // Speed
        if (this.y > this.targetY) this.y = this.targetY;
    }
    
    if (this.isPopping) {
      this.popProgress += deltaTime * 3; // pop takes ~0.33s
      this.scale = 1 + this.popProgress * 0.4;
      this.opacity = Math.max(0, 1 - this.popProgress);
    } else if (this.isFalling) {
      this.fallVelocityY += 900 * deltaTime; // gravity
      this.x += this.fallVelocityX * deltaTime;
      this.y += this.fallVelocityY * deltaTime;
      this.opacity -= deltaTime * 2.0; // fade out quickly
    } else if (this.wobble > 0) {
      this.wobble -= deltaTime * 10;
      if (this.wobble < 0) this.wobble = 0;
    }
  }

  startPop() {
    this.isPopping = true;
    this.popProgress = 0;
  }

  startFall(vx, vy) {
    this.isFalling = true;
    this.fallVelocityX = vx + (Math.random() * 40 - 20);
    this.fallVelocityY = vy;
  }

  isFinishedPopping() {
    return this.popProgress >= 1;
  }

  isFinishedFalling(canvasHeight) {
    return this.opacity <= 0 || this.y > canvasHeight + 50;
  }

  static getRandomColorIndex(maxColors) {
    return Utils.randomInt(0, maxColors - 1);
  }
}
