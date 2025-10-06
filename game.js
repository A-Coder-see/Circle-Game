// Tower Defense Game - Core Engine

// Track mouse position for tower placement preview
let mouseX = 0;
let mouseY = 0;
document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// Base GameObject class
class GameObject {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.shouldRemove = false;
    }
    
    update() {}
    
    draw(ctx) {}
}

// Path system for enemy movement
class Path {
    constructor(game, points) {
        this.game = game;
        this.points = points;
    }
    
    draw(ctx) {
        ctx.beginPath();
        ctx.moveTo(this.points[0].x, this.points[0].y);
        
        for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
        }
        
        ctx.strokeStyle = '#8d99ae';
        ctx.lineWidth = 20;
        ctx.stroke();
    }
    
    isPointOnPath(x, y, tolerance = 0) {
        for (let i = 0; i < this.points.length - 1; i++) {
            const p1 = this.points[i];
            const p2 = this.points[i + 1];
            
            // Simple distance from point to line segment
            const A = x - p1.x;
            const B = y - p1.y;
            const C = p2.x - p1.x;
            const D = p2.y - p1.y;
            
            const dot = A * C + B * D;
            const lenSq = C * C + D * D;
            let param = -1;
            
            if (lenSq !== 0) {
                param = dot / lenSq;
            }
            
            let xx, yy;
            
            if (param < 0) {
                xx = p1.x;
                yy = p1.y;
            } else if (param > 1) {
                xx = p2.x;
                yy = p2.y;
            } else {
                xx = p1.x + param * C;
                yy = p1.y + param * D;
            }
            
            const dx = x - xx;
            const dy = y - yy;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance <= tolerance) {
                return true;
            }
        }
        return false;
    }
}

// Enemy class
class Enemy extends GameObject {
    constructor(game, type, pathIndex = 0) {
        super(game, 0, 0);
        this.type = type;
        this.pathIndex = pathIndex;
        this.path = game.paths[pathIndex];
        this.currentPointIndex = 0;
        this.progress = 0;
        this.speed = this.getSpeed();
        this.health = this.getHealth();
        this.maxHealth = this.health;
        this.reward = this.getReward();
        this.reachedEnd = false;
        this.size = this.getSize();
        
        // Start at first point
        this.x = this.path.points[0].x;
        this.y = this.path.points[0].y;
    }
    
    getSpeed() {
        const speeds = { red: 2, blue: 3, green: 1.5, yellow: 1 };
        return speeds[this.type] || 2;
    }
    
    getHealth() {
        const healths = { red: 1, blue: 2, green: 4, yellow: 10 };
        return healths[this.type] || 1;
    }
    
    getReward() {
        const rewards = { red: 1, blue: 2, green: 3, yellow: 5 };
        return rewards[this.type] || 1;
    }
    
    getSize() {
        const sizes = { red: 15, blue: 18, green: 22, yellow: 25 };
        return sizes[this.type] || 15;
    }
    
    update() {
        if (this.currentPointIndex >= this.path.points.length - 1) {
            this.reachedEnd = true;
            return;
        }
        
        const currentPoint = this.path.points[this.currentPointIndex];
        const nextPoint = this.path.points[this.currentPointIndex + 1];
        
        const dx = nextPoint.x - currentPoint.x;
        const dy = nextPoint.y - currentPoint.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        this.progress += this.speed / distance;
        
        if (this.progress >= 1) {
            this.progress = 0;
            this.currentPointIndex++;
            
            if (this.currentPointIndex >= this.path.points.length - 1) {
                this.reachedEnd = true;
                return;
            }
        }
        
        const newCurrent = this.path.points[this.currentPointIndex];
        const newNext = this.path.points[this.currentPointIndex + 1];
        
        this.x = newCurrent.x + (newNext.x - newCurrent.x) * this.progress;
        this.y = newCurrent.y + (newNext.y - newCurrent.y) * this.progress;
    }
    
    draw(ctx) {
        // Draw enemy circle
        ctx.fillStyle = this.getColor();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw health bar
        const barWidth = this.size * 2;
        const barHeight = 4;
        const barX = this.x - barWidth / 2;
        const barY = this.y - this.size - 10;
        
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(barX, barY, barWidth * (this.health / this.maxHealth), barHeight);
    }
    
    getColor() {
        const colors = {
            red: '#ff6b6b',
            blue: '#4ecdc4', 
            green: '#1dd1a1',
            yellow: '#f9ca24'
        };
        return colors[this.type] || '#ff6b6b';
    }
}

// Base Tower class
class Tower extends GameObject {
    constructor(game, x, y, name, damage, range, fireRate, cost) {
        super(game, x, y);
        this.name = name;
        this.damage = damage;
        this.range = range;
        this.fireRate = fireRate;
        this.cost = cost;
        this.level = 1;
        this.lastShot = 0;
        this.target = null;
    }
    
    update() {
        this.findTarget();
        
        if (this.target && Date.now() - this.lastShot > 1000 / this.fireRate) {
            this.shoot();
            this.lastShot = Date.now();
        }
    }
    
    findTarget() {
        let closest = null;
        let closestDistance = Infinity;
        
        this.game.enemies.forEach(enemy => {
            const distance = Math.sqrt((this.x - enemy.x) ** 2 + (this.y - enemy.y) ** 2);
            if (distance <= this.range && distance < closestDistance) {
                closest = enemy;
                closestDistance = distance;
            }
        });
        
        this.target = closest;
    }
    
    shoot() {
        // To be implemented by subclasses
    }
    
    draw(ctx) {
        // Draw tower base
        ctx.fillStyle = '#e94560';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 15, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw tower level indicator
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.level.toString(), this.x, this.y);
        
        // Draw range circle when selected
        if (this.game.selectedTower === this) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(233, 69, 96, 0.3)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    }
    
    upgrade() {
        this.level++;
        this.damage *= 1.5;
        this.range *= 1.2;
        this.fireRate *= 1.3;
    }
    
    getUpgradeCost() {
        return Math.floor(this.cost * 0.75);
    }
    
    getSellValue() {
        return Math.floor(this.cost * 0.6);
    }
}

// Basic Shooter Tower
class BasicTower extends Tower {
    constructor(game, x, y) {
        super(game, x, y, 'Basic Shooter', 1, 100, 1, 50);
    }
    
    shoot() {
        if (!this.target) return;
        
        const projectile = new Projectile(
            this.game,
            this.x,
            this.y,
            this.target,
            this.damage,
            5
        );
        this.game.projectiles.push(projectile);
    }
}

// Sniper Tower
class SniperTower extends Tower {
    constructor(game, x, y) {
        super(game, x, y, 'Sniper', 3, 200, 0.5, 100);
    }
    
    shoot() {
        if (!this.target) return;
        
        const projectile = new Projectile(
            this.game,
            this.x,
            this.y,
            this.target,
            this.damage,
            8
        );
        this.game.projectiles.push(projectile);
    }
}

// Area Damage Tower
class AreaTower extends Tower {
    constructor(game, x, y) {
        super(game, x, y, 'Area Damage', 2, 120, 0.8, 150);
    }
    
    shoot() {
        if (!this.target) return;
        
        // Area damage affects all enemies in range
        this.game.enemies.forEach(enemy => {
            const distance = Math.sqrt((this.x - enemy.x) ** 2 + (this.y - enemy.y) ** 2);
            if (distance <= this.range) {
                enemy.health -= this.damage;
            }
        });
        
        // Visual effect for area damage
        const effect = new AreaEffect(this.game, this.x, this.y, this.range);
        this.game.projectiles.push(effect);
    }
}

// Projectile class
class Projectile extends GameObject {
    constructor(game, x, y, target, damage, speed) {
        super(game, x, y);
        this.target = target;
        this.damage = damage;
        this.speed = speed;
        this.size = 3;
    }
    
    update() {
        if (!this.target || this.target.shouldRemove) {
            this.shouldRemove = true;
            return;
        }
        
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < this.speed) {
            // Hit target
            this.target.health -= this.damage;
            this.shouldRemove = true;
            return;
        }
        
        // Move toward target
        this.x += (dx / distance) * this.speed;
        this.y += (dy / distance) * this.speed;
    }
    
    draw(ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Area Effect for visual feedback
class AreaEffect extends GameObject {
    constructor(game, x, y, radius) {
        super(game, x, y);
        this.radius = radius;
        this.maxRadius = radius;
        this.life = 0.5; // seconds
        this.maxLife = 0.5;
    }
    
    update() {
        this.life -= 1/60; // Assuming 60fps
        if (this.life <= 0) {
            this.shouldRemove = true;
        }
    }
    
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.strokeStyle = `rgba(255, 255, 0, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * (1 - this.life / this.maxLife), 0, Math.PI * 2);
        ctx.stroke();
    }
}

// Wave Manager
class WaveManager {
    constructor(game) {
        this.game = game;
        this.currentWave = null;
        this.enemyCount = 0;
        this.spawnedCount = 0;
        this.spawnTimer = 0;
        this.waveComplete = true;
    }
    
    startWave(waveConfig) {
        this.currentWave = waveConfig;
        this.enemyCount = waveConfig.enemies.reduce((sum, group) => sum + group.count, 0);
        this.spawnedCount = 0;
        this.spawnTimer = 0;
        this.waveComplete = false;
        this.currentEnemyGroup = 0;
        this.currentEnemyInGroup = 0;
    }
    
    update() {
        if (this.waveComplete || !this.currentWave) return;
        
        this.spawnTimer++;
        
        const currentGroup = this.currentWave.enemies[this.currentEnemyGroup];
        if (!currentGroup) {
            this.waveComplete = true;
            return;
        }
        
        if (this.spawnTimer >= currentGroup.delay && this.currentEnemyInGroup < currentGroup.count) {
            this.spawnEnemy(currentGroup.type);
            this.currentEnemyInGroup++;
            this.spawnTimer = 0;
            
            if (this.currentEnemyInGroup >= currentGroup.count) {
                this.currentEnemyGroup++;
                this.currentEnemyInGroup = 0;
            }
        }
        
        // Check if wave is complete
        if (this.spawnedCount >= this.enemyCount && this.game.enemies.length === 0) {
            this.waveComplete = true;
        }
    }
    
    spawnEnemy(type) {
        const enemy = new Enemy(this.game, type);
        this.game.enemies.push(enemy);
        this.spawnedCount++;
    }
}

// Main Game Class
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.gameObjects = [];
        this.enemies = [];
        this.towers = [];
        this.projectiles = [];
        this.paths = [];
        
        this.money = 100;
        this.lives = 20;
        this.currentWave = 0;
        this.waveInProgress = false;
        this.gameOver = false;
        this.paused = false;
        
        this.selectedTowerType = null;
        this.placingTower = false;
        this.selectedTower = null;
        
        this.levels = [
            {
                paths: [
                    { points: [{x: -50, y: 300}, {x: 200, y: 300}, {x: 200, y: 100}, {x: 600, y: 100}, {x: 600, y: 500}, {x: 850, y: 500}] }
                ],
                waves: [
                    { enemies: [{type: 'red', count: 10, delay: 60}] },
                    { enemies: [{type: 'red', count: 15, delay: 45}, {type: 'blue', count: 5, delay: 30}] },
                    { enemies: [{type: 'red', count: 20, delay: 30}, {type: 'blue', count: 10, delay: 25}, {type: 'green', count: 3, delay: 60}] }
                ]
            },
            {
                paths: [
                    { points: [{x: -50, y: 150}, {x: 150, y: 150}, {x: 150, y: 450}, {x: 450, y: 450}, {x: 450, y: 150}, {x: 750, y: 150}, {x: 750, y: 450}, {x: 850, y: 450}] }
                ],
                waves: [
                    { enemies: [{type: 'red', count: 15, delay: 40}, {type: 'blue', count: 8, delay: 35}] },
                    { enemies: [{type: 'blue', count: 12, delay: 30}, {type: 'green', count: 6, delay: 45}, {type: 'yellow', count: 2, delay: 90}] },
                    { enemies: [{type: 'green', count: 8, delay: 40}, {type: 'yellow', count: 4, delay: 60}, {type: 'red', count: 25, delay: 20}] }
                ]
            }
        ];
        
        this.currentLevel = 0;
        this.waveManager = new WaveManager(this);
        
        this.setupEventListeners();
        this.setupUI();
        this.loadLevel(this.currentLevel);
        this.gameLoop();
    }
    
    setupEventListeners() {
        // Tower selection
        document.querySelectorAll('.tower-option').forEach(option => {
            option.addEventListener('click', (e) => {
                if (this.placingTower) return;
                
                document.querySelectorAll('.tower-option').forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                this.selectedTowerType = option.dataset.type;
                this.placingTower = true;
            });
        });
        
        // Canvas click for tower placement
        this.canvas.addEventListener('click', (e) => {
            if (this.gameOver) return;
            
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;
            
            if (this.placingTower) {
                this.placeTower(x, y);
            } else if (this.selectedTower) {
                this.selectedTower = null;
                document.getElementById('upgrade-panel').classList.add('hidden');
            } else {
                // Check if clicked on a tower
                const tower = this.towers.find(t => {
                    const distance = Math.sqrt((t.x - x) ** 2 + (t.y - y) ** 2);
                    return distance < 20;
                });
                
                if (tower) {
                    this.selectedTower = tower;
                    this.showUpgradePanel(tower);
                }
            }
        });
        
        // Control buttons
        document.getElementById('start-wave').addEventListener('click', () => {
            if (!this.waveInProgress && !this.gameOver) {
                this.startWave();
            }
        });
        
        document.getElementById('pause-game').addEventListener('click', () => {
            this.paused = !this.paused;
            document.getElementById('pause-game').textContent = this.paused ? 'Resume' : 'Pause';
        });
        
        // Upgrade and sell buttons
        document.getElementById('upgrade-btn').addEventListener('click', () => {
            if (this.selectedTower) {
                this.upgradeTower(this.selectedTower);
            }
        });
        
        document.getElementById('sell-btn').addEventListener('click', () => {
            if (this.selectedTower) {
                this.sellTower(this.selectedTower);
            }
        });
    }
    
    setupUI() {
        this.updateUI();
    }
    
    updateUI() {
        document.getElementById('money').textContent = this.money;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('wave').textContent = this.currentWave + 1;
    }
    
    loadLevel(levelIndex) {
        this.currentLevel = levelIndex;
        this.paths = [];
        
        const level = this.levels[levelIndex];
        level.paths.forEach(pathData => {
            this.paths.push(new Path(this, pathData.points));
        });
    }
    
    startWave() {
        if (this.currentWave >= this.levels[this.currentLevel].waves.length) {
            // Level completed
            if (this.currentLevel + 1 < this.levels.length) {
                this.currentLevel++;
                this.currentWave = 0;
                this.loadLevel(this.currentLevel);
            } else {
                // Game completed
                this.gameOver = true;
                this.showGameOver(true);
                return;
            }
        }
        
        this.waveInProgress = true;
        this.waveManager.startWave(this.levels[this.currentLevel].waves[this.currentWave]);
        this.currentWave++;
        this.updateUI();
    }
    
    placeTower(x, y) {
        if (!this.selectedTowerType) return;
        
        // Check if spot is valid (not on path and not too close to other towers)
        const onPath = this.paths.some(path => path.isPointOnPath(x, y, 25));
        const tooClose = this.towers.some(tower => {
            const distance = Math.sqrt((tower.x - x) ** 2 + (tower.y - y) ** 2);
            return distance < 40;
        });
        
        if (onPath || tooClose) {
            return;
        }
        
        const cost = this.getTowerCost(this.selectedTowerType);
        if (this.money < cost) return;
        
        let tower;
        switch (this.selectedTowerType) {
            case 'basic':
                tower = new BasicTower(this, x, y);
                break;
            case 'sniper':
                tower = new SniperTower(this, x, y);
                break;
            case 'area':
                tower = new AreaTower(this, x, y);
                break;
        }
        
        this.towers.push(tower);
        this.money -= cost;
        this.placingTower = false;
        this.selectedTowerType = null;
        document.querySelectorAll('.tower-option').forEach(opt => opt.classList.remove('selected'));
        this.updateUI();
    }
    
    getTowerCost(type) {
        const costs = { basic: 50, sniper: 100, area: 150 };
        return costs[type] || 50;
    }
    
    showUpgradePanel(tower) {
        const panel = document.getElementById('upgrade-panel');
        const info = document.getElementById('upgrade-info');
        const upgradeCost = document.getElementById('upgrade-cost');
        const sellValue = document.getElementById('sell-value');
        
        info.innerHTML = `
            <strong>${tower.name}</strong><br>
            Level: ${tower.level}/2<br>
            Damage: ${tower.damage}<br>
            Range: ${tower.range}<br>
            Fire Rate: ${tower.fireRate}
        `;
        
        upgradeCost.textContent = tower.getUpgradeCost();
        sellValue.textContent = tower.getSellValue();
        
        panel.classList.remove('hidden');
    }
    
    upgradeTower(tower) {
        const cost = tower.getUpgradeCost();
        if (this.money >= cost && tower.level < 2) {
            this.money -= cost;
            tower.upgrade();
            this.showUpgradePanel(tower);
            this.updateUI();
        }
    }
    
    sellTower(tower) {
        this.money += tower.getSellValue();
        this.towers = this.towers.filter(t => t !== tower);
        this.selectedTower = null;
        document.getElementById('upgrade-panel').classList.add('hidden');
        this.updateUI();
    }
    
    addMoney(amount) {
        this.money += amount;
        this.updateUI();
    }
    
    loseLife() {
        this.lives--;
        this.updateUI();
        
        if (this.lives <= 0) {
            this.gameOver = true;
            this.showGameOver(false);
        }
    }
    
    showGameOver(victory) {
        const message = victory ? 'Level Completed!' : 'Game Over!';
        const panel = document.createElement('div');
        panel.className = 'game-over';
        panel.innerHTML = `
            <h2>${message}</h2>
            <button onclick="location.reload()">Play Again</button>
        `;
        document.getElementById('game-container').appendChild(panel);
    }
    
    gameLoop() {
        if (this.paused || this.gameOver) {
            requestAnimationFrame(() => this.gameLoop());
            return;
        }
        
        // Clear canvas
        this.ctx.fillStyle = '#0f3460';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Update and draw paths
        this.paths.forEach(path => {
            path.draw(this.ctx);
        });
        
        // Update and draw game objects
        this.updateGameObjects();
        this.drawGameObjects();
        
        // Draw range circle for selected tower or tower being placed
        if (this.selectedTower) {
            this.drawRangeCircle(this.selectedTower.x, this.selectedTower.y, this.selectedTower.range);
        } else if (this.placingTower) {
            // Get mouse position for range preview
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const x = (mouseX - rect.left) * scaleX;
            const y = (mouseY - rect.top) * scaleY;
            const range = this.getTowerRange(this.selectedTowerType);
            this.drawRangeCircle(x, y, range);
        }
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    updateGameObjects() {
        // Update enemies
        this.enemies.forEach((enemy, index) => {
            enemy.update();
            if (enemy.reachedEnd) {
                this.loseLife();
                this.enemies.splice(index, 1);
            } else if (enemy.health <= 0) {
                this.addMoney(enemy.reward);
                this.enemies.splice(index, 1);
            }
        });
        
        // Update towers
        this.towers.forEach(tower => {
            tower.update();
        });
        
        // Update projectiles
        this.projectiles.forEach((projectile, index) => {
            projectile.update();
            if (projectile.shouldRemove) {
                this.projectiles.splice(index, 1);
            }
        });
        
        // Update wave manager
        this.waveManager.update();
        
        if (this.waveInProgress && this.enemies.length === 0 && this.waveManager.waveComplete) {
            this.waveInProgress = false;
        }
    }
    
    drawGameObjects() {
        // Draw enemies
        this.enemies.forEach(enemy => {
            enemy.draw(this.ctx);
        });
        
        // Draw towers
        this.towers.forEach(tower => {
            tower.draw(this.ctx);
        });
        
        // Draw projectiles
        this.projectiles.forEach(projectile => {
            projectile.draw(this.ctx);
        });
    }
    
    drawRangeCircle(x, y, range) {
        this.ctx.beginPath();
        this.ctx.arc(x, y, range, 0, 2 * Math.PI);
        this.ctx.strokeStyle = 'rgba(233, 69, 96, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }
    
    getTowerRange(type) {
        const ranges = { basic: 100, sniper: 200, area: 120 };
        return ranges[type] || 100;
    }
}

// Start the game when the page loads
window.addEventListener('load', () => {
    window.game = new Game();
});