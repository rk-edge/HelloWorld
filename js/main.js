// ============================================================
// MAIN.JS — Game controller, scene setup, and main loop
// ============================================================

const Game = {
    state: 'menu', // menu, loading, playing, paused, gameover, victory
    currentLevel: 1,
    unlockedLevels: 1,
    scene: null,
    renderer: null,
    camera: null,
    clock: null,
    gameTime: 0,
    loadingProgress: 0,

    init() {
        // Three.js setup
        this.renderer = new THREE.WebGLRenderer({
            canvas: document.getElementById('game-canvas'),
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.85;
        this.renderer.outputEncoding = THREE.sRGBEncoding;

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            75, window.innerWidth / window.innerHeight, 0.1, 200
        );

        // Clock
        this.clock = new THREE.Clock();

        // Init subsystems
        HUD.init();
        Player.init(this.camera);

        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Setup menu event handlers
        this._setupMenus();

        // Start render loop
        this._animate();
    },

    _setupMenus() {
        // Main Menu
        document.getElementById('btn-new-game').addEventListener('click', () => {
            AudioManager.init();
            this.startLevel(1);
        });
        document.getElementById('btn-level-select').addEventListener('click', () => {
            this._updateLevelCards();
            this._showScreen('level-select');
        });
        document.getElementById('btn-controls').addEventListener('click', () => {
            this._showScreen('controls-screen');
        });

        // Level Select
        document.getElementById('btn-back-menu').addEventListener('click', () => {
            this._showScreen('main-menu');
        });
        document.querySelectorAll('.level-card').forEach(card => {
            card.addEventListener('click', () => {
                const level = parseInt(card.dataset.level);
                if (level <= this.unlockedLevels) {
                    AudioManager.init();
                    this.startLevel(level);
                }
            });
        });

        // Controls
        document.getElementById('btn-back-controls').addEventListener('click', () => {
            this._showScreen('main-menu');
        });

        // Pause
        document.getElementById('btn-resume').addEventListener('click', () => {
            this.resume();
        });
        document.getElementById('btn-restart').addEventListener('click', () => {
            this.startLevel(this.currentLevel);
        });
        document.getElementById('btn-quit').addEventListener('click', () => {
            this.quitToMenu();
        });

        // Game Over
        document.getElementById('btn-retry').addEventListener('click', () => {
            this.startLevel(this.currentLevel);
        });
        document.getElementById('btn-gameover-quit').addEventListener('click', () => {
            this.quitToMenu();
        });

        // Victory
        document.getElementById('btn-next-level').addEventListener('click', () => {
            if (this.currentLevel < 3) {
                this.startLevel(this.currentLevel + 1);
            } else {
                this.quitToMenu();
            }
        });
        document.getElementById('btn-victory-menu').addEventListener('click', () => {
            this.quitToMenu();
        });
    },

    _showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const screen = document.getElementById(id);
        if (screen) screen.classList.add('active');
    },

    _updateLevelCards() {
        document.querySelectorAll('.level-card').forEach(card => {
            const level = parseInt(card.dataset.level);
            card.classList.toggle('locked', level > this.unlockedLevels);
        });
    },

    startLevel(levelNum) {
        this.state = 'loading';
        this.currentLevel = levelNum;
        this.loadingProgress = 0;
        this._showScreen('loading-screen');

        // Simulate loading with actual initialization
        const loadSteps = [
            { progress: 10, text: 'Initializing renderer...', fn: () => {
                // Create fresh scene
                this.scene = new THREE.Scene();
                Physics.reset();
            }},
            { progress: 30, text: 'Building level geometry...', fn: () => {
                this.levelData = LevelBuilder.build(this.scene, levelNum);
            }},
            { progress: 50, text: 'Configuring lighting...', fn: () => {
                // Set fog
                this.scene.fog = new THREE.FogExp2(this.levelData.fogColor, this.levelData.fogDensity);
                this.scene.background = new THREE.Color(this.levelData.fogColor);
            }},
            { progress: 65, text: 'Loading weapons...', fn: () => {
                WeaponSystem.reset();
                WeaponSystem.init(this.scene, this.camera);
            }},
            { progress: 75, text: 'Spawning enemies...', fn: () => {
                EnemySystem.init(this.scene);
                EnemySystem.setupLevel(levelNum, this.levelData.spawnPoints);
            }},
            { progress: 85, text: 'Placing pickups...', fn: () => {
                this._placePickups(levelNum);
            }},
            { progress: 95, text: 'Setting up player...', fn: () => {
                Player.reset();
                Player.setPosition(this.levelData.playerStart);
                this.scene.add(Player.yawObject);
            }},
            { progress: 100, text: 'Ready!', fn: () => {
                AudioManager.init();
                AudioManager.startAmbient(levelNum);
            }}
        ];

        let stepIndex = 0;
        const loadInterval = setInterval(() => {
            if (stepIndex < loadSteps.length) {
                const step = loadSteps[stepIndex];
                document.getElementById('loading-bar').style.width = step.progress + '%';
                document.getElementById('loading-text').textContent = step.text;
                step.fn();
                stepIndex++;
            } else {
                clearInterval(loadInterval);
                setTimeout(() => {
                    this.state = 'playing';
                    this.gameTime = 0;
                    this.clock.getDelta(); // Reset delta
                    this._showScreen(null);
                    HUD.show();
                    // Request pointer lock
                    document.body.requestPointerLock();
                }, 300);
            }
        }, 150);
    },

    _placePickups(level) {
        const healthMat = new THREE.MeshStandardMaterial({
            color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1
        });
        const ammoMat = new THREE.MeshStandardMaterial({
            color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1
        });

        // Level-specific pickup positions
        let pickupDefs = [];
        if (level === 1) {
            pickupDefs = [
                { pos: [10, 0.5, -20], type: 'health', amount: 25 },
                { pos: [-10, 0.5, -20], type: 'ammo', amount: 30 },
                { pos: [0, 0.5, 20], type: 'health', amount: 25 },
                { pos: [20, 0.5, 10], type: 'ammo', amount: 30 },
                { pos: [-20, 0.5, 10], type: 'health', amount: 50 },
                { pos: [30, 0.5, -30], type: 'ammo', amount: 30 },
                { pos: [-30, 0.5, -30], type: 'ammo', amount: 30 },
                { pos: [0, 0.5, -10], type: 'health', amount: 25 },
            ];
        } else if (level === 2) {
            pickupDefs = [
                { pos: [0, 0.5, -15], type: 'health', amount: 25 },
                { pos: [0, 0.5, 15], type: 'ammo', amount: 30 },
                { pos: [25, 0.5, 0], type: 'health', amount: 30 },
                { pos: [-25, 0.5, 0], type: 'ammo', amount: 30 },
                { pos: [15, 0.5, -25], type: 'health', amount: 25 },
                { pos: [-15, 0.5, 25], type: 'ammo', amount: 30 },
                { pos: [35, 0.5, 35], type: 'health', amount: 50 },
                { pos: [-35, 0.5, -35], type: 'ammo', amount: 50 },
                { pos: [10, 0.5, 30], type: 'health', amount: 25 },
                { pos: [-10, 0.5, -30], type: 'ammo', amount: 30 },
            ];
        } else {
            pickupDefs = [
                { pos: [10, 0.5, 0], type: 'health', amount: 30 },
                { pos: [-10, 0.5, 0], type: 'ammo', amount: 30 },
                { pos: [0, 0.5, 10], type: 'health', amount: 30 },
                { pos: [0, 0.5, -10], type: 'ammo', amount: 30 },
                { pos: [20, 0.5, 20], type: 'health', amount: 40 },
                { pos: [-20, 0.5, -20], type: 'ammo', amount: 40 },
                { pos: [20, 0.5, -20], type: 'health', amount: 40 },
                { pos: [-20, 0.5, 20], type: 'ammo', amount: 40 },
                { pos: [30, 0.5, 0], type: 'health', amount: 50 },
                { pos: [-30, 0.5, 0], type: 'ammo', amount: 50 },
                { pos: [0, 0.5, 30], type: 'health', amount: 25 },
                { pos: [0, 0.5, -30], type: 'ammo', amount: 25 },
            ];
        }

        for (const def of pickupDefs) {
            const isHealth = def.type === 'health';
            const mat = isHealth ? healthMat : ammoMat;
            let mesh;
            
            if (isHealth) {
                // Health pickup — cross shape
                mesh = new THREE.Group();
                const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.15), mat);
                const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.15), mat);
                mesh.add(h1, h2);
            } else {
                // Ammo pickup — box shape
                mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.4), mat);
            }

            const pos = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
            mesh.position.copy(pos);
            this.scene.add(mesh);
            Physics.addPickup(pos, def.type, def.amount, mesh);
        }
    },

    pause() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        this._showScreen('pause-screen');
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    },

    resume() {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        this._showScreen(null);
        document.body.requestPointerLock();
    },

    gameOver() {
        this.state = 'gameover';
        AudioManager.stopAmbient();
        HUD.hide();
        document.getElementById('gameover-score').textContent = `Score: ${Player.score}`;
        this._showScreen('gameover-screen');
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    },

    victory() {
        this.state = 'victory';
        AudioManager.stopAmbient();
        AudioManager.play('levelComplete');
        HUD.hide();

        // Unlock next level
        if (this.currentLevel < 3) {
            this.unlockedLevels = Math.max(this.unlockedLevels, this.currentLevel + 1);
        }

        // Stats
        document.getElementById('victory-score').textContent = Player.score;
        document.getElementById('victory-kills').textContent = EnemySystem.totalKills;
        document.getElementById('victory-accuracy').textContent = WeaponSystem.getAccuracy() + '%';
        document.getElementById('victory-time').textContent = UTILS.formatTime(this.gameTime);

        // Update next level button
        const nextBtn = document.getElementById('btn-next-level');
        if (this.currentLevel >= 3) {
            nextBtn.textContent = 'MAIN MENU';
        } else {
            nextBtn.textContent = 'NEXT MISSION';
        }

        this._showScreen('victory-screen');
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    },

    quitToMenu() {
        this.state = 'menu';
        AudioManager.stopAmbient();
        HUD.hide();
        if (this.scene) {
            // Clean up
            this.scene.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose();
            });
        }
        this._showScreen('main-menu');
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    },

    _animate() {
        requestAnimationFrame(() => this._animate());

        const dt = Math.min(this.clock.getDelta(), 0.05); // Cap delta time
        const time = this.clock.getElapsedTime();

        if (this.state === 'playing') {
            this.gameTime += dt;

            // Update player
            Player.update(dt);

            // Update enemies and get damage events
            const damageEvents = EnemySystem.update(dt, Player.getPosition());
            for (const dmg of damageEvents) {
                Player.takeDamage(dmg.damage);
            }

            // Update physics/pickups
            Physics.updatePickups(dt);

            // Update level animations
            LevelBuilder.updateAnimations(dt, time);

            // Update HUD
            HUD.update(dt);

            // Check victory condition
            if (EnemySystem.isWaveComplete()) {
                this.victory();
            }

            // Render
            this.renderer.render(this.scene, this.camera);
        }
        else if (this.state === 'paused') {
            // Still render the scene in background (frozen)
            if (this.scene) {
                this.renderer.render(this.scene, this.camera);
            }
        }
    }
};

// ============================================================
// BOOT
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
    Game.init();
});
