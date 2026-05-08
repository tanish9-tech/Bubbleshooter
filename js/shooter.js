class Shooter {
  constructor(canvasWidth, canvasHeight, bubbleRadius) {
    this.x = canvasWidth / 2;
    this.y = canvasHeight - bubbleRadius * 2 - 10;
    this.angle = -Math.PI / 2;
    this.minAngle = -Math.PI + 0.26;
    this.maxAngle = -0.26;
    this.currentBubble = null;
    this.nextBubble = null;
    this.isAiming = true;
    this.isFiring = false;
    this.shotBubble = null;
    this.shotSpeed = 800; // px/s
    this.shotVelocityX = 0;
    this.shotVelocityY = 0;
    this.recoilScale = 1;
    this.aimLineLength = 200;
    this.bubbleRadius = bubbleRadius;
  }

  loadBubble(colorIndex, nextColorIndex) {
    if (this.nextBubble) {
        this.currentBubble = this.nextBubble;
        this.currentBubble.x = this.x;
        this.currentBubble.y = this.y;
        this.currentBubble.radius = this.bubbleRadius; // reset size
    } else {
        this.currentBubble = new Bubble(this.x, this.y, colorIndex, this.bubbleRadius);
    }
    this.nextBubble = new Bubble(this.x + this.bubbleRadius * 2.5, this.y + this.bubbleRadius, nextColorIndex, this.bubbleRadius * 0.7);
  }

  setAimAngle(targetX, targetY) {
    let rawAngle = Utils.angle(this.x, this.y, targetX, targetY);
    if (rawAngle > 0) rawAngle -= Math.PI * 2; // Keep it negative (pointing up)
    if (rawAngle > 0) rawAngle = -0.01;
    this.angle = Utils.clamp(rawAngle, this.minAngle, this.maxAngle);
  }

  fire() {
    if (!this.isAiming || !this.currentBubble) return false;
    
    this.isAiming = false;
    this.isFiring = true;
    this.shotBubble = this.currentBubble;
    this.currentBubble = null;
    
    this.shotVelocityX = Math.cos(this.angle) * this.shotSpeed;
    this.shotVelocityY = Math.sin(this.angle) * this.shotSpeed;
    
    this.recoilScale = 0.8;
    return true;
  }

  updateShot(deltaTime, canvasWidth) {
    if (!this.isFiring || !this.shotBubble) return null;
    
    this.shotBubble.x += this.shotVelocityX * deltaTime;
    this.shotBubble.y += this.shotVelocityY * deltaTime;
    
    // Wall bounces
    if (this.shotBubble.x - this.bubbleRadius < 0) {
      this.shotVelocityX *= -1;
      this.shotBubble.x = this.bubbleRadius;
    } else if (this.shotBubble.x + this.bubbleRadius > canvasWidth) {
      this.shotVelocityX *= -1;
      this.shotBubble.x = canvasWidth - this.bubbleRadius;
    }
    
    return this.shotBubble;
  }

  getShotBubble() {
    return this.shotBubble;
  }

  endShot() {
    this.isFiring = false;
    this.shotBubble = null;
    this.isAiming = true;
  }

  update(deltaTime) {
    if (this.recoilScale < 1) {
      this.recoilScale += deltaTime * 2;
      if (this.recoilScale > 1) this.recoilScale = 1;
    }
  }

  getTrajectoryPoints(canvasWidth, maxBounces = 2) {
    const points = [];
    let curX = this.x;
    let curY = this.y;
    let vx = Math.cos(this.angle);
    let vy = Math.sin(this.angle);
    
    points.push({ x: curX, y: curY });

    for (let i = 0; i < maxBounces + 1; i++) {
        // Find intersection with walls or ceiling
        let tWall = Infinity;
        if (vx < 0) {
            tWall = (this.bubbleRadius - curX) / vx;
        } else if (vx > 0) {
            tWall = (canvasWidth - this.bubbleRadius - curX) / vx;
        }
        
        let tCeil = (this.bubbleRadius - curY) / vy;
        if (tCeil < 0) tCeil = Infinity;

        let t = Math.min(tWall, tCeil);
        if (t === Infinity || Number.isNaN(t)) t = 100; // fallback if infinite
        
        curX += vx * t;
        curY += vy * t;
        points.push({ x: curX, y: curY });
        
        if (t === tCeil) break; // Hit ceiling, stop
        
        vx *= -1; // Reflect off wall
    }
    
    return points;
  }

  drawAimLine(ctx, canvasWidth) {
    ctx.save();
    const points = this.getTrajectoryPoints(canvasWidth);
    
    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 12]);
    ctx.lineWidth = 3;
    
    // Add glowing effect to aim line
    ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, canvasWidth) {
    if (this.isAiming) {
       this.drawAimLine(ctx, canvasWidth);
    }

    // Shooter base (Modern Turret)
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle + Math.PI/2);
    
    // Glowing ring under the bubble
    ctx.beginPath();
    ctx.arc(0, 0, this.bubbleRadius + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // The cannon barrel
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.lineTo(12, 10);
    ctx.lineTo(8, -this.bubbleRadius - 8);
    ctx.lineTo(-8, -this.bubbleRadius - 8);
    ctx.closePath();
    
    const cannonGrad = ctx.createLinearGradient(-12, 0, 12, 0);
    cannonGrad.addColorStop(0, '#1E293B');
    cannonGrad.addColorStop(0.5, '#475569');
    cannonGrad.addColorStop(1, '#1E293B');
    
    ctx.fillStyle = cannonGrad;
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // Base platform
    ctx.beginPath();
    ctx.arc(0, 15, 20, Math.PI, 0);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#3B82F6';
    ctx.stroke();
    
    ctx.restore();

    if (this.currentBubble) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.recoilScale, this.recoilScale);
        ctx.translate(-this.x, -this.y);
        this.currentBubble.draw(ctx);
        ctx.restore();
    }
    
    if (this.nextBubble) {
        // Draw a small holder for the next bubble
        ctx.save();
        ctx.translate(this.nextBubble.x, this.nextBubble.y);
        ctx.beginPath();
        ctx.arc(0, 0, this.nextBubble.radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        
        this.nextBubble.draw(ctx);
        
        // "NEXT" text
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 10px Poppins, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', this.nextBubble.x, this.nextBubble.y - this.nextBubble.radius - 8);
    }
  }
}
