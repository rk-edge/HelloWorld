// ============================================================
// ENEMIES.JS — Enemy spawning, AI behavior, and management
// ============================================================

const EnemySystem = {
    enemies: [],
    scene: null,
    spawnPoints: [],
    totalKills: 0,
    maxEnemies: 10,
    spawnTimer: 0,
    spawnInterval: 3,
    waveEnemies: 0,
    waveTotal: 0,
    currentLevel: 1,

    init(scene) {
        this.scene = scene;
        this.enemies = [];
        this.totalKills = 0;
    },

    reset() {
        for (const e of this.enemies) {
            if (e.mesh) this.scene.remove(e.mesh);
            if (e.healthBar) this.scene.remove(e.healthBar);
        }
        this.enemies = [];
        this.totalKills = 0;
        this.spawnTimer = 0;
        this.waveEnemies = 0;
    },

    setupLevel(level, spawnPoints) {
        this.currentLevel = level;
        this.spawnPoints = spawnPoints;
        
        switch (level) {
            case 1:
                this.waveTotal = 12;
                this.maxEnemies = 4;
                this.spawnInterval = 4;
                break;
            case 2:
                this.waveTotal = 20;
                this.maxEnemies = 6;
                this.spawnInterval = 3;
                break;
            case 3:
                this.waveTotal = 30;
                this.maxEnemies = 8;
                this.spawnInterval = 2.5;
                break;
        }
        this.waveEnemies = 0;
    },

    _createEnemyMesh(type) {
        const group = new THREE.Group();

        if (type === 'drone') {
            // === FLYING WRAITH — Skeletal floating humanoid horror ===
            const fleshMat = new THREE.MeshStandardMaterial({ color: 0x4a3535, metalness: 0.1, roughness: 0.85 });
            const boneMat = new THREE.MeshStandardMaterial({ color: 0xd4c8a0, metalness: 0.05, roughness: 0.7 });
            const darkFlesh = new THREE.MeshStandardMaterial({ color: 0x2a1a1a, metalness: 0.15, roughness: 0.9 });
            const eyeGlow = new THREE.MeshStandardMaterial({ color: 0x44ff44, emissive: 0x22ff22, emissiveIntensity: 3 });
            const veinGlow = new THREE.MeshStandardMaterial({ color: 0x881111, emissive: 0xff2222, emissiveIntensity: 1.5, transparent: true, opacity: 0.8 });
            const ragMat = new THREE.MeshStandardMaterial({ color: 0x1a1a22, metalness: 0, roughness: 1, transparent: true, opacity: 0.7, side: THREE.DoubleSide });

            // Elongated skull head
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), boneMat);
            skull.scale.set(1, 1.3, 1.1);
            skull.position.y = 0.5;
            group.add(skull);

            // Sunken eye sockets
            for (const side of [-1, 1]) {
                const socket = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), darkFlesh);
                socket.position.set(side * 0.09, 0.52, -0.15);
                group.add(socket);
                // Glowing eyes deep in sockets
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeGlow);
                eye.position.set(side * 0.09, 0.52, -0.18);
                group.add(eye);
            }

            // Gaping jaw / mouth
            const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.1), boneMat);
            jaw.position.set(0, 0.38, -0.14);
            jaw.rotation.x = 0.3;
            group.add(jaw);
            // Teeth
            for (let i = 0; i < 5; i++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.04, 4), boneMat);
                tooth.position.set(-0.05 + i * 0.025, 0.41, -0.18);
                tooth.rotation.x = Math.PI;
                group.add(tooth);
            }

            // Exposed ribcage torso
            const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 5), boneMat);
            spine.position.y = 0.2;
            group.add(spine);
            for (let i = 0; i < 5; i++) {
                for (const side of [-1, 1]) {
                    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 4, 8, Math.PI * 0.7), boneMat);
                    rib.position.set(0, 0.35 - i * 0.06, 0);
                    rib.rotation.y = side * Math.PI / 2;
                    rib.rotation.z = side * 0.3;
                    group.add(rib);
                }
            }

            // Tattered flesh hanging from ribs
            for (let i = 0; i < 3; i++) {
                const flesh = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.15 + Math.random() * 0.1), ragMat);
                flesh.position.set(-0.06 + i * 0.06, 0.15 - i * 0.04, -0.1);
                flesh.rotation.x = 0.2;
                group.add(flesh);
            }

            // Skeletal arms reaching outward
            for (const side of [-1, 1]) {
                // Upper arm bone
                const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 4), boneMat);
                upperArm.position.set(side * 0.2, 0.33, -0.05);
                upperArm.rotation.z = side * 0.8;
                upperArm.rotation.x = -0.3;
                group.add(upperArm);

                // Forearm bone
                const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.28, 4), boneMat);
                forearm.position.set(side * 0.4, 0.18, -0.15);
                forearm.rotation.z = side * 0.4;
                forearm.rotation.x = -0.6;
                group.add(forearm);

                // Clawed hand
                for (let f = 0; f < 4; f++) {
                    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.08, 3), boneMat);
                    claw.position.set(side * 0.52 + f * side * 0.015, 0.04, -0.25 - f * 0.015);
                    claw.rotation.x = -0.9;
                    claw.rotation.z = side * 0.2;
                    group.add(claw);
                }
            }

            // Trailing ghostly "legs" — ragged tatters floating downward
            for (let i = 0; i < 6; i++) {
                const tatter = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.06 + Math.random() * 0.06, 0.4 + Math.random() * 0.3),
                    ragMat
                );
                tatter.position.set(
                    (Math.random() - 0.5) * 0.2,
                    -0.1 - Math.random() * 0.15,
                    (Math.random() - 0.5) * 0.15
                );
                tatter.rotation.x = Math.random() * 0.3;
                tatter.rotation.y = Math.random() * Math.PI;
                group.add(tatter);
            }

            // Pulsing veins glowing on spine
            for (let i = 0; i < 3; i++) {
                const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.12, 3), veinGlow);
                vein.position.set((Math.random() - 0.5) * 0.08, 0.15 + i * 0.08, 0.04);
                vein.rotation.z = Math.random() * 0.5;
                group.add(vein);
            }

            // Ghostly aura light
            const auraLight = new THREE.PointLight(0x22ff22, 0.5, 5);
            auraLight.position.set(0, 0.3, 0);
            group.add(auraLight);

            group.position.y = 2.5;
            return { mesh: group, radius: 0.7, health: 40, speed: 5, type: 'drone', points: 100, floatHeight: 2.5, hitYOffset: 0 };
        }
        else if (type === 'turret') {
            // === FLESH PILLAR — Partially buried screaming horror that grows from the ground ===
            const fleshMat = new THREE.MeshStandardMaterial({ color: 0x6b3a3a, metalness: 0.1, roughness: 0.85 });
            const paleMat = new THREE.MeshStandardMaterial({ color: 0x9a7a6a, metalness: 0.05, roughness: 0.8 });
            const darkFlesh = new THREE.MeshStandardMaterial({ color: 0x3a1a1a, metalness: 0.2, roughness: 0.9 });
            const boneMat = new THREE.MeshStandardMaterial({ color: 0xd4c8a0, metalness: 0.05, roughness: 0.6 });
            const eyeGlow = new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff1111, emissiveIntensity: 3 });
            const veinGlow = new THREE.MeshStandardMaterial({ color: 0xaa2222, emissive: 0xff3333, emissiveIntensity: 1.5, transparent: true, opacity: 0.7 });
            const mucusMat = new THREE.MeshStandardMaterial({ color: 0x553322, metalness: 0.4, roughness: 0.3, transparent: true, opacity: 0.6 });

            // Fleshy base mound — organic mass erupting from ground
            const baseMound = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), fleshMat);
            baseMound.scale.set(1.2, 0.4, 1.2);
            group.add(baseMound);

            // Organic tendrils spreading on ground
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2;
                const tendril = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.5 + Math.random() * 0.3, 5), darkFlesh);
                tendril.position.set(Math.cos(angle) * 0.5, 0.02, Math.sin(angle) * 0.5);
                tendril.rotation.z = Math.cos(angle) * 1.2;
                tendril.rotation.x = Math.sin(angle) * 1.2;
                group.add(tendril);
            }

            // Main body column — twisted flesh pillar
            const bodyColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.7, 7), fleshMat);
            bodyColumn.position.y = 0.35;
            group.add(bodyColumn);

            // Rib-like bone protrusions bursting through skin
            for (let i = 0; i < 4; i++) {
                const angle = (i / 4) * Math.PI * 2 + 0.4;
                const bone = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.2, 4), boneMat);
                bone.position.set(Math.cos(angle) * 0.3, 0.25 + i * 0.1, Math.sin(angle) * 0.3);
                bone.rotation.z = Math.cos(angle) * 0.6;
                bone.rotation.x = Math.sin(angle) * 0.6;
                group.add(bone);
            }

            // Upper torso / head mass — screaming face
            const headMass = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), paleMat);
            headMass.scale.set(1, 1.2, 0.9);
            headMass.position.y = 0.85;
            group.add(headMass);

            // Screaming mouth — wide open
            const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), darkFlesh);
            mouthCavity.scale.set(1.2, 0.6, 0.5);
            mouthCavity.position.set(0, 0.78, -0.22);
            group.add(mouthCavity);
            // Upper teeth row
            for (let i = 0; i < 6; i++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 3), boneMat);
                tooth.position.set(-0.06 + i * 0.024, 0.82, -0.28);
                tooth.rotation.x = Math.PI + 0.2;
                group.add(tooth);
            }
            // Lower teeth row
            for (let i = 0; i < 5; i++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.04, 3), boneMat);
                tooth.position.set(-0.05 + i * 0.025, 0.74, -0.26);
                tooth.rotation.x = -0.2;
                group.add(tooth);
            }

            // Multiple glowing eyes — asymmetric and horrible
            const eyePositions = [
                { x: -0.12, y: 0.9, z: -0.23, s: 0.045 },
                { x: 0.1, y: 0.92, z: -0.22, s: 0.05 },
                { x: 0.18, y: 0.85, z: -0.18, s: 0.03 },
                { x: -0.05, y: 0.97, z: -0.2, s: 0.025 },
                { x: 0.02, y: 0.83, z: -0.26, s: 0.02 }
            ];
            for (const ep of eyePositions) {
                const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(ep.s + 0.01, 6, 6), darkFlesh);
                eyeSocket.position.set(ep.x, ep.y, ep.z);
                group.add(eyeSocket);
                const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(ep.s, 8, 8), eyeGlow);
                eyeBall.position.set(ep.x, ep.y, ep.z - 0.01);
                group.add(eyeBall);
            }

            // Grasping arms emerging from sides
            for (const side of [-1, 1]) {
                // Arm emerging from body
                const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.25, 5), fleshMat);
                armBase.position.set(side * 0.32, 0.6, -0.05);
                armBase.rotation.z = side * 1.0;
                group.add(armBase);

                const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 5), paleMat);
                forearm.position.set(side * 0.5, 0.55, -0.1);
                forearm.rotation.z = side * 0.5;
                forearm.rotation.x = -0.4;
                group.add(forearm);

                // Clawed fingers
                for (let f = 0; f < 4; f++) {
                    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.06, 3), boneMat);
                    claw.position.set(side * 0.6 + f * side * 0.012, 0.48 - f * 0.01, -0.18 - f * 0.02);
                    claw.rotation.x = -0.7;
                    group.add(claw);
                }
            }

            // Pulsing veins across body
            for (let i = 0; i < 8; i++) {
                const vein = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.005, 0.008, 0.15 + Math.random() * 0.1, 3),
                    veinGlow
                );
                const angle = Math.random() * Math.PI * 2;
                vein.position.set(
                    Math.cos(angle) * 0.25,
                    0.2 + Math.random() * 0.5,
                    Math.sin(angle) * 0.25
                );
                vein.rotation.set(Math.random(), Math.random(), Math.random());
                group.add(vein);
            }

            // Mucus/slime drip
            for (let i = 0; i < 3; i++) {
                const slime = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.015, 0.1, 4), mucusMat);
                slime.position.set((Math.random() - 0.5) * 0.2, 0.72, -0.25 - Math.random() * 0.05);
                group.add(slime);
            }

            // Eerie red glow
            const light = new THREE.PointLight(0xff2222, 0.8, 6);
            light.position.set(0, 0.8, -0.3);
            group.add(light);

            return { mesh: group, radius: 1.0, health: 80, speed: 0, type: 'turret', points: 150, floatHeight: 0, hitYOffset: 0.6 };
        }
        else {
            // === SKINWALKER — Tall, grotesque humanoid monster ===
            const fleshMat = new THREE.MeshStandardMaterial({ color: 0x5a3a3a, metalness: 0.1, roughness: 0.85 });
            const paleSkin = new THREE.MeshStandardMaterial({ color: 0x8a6a5a, metalness: 0.05, roughness: 0.8 });
            const darkFlesh = new THREE.MeshStandardMaterial({ color: 0x2a1515, metalness: 0.2, roughness: 0.9 });
            const boneMat = new THREE.MeshStandardMaterial({ color: 0xd4c8a0, metalness: 0.05, roughness: 0.6 });
            const eyeGlow = new THREE.MeshStandardMaterial({ color: 0xff4400, emissive: 0xff3300, emissiveIntensity: 3.5 });
            const veinGlow = new THREE.MeshStandardMaterial({ color: 0x992222, emissive: 0xff2222, emissiveIntensity: 1.5, transparent: true, opacity: 0.7 });
            const clawMat = new THREE.MeshStandardMaterial({ color: 0x222211, metalness: 0.3, roughness: 0.5 });
            const ragMat = new THREE.MeshStandardMaterial({ color: 0x2a2a1a, metalness: 0, roughness: 1, transparent: true, opacity: 0.6, side: THREE.DoubleSide });

            // === TORSO — Exposed muscle & bone ===
            // Chest — broad, hunched forward
            const chest = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.4), fleshMat);
            chest.position.set(0, 0.95, 0);
            chest.rotation.x = -0.15; // hunched
            group.add(chest);

            // Exposed ribcage on chest
            for (let i = 0; i < 4; i++) {
                for (const side of [-1, 1]) {
                    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 4, 8, Math.PI * 0.5), boneMat);
                    rib.position.set(0, 1.1 - i * 0.07, -0.18);
                    rib.rotation.y = side * Math.PI / 2 + Math.PI;
                    rib.rotation.x = 0.2;
                    group.add(rib);
                }
            }

            // Exposed spine (visible from back)
            for (let i = 0; i < 6; i++) {
                const vertebra = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), boneMat);
                vertebra.position.set(0, 0.7 + i * 0.08, 0.22);
                group.add(vertebra);
                // Spinal process (the pointy bit sticking out)
                const process = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.06, 3), boneMat);
                process.position.set(0, 0.7 + i * 0.08, 0.27);
                process.rotation.x = Math.PI / 2;
                group.add(process);
            }

            // Belly — emaciated, sucked in
            const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.25, 6), paleSkin);
            belly.position.set(0, 0.6, 0);
            group.add(belly);

            // Pulsing veins across torso
            for (let i = 0; i < 6; i++) {
                const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.2, 3), veinGlow);
                vein.position.set(
                    (Math.random() - 0.5) * 0.4,
                    0.7 + Math.random() * 0.4,
                    (Math.random() - 0.5) * 0.3
                );
                vein.rotation.set(Math.random() * 2, Math.random(), Math.random());
                group.add(vein);
            }

            // Tattered clothing remnants
            for (let i = 0; i < 4; i++) {
                const rag = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.12 + Math.random() * 0.1, 0.25 + Math.random() * 0.15),
                    ragMat
                );
                rag.position.set(
                    (Math.random() - 0.5) * 0.4,
                    0.55 + Math.random() * 0.3,
                    -0.22
                );
                rag.rotation.y = (Math.random() - 0.5) * 0.5;
                group.add(rag);
            }

            // === HEAD — Distorted, nightmarish ===
            // Skull shape — elongated, deformed
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), paleSkin);
            head.scale.set(1, 1.4, 1.1);
            head.position.set(0, 1.45, -0.08);
            group.add(head);

            // Brow ridge — heavy, cro-magnon style
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.12), fleshMat);
            brow.position.set(0, 1.53, -0.16);
            group.add(brow);

            // Deep set, glowing eyes — asymmetric
            const leftSocket = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), darkFlesh);
            leftSocket.position.set(-0.08, 1.48, -0.17);
            group.add(leftSocket);
            const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeGlow);
            leftEye.position.set(-0.08, 1.48, -0.21);
            group.add(leftEye);

            const rightSocket = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), darkFlesh);
            rightSocket.position.set(0.09, 1.5, -0.16);
            group.add(rightSocket);
            const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeGlow);
            rightEye.position.set(0.09, 1.5, -0.2);
            group.add(rightEye);
            // Third eye (smaller, forehead)
            const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeGlow);
            thirdEye.position.set(0.02, 1.57, -0.19);
            group.add(thirdEye);

            // Nose — just two dark holes
            for (const side of [-1, 1]) {
                const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 4, 4), darkFlesh);
                nostril.position.set(side * 0.025, 1.43, -0.22);
                group.add(nostril);
            }

            // Mouth — wide, gaping, full of jagged teeth
            const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.08), darkFlesh);
            mouthCavity.position.set(0, 1.36, -0.18);
            group.add(mouthCavity);
            // Upper jaw teeth — jagged, different sizes
            const toothSizes = [0.03, 0.045, 0.035, 0.05, 0.03, 0.04, 0.035];
            for (let i = 0; i < toothSizes.length; i++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.008, toothSizes[i], 3), boneMat);
                tooth.position.set(-0.07 + i * 0.023, 1.39, -0.22);
                tooth.rotation.x = Math.PI + 0.15;
                group.add(tooth);
            }
            // Lower jaw teeth
            for (let i = 0; i < 5; i++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.025 + Math.random() * 0.02, 3), boneMat);
                tooth.position.set(-0.05 + i * 0.025, 1.33, -0.21);
                tooth.rotation.x = -0.1;
                group.add(tooth);
            }

            // Jaw with underbite
            const jawBone = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.12), boneMat);
            jawBone.position.set(0, 1.32, -0.15);
            jawBone.rotation.x = 0.1;
            group.add(jawBone);

            // Stringy hair / tendrils from scalp
            for (let i = 0; i < 8; i++) {
                const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.2 + Math.random() * 0.15, 3), darkFlesh);
                const angle = Math.random() * Math.PI - Math.PI / 2;
                hair.position.set(
                    Math.cos(angle) * 0.15,
                    1.6,
                    Math.sin(angle) * 0.12 + 0.05
                );
                hair.rotation.x = 0.3 + Math.random() * 0.3;
                hair.rotation.z = (Math.random() - 0.5) * 0.5;
                group.add(hair);
            }

            // Small horn/bone protrusions on skull
            const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 4), boneMat);
            hornL.position.set(-0.12, 1.58, 0);
            hornL.rotation.z = 0.4;
            group.add(hornL);
            const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 4), boneMat);
            hornR.position.set(0.13, 1.6, 0.02);
            hornR.rotation.z = -0.35;
            group.add(hornR);

            // Neck — thin, stretched
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.15, 6), paleSkin);
            neck.position.set(0, 1.28, -0.03);
            group.add(neck);
            // Neck tendons visible
            for (const side of [-1, 1]) {
                const tendon = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.18, 3), veinGlow);
                tendon.position.set(side * 0.06, 1.28, -0.06);
                group.add(tendon);
            }

            // === SHOULDERS — Huge, asymmetric ===
            for (const side of [-1, 1]) {
                // Massive shoulder hump
                const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), fleshMat);
                shoulder.scale.set(1.2, 0.8, 1);
                shoulder.position.set(side * 0.42, 1.18, 0);
                group.add(shoulder);

                // Bone spur bursting from shoulder
                const spur = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.12 + Math.random() * 0.06, 4), boneMat);
                spur.position.set(side * 0.5, 1.25, -0.05);
                spur.rotation.z = side * -0.7;
                group.add(spur);
            }

            // === ARMS — Unnaturally long, thin ===
            for (const side of [-1, 1]) {
                // Upper arm — stretched
                const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 5), fleshMat);
                upperArm.position.set(side * 0.48, 0.9, -0.02);
                group.add(upperArm);

                // Elbow — bony knob
                const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), boneMat);
                elbow.position.set(side * 0.48, 0.68, 0);
                group.add(elbow);

                // Forearm — even thinner
                const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 5), paleSkin);
                forearm.position.set(side * 0.48, 0.45, -0.05);
                group.add(forearm);

                // Wrist bones visible
                const wristBone = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), boneMat);
                wristBone.position.set(side * 0.48, 0.24, -0.05);
                group.add(wristBone);

                // Massive clawed hands
                const palm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.08), paleSkin);
                palm.position.set(side * 0.48, 0.2, -0.08);
                group.add(palm);

                // 4 long clawed fingers
                for (let f = 0; f < 4; f++) {
                    // Finger bone
                    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.1, 3), paleSkin);
                    finger.position.set(
                        side * 0.46 + f * 0.015 * side,
                        0.14,
                        -0.12 - f * 0.01
                    );
                    finger.rotation.x = -0.5 - f * 0.1;
                    group.add(finger);

                    // Claw tip
                    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.06, 3), clawMat);
                    claw.position.set(
                        side * 0.46 + f * 0.015 * side,
                        0.06,
                        -0.16 - f * 0.015
                    );
                    claw.rotation.x = -0.6 - f * 0.1;
                    group.add(claw);
                }

                // Veins on forearm
                const armVein = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.25, 3), veinGlow);
                armVein.position.set(side * 0.46, 0.5, -0.09);
                armVein.rotation.z = side * 0.1;
                group.add(armVein);
            }

            // === LEGS — Digitigrade (backward-bending knees) ===
            for (const side of [-1, 1]) {
                const legX = side * 0.2;

                // Hip joint — bulging
                const hip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), fleshMat);
                hip.position.set(legX, 0.48, 0);
                group.add(hip);

                // Upper thigh — muscular
                const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 6), fleshMat);
                thigh.position.set(legX, 0.3, 0.04);
                thigh.rotation.x = 0.15;
                group.add(thigh);

                // Backward-bending knee joint
                const knee = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), boneMat);
                knee.position.set(legX, 0.14, 0.08);
                group.add(knee);

                // Lower leg — thin, long
                const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.3, 5), paleSkin);
                shin.position.set(legX, -0.02, -0.02);
                shin.rotation.x = -0.2;
                group.add(shin);

                // Ankle
                const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 5), boneMat);
                ankle.position.set(legX, -0.18, -0.04);
                group.add(ankle);

                // Foot — elongated, clawed toes
                const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.2), darkFlesh);
                foot.position.set(legX, -0.22, -0.1);
                group.add(foot);

                // Toe claws
                for (let t = 0; t < 3; t++) {
                    const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.05, 3), clawMat);
                    toeClaw.position.set(legX - 0.02 + t * 0.02, -0.22, -0.22);
                    toeClaw.rotation.x = -Math.PI / 2 - 0.2;
                    group.add(toeClaw);
                }
            }

            // === HIP AREA — Pelvis visible ===
            const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 0.2), boneMat);
            pelvis.position.set(0, 0.47, 0);
            group.add(pelvis);

            // Eye glow light
            const headLight = new THREE.PointLight(0xff4400, 0.6, 5);
            headLight.position.set(0, 1.45, -0.2);
            group.add(headLight);

            return { mesh: group, radius: 1.1, health: 60, speed: 3, type: 'mech', points: 100, floatHeight: 0, hitYOffset: 0.8 };
        }
    },

    spawn(type = null) {
        if (this.waveEnemies >= this.waveTotal) return;
        if (this.getAliveCount() >= this.maxEnemies) return;
        if (this.spawnPoints.length === 0) return;

        // Choose random type if not specified
        if (!type) {
            const types = this.currentLevel === 1 ? ['mech', 'drone'] :
                          this.currentLevel === 2 ? ['mech', 'drone', 'turret'] :
                          ['mech', 'drone', 'turret', 'mech'];
            type = types[UTILS.randInt(0, types.length - 1)];
        }

        const spawnPoint = this.spawnPoints[UTILS.randInt(0, this.spawnPoints.length - 1)];
        const data = this._createEnemyMesh(type);

        data.mesh.position.copy(spawnPoint);
        if (data.floatHeight > 0) {
            data.mesh.position.y = data.floatHeight;
        }
        
        // Scale difficulty per level
        const levelScale = 1 + (this.currentLevel - 1) * 0.3;
        
        const enemy = {
            mesh: data.mesh,
            radius: data.radius,
            health: data.health * levelScale,
            maxHealth: data.health * levelScale,
            speed: data.speed * (0.8 + Math.random() * 0.4),
            type: data.type,
            points: data.points,
            alive: true,
            state: data.type === 'turret' ? 'idle' : 'patrol',
            stateTimer: 0,
            attackCooldown: 0,
            attackRate: data.type === 'turret' ? 0.8 : data.type === 'drone' ? 1.2 : 1.5,
            damage: data.type === 'turret' ? 8 : data.type === 'drone' ? 5 : 10,
            detectionRange: data.type === 'turret' ? 25 : 20,
            attackRange: data.type === 'turret' ? 25 : data.type === 'drone' ? 12 : 10,
            patrolTarget: null,
            floatHeight: data.floatHeight,
            hitYOffset: data.hitYOffset || 0,
            deathTimer: 0,
            flashTimer: 0,
            // Health bar
            healthBar: null
        };

        // Create health bar
        const hbGroup = new THREE.Group();
        const hbBg = new THREE.Mesh(
            new THREE.PlaneGeometry(0.8, 0.08),
            new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.7, depthTest: false })
        );
        const hbFill = new THREE.Mesh(
            new THREE.PlaneGeometry(0.78, 0.06),
            new THREE.MeshBasicMaterial({ color: 0xff3333, depthTest: false })
        );
        hbGroup.add(hbBg, hbFill);
        hbGroup.position.y = data.type === 'mech' ? 1.9 : data.type === 'turret' ? 1.2 : 0.7;
        data.mesh.add(hbGroup);
        enemy.healthBar = hbGroup;
        enemy.healthFill = hbFill;

        this.scene.add(data.mesh);
        this.enemies.push(enemy);
        this.waveEnemies++;
    },

    getAliveCount() {
        return this.enemies.filter(e => e.alive).length;
    },

    isWaveComplete() {
        return this.waveEnemies >= this.waveTotal && this.getAliveCount() === 0;
    },

    damageEnemy(enemy, damage, hitPoint) {
        if (!enemy.alive) return false;
        enemy.health -= damage;
        enemy.flashTimer = 0.15;
        enemy.state = 'chase'; // Aggro on hit

        // Spawn spark/blood hit effect at hit point
        if (hitPoint) {
            this._createHitSparks(hitPoint);
        }

        // Stagger / knockback effect
        if (enemy.type !== 'turret') {
            const knockDir = enemy.mesh.position.clone().sub(hitPoint || enemy.mesh.position).normalize();
            enemy.mesh.position.x += knockDir.x * 0.05;
            enemy.mesh.position.z += knockDir.z * 0.05;
        }

        if (enemy.health <= 0) {
            enemy.alive = false;
            enemy.deathTimer = 1.0;
            enemy._deathSide = Math.random() > 0.5 ? 1 : -1; // random fall direction
            this.totalKills++;
            AudioManager.play('enemyDie', 0.8);
            // Spawn larger explosion sparks on death
            if (hitPoint) {
                this._createDeathExplosion(enemy.mesh.position.clone());
            }
            return true; // killed
        }
        AudioManager.play('hit', 0.6);
        return false;
    },

    update(dt, playerPos) {
        // Spawn timer
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawn();
            this.spawnTimer = this.spawnInterval;
        }

        const damageToPlayer = [];

        for (const enemy of this.enemies) {
            if (!enemy.alive) {
                // Skip fully settled corpses
                if (enemy.corpse) continue;
                // Death animation — collapse onto the ground and stay as a corpse
                if (enemy.deathTimer > 0) {
                    enemy.deathTimer -= dt;
                    const t = 1 - enemy.deathTimer; // 0→1 over 1 second

                    // Topple over sideways/forward
                    const targetRotX = Math.PI / 2 * 0.95; // face-down
                    const targetRotZ = (enemy._deathSide || 0) * 0.3;
                    enemy.mesh.rotation.x += (targetRotX - enemy.mesh.rotation.x) * dt * 4;
                    enemy.mesh.rotation.z += (targetRotZ - enemy.mesh.rotation.z) * dt * 3;

                    // Sink to ground level
                    const groundY = enemy.type === 'drone' ? 0.15 : 0.1;
                    enemy.mesh.position.y += (groundY - enemy.mesh.position.y) * dt * 6;

                    // Flatten slightly (squash on Y)
                    const flatScale = 0.6;
                    enemy.mesh.scale.y += (flatScale - enemy.mesh.scale.y) * dt * 4;

                    // Darken the corpse over time
                    enemy.mesh.traverse((child) => {
                        if (child.material && child.material.emissive) {
                            child.material.emissiveIntensity *= 0.92;
                        }
                        if (child.material && child.material.color) {
                            child.material.color.lerp(new THREE.Color(0x222222), dt * 0.5);
                        }
                    });

                    // Hide health bar
                    if (enemy.healthBar) {
                        enemy.healthBar.visible = false;
                    }

                    if (enemy.deathTimer <= 0) {
                        // Snap to final resting pose
                        enemy.mesh.rotation.x = targetRotX;
                        enemy.mesh.position.y = groundY;
                        enemy.mesh.scale.y = flatScale;
                        // Mark as fully dead corpse (no more updates)
                        enemy.corpse = true;
                    }
                }
                continue;
            }

            const distToPlayer = UTILS.distance2D(enemy.mesh.position, playerPos);

            // Hit flash
            if (enemy.flashTimer > 0) {
                enemy.flashTimer -= dt;
                enemy.mesh.traverse((child) => {
                    if (child.material && child.material.emissive) {
                        child.material.emissive.setHex(0xffffff);
                        child.material.emissiveIntensity = 3;
                    }
                });
            } else {
                enemy.mesh.traverse((child) => {
                    if (child.material && child.material.emissive && child.material.color) {
                        child.material.emissive.copy(child.material.color);
                        child.material.emissiveIntensity = 0;
                    }
                });
                // Restore eye glow
            }

            // Update health bar
            if (enemy.healthBar) {
                const ratio = enemy.health / enemy.maxHealth;
                enemy.healthFill.scale.x = Math.max(0, ratio);
                enemy.healthFill.position.x = -(1 - ratio) * 0.39;
                // Billboard health bar toward camera
                enemy.healthBar.lookAt(playerPos.x, enemy.healthBar.getWorldPosition(new THREE.Vector3()).y, playerPos.z);
            }

            // State machine
            enemy.stateTimer -= dt;
            enemy.attackCooldown -= dt;

            switch (enemy.state) {
                case 'idle':
                    // Turrets just wait and detect
                    if (distToPlayer < enemy.detectionRange) {
                        enemy.state = 'chase';
                    }
                    break;

                case 'patrol':
                    if (distToPlayer < enemy.detectionRange) {
                        enemy.state = 'chase';
                        break;
                    }
                    // Move to patrol target
                    if (!enemy.patrolTarget || enemy.stateTimer <= 0) {
                        enemy.patrolTarget = new THREE.Vector3(
                            enemy.mesh.position.x + UTILS.rand(-8, 8),
                            enemy.floatHeight || 0,
                            enemy.mesh.position.z + UTILS.rand(-8, 8)
                        );
                        enemy.stateTimer = 5;
                    }
                    this._moveToward(enemy, enemy.patrolTarget, dt, 0.5);
                    break;

                case 'chase':
                    if (distToPlayer > enemy.detectionRange * 1.5) {
                        enemy.state = enemy.type === 'turret' ? 'idle' : 'patrol';
                        break;
                    }
                    
                    // Look at player
                    const lookTarget = new THREE.Vector3(playerPos.x, enemy.mesh.position.y, playerPos.z);
                    enemy.mesh.lookAt(lookTarget);

                    // Move toward player (if not turret)
                    if (enemy.type !== 'turret' && distToPlayer > enemy.attackRange * 0.6) {
                        this._moveToward(enemy, playerPos, dt, 1.0);
                    }

                    // Attack if in range
                    if (distToPlayer < enemy.attackRange && enemy.attackCooldown <= 0) {
                        enemy.attackCooldown = enemy.attackRate;
                        damageToPlayer.push({
                            damage: enemy.damage,
                            from: enemy.mesh.position.clone()
                        });
                        
                        // Visual: shoot tracer line
                        this._createTracer(enemy.mesh.position, playerPos);
                    }
                    break;
            }

            // Drone hover effect
            if (enemy.type === 'drone' && enemy.alive) {
                enemy.mesh.position.y = enemy.floatHeight + Math.sin(Date.now() * 0.004 + enemy.mesh.id) * 0.3;
                enemy.mesh.rotation.y += dt * 0.5;
            }
        }

        return damageToPlayer;
    },

    _moveToward(enemy, target, dt, speedMult) {
        const dir = new THREE.Vector3(
            target.x - enemy.mesh.position.x,
            0,
            target.z - enemy.mesh.position.z
        ).normalize();

        enemy.mesh.position.x += dir.x * enemy.speed * speedMult * dt;
        enemy.mesh.position.z += dir.z * enemy.speed * speedMult * dt;
        
        // Rotate to face movement direction
        const angle = Math.atan2(dir.x, dir.z);
        enemy.mesh.rotation.y = UTILS.damp(enemy.mesh.rotation.y, angle, 5, dt);
    },

    _createHitSparks(point) {
        // Orange/yellow spark particles at point of impact
        const sparkCount = 8;
        const sparks = [];
        for (let i = 0; i < sparkCount; i++) {
            const sparkGeo = new THREE.BoxGeometry(0.03, 0.03, 0.03);
            const sparkMat = new THREE.MeshBasicMaterial({
                color: Math.random() > 0.5 ? 0xffaa33 : 0xffdd66,
                transparent: true, opacity: 1
            });
            const spark = new THREE.Mesh(sparkGeo, sparkMat);
            spark.position.copy(point);
            spark.userData.vel = new THREE.Vector3(
                (Math.random() - 0.5) * 4,
                Math.random() * 3 + 1,
                (Math.random() - 0.5) * 4
            );
            this.scene.add(spark);
            sparks.push(spark);
        }

        // Red hit flash at impact
        const flashGeo = new THREE.SphereGeometry(0.15, 6, 6);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0xff4400, transparent: true, opacity: 0.8
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(point);
        this.scene.add(flash);

        const startTime = Date.now();
        const animate = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            if (elapsed < 0.4) {
                // Animate sparks
                for (const s of sparks) {
                    s.position.x += s.userData.vel.x * 0.016;
                    s.position.y += s.userData.vel.y * 0.016;
                    s.position.z += s.userData.vel.z * 0.016;
                    s.userData.vel.y -= 9.8 * 0.016; // gravity
                    s.material.opacity = 1 - elapsed * 2.5;
                    s.scale.setScalar(1 - elapsed * 2);
                }
                flash.material.opacity = 0.8 * (1 - elapsed * 3);
                flash.scale.setScalar(1 + elapsed * 3);
                requestAnimationFrame(animate);
            } else {
                for (const s of sparks) {
                    this.scene.remove(s);
                    s.geometry.dispose();
                    s.material.dispose();
                }
                this.scene.remove(flash);
                flashGeo.dispose();
                flashMat.dispose();
            }
        };
        animate();
    },

    _createDeathExplosion(pos) {
        // Larger explosion effect on enemy death
        const partCount = 15;
        const parts = [];
        for (let i = 0; i < partCount; i++) {
            const geo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
            const mat = new THREE.MeshBasicMaterial({
                color: [0xff4400, 0xffaa00, 0xff6600, 0xff2200][Math.floor(Math.random() * 4)],
                transparent: true, opacity: 1
            });
            const part = new THREE.Mesh(geo, mat);
            part.position.copy(pos);
            part.position.y += 0.8;
            part.userData.vel = new THREE.Vector3(
                (Math.random() - 0.5) * 6,
                Math.random() * 5 + 2,
                (Math.random() - 0.5) * 6
            );
            this.scene.add(part);
            parts.push(part);
        }

        // Central explosion flash
        const flashGeo = new THREE.SphereGeometry(0.5, 8, 8);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0xff6600, transparent: true, opacity: 1
        });
        const flash = new THREE.Mesh(flashGeo, flashMat);
        flash.position.copy(pos);
        flash.position.y += 0.8;
        this.scene.add(flash);

        // Temporary point light for explosion
        const expLight = new THREE.PointLight(0xff4400, 3, 8);
        expLight.position.copy(pos);
        expLight.position.y += 1;
        this.scene.add(expLight);

        const startTime = Date.now();
        const animate = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            if (elapsed < 0.6) {
                for (const p of parts) {
                    p.position.x += p.userData.vel.x * 0.016;
                    p.position.y += p.userData.vel.y * 0.016;
                    p.position.z += p.userData.vel.z * 0.016;
                    p.userData.vel.y -= 9.8 * 0.016;
                    p.material.opacity = 1 - elapsed * 1.7;
                    p.rotation.x += 0.1;
                    p.rotation.y += 0.15;
                }
                flash.material.opacity = 1 - elapsed * 2;
                flash.scale.setScalar(1 + elapsed * 4);
                expLight.intensity = 3 * (1 - elapsed * 2);
                requestAnimationFrame(animate);
            } else {
                for (const p of parts) {
                    this.scene.remove(p);
                    p.geometry.dispose();
                    p.material.dispose();
                }
                this.scene.remove(flash);
                flashGeo.dispose();
                flashMat.dispose();
                this.scene.remove(expLight);
                expLight.dispose();
            }
        };
        animate();
    },

    _createTracer(from, to) {
        const dir = new THREE.Vector3().subVectors(to, from);
        const length = dir.length();
        dir.normalize();

        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array([
            from.x, from.y + 0.5, from.z,
            to.x + (Math.random() - 0.5) * 1, to.y + 0.5, to.z + (Math.random() - 0.5) * 1
        ]);
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.LineBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.6 });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);

        const startTime = Date.now();
        const animate = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            mat.opacity = 0.6 * (1 - elapsed * 5);
            if (elapsed < 0.2) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(line);
                geo.dispose();
                mat.dispose();
            }
        };
        animate();
    }
};
