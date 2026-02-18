// ============================================================
// PLAYER.JS — Player controls, movement, and state
// ============================================================

const Player = {
    camera: null,
    pitchObject: null,
    yawObject: null,
    health: 100,
    maxHealth: 100,
    score: 0,
    velocity: new THREE.Vector3(),
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    isSprinting: false,
    canJump: true,
    isLocked: false,
    mouseSensitivity: 0.002,
    walkSpeed: 8,
    sprintSpeed: 14,
    jumpForce: 8,
    playerHeight: 1.7,
    playerRadius: 0.4,
    headBobTimer: 0,
    headBobAmount: 0,

    init(camera) {
        this.camera = camera;
        
        // FPS camera rig: yawObject contains pitchObject contains camera
        this.yawObject = new THREE.Object3D();
        this.pitchObject = new THREE.Object3D();
        this.yawObject.add(this.pitchObject);
        this.pitchObject.add(camera);
        
        this.yawObject.position.y = this.playerHeight;

        // Pointer Lock
        document.addEventListener('click', () => {
            if (Game.state === 'playing') {
                document.body.requestPointerLock();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            this.isLocked = document.pointerLockElement === document.body;
            if (!this.isLocked && Game.state === 'playing') {
                Game.pause();
            }
        });

        // Mouse movement
        document.addEventListener('mousemove', (e) => {
            if (!this.isLocked) return;
            const mx = e.movementX || 0;
            const my = e.movementY || 0;
            this.yawObject.rotation.y -= mx * this.mouseSensitivity;
            this.pitchObject.rotation.x -= my * this.mouseSensitivity;
            this.pitchObject.rotation.x = UTILS.clamp(
                this.pitchObject.rotation.x, -Math.PI / 2 + 0.1, Math.PI / 2 - 0.1
            );
        });

        // Keyboard
        document.addEventListener('keydown', (e) => {
            if (Game.state !== 'playing') return;
            switch (e.code) {
                case 'KeyW': case 'ArrowUp': this.moveForward = true; break;
                case 'KeyS': case 'ArrowDown': this.moveBackward = true; break;
                case 'KeyA': case 'ArrowLeft': this.moveLeft = true; break;
                case 'KeyD': case 'ArrowRight': this.moveRight = true; break;
                case 'ShiftLeft': case 'ShiftRight': this.isSprinting = true; break;
                case 'Space':
                    if (this.canJump) {
                        this.velocity.y = this.jumpForce;
                        this.canJump = false;
                    }
                    break;
                case 'KeyR':
                    WeaponSystem.reload();
                    break;
                case 'Digit1': WeaponSystem.switchWeapon(0); break;
                case 'Digit2': WeaponSystem.switchWeapon(1); break;
                case 'Digit3': WeaponSystem.switchWeapon(2); break;
                case 'Digit4': WeaponSystem.switchWeapon(3); break;
                case 'Escape':
                    Game.pause();
                    break;
            }
        });

        document.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW': case 'ArrowUp': this.moveForward = false; break;
                case 'KeyS': case 'ArrowDown': this.moveBackward = false; break;
                case 'KeyA': case 'ArrowLeft': this.moveLeft = false; break;
                case 'KeyD': case 'ArrowRight': this.moveRight = false; break;
                case 'ShiftLeft': case 'ShiftRight': this.isSprinting = false; break;
            }
        });

        // Shooting
        document.addEventListener('mousedown', (e) => {
            if (e.button === 0 && this.isLocked && Game.state === 'playing') {
                WeaponSystem.isShooting = true;
                // Immediate first shot
                this._handleShoot();
            }
        });
        document.addEventListener('mouseup', (e) => {
            if (e.button === 0) {
                WeaponSystem.isShooting = false;
            }
        });
    },

    _handleShoot() {
        const hits = WeaponSystem.shoot(this.camera, EnemySystem.enemies);
        for (const hit of hits) {
            if (hit.type === 'enemy') {
                const killed = EnemySystem.damageEnemy(hit.enemy, hit.damage, hit.point);
                HUD.showHitMarker();
                if (killed) {
                    this.score += hit.enemy.points;
                    HUD.addKillFeed(hit.enemy.type);
                }
            }
        }
    },

    update(dt) {
        if (Game.state !== 'playing') return;

        // Auto-fire for automatic weapons
        if (WeaponSystem.isShooting && WeaponSystem.getWeapon().auto) {
            this._handleShoot();
        }

        // Movement direction
        const speed = this.isSprinting ? this.sprintSpeed : this.walkSpeed;
        const dir = new THREE.Vector3();

        if (this.moveForward) dir.z -= 1;
        if (this.moveBackward) dir.z += 1;
        if (this.moveLeft) dir.x -= 1;
        if (this.moveRight) dir.x += 1;
        dir.normalize();

        // Apply yaw rotation to movement direction
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yawObject.rotation.y);

        // Horizontal movement with friction
        this.velocity.x = UTILS.damp(this.velocity.x, dir.x * speed, 10, dt);
        this.velocity.z = UTILS.damp(this.velocity.z, dir.z * speed, 10, dt);

        // Gravity
        this.velocity.y += UTILS.GRAVITY * dt;

        // Apply velocity
        this.yawObject.position.x += this.velocity.x * dt;
        this.yawObject.position.y += this.velocity.y * dt;
        this.yawObject.position.z += this.velocity.z * dt;

        // Floor collision
        if (this.yawObject.position.y < this.playerHeight) {
            this.yawObject.position.y = this.playerHeight;
            this.velocity.y = 0;
            this.canJump = true;
        }

        // Wall collision
        Physics.resolvePlayerCollision(this.yawObject.position, this.playerRadius, this.velocity);

        // Map bounds
        const bounds = LevelBuilder.mapBounds;
        this.yawObject.position.x = UTILS.clamp(this.yawObject.position.x, bounds.minX + 1, bounds.maxX - 1);
        this.yawObject.position.z = UTILS.clamp(this.yawObject.position.z, bounds.minZ + 1, bounds.maxZ - 1);

        // Head bob while moving
        const isMoving = dir.length() > 0.1 && this.canJump;
        if (isMoving) {
            this.headBobTimer += dt * (this.isSprinting ? 14 : 10);
            this.headBobAmount = UTILS.damp(this.headBobAmount, 1, 5, dt);
        } else {
            this.headBobAmount = UTILS.damp(this.headBobAmount, 0, 5, dt);
        }
        this.camera.position.y = Math.sin(this.headBobTimer) * 0.04 * this.headBobAmount;
        this.camera.position.x = Math.cos(this.headBobTimer * 0.5) * 0.02 * this.headBobAmount;

        // Screen shake
        UTILS.updateScreenShake(dt, this.camera);

        // Pickup collection
        const pickups = Physics.checkPickups(this.yawObject.position, this.playerRadius);
        for (const p of pickups) {
            if (p.type === 'health') {
                this.health = Math.min(this.maxHealth, this.health + p.amount);
            } else if (p.type === 'ammo') {
                WeaponSystem.addAmmo(p.amount);
            }
            AudioManager.play('pickup');
        }

        // Update weapons
        WeaponSystem.update(dt);
    },

    takeDamage(amount) {
        this.health -= amount;
        AudioManager.play('playerHurt', 0.7);
        UTILS.addScreenShake(2);
        HUD.showDamageOverlay();

        if (this.health <= 0) {
            this.health = 0;
            Game.gameOver();
        }
    },

    getPosition() {
        return this.yawObject.position;
    },

    getDirection() {
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyQuaternion(this.camera.quaternion);
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yawObject.rotation.y);
        return dir;
    },

    reset() {
        this.health = this.maxHealth;
        this.score = 0;
        this.velocity.set(0, 0, 0);
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.isSprinting = false;
        this.canJump = true;
        this.headBobTimer = 0;
        this.headBobAmount = 0;
    },

    setPosition(pos) {
        this.yawObject.position.copy(pos);
        this.yawObject.position.y = this.playerHeight;
    }
};
