// ============================================================
// LEVELS.JS — Gears of War themed level environments
// ============================================================

const LevelBuilder = {
    currentLevel: 0,
    levelGroup: null,
    mapBounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    colliderMeshes: [],
    _coreRef: null,
    _floatingParticles: [],
    _imulsionPools: [],
    _fires: [],
    _chains: [],

    build(scene, levelNum) {
        this.currentLevel = levelNum;
        this.colliderMeshes = [];
        this._imulsionPools = [];
        this._fires = [];
        this._chains = [];
        this._floatingParticles = [];

        if (this.levelGroup) {
            scene.remove(this.levelGroup);
        }
        this.levelGroup = new THREE.Group();

        let levelData;
        switch (levelNum) {
            case 1: levelData = this._buildLevel1(); break;
            case 2: levelData = this._buildLevel2(); break;
            case 3: levelData = this._buildLevel3(); break;
            default: levelData = this._buildLevel1();
        }

        scene.add(this.levelGroup);

        for (const mesh of this.colliderMeshes) {
            Physics.addBoxCollider(mesh, 'wall');
        }

        return levelData;
    },

    // ============================
    // LEVEL 1: RUINED SERA CITY STREETS
    // Post-Emergence Day warzone — shattered COG city
    // ============================
    _buildLevel1() {
        const g = this.levelGroup;
        this.mapBounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };

        // === GROUND — Cracked asphalt ===
        const groundMat = MATERIALS.get('asphalt');
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        g.add(ground);

        // === MAIN ROAD ===
        const roadMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.95, metalness: 0 });
        const road1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 100), roadMat);
        road1.rotation.x = -Math.PI / 2;
        road1.position.y = 0.01;
        g.add(road1);
        // Cross road
        const road2 = new THREE.Mesh(new THREE.PlaneGeometry(100, 10), roadMat);
        road2.rotation.x = -Math.PI / 2;
        road2.position.y = 0.01;
        g.add(road2);

        // Road lane markings (faded yellow)
        const markMat = new THREE.MeshStandardMaterial({ color: 0x888830, roughness: 0.9 });
        for (let z = -48; z <= 48; z += 5) {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 2.5), markMat);
            m.rotation.x = -Math.PI/2; m.position.set(0, 0.015, z);
            g.add(m);
        }
        for (let x = -48; x <= 48; x += 5) {
            if (Math.abs(x) < 6) continue;
            const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.2), markMat);
            m.rotation.x = -Math.PI/2; m.position.set(x, 0.015, 0);
            g.add(m);
        }

        // === RUINED BUILDINGS — GoW brutalist architecture ===
        const brickMat = MATERIALS.get('brick');
        const concreteMat = MATERIALS.get('concrete_wall');
        const rustedMat = MATERIALS.get('rusted_metal');
        const cogMetal = MATERIALS.get('cog_metal');

        const buildings = [
            // NE quadrant — COG government sector
            { x: 22, z: -22, w: 14, d: 12, h: 14, mat: concreteMat, destroyed: true },
            { x: 38, z: -22, w: 10, d: 10, h: 9, mat: brickMat, destroyed: true },
            { x: 22, z: -40, w: 12, d: 8, h: 18, mat: concreteMat, destroyed: false },
            { x: 40, z: -40, w: 8, d: 8, h: 7, mat: brickMat, destroyed: true },
            // NW quadrant — residential
            { x: -22, z: -22, w: 12, d: 12, h: 12, mat: brickMat, destroyed: true },
            { x: -38, z: -22, w: 10, d: 8, h: 16, mat: concreteMat, destroyed: true },
            { x: -22, z: -40, w: 14, d: 10, h: 10, mat: brickMat, destroyed: false },
            { x: -40, z: -40, w: 10, d: 10, h: 8, mat: concreteMat, destroyed: true },
            // SE quadrant
            { x: 22, z: 22, w: 12, d: 12, h: 13, mat: brickMat, destroyed: true },
            { x: 40, z: 22, w: 10, d: 14, h: 10, mat: concreteMat, destroyed: false },
            { x: 28, z: 42, w: 14, d: 8, h: 15, mat: brickMat, destroyed: false },
            // SW quadrant
            { x: -24, z: 24, w: 14, d: 14, h: 12, mat: concreteMat, destroyed: true },
            { x: -40, z: 24, w: 10, d: 10, h: 18, mat: brickMat, destroyed: false },
            { x: -24, z: 42, w: 12, d: 8, h: 8, mat: concreteMat, destroyed: true },
        ];
        for (const b of buildings) {
            this._createGoWBuilding(g, b.x, b.z, b.w, b.d, b.h, b.mat, b.destroyed);
        }

        // === JERSEY BARRIERS (GoW iconic cover) ===
        const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.85, metalness: 0.1 });
        const jerseyPositions = [
            [0, 0, -12, 0], [0, 0, 12, 0],
            [-6, 0, 0, Math.PI/2], [6, 0, 0, Math.PI/2],
            [-15, 0, -10, 0.3], [15, 0, -10, -0.3],
            [-15, 0, 15, 0], [15, 0, 15, 0],
            [0, 0, -25, 0], [0, 0, 25, 0],
        ];
        for (const [x, y, z, rot] of jerseyPositions) {
            const barrier = this._createJerseyBarrier(jerseyMat);
            barrier.position.set(x, y, z);
            barrier.rotation.y = rot;
            g.add(barrier);
            const col = UTILS.createBox(3, 1, 0.8, jerseyMat, x, 0.5, z);
            col.visible = false;
            g.add(col);
            this.colliderMeshes.push(col);
        }

        // === SANDBAG WALLS ===
        const sandbagMat = new THREE.MeshStandardMaterial({ color: 0x6a6040, roughness: 0.95, metalness: 0 });
        const sandbagPositions = [
            [10, 0, -6, 0], [-10, 0, -6, 0], [8, 0, 8, Math.PI/2], [-8, 0, 8, Math.PI/2],
        ];
        for (const [x, y, z, rot] of sandbagPositions) {
            const wall = this._createSandbagWall(sandbagMat);
            wall.position.set(x, y, z);
            wall.rotation.y = rot;
            g.add(wall);
            const col = UTILS.createBox(3, 1.2, 0.5, sandbagMat, x, 0.6, z);
            col.visible = false;
            g.add(col);
            this.colliderMeshes.push(col);
        }

        // === BURNED-OUT COG VEHICLES (APCs, Junkers) ===
        const vehicleMat = new THREE.MeshStandardMaterial({ color: 0x3a4a3a, metalness: 0.6, roughness: 0.6 });
        const vehiclePositions = [
            [7, 0, -16, 0.3], [-6, 0, 18, -0.15], [18, 0, 6, 1.3], [-20, 0, -8, 0.6],
            [30, 0, 12, -0.8], [-32, 0, -18, 0.4],
        ];
        for (const [x, y, z, rot] of vehiclePositions) {
            const v = this._createBurnedVehicle(vehicleMat);
            v.position.set(x, y, z);
            v.rotation.y = rot;
            g.add(v);
            const col = UTILS.createBox(4.5, 1.8, 2.2, vehicleMat, x, 0.9, z);
            col.visible = false;
            g.add(col);
            this.colliderMeshes.push(col);
        }

        // === RUBBLE & DEBRIS ===
        const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.9 });
        for (let i = 0; i < 50; i++) {
            const s = UTILS.rand(0.3, 1.8);
            const rubble = new THREE.Mesh(new THREE.BoxGeometry(s, s*0.35, s), rubbleMat);
            rubble.position.set(UTILS.rand(-48, 48), s*0.17, UTILS.rand(-48, 48));
            rubble.rotation.y = Math.random() * Math.PI;
            rubble.rotation.z = (Math.random()-0.5)*0.3;
            rubble.castShadow = true;
            g.add(rubble);
            if (s > 1) this.colliderMeshes.push(rubble);
        }
        // Rebar sticking out of rubble
        const rebarMat = new THREE.MeshStandardMaterial({ color: 0x884422, metalness: 0.7, roughness: 0.5 });
        for (let i = 0; i < 12; i++) {
            const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, UTILS.rand(1,3), 4), rebarMat);
            rebar.position.set(UTILS.rand(-45,45), UTILS.rand(0.5,2), UTILS.rand(-45,45));
            rebar.rotation.z = UTILS.rand(-0.5, 0.5);
            rebar.rotation.x = UTILS.rand(-0.3, 0.3);
            g.add(rebar);
        }

        // === IMULSION PUDDLES (glowing amber spills) ===
        const imulsionMat = MATERIALS.get('imulsion');
        const imulsionPositions = [[-12, 0.02, -18], [14, 0.02, 22], [-25, 0.02, 5], [8, 0.02, -32]];
        for (const [x, y, z] of imulsionPositions) {
            const puddle = new THREE.Mesh(new THREE.CircleGeometry(UTILS.rand(1.5, 3), 12), imulsionMat);
            puddle.rotation.x = -Math.PI/2;
            puddle.position.set(x, y, z);
            g.add(puddle);
            const light = new THREE.PointLight(0xffaa00, 0.4, 6);
            light.position.set(x, 0.3, z);
            g.add(light);
            this._imulsionPools.push({ mesh: puddle, light, baseIntensity: 0.4 });
        }

        // === COG BANNERS & SIGNAGE (tattered) ===
        const cogBannerMat = new THREE.MeshStandardMaterial({ color: 0x1a3a6a, roughness: 0.8, side: THREE.DoubleSide });
        const cogIconMat = new THREE.MeshStandardMaterial({ color: 0xcccc88, roughness: 0.6 });
        const bannerPositions = [[-22, 4, -22.01], [22, 5, -22.01], [-40, 3.5, -12]];
        for (const [bx, by, bz] of bannerPositions) {
            const banner = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), cogBannerMat);
            banner.position.set(bx, by, bz);
            banner.rotation.z = (Math.random()-0.5)*0.15; // slightly torn/tilted
            g.add(banner);
            // COG skull/gear symbol (simplified octagon)
            const icon = new THREE.Mesh(new THREE.CircleGeometry(0.4, 8), cogIconMat);
            icon.position.set(bx, by + 0.3, bz - 0.01);
            g.add(icon);
        }

        // === E-HOLE EMERGENCE CRATER ===
        const craterPositions = [[-18, 0, 30], [25, 0, -8]];
        for (const [cx, cy, cz] of craterPositions) {
            const craterFloor = new THREE.Mesh(
                new THREE.CircleGeometry(3, 16),
                new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 })
            );
            craterFloor.rotation.x = -Math.PI/2;
            craterFloor.position.set(cx, 0.01, cz);
            g.add(craterFloor);
            // Raised debris ring
            for (let ri = 0; ri < 12; ri++) {
                const a = (ri/12)*Math.PI*2;
                const dr = new THREE.Mesh(
                    new THREE.BoxGeometry(UTILS.rand(0.5,1.2), UTILS.rand(0.3,0.8), UTILS.rand(0.4,1)),
                    rubbleMat
                );
                dr.position.set(cx + Math.cos(a)*2.8, UTILS.rand(0.1,0.4), cz + Math.sin(a)*2.8);
                dr.rotation.y = a + Math.random();
                g.add(dr);
            }
            // Imulsion glow from hole
            const holeGlow = new THREE.PointLight(0xffaa00, 0.6, 8);
            holeGlow.position.set(cx, -0.5, cz);
            g.add(holeGlow);
        }

        // === STREET DEBRIS — overturned dumpsters, fallen poles ===
        // Toppled street lights
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.7, roughness: 0.4 });
        for (let i = -40; i <= 40; i += 25) {
            if (Math.abs(i) < 8) continue;
            for (const xOff of [-6.5, 6.5]) {
                const standing = Math.random() > 0.4;
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), poleMat);
                if (standing) {
                    pole.position.set(xOff, 3, i);
                } else {
                    pole.position.set(xOff, 0.1, i);
                    pole.rotation.x = Math.PI/2 + (Math.random()-0.5)*0.3;
                }
                g.add(pole);
            }
        }

        // === FIRES (scattered through city) ===
        const firePositions = [[28, 0, 28], [-32, 0, -28], [12, 0, -35], [-5, 0, 35], [35, 0, -5]];
        for (const [fx, fy, fz] of firePositions) {
            const fireLight = new THREE.PointLight(0xff4400, 1.2, 14);
            fireLight.position.set(fx, 2, fz);
            g.add(fireLight);
            const glow = new THREE.Mesh(
                new THREE.SphereGeometry(0.35, 6, 6),
                new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.5 })
            );
            glow.position.set(fx, 0.8, fz);
            g.add(glow);
            this._fires.push({ light: fireLight, glow, baseIntensity: 1.2 });
        }

        // === SIDEWALKS & CURBS ===
        const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.85 });
        const curbMat = new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.8 });
        for (const xSide of [-1, 1]) {
            const sw = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 100), sidewalkMat);
            sw.position.set(xSide * 7, 0.06, 0);
            g.add(sw);
            const curb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 100), curbMat);
            curb.position.set(xSide * 5.5, 0.075, 0);
            g.add(curb);
        }
        for (const zSide of [-1, 1]) {
            const sw = new THREE.Mesh(new THREE.BoxGeometry(100, 0.12, 3), sidewalkMat);
            sw.position.set(0, 0.06, zSide * 7);
            g.add(sw);
            const curb = new THREE.Mesh(new THREE.BoxGeometry(100, 0.15, 0.2), curbMat);
            curb.position.set(0, 0.075, zSide * 5.5);
            g.add(curb);
        }

        // === BOUNDARY WALLS (ruined building facades) ===
        this._addWall(g, 100, 10, 2, 0, 5, -50, concreteMat);
        this._addWall(g, 100, 10, 2, 0, 5, 50, concreteMat);
        this._addWall(g, 2, 10, 100, 50, 5, 0, concreteMat);
        this._addWall(g, 2, 10, 100, -50, 5, 0, concreteMat);

        // === BARBED WIRE (thin lines above jersey barriers) ===
        const wireMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.8, roughness: 0.4 });
        for (const [x, y, z, rot] of jerseyPositions.slice(0, 4)) {
            for (let row = 0; row < 2; row++) {
                const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 3, 4), wireMat);
                wire.rotation.z = Math.PI/2;
                wire.rotation.y = rot;
                wire.position.set(x, 1.1 + row*0.2, z);
                g.add(wire);
            }
        }

        // === LIGHTING — Overcast GoW palette ===
        const ambient = new THREE.AmbientLight(0x384048, 0.35);
        g.add(ambient);

        // Dramatic directional — like a grey overcast sky with slight warm break
        const sun = new THREE.DirectionalLight(0xaa8866, 0.5);
        sun.position.set(-25, 35, -20);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 120;
        sun.shadow.camera.left = -55;
        sun.shadow.camera.right = 55;
        sun.shadow.camera.top = 55;
        sun.shadow.camera.bottom = -55;
        g.add(sun);

        // Cool fill from opposite side
        const fill = new THREE.DirectionalLight(0x3a4a5a, 0.2);
        fill.position.set(20, 25, 30);
        g.add(fill);

        // Hemisphere light for subtle sky/ground bounce
        const hemi = new THREE.HemisphereLight(0x506070, 0x2a2520, 0.25);
        g.add(hemi);

        // === SPAWN POINTS ===
        const spawnPoints = [
            new THREE.Vector3(-35, 0, -35),
            new THREE.Vector3(35, 0, -35),
            new THREE.Vector3(-35, 0, 35),
            new THREE.Vector3(35, 0, 35),
            new THREE.Vector3(0, 0, -40),
            new THREE.Vector3(-25, 0, 0),
            new THREE.Vector3(25, 0, 0),
            new THREE.Vector3(0, 0, 40),
        ];

        return {
            playerStart: new THREE.Vector3(0, 0.5, 0),
            spawnPoints,
            bounds: this.mapBounds,
            fogColor: 0x2a2a30,
            fogDensity: 0.014
        };
    },

    // ============================
    // LEVEL 2: THE HOLLOW — Underground Locust Tunnels
    // Deep beneath Sera, Imulsion-veined caverns
    // ============================
    _buildLevel2() {
        const g = this.levelGroup;
        this.mapBounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };

        // === CAVERN FLOOR ===
        const floorMat = MATERIALS.get('cavern_rock');
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100, 24, 24), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        // Undulate terrain
        const posAttr = floor.geometry.getAttribute('position');
        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const z = posAttr.getZ(i);
            posAttr.setY(i, Math.sin(x*0.12)*Math.cos(z*0.12)*0.4 + (Math.random()-0.5)*0.15);
        }
        posAttr.needsUpdate = true;
        floor.geometry.computeVertexNormals();
        g.add(floor);

        // === CAVERN CEILING (dome) ===
        const ceilingMat = MATERIALS.get('cavern_wall');
        const ceiling = new THREE.Mesh(
            new THREE.SphereGeometry(55, 20, 12, 0, Math.PI*2, 0, Math.PI/2),
            new THREE.MeshStandardMaterial({ 
                map: MATERIALS.get('cavern_wall').map ? MATERIALS.get('cavern_wall').map.clone() : null,
                color: 0x1a1815, roughness: 0.95, metalness: 0.05, side: THREE.BackSide 
            })
        );
        ceiling.position.y = 0;
        g.add(ceiling);

        // === STALACTITES (hanging from ceiling) ===
        const stalMat = new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.85, metalness: 0.1 });
        for (let i = 0; i < 40; i++) {
            const angle = Math.random()*Math.PI*2;
            const dist = UTILS.rand(8, 48);
            const sx = Math.cos(angle)*dist;
            const sz = Math.sin(angle)*dist;
            const len = UTILS.rand(1.5, 5);
            const stalactite = new THREE.Mesh(
                new THREE.ConeGeometry(UTILS.rand(0.15, 0.5), len, 6), stalMat
            );
            stalactite.rotation.x = Math.PI; // point down
            stalactite.position.set(sx, UTILS.rand(8, 14), sz);
            g.add(stalactite);
        }

        // === STALAGMITES (rising from floor) ===
        for (let i = 0; i < 30; i++) {
            const angle = Math.random()*Math.PI*2;
            const dist = UTILS.rand(10, 45);
            const sx = Math.cos(angle)*dist;
            const sz = Math.sin(angle)*dist;
            const len = UTILS.rand(1, 4);
            const radius = UTILS.rand(0.2, 0.6);
            const stalagmite = new THREE.Mesh(
                new THREE.ConeGeometry(radius, len, 6), stalMat
            );
            stalagmite.position.set(sx, len/2, sz);
            stalagmite.castShadow = true;
            g.add(stalagmite);
            if (radius > 0.35) {
                const col = UTILS.createBox(radius*2, len, radius*2, stalMat, sx, len/2, sz);
                col.visible = false;
                g.add(col);
                this.colliderMeshes.push(col);
            }
        }

        // === IMULSION RIVERS (glowing amber channels) ===
        const imulsionMat = MATERIALS.get('imulsion');
        // Main river flowing through cavern
        const riverPath = [
            { x: -45, z: -20, w: 5 }, { x: -30, z: -15, w: 4 }, { x: -15, z: -8, w: 6 },
            { x: 0, z: 0, w: 7 }, { x: 15, z: 8, w: 5 }, { x: 30, z: 15, w: 4 },
            { x: 45, z: 22, w: 5 }
        ];
        for (let i = 0; i < riverPath.length - 1; i++) {
            const p1 = riverPath[i];
            const p2 = riverPath[i+1];
            const dx = p2.x - p1.x;
            const dz = p2.z - p1.z;
            const len = Math.sqrt(dx*dx + dz*dz);
            const angle = Math.atan2(dx, dz);
            const seg = new THREE.Mesh(
                new THREE.PlaneGeometry((p1.w+p2.w)/2, len),
                imulsionMat
            );
            seg.rotation.x = -Math.PI/2;
            seg.rotation.z = -angle;
            seg.position.set((p1.x+p2.x)/2, 0.05, (p1.z+p2.z)/2);
            g.add(seg);
        }
        // Imulsion river glow lights
        for (let i = 0; i < riverPath.length; i++) {
            const p = riverPath[i];
            const light = new THREE.PointLight(0xffaa00, 0.6, 10);
            light.position.set(p.x, 0.5, p.z);
            g.add(light);
            this._imulsionPools.push({ light, baseIntensity: 0.6 });
        }

        // Imulsion side pools
        const poolPositions = [[-30, 0.03, 15], [25, 0.03, -25], [-10, 0.03, 35], [35, 0.03, -10]];
        for (const [px, py, pz] of poolPositions) {
            const pool = new THREE.Mesh(
                new THREE.CircleGeometry(UTILS.rand(2, 4), 10), imulsionMat
            );
            pool.rotation.x = -Math.PI/2;
            pool.position.set(px, py, pz);
            g.add(pool);
            const pLight = new THREE.PointLight(0xffaa00, 0.5, 7);
            pLight.position.set(px, 0.5, pz);
            g.add(pLight);
            this._imulsionPools.push({ light: pLight, baseIntensity: 0.5 });
        }

        // === LOCUST STONE ARCHITECTURE ===
        const gothicMat = MATERIALS.get('gothic_stone');
        const gothicWallMat = MATERIALS.get('gothic_stone_wall');

        // Locust archways (stone doorways)
        const archPositions = [
            [0, 0, -20, 0], [0, 0, 20, 0], [-20, 0, 0, Math.PI/2], [20, 0, 0, Math.PI/2]
        ];
        for (const [ax, ay, az, aRot] of archPositions) {
            const arch = new THREE.Group();
            // Left pillar
            const lp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 1.2), gothicMat);
            lp.position.set(-2.5, 3, 0);
            lp.castShadow = true;
            arch.add(lp);
            // Right pillar
            const rp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 1.2), gothicMat);
            rp.position.set(2.5, 3, 0);
            rp.castShadow = true;
            arch.add(rp);
            // Arch top
            const top = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1, 1.2), gothicMat);
            top.position.set(0, 6.5, 0);
            arch.add(top);
            // Locust skull decorations
            const skullMat = MATERIALS.get('locust_bone');
            for (const side of [-1, 1]) {
                const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 6), skullMat);
                skull.scale.set(1, 1.2, 0.8);
                skull.position.set(side * 2.5, 6.5, -0.7);
                arch.add(skull);
            }
            arch.position.set(ax, ay, az);
            arch.rotation.y = aRot;
            g.add(arch);
            // Colliders for pillars
            const lCol = UTILS.createBox(1.4, 6, 1.4, gothicMat, ax + (aRot === 0 ? -2.5 : 0), 3, az + (aRot !== 0 ? -2.5 : 0));
            lCol.visible = false; g.add(lCol); this.colliderMeshes.push(lCol);
            const rCol = UTILS.createBox(1.4, 6, 1.4, gothicMat, ax + (aRot === 0 ? 2.5 : 0), 3, az + (aRot !== 0 ? 2.5 : 0));
            rCol.visible = false; g.add(rCol); this.colliderMeshes.push(rCol);
        }

        // Massive Locust pillars
        const bigPillarPositions = [
            [-15, 0, -15], [15, 0, -15], [-15, 0, 15], [15, 0, 15],
            [-30, 0, 0], [30, 0, 0], [0, 0, -35], [0, 0, 35],
            [-35, 0, -30], [35, 0, 30], [-35, 0, 30], [35, 0, -30],
        ];
        for (const [px, py, pz] of bigPillarPositions) {
            const pillar = new THREE.Group();
            // Base
            const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.2), gothicMat);
            base.position.y = 0.3;
            pillar.add(base);
            // Column shaft
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 8, 8), gothicMat);
            shaft.position.y = 4.6;
            shaft.castShadow = true;
            pillar.add(shaft);
            // Capital
            const capital = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), gothicMat);
            capital.position.y = 8.8;
            pillar.add(capital);
            // Locust carved runes (glowing lines)
            const runeMat = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xcc8800, emissiveIntensity: 1.5 });
            for (let ri = 0; ri < 3; ri++) {
                const rune = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.82), runeMat);
                rune.position.set(0, 3 + ri * 1.5, -0.75);
                pillar.add(rune);
            }
            pillar.position.set(px, py, pz);
            g.add(pillar);
            const col = UTILS.createBox(1.8, 9, 1.8, gothicMat, px, 4.5, pz);
            col.visible = false; g.add(col); this.colliderMeshes.push(col);
        }

        // === BONE TOTEMS (Locust tribal markers) ===
        const boneMat = MATERIALS.get('locust_bone');
        const bonePositions = [
            [-8, 0, -30], [8, 0, -30], [-25, 0, 20], [25, 0, -20],
            [-40, 0, -15], [40, 0, 15], [0, 0, 40], [0, 0, -42],
        ];
        for (const [bx, by, bz] of bonePositions) {
            const totem = this._createBoneTotem(boneMat);
            totem.position.set(bx, by, bz);
            g.add(totem);
        }

        // === ROCK COVER FORMATIONS ===
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.9, metalness: 0.1 });
        const rockPositions = [
            [10, 0, 10], [-10, 0, -10], [10, 0, -10], [-10, 0, 10],
            [25, 0, 12], [-25, 0, -12], [12, 0, 25], [-12, 0, -25],
            [35, 0, -20], [-35, 0, 20],
        ];
        for (const [rx, ry, rz] of rockPositions) {
            const rock = new THREE.Group();
            const mainRock = new THREE.Mesh(
                new THREE.DodecahedronGeometry(UTILS.rand(1, 1.8), 0), rockMat
            );
            mainRock.scale.set(1, UTILS.rand(0.5, 0.8), 1);
            mainRock.position.y = 0.8;
            mainRock.castShadow = true;
            rock.add(mainRock);
            // Secondary rocks
            for (let si = 0; si < 2; si++) {
                const secRock = new THREE.Mesh(
                    new THREE.DodecahedronGeometry(UTILS.rand(0.4, 0.8), 0), rockMat
                );
                secRock.position.set((Math.random()-0.5)*2, UTILS.rand(0.3, 0.6), (Math.random()-0.5)*2);
                rock.add(secRock);
            }
            rock.position.set(rx, ry, rz);
            g.add(rock);
            const col = UTILS.createBox(2.5, 2, 2.5, rockMat, rx, 1, rz);
            col.visible = false; g.add(col); this.colliderMeshes.push(col);
        }

        // === CAVERN BOUNDARY (rock walls) ===
        const cavernWallMat = MATERIALS.get('cavern_wall');
        const wallSegments = 28;
        const wallRadius = 48;
        for (let i = 0; i < wallSegments; i++) {
            const angle = (i / wallSegments) * Math.PI * 2;
            const x = Math.cos(angle) * wallRadius;
            const z = Math.sin(angle) * wallRadius;
            const segW = 2 * Math.PI * wallRadius / wallSegments + 1.5;
            const h = UTILS.rand(10, 16);
            const seg = UTILS.createBox(segW, h, 3, cavernWallMat, x, h/2, z);
            seg.rotation.y = -angle + Math.PI/2;
            g.add(seg);
            this.colliderMeshes.push(seg);
        }

        // === LIGHTING — Dark amber cavern ===
        const ambient = new THREE.AmbientLight(0x1a1510, 0.2);
        g.add(ambient);

        // Scattered amber point lights (imulsion glow)
        const glowPositions = [
            [0, 4, 0], [-20, 3, -20], [20, 3, 20], [-20, 3, 20], [20, 3, -20],
            [-40, 3, 0], [40, 3, 0], [0, 3, -40], [0, 3, 40],
        ];
        for (const [x, y, z] of glowPositions) {
            const gl = new THREE.PointLight(0xcc9944, 0.4, 15);
            gl.position.set(x, y, z);
            g.add(gl);
        }

        // Central area brighter
        const centerLight = new THREE.PointLight(0xffaa44, 0.8, 20);
        centerLight.position.set(0, 5, 0);
        centerLight.castShadow = true;
        g.add(centerLight);

        // === SPAWN POINTS ===
        const spawnPoints = [
            new THREE.Vector3(-25, 0, -25),
            new THREE.Vector3(25, 0, -25),
            new THREE.Vector3(-25, 0, 25),
            new THREE.Vector3(25, 0, 25),
            new THREE.Vector3(40, 0, 0),
            new THREE.Vector3(-40, 0, 0),
            new THREE.Vector3(0, 0, -40),
            new THREE.Vector3(0, 0, 40),
        ];

        return {
            playerStart: new THREE.Vector3(0, 0.5, 35),
            spawnPoints,
            bounds: this.mapBounds,
            fogColor: 0x0a0805,
            fogDensity: 0.02
        };
    },

    // ============================
    // LEVEL 3: LOCUST QUEEN'S STRONGHOLD (Nexus Throne Room)
    // The palace of the Locust Horde deep underground
    // ============================
    _buildLevel3() {
        const g = this.levelGroup;
        this.mapBounds = { minX: -45, maxX: 45, minZ: -45, maxZ: 45 };

        // === FLOOR — Polished dark stone with Imulsion veins ===
        const floorMat = MATERIALS.get('gothic_stone');
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floorMat);
        floor.rotation.x = -Math.PI/2;
        floor.receiveShadow = true;
        g.add(floor);

        // Floor Imulsion channel veins (cross pattern)
        const imulsionMat = MATERIALS.get('imulsion');
        // Main cross channels
        const chN = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 90), imulsionMat);
        chN.rotation.x = -Math.PI/2; chN.position.y = 0.02; g.add(chN);
        const chE = new THREE.Mesh(new THREE.PlaneGeometry(90, 0.8), imulsionMat);
        chE.rotation.x = -Math.PI/2; chE.position.y = 0.02; g.add(chE);
        // Diagonal channels
        for (const rot of [Math.PI/4, -Math.PI/4]) {
            const diag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 120), imulsionMat);
            diag.rotation.x = -Math.PI/2;
            diag.rotation.z = rot;
            diag.position.y = 0.02;
            g.add(diag);
        }
        // Ring channels
        for (const ringR of [12, 24, 36]) {
            const segs = Math.floor(ringR * 2);
            for (let i = 0; i < segs; i++) {
                const a = (i/segs)*Math.PI*2;
                const segL = (2*Math.PI*ringR)/segs + 0.2;
                const seg = new THREE.Mesh(new THREE.PlaneGeometry(segL, 0.4), imulsionMat);
                seg.rotation.x = -Math.PI/2;
                seg.rotation.z = -a + Math.PI/2;
                seg.position.set(Math.cos(a)*ringR, 0.02, Math.sin(a)*ringR);
                g.add(seg);
            }
        }
        // Imulsion channel glow
        for (let i = 0; i < 12; i++) {
            const a = (i/12)*Math.PI*2;
            for (const r of [12, 24, 36]) {
                const gl = new THREE.PointLight(0xffaa00, 0.25, 6);
                gl.position.set(Math.cos(a)*r, 0.3, Math.sin(a)*r);
                g.add(gl);
            }
        }

        // === MASSIVE CIRCULAR ARENA WALLS ===
        const gothicMat = MATERIALS.get('gothic_stone');
        const wallSegments = 30;
        const arenaRadius = 43;
        for (let i = 0; i < wallSegments; i++) {
            const angle = (i / wallSegments) * Math.PI * 2;
            const x = Math.cos(angle) * arenaRadius;
            const z = Math.sin(angle) * arenaRadius;
            const segW = 2 * Math.PI * arenaRadius / wallSegments + 1.5;
            const seg = UTILS.createBox(segW, 14, 3, gothicMat, x, 7, z);
            seg.rotation.y = -angle + Math.PI / 2;
            g.add(seg);
            this.colliderMeshes.push(seg);
        }

        // === QUEEN'S THRONE (far end) ===
        const throneMat = new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 0.7, metalness: 0.3 });
        const throneGold = new THREE.MeshStandardMaterial({ color: 0xaa8844, emissive: 0x886622, emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.3 });
        const throne = new THREE.Group();
        // Platform steps
        for (let si = 0; si < 4; si++) {
            const stepW = 10 - si*1.5;
            const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, 0.5, stepW), gothicMat);
            step.position.set(0, si*0.5 + 0.25, 0);
            step.receiveShadow = true;
            throne.add(step);
        }
        // Seat
        const seat = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 2), throneMat);
        seat.position.set(0, 2.3, 0);
        throne.add(seat);
        // Back rest (tall, ornate)
        const back = new THREE.Mesh(new THREE.BoxGeometry(3.5, 5, 0.5), throneMat);
        back.position.set(0, 4.5, 1);
        throne.add(back);
        // Armrests
        for (const side of [-1, 1]) {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2, 2), throneMat);
            arm.position.set(side*1.75, 3, 0);
            throne.add(arm);
        }
        // Gold trim
        const trimPositions = [[0, 7, 0.75], [-1.75, 4, 0.75], [1.75, 4, 0.75]];
        for (const [tx, ty, tz] of trimPositions) {
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), throneGold);
            orb.position.set(tx, ty, tz);
            throne.add(orb);
        }
        // Skull crown on throne back
        const skullCrown = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), MATERIALS.get('locust_bone'));
        skullCrown.scale.set(1, 1.2, 0.8);
        skullCrown.position.set(0, 7.5, 0.75);
        throne.add(skullCrown);

        throne.position.set(0, 0, -35);
        g.add(throne);
        // Throne collider
        const throneCol = UTILS.createBox(10, 2, 10, throneMat, 0, 1, -35);
        throneCol.visible = false; g.add(throneCol); this.colliderMeshes.push(throneCol);

        // Throne spotlights
        const throneLight1 = new THREE.SpotLight(0xffaa44, 2, 20, Math.PI/4, 0.5);
        throneLight1.position.set(0, 12, -35);
        throneLight1.target.position.set(0, 0, -35);
        g.add(throneLight1);
        g.add(throneLight1.target);

        // === CENTRAL IMULSION ENERGY CORE ===
        const coreMat = new THREE.MeshStandardMaterial({
            color: 0xffcc00, emissive: 0xffaa00, emissiveIntensity: 3,
            transparent: true, opacity: 0.8, metalness: 0.5, roughness: 0.2
        });
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.8, 1), coreMat);
        core.position.set(0, 5, 0);
        g.add(core);
        this._coreRef = core;

        // Core containment ring
        const ringMat = MATERIALS.get('rusted_metal');
        const containRing = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 8, 24), ringMat);
        containRing.position.set(0, 5, 0);
        containRing.rotation.x = Math.PI/2;
        g.add(containRing);
        const containRing2 = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 8, 24), ringMat);
        containRing2.position.set(0, 5, 0);
        g.add(containRing2);

        const coreLight = new THREE.PointLight(0xffaa00, 4, 25);
        coreLight.position.set(0, 5, 0);
        coreLight.castShadow = true;
        g.add(coreLight);

        // Core platform
        const corePlatform = new THREE.Mesh(
            new THREE.CylinderGeometry(5, 6, 1.5, 12), gothicMat
        );
        corePlatform.position.set(0, 0.75, 0);
        g.add(corePlatform);
        const cpCol = UTILS.createBox(10, 1.5, 10, gothicMat, 0, 0.75, 0);
        cpCol.visible = false; g.add(cpCol); this.colliderMeshes.push(cpCol);

        // === GRAND PILLARS (8 massive pillars around arena) ===
        for (let i = 0; i < 8; i++) {
            const angle = (i/8)*Math.PI*2;
            const r = 18;
            const px = Math.cos(angle)*r;
            const pz = Math.sin(angle)*r;

            const pillar = new THREE.Group();
            // Base
            const base = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3), gothicMat);
            base.position.y = 0.5;
            pillar.add(base);
            // Column
            const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 12, 10), gothicMat);
            col.position.y = 7;
            col.castShadow = true;
            pillar.add(col);
            // Capital ornament
            const cap = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.8, 3.5), gothicMat);
            cap.position.y = 13.3;
            pillar.add(cap);
            // Locust face carving
            const faceMat = MATERIALS.get('locust_bone');
            const face = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 6), faceMat);
            face.scale.set(1, 1.3, 0.5);
            face.position.set(0, 9, -1.1);
            pillar.add(face);
            // Glowing rune
            const runeMat = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xcc8800, emissiveIntensity: 2 });
            const rune = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2, 0.05), runeMat);
            rune.position.set(0, 5, -1.15);
            pillar.add(rune);

            // Flame brazier on top
            const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.4, 8), ringMat);
            brazier.position.y = 13.8;
            pillar.add(brazier);
            const flame = new THREE.PointLight(0xff6600, 0.8, 10);
            flame.position.set(0, 14.5, 0);
            pillar.add(flame);

            pillar.position.set(px, 0, pz);
            pillar.lookAt(0, 7, 0);
            pillar.rotation.x = 0;
            pillar.rotation.z = 0;
            g.add(pillar);

            const pCol = UTILS.createBox(2.8, 13, 2.8, gothicMat, px, 6.5, pz);
            pCol.visible = false; g.add(pCol); this.colliderMeshes.push(pCol);
        }

        // === OUTER RING PILLARS (12 smaller) ===
        for (let i = 0; i < 12; i++) {
            const angle = (i/12)*Math.PI*2 + Math.PI/12;
            const r = 32;
            const px = Math.cos(angle)*r;
            const pz = Math.sin(angle)*r;
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 10, 8), gothicMat);
            shaft.position.set(px, 5, pz);
            shaft.castShadow = true;
            g.add(shaft);
            const col = UTILS.createBox(1.6, 10, 1.6, gothicMat, px, 5, pz);
            col.visible = false; g.add(col); this.colliderMeshes.push(col);
        }

        // === SKULL WALL (behind throne) ===
        const skullWallMat = MATERIALS.get('locust_bone');
        for (let sx = -8; sx <= 8; sx += 2) {
            for (let sy = 2; sy <= 10; sy += 2) {
                const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 6), skullWallMat);
                skull.scale.set(1, 1.2, 0.7);
                skull.position.set(sx, sy, -42);
                g.add(skull);
                // Eye sockets glow
                if (Math.random() > 0.5) {
                    const eyeGlow = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff8800, emissiveIntensity: 2 });
                    for (const es of [-0.12, 0.12]) {
                        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 4, 4), eyeGlow);
                        eye.position.set(sx + es, sy + 0.05, -41.7);
                        g.add(eye);
                    }
                }
            }
        }

        // === HANGING CHAINS & CAGES ===
        const chainMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.8, roughness: 0.4 });
        const chainPositions = [
            [-10, 0, -10], [10, 0, -10], [-10, 0, 10], [10, 0, 10],
            [-25, 0, -25], [25, 0, -25], [-25, 0, 25], [25, 0, 25],
            [-8, 0, -28], [8, 0, -28],
        ];
        for (const [cx, cy, cz] of chainPositions) {
            const chainGroup = new THREE.Group();
            const chainLen = UTILS.rand(4, 8);
            // Chain links
            for (let li = 0; li < chainLen * 2; li++) {
                const link = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 4, 6), chainMat);
                link.position.y = 13 - li * 0.3;
                link.rotation.x = li % 2 === 0 ? 0 : Math.PI/2;
                chainGroup.add(link);
            }
            // Cage or hook at bottom
            if (Math.random() > 0.5) {
                // Cage
                const cage = new THREE.Group();
                const barMat = chainMat;
                for (let bi = 0; bi < 6; bi++) {
                    const bAngle = (bi/6)*Math.PI*2;
                    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 4), barMat);
                    bar.position.set(Math.cos(bAngle)*0.4, 0, Math.sin(bAngle)*0.4);
                    cage.add(bar);
                }
                const cageTop = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 6), barMat);
                cageTop.rotation.x = -Math.PI/2;
                cageTop.position.y = 0.75;
                cage.add(cageTop);
                const cageBot = new THREE.Mesh(new THREE.CircleGeometry(0.4, 6), barMat);
                cageBot.rotation.x = -Math.PI/2;
                cageBot.position.y = -0.75;
                cage.add(cageBot);
                cage.position.y = 13 - chainLen;
                chainGroup.add(cage);
            } else {
                // Hook
                const hook = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 8, Math.PI), chainMat);
                hook.position.y = 13 - chainLen;
                hook.rotation.z = Math.PI;
                chainGroup.add(hook);
            }
            chainGroup.position.set(cx, cy, cz);
            g.add(chainGroup);
            this._chains.push(chainGroup);
        }

        // === COVER STRUCTURES (stone barriers, fallen columns) ===
        const coverPositions = [
            [8, 0, -8], [-8, 0, -8], [8, 0, 8], [-8, 0, 8],
            [22, 0, 0], [-22, 0, 0], [0, 0, 22], [0, 0, -22],
            [15, 0, 15], [-15, 0, -15], [15, 0, -15], [-15, 0, 15],
            [30, 0, 10], [-30, 0, -10], [10, 0, 30], [-10, 0, -30],
        ];
        for (const [cx, cy, cz] of coverPositions) {
            if (Math.random() > 0.5) {
                // Stone barrier
                const barrier = new THREE.Mesh(
                    new THREE.BoxGeometry(UTILS.rand(2, 3.5), UTILS.rand(1.2, 2), UTILS.rand(1, 1.5)),
                    gothicMat
                );
                barrier.position.set(cx, barrier.geometry.parameters.height/2, cz);
                barrier.rotation.y = Math.random()*Math.PI;
                barrier.castShadow = true;
                g.add(barrier);
                const col = UTILS.createBox(3, 2, 1.5, gothicMat, cx, 1, cz);
                col.visible = false; g.add(col); this.colliderMeshes.push(col);
            } else {
                // Fallen column
                const fallen = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.5, 0.6, UTILS.rand(3, 5), 8), gothicMat
                );
                fallen.position.set(cx, 0.5, cz);
                fallen.rotation.z = Math.PI/2 + (Math.random()-0.5)*0.3;
                fallen.rotation.y = Math.random()*Math.PI;
                fallen.castShadow = true;
                g.add(fallen);
                const col = UTILS.createBox(4, 1.2, 1.2, gothicMat, cx, 0.6, cz);
                col.visible = false; g.add(col); this.colliderMeshes.push(col);
            }
        }

        // === FLOATING IMULSION PARTICLES ===
        const particleMat = new THREE.MeshStandardMaterial({
            color: 0xffcc44, emissive: 0xffaa00, emissiveIntensity: 3,
            transparent: true, opacity: 0.5
        });
        this._floatingParticles = [];
        for (let i = 0; i < 35; i++) {
            const a = Math.random()*Math.PI*2;
            const d = UTILS.rand(5, 40);
            const p = new THREE.Mesh(new THREE.SphereGeometry(0.03 + Math.random()*0.04, 6, 6), particleMat);
            p.position.set(Math.cos(a)*d, UTILS.rand(1, 10), Math.sin(a)*d);
            p.userData.baseY = p.position.y;
            p.userData.speed = 0.3 + Math.random()*1.2;
            p.userData.offset = Math.random()*Math.PI*2;
            g.add(p);
            this._floatingParticles.push(p);
        }

        // === CEILING (dark dome) ===
        const sky = new THREE.Mesh(
            new THREE.SphereGeometry(50, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.BackSide })
        );
        g.add(sky);

        // === LIGHTING — Dark, dramatic, amber/red ===
        const ambient = new THREE.AmbientLight(0x0a0805, 0.25);
        g.add(ambient);

        // Amber atmospheric from below (imulsion glow)
        const glightPositions = [
            [0, 2, 0], [20, 2, 20], [-20, 2, -20], [20, 2, -20], [-20, 2, 20],
            [35, 2, 0], [-35, 2, 0], [0, 2, 35], [0, 2, -35],
        ];
        for (const [x, y, z] of glightPositions) {
            const gl = new THREE.PointLight(0xcc8833, 0.35, 12);
            gl.position.set(x, y, z);
            g.add(gl);
        }

        // Red accent throne lights
        const redLight1 = new THREE.PointLight(0xff2200, 0.5, 15);
        redLight1.position.set(-5, 3, -35);
        g.add(redLight1);
        const redLight2 = new THREE.PointLight(0xff2200, 0.5, 15);
        redLight2.position.set(5, 3, -35);
        g.add(redLight2);

        // === SPAWN POINTS ===
        const spawnPoints = [
            new THREE.Vector3(30, 0, 0),
            new THREE.Vector3(-30, 0, 0),
            new THREE.Vector3(0, 0, 30),
            new THREE.Vector3(0, 0, -25),
            new THREE.Vector3(25, 0, 25),
            new THREE.Vector3(-25, 0, -25),
            new THREE.Vector3(25, 0, -25),
            new THREE.Vector3(-25, 0, 25),
            new THREE.Vector3(35, 0, 15),
            new THREE.Vector3(-35, 0, -15),
        ];

        return {
            playerStart: new THREE.Vector3(0, 2, 35),
            spawnPoints,
            bounds: this.mapBounds,
            fogColor: 0x050505,
            fogDensity: 0.02
        };
    },

    // ========================================
    // HELPER METHODS
    // ========================================

    _addWall(group, w, h, d, x, y, z, material) {
        const wall = UTILS.createBox(w, h, d, material, x, y, z);
        wall.receiveShadow = true;
        group.add(wall);
        this.colliderMeshes.push(wall);
        return wall;
    },

    _createGoWBuilding(group, x, z, w, d, h, material, destroyed) {
        const building = new THREE.Group();

        if (destroyed) {
            // Partially destroyed — GoW war-torn look
            const wallHeight = h * UTILS.rand(0.35, 0.7);
            const mainBody = UTILS.createBox(w, wallHeight, d, material, 0, wallHeight/2, 0);
            building.add(mainBody);
            this.colliderMeshes.push(mainBody);

            // Jagged broken top
            for (let i = 0; i < 5; i++) {
                const piece = UTILS.createBox(
                    w * UTILS.rand(0.15, 0.45),
                    UTILS.rand(1, 4),
                    d * UTILS.rand(0.15, 0.45),
                    material,
                    (Math.random()-0.5)*w*0.5,
                    wallHeight + UTILS.rand(0.5, 2.5),
                    (Math.random()-0.5)*d*0.5
                );
                piece.rotation.z = (Math.random()-0.5)*0.25;
                building.add(piece);
            }

            // Rubble at base
            const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x606060, roughness: 0.9 });
            for (let i = 0; i < 10; i++) {
                const s = UTILS.rand(0.3, 1.2);
                const rubble = new THREE.Mesh(new THREE.BoxGeometry(s, s*0.3, s), rubbleMat);
                rubble.position.set(
                    (Math.random()-0.5)*w*1.5,
                    s*0.15,
                    (Math.random()-0.5)*d*1.5
                );
                rubble.rotation.y = Math.random()*Math.PI;
                building.add(rubble);
            }

            // Exposed rebar
            const rebarMat = new THREE.MeshStandardMaterial({ color: 0x884422, metalness: 0.6, roughness: 0.5 });
            for (let i = 0; i < 3; i++) {
                const rebar = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.02, 0.02, UTILS.rand(1, 3), 4), rebarMat
                );
                rebar.position.set(
                    (Math.random()-0.5)*w*0.4,
                    wallHeight + UTILS.rand(0, 2),
                    (Math.random()-0.5)*d*0.4
                );
                rebar.rotation.z = UTILS.rand(-0.5, 0.5);
                building.add(rebar);
            }

            // Scorch marks
            const scorchMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95, transparent: true, opacity: 0.6 });
            for (let i = 0; i < 2; i++) {
                const scorch = new THREE.Mesh(new THREE.CircleGeometry(UTILS.rand(0.5, 1.5), 8), scorchMat);
                scorch.position.set(
                    (Math.random()-0.5)*w*0.3,
                    UTILS.rand(1, wallHeight*0.8),
                    -d/2 - 0.01
                );
                building.add(scorch);
            }
        } else {
            // Intact but battered building
            const body = UTILS.createBox(w, h, d, material, 0, h/2, 0);
            building.add(body);
            this.colliderMeshes.push(body);

            // Windows (many broken / boarded up)
            const windowMat = MATERIALS.get('glass');
            const boardedMat = new THREE.MeshStandardMaterial({ color: 0x5a4a30, roughness: 0.9 });
            const floors = Math.floor(h / 3);
            for (let f = 0; f < floors; f++) {
                const wy = 2 + f * 3;
                const windowsPerSide = Math.floor(w / 3);
                for (let wi = 0; wi < windowsPerSide; wi++) {
                    const wx = -w/2 + 1.5 + wi * 3;
                    const isBoarded = Math.random() > 0.5;
                    const mat = isBoarded ? boardedMat : windowMat;
                    // Front
                    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), mat);
                    win.position.set(wx, wy, -d/2 - 0.01);
                    building.add(win);
                    // Back
                    const winB = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), mat);
                    winB.position.set(wx, wy, d/2 + 0.01);
                    winB.rotation.y = Math.PI;
                    building.add(winB);
                }
            }

            // Roof
            const roof = UTILS.createBox(w + 0.5, 0.3, d + 0.5, material, 0, h + 0.15, 0);
            building.add(roof);
        }

        building.position.set(x, 0, z);
        group.add(building);
    },

    _createJerseyBarrier(material) {
        const barrier = new THREE.Group();
        // Trapezoidal shape: narrower at top
        const shape = new THREE.Shape();
        shape.moveTo(-1.4, 0);
        shape.lineTo(1.4, 0);
        shape.lineTo(1, 0.9);
        shape.lineTo(-1, 0.9);
        shape.closePath();
        const extrudeSettings = { steps: 1, depth: 0.6, bevelEnabled: false };
        const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        const mesh = new THREE.Mesh(geo, material);
        mesh.position.set(0, 0, -0.3);
        barrier.add(mesh);
        // Damage / chips
        const chipMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.9 });
        for (let i = 0; i < 3; i++) {
            const chip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.1), chipMat);
            chip.position.set(UTILS.rand(-1, 1), UTILS.rand(0.2, 0.7), UTILS.rand(-0.3, 0.3));
            barrier.add(chip);
        }
        return barrier;
    },

    _createSandbagWall(material) {
        const wall = new THREE.Group();
        for (let row = 0; row < 3; row++) {
            const count = 4 - row;
            const offset = row * 0.3;
            for (let i = 0; i < count; i++) {
                const bag = new THREE.Mesh(
                    new THREE.BoxGeometry(0.65, 0.22, 0.35), material
                );
                bag.position.set(-0.975 + offset + i*0.65, row*0.22 + 0.11, 0);
                bag.rotation.y = (Math.random()-0.5)*0.05;
                wall.add(bag);
            }
        }
        return wall;
    },

    _createBurnedVehicle(material) {
        const v = new THREE.Group();
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 });
        const scorchMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.95 });
        // Body (bulky COG APC style)
        const body = new THREE.Mesh(new THREE.BoxGeometry(4, 1.4, 2), material);
        body.position.y = 1;
        v.add(body);
        // Cabin / turret top
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 1.6), material);
        cabin.position.set(-0.5, 2, 0);
        v.add(cabin);
        // Windshield (shattered)
        const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), darkMat);
        windshield.position.set(-0.5, 2.05, -0.81);
        v.add(windshield);
        // Wheels
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
        for (const [wx, wz] of [[-1.2, 1.1], [-1.2, -1.1], [1.2, 1.1], [1.2, -1.1]]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 8), wheelMat);
            wheel.rotation.x = Math.PI/2;
            wheel.position.set(wx, 0.35, wz);
            v.add(wheel);
        }
        // Scorch marks
        const scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 8), scorchMat);
        scorch.rotation.x = -Math.PI/2;
        scorch.position.set(0, 0.01, 0);
        v.add(scorch);
        // Slight tilt (damaged)
        v.rotation.z = (Math.random()-0.5)*0.12;
        return v;
    },

    _createBoneTotem(material) {
        const totem = new THREE.Group();
        // Central pole (bone/wood)
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3, 6), material);
        pole.position.y = 1.5;
        totem.add(pole);
        // Skulls (3 stacked)
        for (let i = 0; i < 3; i++) {
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 6), material);
            skull.scale.set(1, 1.2, 0.8);
            skull.position.set((Math.random()-0.5)*0.15, 1 + i*0.7, 0);
            skull.rotation.y = Math.random()*Math.PI;
            totem.add(skull);
            // Eye sockets (dark)
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
            for (const side of [-0.06, 0.06]) {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 4), darkMat);
                eye.position.set(side, 1.05 + i*0.7, -0.15);
                totem.add(eye);
            }
        }
        // Cross pieces (bones)
        for (let i = 0; i < 2; i++) {
            const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4), material);
            cross.rotation.z = Math.PI/2;
            cross.position.set(0, 0.8 + i*1.2, 0);
            totem.add(cross);
        }
        return totem;
    },

    // Update animated elements per frame
    updateAnimations(dt, time) {
        // Rotate Imulsion core (Level 3)
        if (this._coreRef && this.currentLevel === 3) {
            this._coreRef.rotation.y += dt * 0.4;
            this._coreRef.rotation.x = Math.sin(time * 0.4) * 0.3;
            this._coreRef.position.y = 5 + Math.sin(time * 0.6) * 0.5;
        }

        // Floating particles bob
        if (this._floatingParticles) {
            for (const p of this._floatingParticles) {
                p.position.y = p.userData.baseY + Math.sin(time * p.userData.speed + p.userData.offset) * 0.5;
            }
        }

        // Imulsion pools pulsate
        if (this._imulsionPools) {
            for (const pool of this._imulsionPools) {
                if (pool.light) {
                    pool.light.intensity = pool.baseIntensity + Math.sin(time * 1.5 + Math.random()*0.1) * 0.15;
                }
            }
        }

        // Fire flicker
        if (this._fires) {
            for (const fire of this._fires) {
                fire.light.intensity = fire.baseIntensity + (Math.random()-0.5)*0.4;
                if (fire.glow) {
                    fire.glow.scale.setScalar(0.9 + Math.random()*0.2);
                }
            }
        }

        // Chains sway slightly (Level 3)
        if (this._chains && this.currentLevel === 3) {
            for (let i = 0; i < this._chains.length; i++) {
                const chain = this._chains[i];
                chain.rotation.x = Math.sin(time * 0.3 + i) * 0.02;
                chain.rotation.z = Math.cos(time * 0.25 + i * 0.5) * 0.02;
            }
        }
    }
};
