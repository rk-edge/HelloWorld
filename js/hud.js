// ============================================================
// HUD.JS — Heads-Up Display, minimap, and UI updates
// ============================================================

const HUD = {
    elements: {},
    minimapCtx: null,
    hitMarkerTimer: 0,
    damageOverlayTimer: 0,

    init() {
        this.elements = {
            hud: document.getElementById('hud'),
            healthBar: document.getElementById('health-bar'),
            healthText: document.getElementById('health-text'),
            ammoCurrent: document.getElementById('ammo-current'),
            ammoReserve: document.getElementById('ammo-reserve'),
            weaponName: document.getElementById('weapon-name'),
            scoreValue: document.getElementById('score-value'),
            objectiveText: document.getElementById('objective-text'),
            damageOverlay: document.getElementById('damage-overlay'),
            hitMarker: document.getElementById('hit-marker'),
            killFeed: document.getElementById('kill-feed'),
            weaponSlots: document.querySelectorAll('.weapon-slot'),
            minimapCanvas: document.getElementById('minimap-canvas')
        };

        this.minimapCtx = this.elements.minimapCanvas.getContext('2d');
    },

    show() {
        this.elements.hud.classList.remove('hidden');
    },

    hide() {
        this.elements.hud.classList.add('hidden');
    },

    update(dt) {
        // Health
        const healthPct = (Player.health / Player.maxHealth) * 100;
        this.elements.healthBar.style.width = healthPct + '%';
        this.elements.healthText.textContent = Math.ceil(Player.health);
        
        // Color shift for low health
        if (healthPct < 30) {
            this.elements.healthBar.style.background = '#ef4444';
        } else if (healthPct < 60) {
            this.elements.healthBar.style.background = '#f59e0b';
        } else {
            this.elements.healthBar.style.background = 'linear-gradient(90deg, #10b981, #10b981)';
        }

        // Ammo
        const weapon = WeaponSystem.getWeapon();
        if (weapon.melee) {
            this.elements.ammoCurrent.textContent = '∞';
            this.elements.ammoReserve.textContent = 'FUEL';
        } else {
            this.elements.ammoCurrent.textContent = weapon.ammo;
            this.elements.ammoReserve.textContent = weapon.reserve;
        }
        this.elements.weaponName.textContent = weapon.name;

        // Low ammo warning flash
        if (weapon.ammo <= Math.ceil(weapon.maxAmmo * 0.2)) {
            this.elements.ammoCurrent.style.color = '#ef4444';
        } else {
            this.elements.ammoCurrent.style.color = '#fff';
        }

        // Reload indicator
        if (WeaponSystem.isReloading) {
            this.elements.weaponName.textContent = 'RELOADING...';
        }

        // Score
        this.elements.scoreValue.textContent = Player.score;

        // Weapon slots
        this.elements.weaponSlots.forEach((slot, i) => {
            slot.classList.toggle('active', i === WeaponSystem.currentWeapon);
        });

        // Hit marker timer
        if (this.hitMarkerTimer > 0) {
            this.hitMarkerTimer -= dt;
            if (this.hitMarkerTimer <= 0) {
                this.elements.hitMarker.classList.add('hidden');
            }
        }

        // Damage overlay fade
        if (this.damageOverlayTimer > 0) {
            this.damageOverlayTimer -= dt;
            this.elements.damageOverlay.style.opacity = Math.max(0, this.damageOverlayTimer * 2);
        }

        // Objective
        const alive = EnemySystem.getAliveCount();
        const remaining = EnemySystem.waveTotal - EnemySystem.totalKills;
        this.elements.objectiveText.textContent = 
            `ELIMINATE HOSTILES — ${remaining} remaining`;

        // Minimap
        this._drawMinimap();
    },

    showHitMarker() {
        this.elements.hitMarker.classList.remove('hidden');
        this.hitMarkerTimer = 0.15;
    },

    showDamageOverlay() {
        this.damageOverlayTimer = 0.5;
    },

    addKillFeed(enemyType) {
        const entry = document.createElement('div');
        entry.className = 'kill-entry';
        entry.textContent = `▸ ${enemyType.toUpperCase()} ELIMINATED`;
        this.elements.killFeed.appendChild(entry);
        
        // Remove after animation
        setTimeout(() => {
            if (entry.parentNode) entry.parentNode.removeChild(entry);
        }, 3000);

        // Keep feed manageable
        while (this.elements.killFeed.children.length > 5) {
            this.elements.killFeed.removeChild(this.elements.killFeed.firstChild);
        }
    },

    setObjective(text) {
        this.elements.objectiveText.textContent = text;
    },

    _drawMinimap() {
        const ctx = this.minimapCtx;
        const w = 180, h = 180;
        const scale = 2; // pixels per world unit
        
        ctx.fillStyle = 'rgba(0, 10, 20, 0.9)';
        ctx.fillRect(0, 0, w, h);

        const playerPos = Player.getPosition();
        const centerX = w / 2;
        const centerY = h / 2;

        // Draw colliders (walls)
        ctx.fillStyle = 'rgba(100, 100, 120, 0.5)';
        for (const col of Physics.colliders) {
            if (col.tag !== 'wall') continue;
            const box = col.box;
            const x1 = centerX + (box.min.x - playerPos.x) * scale;
            const z1 = centerY + (box.min.z - playerPos.z) * scale;
            const x2 = centerX + (box.max.x - playerPos.x) * scale;
            const z2 = centerY + (box.max.z - playerPos.z) * scale;
            
            if (x2 < 0 || x1 > w || z2 < 0 || z1 > h) continue;
            ctx.fillRect(x1, z1, x2 - x1, z2 - z1);
        }

        // Draw enemies
        for (const enemy of EnemySystem.enemies) {
            if (!enemy.alive) continue;
            const ex = centerX + (enemy.mesh.position.x - playerPos.x) * scale;
            const ez = centerY + (enemy.mesh.position.z - playerPos.z) * scale;
            if (ex < 0 || ex > w || ez < 0 || ez > h) continue;
            
            ctx.fillStyle = '#ff4444';
            ctx.beginPath();
            ctx.arc(ex, ez, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw pickups
        for (const p of Physics.pickups) {
            if (p.collected) continue;
            const px = centerX + (p.position.x - playerPos.x) * scale;
            const pz = centerY + (p.position.z - playerPos.z) * scale;
            if (px < 0 || px > w || pz < 0 || pz > h) continue;
            
            ctx.fillStyle = p.type === 'health' ? '#10b981' : '#3b82f6';
            ctx.fillRect(px - 2, pz - 2, 4, 4);
        }

        // Draw player (center, with direction indicator)
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
        ctx.fill();

        // Direction arrow
        const dir = Player.yawObject ? Player.yawObject.rotation.y : 0;
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(
            centerX - Math.sin(dir) * 10,
            centerY - Math.cos(dir) * 10
        );
        ctx.stroke();

        // Border
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, w, h);
    }
};
