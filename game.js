const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const uiLayer = document.getElementById('ui-layer');

canvas.width = 800;
canvas.height = 600;

const GameState = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    LEVEL_UP: 'LEVEL_UP',
    GAME_OVER: 'GAME_OVER'
};

class Game {
    constructor() {
        this.state = GameState.MENU;
        this.score = 0;
        this.level = 1;
        this.lastTime = 0;

        this.keys = {};
        this.mouse = { x: 0, y: 0 };

        this.initInput();
        this.showMenu();
    }

    initInput() {
        window.addEventListener('keydown', (e) => this.keys[e.code] = true);
        window.addEventListener('keyup', (e) => this.keys[e.code] = false);
        window.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        window.addEventListener('mousedown', () => {
            if (this.state === GameState.PLAYING) {
                this.player?.shoot();
            }
        });
    }

    showMenu() {
        this.state = GameState.MENU;
        uiLayer.innerHTML = `
            <div class="menu-screen">
                <h1>RETRO SHOOTER</h1>
                <p>Arrow Keys to Move<br>Mouse to Aim & Shoot</p>
                <button class="btn" id="start-btn">START GAME</button>
            </div>
        `;
        document.getElementById('start-btn').onclick = () => this.startGame();
    }

    startGame() {
        this.score = 0;
        this.level = 1;
        this.state = GameState.PLAYING;
        uiLayer.innerHTML = '<div class="hud">Score: <span id="score">0</span> | Level: <span id="level">1</span></div>';

        // Player and Enemy initialization will go here
        this.player = new Player(canvas.width / 2, canvas.height / 2);
        this.enemies = [];
        this.projectiles = [];

        this.spawnWave();
        requestAnimationFrame((t) => this.gameLoop(t));
    }

    spawnWave() {
        const enemyCount = 5 + this.level * 2;
        for (let i = 0; i < enemyCount; i++) {
            this.enemies.push(new Enemy(this.level));
        }
    }

    gameLoop(timestamp) {
        if (this.state !== GameState.PLAYING) return;

        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.draw();

        requestAnimationFrame((t) => this.gameLoop(t));
    }

    update(deltaTime) {
        this.player.update(this.keys, this.mouse);

        this.projectiles.forEach((p, i) => {
            p.update();
            if (p.offscreen) this.projectiles.splice(i, 1);
        });

        this.enemies.forEach((e, i) => {
            e.update(this.player);
            if (this.checkCollision(this.player, e)) {
                this.gameOver();
            }
        });

        // Projectile vs Enemy collision
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                if (this.checkCollision(this.projectiles[i], this.enemies[j])) {
                    this.enemies.splice(j, 1);
                    this.projectiles.splice(i, 1);
                    this.score += 10;
                    const scoreEl = document.getElementById('score');
                    if (scoreEl) scoreEl.innerText = this.score;
                    break;
                }
            }
        }

        if (this.enemies.length === 0) {
            this.nextLevel();
        }
    }

    draw() {
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Grid for Retro feel
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1;
        for (let x = 0; x < canvas.width; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }

        this.player.draw(ctx);
        this.projectiles.forEach(p => p.draw(ctx));
        this.enemies.forEach(e => e.draw(ctx));
    }

    checkCollision(a, b) {
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        return dist < a.radius + b.radius;
    }

    nextLevel() {
        this.level++;
        document.getElementById('level').innerText = this.level;
        this.spawnWave();
    }

    gameOver() {
        this.state = GameState.GAME_OVER;
        uiLayer.innerHTML = `
            <div class="menu-screen">
                <h1>GAME OVER</h1>
                <p>Final Score: ${this.score}</p>
                <button class="btn" id="restart-btn">TRY AGAIN</button>
            </div>
        `;
        document.getElementById('restart-btn').onclick = () => this.startGame();
    }
}

// Placeholder classes for Entities - to be fully implemented in Task 1
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.speed = 3;
        this.angle = 0;
    }
    update(keys, mouse) {
        if (keys['ArrowUp'] || keys['KeyW']) this.y -= this.speed;
        if (keys['ArrowDown'] || keys['KeyS']) this.y += this.speed;
        if (keys['ArrowLeft'] || keys['KeyA']) this.x -= this.speed;
        if (keys['ArrowRight'] || keys['KeyD']) this.x += this.speed;

        this.angle = Math.atan2(mouse.y - this.y, mouse.x - this.x);
    }
    shoot() {
        game.projectiles.push(new Projectile(this.x, this.y, this.angle));
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Body
        ctx.fillStyle = 'lime';
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Gun
        ctx.fillStyle = '#aaa';
        ctx.fillRect(this.radius - 2, -3, 12, 6);

        // Detail
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }
}

class Enemy {
    constructor(level) {
        const side = Math.floor(Math.random() * 4);
        if (side === 0) { this.x = Math.random() * canvas.width; this.y = -20; }
        else if (side === 1) { this.x = canvas.width + 20; this.y = Math.random() * canvas.height; }
        else if (side === 2) { this.x = Math.random() * canvas.width; this.y = canvas.height + 20; }
        else { this.x = -20; this.y = Math.random() * canvas.height; }

        this.radius = 12;
        this.speed = 1 + Math.random() * (level * 0.2);
    }
    update(player) {
        const angle = Math.atan2(player.y - this.y, player.x - this.x);
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;
    }
    draw(ctx) {
        ctx.save();

        // Bobbing effect
        const bob = Math.sin(Date.now() / 200) * 2;
        ctx.translate(this.x, this.y + bob);

        ctx.fillStyle = 'red';
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Eye/Core
        ctx.fillStyle = 'orange';
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

class Projectile {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.radius = 3;
        this.speed = 7;
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.offscreen = false;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.offscreen = true;
        }
    }
    draw(ctx) {
        ctx.fillStyle = 'yellow';
        ctx.shadowBlur = 5;
        ctx.shadowColor = 'yellow';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

const game = new Game();
