class Particle {
    constructor(x, y, color, vx, vy) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = vx;
        this.vy = vy;
        this.radius = Utils.randomFloat(2, 4);
        this.opacity = 1;
        this.life = Utils.randomFloat(0.5, 1.0);
        this.maxLife = this.life;
        this.gravity = 300;
    }
    update(dt) {
        this.vy += this.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
        this.opacity = Math.max(0, this.life / this.maxLife);
    }
    draw(ctx) {
        if (this.opacity <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = this.color.light;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
    }
}

class ScorePopup {
    constructor(x, y, text, isCombo) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.isCombo = isCombo;
        this.opacity = 1;
        this.vy = -60;
        this.life = 1.0;
        this.color = isCombo ? '#f1c40f' : '#ffffff';
    }
    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
        this.opacity = Math.max(0, this.life);
    }
    draw(ctx) {
        if (this.opacity <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = this.color;
        ctx.font = `bold ${this.isCombo ? '24px' : '16px'} Poppins, sans-serif`;
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

class ComboText {
    constructor(multiplier, x, y) {
        this.text = `COMBO x${multiplier}!`;
        this.x = x;
        this.y = y;
        this.scale = 0;
        this.timer = 1.5;
        this.opacity = 1;
        this.state = 'grow';
    }
    update(dt) {
        this.timer -= dt;
        if (this.state === 'grow') {
            this.scale += dt * 10;
            if (this.scale >= 1.3) {
                this.scale = 1.3;
                this.state = 'shrink';
            }
        } else if (this.state === 'shrink') {
            this.scale -= dt * 3;
            if (this.scale <= 1.0) {
                this.scale = 1.0;
                this.state = 'idle';
            }
        }
        
        if (this.timer < 0.5) {
            this.opacity = Math.max(0, this.timer * 2);
        }
    }
    draw(ctx) {
        if (this.opacity <= 0) return;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = '#F59E0B'; // Ambler 500
        ctx.shadowColor = '#B45309'; // Amber 700
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        ctx.font = 'bold 36px Poppins, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.text, 0, 0);
        ctx.strokeStyle = '#FEF3C7'; // Amber 100
        ctx.lineWidth = 1.5;
        ctx.strokeText(this.text, 0, 0);
        ctx.restore();
    }
}

class AnimationManager {
    constructor() {
        this.particles = [];
        this.scorePopups = [];
        this.comboTexts = [];
        this.screenShake = { timer: 0, intensity: 0 };
        this.screenFlash = { timer: 0, maxTimer: 0, color: 'white' };
    }

    createPopEffect(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            const vx = Utils.randomFloat(-200, 200);
            const vy = Utils.randomFloat(-200, 200);
            this.particles.push(new Particle(x, y, color, vx, vy));
        }
    }

    createFallEffect(x, y, color) {
        for (let i = 0; i < 4; i++) {
            const vx = Utils.randomFloat(-50, 50);
            const vy = Utils.randomFloat(-100, 50);
            this.particles.push(new Particle(x, y, color, vx, vy));
        }
    }

    createScorePopup(x, y, points, isCombo = false) {
        this.scorePopups.push(new ScorePopup(x, y, `+${points}`, isCombo));
    }

    createComboText(multiplier, canvasWidth) {
        this.comboTexts.push(new ComboText(multiplier, canvasWidth / 2, 80));
    }

    triggerScreenShake(intensity = 5, duration = 0.3) {
        this.screenShake.timer = duration;
        this.screenShake.intensity = intensity;
    }

    triggerScreenFlash(color = 'white', duration = 0.2) {
        this.screenFlash.timer = duration;
        this.screenFlash.maxTimer = duration;
        this.screenFlash.color = color;
    }

    update(dt) {
        this.particles.forEach(p => p.update(dt));
        this.particles = this.particles.filter(p => p.opacity > 0);

        this.scorePopups.forEach(p => p.update(dt));
        this.scorePopups = this.scorePopups.filter(p => p.opacity > 0);

        this.comboTexts.forEach(p => p.update(dt));
        this.comboTexts = this.comboTexts.filter(p => p.opacity > 0);

        if (this.screenShake.timer > 0) {
            this.screenShake.timer -= dt;
        }

        if (this.screenFlash.timer > 0) {
            this.screenFlash.timer -= dt;
        }
    }

    draw(ctx, canvasWidth, canvasHeight) {
        this.particles.forEach(p => p.draw(ctx));
        this.scorePopups.forEach(p => p.draw(ctx));
        this.comboTexts.forEach(p => p.draw(ctx));

        if (this.screenFlash.timer > 0) {
            const alpha = this.screenFlash.timer / this.screenFlash.maxTimer;
            ctx.save();
            ctx.globalAlpha = alpha * 0.5;
            ctx.fillStyle = this.screenFlash.color;
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
            ctx.restore();
        }
    }

    getScreenOffset() {
        if (this.screenShake.timer > 0) {
            const strength = this.screenShake.intensity * (this.screenShake.timer / 0.3);
            return {
                x: Utils.randomFloat(-strength, strength),
                y: Utils.randomFloat(-strength, strength)
            };
        }
        return { x: 0, y: 0 };
    }

    clear() {
        this.particles = [];
        this.scorePopups = [];
        this.comboTexts = [];
        this.screenShake.timer = 0;
        this.screenFlash.timer = 0;
    }
}
