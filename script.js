(function() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    const livesSpan = document.getElementById('livesDisplay');
    const scoreSpan = document.getElementById('scoreDisplay');

    // ===== GAME STATE =====
    let game = {
        lives: 3,
        score: 0,
        gameOver: false,
        win: false,
        frame: 0
    };

    // ===== PLAYER =====
    const player = {
        x: 400,
        y: 520,
        w: 36,
        h: 40,
        speed: 6,
        dx: 0,
        dy: 0
    };

    // ===== BULLETS =====
    let bullets = [];
    const BULLET_SPEED = -8;
    const BULLET_COOLDOWN = 10;
    let bulletTimer = 0;

    // ===== ENEMIES =====
    let enemies = [];
    const ENEMY_ROWS = 5;
    const ENEMY_COLS = 8;
    const ENEMY_W = 44;
    const ENEMY_H = 36;
    let enemyDir = 1;
    let enemySpeed = 0.8;

    // ===== STARS =====
    let stars = [];
    for (let i = 0; i < 120; i++) {
        stars.push({
            x: Math.random() * 800,
            y: Math.random() * 600,
            r: Math.random() * 1.8 + 0.5,
            speed: Math.random() * 1.2 + 0.3
        });
    }

    // ===== PARTICLES =====
    let particles = [];
    let enemyBullets = [];

    // ===== HELPERS =====
    function resetGame() {
        game.lives = 3;
        game.score = 0;
        game.gameOver = false;
        game.win = false;
        game.frame = 0;

        player.x = 400;
        player.y = 520;
        player.dx = 0;
        player.dy = 0;

        bullets = [];
        bulletTimer = 0;
        enemies = [];
        particles = [];
        enemyBullets = [];
        enemyDir = 1;
        enemySpeed = 0.8;

        for (let row = 0; row < ENEMY_ROWS; row++) {
            for (let col = 0; col < ENEMY_COLS; col++) {
                enemies.push({
                    x: 80 + col * (ENEMY_W + 18),
                    y: 40 + row * (ENEMY_H + 18),
                    w: ENEMY_W,
                    h: ENEMY_H,
                    alive: true,
                    row: row,
                    col: col
                });
            }
        }

        updateDisplay();
    }

    function updateDisplay() {
        livesSpan.textContent = game.lives;
        scoreSpan.textContent = game.score;
    }

    // ===== PARTICLES =====
    function createExplosion(x, y, color = '#ffaa44', count = 22) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 1.5;
            particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                decay: 0.015 + Math.random() * 0.025,
                r: Math.random() * 5 + 2,
                color: color
            });
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function drawParticles() {
        for (const p of particles) {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }

    // ===== SHOOT =====
    function shootBullet() {
        if (game.gameOver || game.win) return;
        bullets.push({ x: player.x - 3, y: player.y - 22, w: 6, h: 18, speed: BULLET_SPEED });
        bullets.push({ x: player.x - 3 - 14, y: player.y - 18, w: 6, h: 18, speed: BULLET_SPEED });
        bullets.push({ x: player.x - 3 + 14, y: player.y - 18, w: 6, h: 18, speed: BULLET_SPEED });
    }

    // ===== UPDATE =====
    function update() {
        if (game.gameOver || game.win) return;
        game.frame++;

        // Player movement
        let newX = player.x + player.dx;
        let newY = player.y + player.dy;
        newX = Math.max(30, Math.min(800 - 30, newX));
        newY = Math.max(40, Math.min(600 - 40, newY));
        player.x = newX;
        player.y = newY;

        // Bullets
        bulletTimer++;
        if (bulletTimer >= BULLET_COOLDOWN) {
            bulletTimer = 0;
            shootBullet();
        }

        for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y += bullets[i].speed;
            if (bullets[i].y < -20) bullets.splice(i, 1);
        }

        // Enemies movement
        let edgeReached = false;
        for (const e of enemies) {
            if (!e.alive) continue;
            if (e.x + e.w >= 790 && enemyDir > 0) { edgeReached = true; break; }
            if (e.x <= 10 && enemyDir < 0) { edgeReached = true; break; }
        }

        if (edgeReached) {
            enemyDir *= -1;
            for (const e of enemies) {
                if (!e.alive) continue;
                e.y += 10;
            }
        }

        for (const e of enemies) {
            if (!e.alive) continue;
            e.x += enemySpeed * enemyDir;
        }

        // Enemy shoot
        if (game.frame % 25 === 0) {
            const alive = enemies.filter(e => e.alive);
            if (alive.length > 0) {
                const shooter = alive[Math.floor(Math.random() * alive.length)];
                enemyBullets.push({
                    x: shooter.x + shooter.w / 2 - 4,
                    y: shooter.y + shooter.h,
                    w: 8,
                    h: 14,
                    speed: 4
                });
            }
        }

        // Move enemy bullets
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const eb = enemyBullets[i];
            eb.y += eb.speed;
            if (eb.y > 620) {
                enemyBullets.splice(i, 1);
                continue;
            }
            if (eb.x < player.x + 20 &&
                eb.x + eb.w > player.x - 20 &&
                eb.y < player.y + 20 &&
                eb.y + eb.h > player.y - 20) {
                enemyBullets.splice(i, 1);
                game.lives--;
                createExplosion(player.x, player.y, '#ff4466', 30);
                updateDisplay();
                if (game.lives <= 0) {
                    game.gameOver = true;
                    createExplosion(player.x, player.y, '#ff2222', 50);
                }
                player.x = 400;
                player.y = 520;
            }
        }

        // Bullets vs Enemies
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            let bulletUsed = false;
            for (const e of enemies) {
                if (!e.alive) continue;
                if (b.x < e.x + e.w &&
                    b.x + b.w > e.x &&
                    b.y < e.y + e.h &&
                    b.y + b.h > e.y) {
                    e.alive = false;
                    bulletUsed = true;
                    game.score += 10;
                    createExplosion(e.x + e.w / 2, e.y + e.h / 2, '#ffaa44', 25);
                    updateDisplay();
                    break;
                }
            }
            if (bulletUsed) bullets.splice(i, 1);
        }

        // Enemy vs Player
        for (const e of enemies) {
            if (!e.alive) continue;
            if (e.x < player.x + 20 &&
                e.x + e.w > player.x - 20 &&
                e.y < player.y + 20 &&
                e.y + e.h > player.y - 20) {
                e.alive = false;
                game.lives--;
                createExplosion(player.x, player.y, '#ff8844', 35);
                updateDisplay();
                if (game.lives <= 0) {
                    game.gameOver = true;
                    createExplosion(player.x, player.y, '#ff2222', 50);
                }
                player.x = 400;
                player.y = 520;
            }
        }

        // Win condition
        const remaining = enemies.filter(e => e.alive).length;
        if (remaining === 0 && !game.gameOver) {
            game.win = true;
            for (let i = 0; i < 30; i++) {
                setTimeout(() => {
                    createExplosion(
                        100 + Math.random() * 600,
                        100 + Math.random() * 300,
                        ['#ffdd44', '#44ff88', '#44aaff', '#ff66aa'][Math.floor(Math.random() * 4)],
                        20
                    );
                }, i * 60);
            }
        }

        updateParticles();

        for (const s of stars) {
            s.y += s.speed;
            if (s.y > 600) {
                s.y = 0;
                s.x = Math.random() * 800;
            }
        }
    }

    // ===== DRAW =====
    function draw() {
        ctx.clearRect(0, 0, 800, 600);

        // Stars
        for (const s of stars) {
            ctx.fillStyle = `rgba(255,255,255,${0.5 + Math.random()*0.3})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Player (Ridzz custom ship)
        ctx.shadowColor = '#44aaff';
        ctx.shadowBlur = 25;
        ctx.fillStyle = '#6ac8ff';
        ctx.beginPath();
        ctx.moveTo(player.x, player.y - 30);
        ctx.lineTo(player.x - 22, player.y + 8);
        ctx.lineTo(player.x - 12, player.y + 4);
        ctx.lineTo(player.x - 12, player.y + 22);
        ctx.lineTo(player.x, player.y + 30);
        ctx.lineTo(player.x + 12, player.y + 22);
        ctx.lineTo(player.x + 12, player.y + 4);
        ctx.lineTo(player.x + 22, player.y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        // Cockpit with R logo
        ctx.fillStyle = '#88ddff';
        ctx.shadowColor = '#44aaff';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 10, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#1a3a6a';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('R', player.x, player.y - 9);

        // Enemies
        for (const e of enemies) {
            if (!e.alive) continue;
            ctx.shadowColor = '#ff5544';
            ctx.shadowBlur = 15;
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.ellipse(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#f1c40f';
            ctx.beginPath();
            ctx.arc(e.x + e.w / 2 - 8, e.y + e.h / 2 - 4, 6, 0, Math.PI * 2);
            ctx.arc(e.x + e.w / 2 + 8, e.y + e.h / 2 - 4, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(e.x + e.w / 2 - 8, e.y + e.h / 2 - 6, 3, 0, Math.PI * 2);
            ctx.arc(e.x + e.w / 2 + 8, e.y + e.h / 2 - 6, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Player bullets
        ctx.fillStyle = '#ffdd44';
        ctx.shadowColor = '#ffaa00';
        ctx.shadowBlur = 20;
        for (const b of bullets) {
            ctx.fillRect(b.x, b.y, b.w, b.h);
        }
        ctx.shadowBlur = 0;

        // Enemy bullets
        ctx.fillStyle = '#ff3355';
        ctx.shadowColor = '#ff0044';
        ctx.shadowBlur = 18;
        for (const eb of enemyBullets) {
            ctx.fillRect(eb.x, eb.y, eb.w, eb.h);
        }
        ctx.shadowBlur = 0;

        drawParticles();

        // Game Over
        if (game.gameOver) {
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(0, 0, 800, 600);
            ctx.fillStyle = '#ff4466';
            ctx.font = 'bold 56px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.shadowColor = '#ff0044';
            ctx.shadowBlur = 40;
            ctx.fillText('💀 GAME OVER', 400, 250);
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffdd44';
            ctx.font = 'bold 32px "Segoe UI", sans-serif';
            ctx.fillText('⭐ Score: ' + game.score, 400, 330);
            ctx.fillStyle = '#ffffff';
            ctx.font = '20px sans-serif';
            ctx.fillStyle = '#aaccff';
            ctx.fillText('Klik Restart untuk main lagi', 400, 400);
            ctx.fillStyle = '#667799';
            ctx.font = '16px sans-serif';
            ctx.fillText('RIDZZ GAME', 400, 460);
        }

        // Win
        if (game.win) {
            ctx.fillStyle = 'rgba(0,20,40,0.7)';
            ctx.fillRect(0, 0, 800, 600);
            ctx.fillStyle = '#ffdd44';
            ctx.font = 'bold 56px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.shadowColor = '#ffaa00';
            ctx.shadowBlur = 50;
            ctx.fillText('🏆 YOU WIN!', 400, 250);
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffdd44';
            ctx.font = 'bold 32px "Segoe UI", sans-serif';
            ctx.fillText('⭐ Score: ' + game.score, 400, 330);
            ctx.fillStyle = '#ffffff';
            ctx.font = '20px sans-serif';
            ctx.fillStyle = '#aaccff';
            ctx.fillText('Klik Restart untuk main lagi', 400, 400);
            ctx.fillStyle = '#667799';
            ctx.font = '16px sans-serif';
            ctx.fillText('RIDZZ GAME', 400, 460);
        }
    }

    // ===== GAME LOOP =====
    function gameLoop() {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }

    // ===== CONTROLS =====
    // KEYBOARD
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (key === 'arrowleft' || key === 'a') player.dx = -player.speed;
        if (key === 'arrowright' || key === 'd') player.dx = player.speed;
        if (key === 'arrowup' || key === 'w') player.dy = -player.speed;
        if (key === 'arrowdown' || key === 's') player.dy = player.speed;

        if (key === 'z') { player.dx = -player.speed; player.dy = -player.speed; }
        if (key === 'x') { player.dx = player.speed; player.dy = -player.speed; }
        if (key === 'c') { player.dx = 0; player.dy = player.speed; }
        if (key === 'q') { player.dx = -player.speed; player.dy = player.speed; }
        if (key === 'e') { player.dx = player.speed; player.dy = player.speed; }
    });

    document.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        if (key === 'arrowleft' || key === 'a' || key === 'arrowright' || key === 'd') {
            player.dx = 0;
        }
        if (key === 'arrowup' || key === 'w' || key === 'arrowdown' || key === 's') {
            player.dy = 0;
        }
        if (key === 'z' || key === 'x' || key === 'c' || key === 'q' || key === 'e') {
            player.dx = 0;
            player.dy = 0;
        }
    });

    // TOUCH
    let touchX = null,
        touchY = null;
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const touch = e.touches[0];
        touchX = (touch.clientX - rect.left) * scaleX;
        touchY = (touch.clientY - rect.top) * scaleY;
    });

    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const touch = e.touches[0];
        touchX = (touch.clientX - rect.left) * scaleX;
        touchY = (touch.clientY - rect.top) * scaleY;

        const dx = touchX - player.x;
        const dy = touchY - player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 5) {
            const move = Math.min(player.speed, dist);
            player.x += (dx / dist) * move;
            player.y += (dy / dist) * move;
            player.x = Math.max(30, Math.min(800 - 30, player.x));
            player.y = Math.max(40, Math.min(600 - 40, player.y));
        }
    });

    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        touchX = null;
        touchY = null;
    });

    // ===== RESTART =====
    document.getElementById('restartBtn').addEventListener('click', () => {
        resetGame();
        enemyBullets = [];
        particles = [];
    });

    // ===== INIT =====
    resetGame();
    gameLoop();
})();