// ============================================================
// WEAPONS.JS — Weapon definitions and shooting mechanics
// ============================================================

const WeaponSystem = {
    weapons: [],
    currentWeapon: 0,
    weaponMesh: null,
    muzzleFlash: null,
    isShooting: false,
    isReloading: false,
    shootTimer: 0,
    reloadTimer: 0,
    totalShots: 0,
    totalHits: 0,
    weaponGroup: null,
    recoilOffset: 0,
    swayTime: 0,

    init(scene, camera) {
        this.scene = scene;
        this.camera = camera;

        // Clean up old weapon group from camera if it exists
        if (this.weaponGroup) {
            this.camera.remove(this.weaponGroup);
            this.weaponGroup.traverse((child) => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
            this.weaponGroup = null;
            this.weaponMesh = null;
        }

        // Define weapons
        this.weapons = [
            {
                name: 'PISTOL',
                damage: 25,
                fireRate: 0.3,      // seconds between shots
                ammo: 12,
                maxAmmo: 12,
                reserve: 48,
                maxReserve: 48,
                spread: 0.02,
                range: 80,
                recoil: 0.3,
                reloadTime: 1.2,
                auto: false,
                sound: 'pistol',
                color: 0xcccccc
            },
            {
                name: 'SHOTGUN',
                damage: 15,
                fireRate: 0.8,
                ammo: 6,
                maxAmmo: 6,
                reserve: 30,
                maxReserve: 30,
                spread: 0.08,
                range: 30,
                recoil: 0.8,
                reloadTime: 2.0,
                auto: false,
                pellets: 8,
                sound: 'shotgun',
                color: 0x8B6914
            },
            {
                name: 'RIFLE',
                damage: 20,
                fireRate: 0.1,
                ammo: 30,
                maxAmmo: 30,
                reserve: 90,
                maxReserve: 90,
                spread: 0.03,
                range: 120,
                recoil: 0.15,
                reloadTime: 1.8,
                auto: true,
                sound: 'rifle',
                color: 0x444444
            },
            {
                name: 'LANCER CHAINSAW',
                damage: 80,
                fireRate: 0.15,
                ammo: 999,
                maxAmmo: 999,
                reserve: 0,
                maxReserve: 0,
                spread: 0,
                range: 3.5,
                recoil: 0.05,
                reloadTime: 0,
                auto: true,
                melee: true,
                sound: 'shotgun',
                color: 0x888888
            }
        ];

        // Create weapon view model group (attached to camera)
        this.weaponGroup = new THREE.Group();
        this.camera.add(this.weaponGroup);
        
        // Create muzzle flash
        const flashGeo = new THREE.PlaneGeometry(0.15, 0.15);
        const flashMat = new THREE.MeshBasicMaterial({
            color: 0xffaa00,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthTest: false
        });
        this.muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
        this.muzzleFlash.position.set(0.28, -0.2, -0.95);
        this.weaponGroup.add(this.muzzleFlash);

        this._buildWeaponModel(0);
    },

    _buildWeaponModel(index) {
        // Remove old model and dispose resources
        if (this.weaponMesh) {
            this.weaponMesh.traverse((child) => {
                if (child.geometry) child.geometry.dispose();
            });
            this.weaponGroup.remove(this.weaponMesh);
            this.weaponMesh = null;
        }

        const w = this.weapons[index];
        const group = new THREE.Group();

        // Shared materials
        const gunMetal = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.9, roughness: 0.2 });
        const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.95, roughness: 0.15 });
        const lightMetal = new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.85, roughness: 0.25 });
        const accentMetal = new THREE.MeshStandardMaterial({ color: 0x555566, metalness: 0.8, roughness: 0.3 });
        const rubberMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.1, roughness: 0.9 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x6B4914, metalness: 0.05, roughness: 0.85 });
        const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x4a3210, metalness: 0.05, roughness: 0.9 });

        if (index === 0) {
            // === TACTICAL PISTOL ===
            // Main slide (upper receiver)
            const slide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.22), gunMetal);
            slide.position.set(0, 0.025, -0.02);
            group.add(slide);

            // Slide serrations (rear)
            for (let i = 0; i < 5; i++) {
                const serr = new THREE.Mesh(new THREE.BoxGeometry(0.057, 0.005, 0.005), darkMetal);
                serr.position.set(0, 0.04, 0.06 + i * 0.012);
                group.add(serr);
            }

            // Slide serrations (front)
            for (let i = 0; i < 3; i++) {
                const serr = new THREE.Mesh(new THREE.BoxGeometry(0.057, 0.005, 0.005), darkMetal);
                serr.position.set(0, 0.04, -0.09 + i * 0.012);
                group.add(serr);
            }

            // Lower frame / receiver
            const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.16), accentMetal);
            frame.position.set(0, -0.005, 0.01);
            group.add(frame);

            // Trigger guard
            const trigGuardFront = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.003, 0.04), gunMetal);
            trigGuardFront.position.set(0, -0.04, -0.01);
            group.add(trigGuardFront);
            const trigGuardBot = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.003, 0.06), gunMetal);
            trigGuardBot.position.set(0, -0.05, 0.01);
            group.add(trigGuardBot);

            // Trigger
            const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.025, 0.008), lightMetal);
            trigger.position.set(0, -0.03, 0.01);
            trigger.rotation.x = 0.2;
            group.add(trigger);

            // Barrel (protruding from slide)
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.08, 10), darkMetal);
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(0, 0.018, -0.17);
            group.add(barrel);

            // Muzzle crown
            const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.012, 10), lightMetal);
            muzzle.rotation.x = Math.PI / 2;
            muzzle.position.set(0, 0.018, -0.21);
            group.add(muzzle);

            // Grip (ergonomic angled)
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.1, 0.05), rubberMat);
            grip.position.set(0, -0.07, 0.05);
            grip.rotation.x = -0.25;
            group.add(grip);

            // Grip texture lines
            for (let i = 0; i < 6; i++) {
                const gripLine = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.002, 0.052), 
                    new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.2, roughness: 0.8 }));
                gripLine.position.set(0, -0.035 - i * 0.012, 0.05);
                gripLine.rotation.x = -0.25;
                group.add(gripLine);
            }

            // Grip base plate
            const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.008, 0.04), lightMetal);
            basePlate.position.set(0, -0.125, 0.065);
            basePlate.rotation.x = -0.25;
            group.add(basePlate);

            // Magazine catch button
            const magCatch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.008), lightMetal);
            magCatch.position.set(0.028, -0.005, 0.02);
            group.add(magCatch);

            // Ejection port
            const ejPort = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.03), darkMetal);
            ejPort.position.set(0.025, 0.035, 0.02);
            group.add(ejPort);

            // Rear sight
            const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.006), darkMetal);
            rearSight.position.set(0, 0.055, 0.08);
            group.add(rearSight);
            // Sight notch
            const notch = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.007), 
                new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.3, roughness: 0.5 }));
            notch.position.set(0, 0.055, 0.08);
            group.add(notch);

            // Front sight
            const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.015, 0.006), darkMetal);
            frontSight.position.set(0, 0.055, -0.1);
            group.add(frontSight);
            // Front sight dot (tritium-style)
            const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 6),
                new THREE.MeshStandardMaterial({ color: 0x44ff44, emissive: 0x44ff44, emissiveIntensity: 2 }));
            frontDot.position.set(0, 0.06, -0.1);
            group.add(frontDot);

            // Rail on top of slide
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.004, 0.08), accentMetal);
            rail.position.set(0, 0.05, -0.04);
            group.add(rail);

            // Accessory rail under frame
            const accRail = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.005, 0.04), accentMetal);
            accRail.position.set(0, -0.022, -0.03);
            group.add(accRail);
            for (let i = 0; i < 3; i++) {
                const railSlot = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, 0.003), darkMetal);
                railSlot.position.set(0, -0.022, -0.02 + i * 0.012);
                group.add(railSlot);
            }

            // Slide stop lever
            const slideStop = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.015), lightMetal);
            slideStop.position.set(-0.028, 0.005, 0.02);
            group.add(slideStop);

            // Hammer
            const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.008), gunMetal);
            hammer.position.set(0, 0.04, 0.11);
            hammer.rotation.x = -0.4;
            group.add(hammer);

            group.position.set(0.28, -0.22, -0.45);

        } else if (index === 3) {
            // === LANCER CHAINSAW — Gears signature weapon ===
            const chainsawMetal = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.9, roughness: 0.2 });
            const chainsawDark = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.95, roughness: 0.15 });
            const chainMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.95, roughness: 0.1 });
            const yellowMat = new THREE.MeshStandardMaterial({ color: 0xddaa22, emissive: 0xaa8811, emissiveIntensity: 0.5, metalness: 0.3, roughness: 0.5 });
            const cogMat = new THREE.MeshStandardMaterial({ color: 0x4466aa, metalness: 0.4, roughness: 0.6 });

            // Rifle body
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.45), chainsawMetal);
            body.position.set(0, 0, 0);
            group.add(body);

            // Upper rail
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.35), chainsawDark);
            rail.position.set(0, 0.04, -0.02);
            group.add(rail);

            // Magazine
            const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.06), chainsawDark);
            mag.position.set(0, -0.085, 0.05);
            group.add(mag);

            // Stock
            const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.12), chainsawMetal);
            stock.position.set(0, -0.01, 0.26);
            group.add(stock);
            const stockPad = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.02), rubberMat);
            stockPad.position.set(0, -0.01, 0.33);
            group.add(stockPad);

            // Barrel
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), chainsawDark);
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(0, 0.01, -0.28);
            group.add(barrel);

            // Grip
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.04), rubberMat);
            grip.position.set(0, -0.07, 0.1);
            grip.rotation.x = -0.25;
            group.add(grip);

            // === CHAINSAW BAYONET (the signature part) ===
            // Guide bar (long flat blade)
            const guideBar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.04, 0.35), chainMat);
            guideBar.position.set(0, -0.06, -0.25);
            group.add(guideBar);

            // Chain teeth along edges
            for (let i = 0; i < 12; i++) {
                const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.012), yellowMat);
                tooth.position.set(0, -0.04, -0.08 - i * 0.028);
                group.add(tooth);
                const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.012), yellowMat);
                tooth2.position.set(0, -0.08, -0.08 - i * 0.028);
                group.add(tooth2);
            }

            // Nose sprocket
            const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 8), chainMat);
            nose.rotation.z = Math.PI / 2;
            nose.position.set(0, -0.06, -0.43);
            group.add(nose);

            // Motor housing (connects to rifle)
            const motor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.06), chainsawDark);
            motor.position.set(0, -0.06, -0.04);
            group.add(motor);

            // COG emblem on side
            const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.003, 4, 8), cogMat);
            emblem.position.set(0.032, 0, 0.1);
            emblem.rotation.y = Math.PI / 2;
            group.add(emblem);

            // Warning stripes on chainsaw housing
            for (let i = 0; i < 3; i++) {
                const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.005, 0.008), yellowMat);
                stripe.position.set(0, -0.035, -0.03 - i * 0.015);
                group.add(stripe);
            }

            group.position.set(0.25, -0.32, -0.5);
            group.rotation.set(0, 0, 0);

        } else if (index === 1) {
            // === TACTICAL SHOTGUN ===
            // Main receiver body
            const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.22), gunMetal);
            receiver.position.set(0, 0, 0.05);
            group.add(receiver);

            // Barrel — main tube
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.5, 10), darkMetal);
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(0, 0.015, -0.28);
            group.add(barrel);

            // Barrel heat shield (ventilated handguard)
            const heatShield = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 0.3), accentMetal);
            heatShield.position.set(0, 0.01, -0.2);
            group.add(heatShield);
            // Heat shield vents
            for (let i = 0; i < 6; i++) {
                const vent = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.02, 0.006), darkMetal);
                vent.position.set(0, 0.01, -0.1 - i * 0.035);
                group.add(vent);
            }

            // Magazine tube (under barrel)
            const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 8), gunMetal);
            magTube.rotation.x = Math.PI / 2;
            magTube.position.set(0, -0.02, -0.22);
            group.add(magTube);
            // Magazine tube cap
            const magCap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.015, 8), lightMetal);
            magCap.rotation.x = Math.PI / 2;
            magCap.position.set(0, -0.02, -0.42);
            group.add(magCap);

            // Barrel clamp connecting barrel to mag tube
            const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.012), lightMetal);
            clamp.position.set(0, -0.003, -0.35);
            group.add(clamp);

            // Muzzle brake
            const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.03, 10), lightMetal);
            muzzle.rotation.x = Math.PI / 2;
            muzzle.position.set(0, 0.015, -0.54);
            group.add(muzzle);
            // Muzzle brake slots
            for (let i = 0; i < 4; i++) {
                const slot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.01), darkMetal);
                slot.position.set(0.015 * Math.cos(i * Math.PI/2), 0.015 + 0.015 * Math.sin(i * Math.PI/2), -0.54);
                group.add(slot);
            }

            // Pump / forend
            const pump = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.04, 0.1), rubberMat);
            pump.position.set(0, -0.015, -0.08);
            group.add(pump);
            // Pump grip ridges
            for (let i = 0; i < 5; i++) {
                const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.003, 0.1), 
                    new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.2, roughness: 0.85 }));
                ridge.position.set(0, -0.028 - i * 0.005, -0.08);
                group.add(ridge);
            }

            // Pistol grip (rear)
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.04), rubberMat);
            grip.position.set(0, -0.06, 0.13);
            grip.rotation.x = -0.22;
            group.add(grip);
            // Grip texture
            for (let i = 0; i < 5; i++) {
                const gLine = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.002, 0.042), 
                    new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.15, roughness: 0.9 }));
                gLine.position.set(0, -0.025 - i * 0.015, 0.13);
                gLine.rotation.x = -0.22;
                group.add(gLine);
            }

            // Trigger guard
            const tgFront = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.003, 0.03), gunMetal);
            tgFront.position.set(0, -0.04, 0.04);
            group.add(tgFront);
            const tgBot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.003, 0.05), gunMetal);
            tgBot.position.set(0, -0.05, 0.06);
            group.add(tgBot);
            // Trigger
            const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.02, 0.006), lightMetal);
            trigger.position.set(0, -0.03, 0.06);
            trigger.rotation.x = 0.15;
            group.add(trigger);

            // Ejection port
            const ejPort = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.045), darkMetal);
            ejPort.position.set(0.028, 0.008, 0.04);
            group.add(ejPort);

            // Stock — adjustable tactical stock
            const stockTube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 6), gunMetal);
            stockTube.rotation.x = Math.PI / 2;
            stockTube.position.set(0, 0.005, 0.24);
            group.add(stockTube);
            // Stock butt pad
            const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.02), rubberMat);
            buttPad.position.set(0, 0.005, 0.32);
            group.add(buttPad);
            // Stock cheek rest
            const cheekRest = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.06), rubberMat);
            cheekRest.position.set(0, 0.025, 0.26);
            group.add(cheekRest);

            // Top rail
            const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.004, 0.18), accentMetal);
            topRail.position.set(0, 0.035, 0);
            group.add(topRail);
            for (let i = 0; i < 8; i++) {
                const railSlot = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.005, 0.003), darkMetal);
                railSlot.position.set(0, 0.035, -0.06 + i * 0.02);
                group.add(railSlot);
            }

            // Ghost ring rear sight
            const rearSight = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 12), darkMetal);
            rearSight.position.set(0, 0.048, 0.08);
            group.add(rearSight);

            // Front sight / bead
            const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8),
                new THREE.MeshStandardMaterial({ color: 0xff4400, emissive: 0xff4400, emissiveIntensity: 1.5 }));
            frontBead.position.set(0, 0.04, -0.38);
            group.add(frontBead);

            // Side sling mount
            const slingMount = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 4, 8), gunMetal);
            slingMount.position.set(-0.03, -0.01, 0.15);
            slingMount.rotation.y = Math.PI / 2;
            group.add(slingMount);

            // Shell carrier on side (two shells)
            for (let i = 0; i < 2; i++) {
                const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6),
                    new THREE.MeshStandardMaterial({ color: 0xcc3333, metalness: 0.4, roughness: 0.6 }));
                shell.position.set(0.032, -0.015 + i * 0.02, 0.05);
                shell.rotation.z = Math.PI / 2;
                group.add(shell);
            }

            group.position.set(0.28, -0.26, -0.5);

        } else {
            // === ASSAULT RIFLE ===
            // Upper receiver
            const upperRec = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.05, 0.2), gunMetal);
            upperRec.position.set(0, 0.01, 0);
            group.add(upperRec);

            // Lower receiver
            const lowerRec = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.035, 0.15), accentMetal);
            lowerRec.position.set(0, -0.02, 0.02);
            group.add(lowerRec);

            // Magazine well lip
            const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.04), gunMetal);
            magWell.position.set(0, -0.04, 0.01);
            group.add(magWell);

            // Barrel
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.35, 10), darkMetal);
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(0, 0.012, -0.32);
            group.add(barrel);

            // Gas block
            const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.02), gunMetal);
            gasBlock.position.set(0, 0.028, -0.25);
            group.add(gasBlock);
            // Gas tube
            const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), lightMetal);
            gasTube.rotation.x = Math.PI / 2;
            gasTube.position.set(0, 0.032, -0.15);
            group.add(gasTube);

            // Handguard / rail system
            const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.22), accentMetal);
            handguard.position.set(0, 0.012, -0.2);
            group.add(handguard);
            // M-LOK slots on sides
            for (const side of [-1, 1]) {
                for (let i = 0; i < 4; i++) {
                    const mlok = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.015, 0.025), darkMetal);
                    mlok.position.set(side * 0.025, 0.012, -0.12 - i * 0.04);
                    group.add(mlok);
                }
            }
            // Top rail (full length)
            const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.4), accentMetal);
            topRail.position.set(0, 0.04, -0.08);
            group.add(topRail);
            for (let i = 0; i < 18; i++) {
                const railSlot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.003), darkMetal);
                railSlot.position.set(0, 0.04, 0.08 - i * 0.02);
                group.add(railSlot);
            }

            // Flash hider / muzzle device
            const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.04, 10), lightMetal);
            flashHider.rotation.x = Math.PI / 2;
            flashHider.position.set(0, 0.012, -0.51);
            group.add(flashHider);
            // Flash hider prongs
            for (let i = 0; i < 3; i++) {
                const prong = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.02), lightMetal);
                const a = (i / 3) * Math.PI * 2;
                prong.position.set(0.012 * Math.cos(a), 0.012 + 0.012 * Math.sin(a), -0.52);
                group.add(prong);
            }

            // Optic / Red dot sight
            const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.01, 0.03), darkMetal);
            opticBase.position.set(0, 0.05, -0.01);
            group.add(opticBase);
            const opticBody = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.04), darkMetal);
            opticBody.position.set(0, 0.065, -0.01);
            group.add(opticBody);
            // Lens (front)
            const lensFront = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.003, 8),
                new THREE.MeshStandardMaterial({ color: 0x4488ff, transparent: true, opacity: 0.4, metalness: 0.9 }));
            lensFront.rotation.x = Math.PI / 2;
            lensFront.position.set(0, 0.065, -0.032);
            group.add(lensFront);
            // Red dot emitter
            const redDot = new THREE.Mesh(new THREE.SphereGeometry(0.002, 6, 6),
                new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 5 }));
            redDot.position.set(0, 0.065, -0.015);
            group.add(redDot);
            // Brightness knob
            const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 6), lightMetal);
            knob.rotation.z = Math.PI / 2;
            knob.position.set(0.015, 0.075, -0.01);
            group.add(knob);

            // Curved magazine
            const mag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.04), 
                new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.7, roughness: 0.35 }));
            mag.position.set(0, -0.09, 0.01);
            mag.rotation.x = -0.08;
            group.add(mag);
            // Magazine base plate
            const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.042), lightMetal);
            magBase.position.set(0, -0.15, 0.015);
            group.add(magBase);
            // Magazine catch
            const magCatch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.01), lightMetal);
            magCatch.position.set(0.025, -0.035, 0.01);
            group.add(magCatch);

            // Trigger guard with winter trigger guard
            const tgFront = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.03), gunMetal);
            tgFront.position.set(0, -0.04, 0.04);
            group.add(tgFront);
            const tgBot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.003, 0.04), gunMetal);
            tgBot.position.set(0, -0.05, 0.06);
            group.add(tgBot);
            // Trigger
            const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.018, 0.005), lightMetal);
            trigger.position.set(0, -0.035, 0.055);
            trigger.rotation.x = 0.15;
            group.add(trigger);

            // Pistol grip
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.08, 0.035), rubberMat);
            grip.position.set(0, -0.06, 0.1);
            grip.rotation.x = -0.25;
            group.add(grip);
            for (let i = 0; i < 4; i++) {
                const gLine = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.002, 0.037), 
                    new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.15, roughness: 0.9 }));
                gLine.position.set(0, -0.03 - i * 0.013, 0.1);
                gLine.rotation.x = -0.25;
                group.add(gLine);
            }
            // Grip bottom cap
            const gripCap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.006, 0.032), lightMetal);
            gripCap.position.set(0, -0.1, 0.11);
            gripCap.rotation.x = -0.25;
            group.add(gripCap);

            // Forward grip (angled)
            const fwdGrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.05, 0.02), rubberMat);
            fwdGrip.position.set(0, -0.03, -0.2);
            fwdGrip.rotation.x = -0.15;
            group.add(fwdGrip);

            // Collapsed stock (buffer tube + adjustable)
            const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.18, 6), gunMetal);
            bufferTube.rotation.x = Math.PI / 2;
            bufferTube.position.set(0, 0.005, 0.2);
            group.add(bufferTube);
            // Stock body
            const stockBody = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.08), rubberMat);
            stockBody.position.set(0, 0.005, 0.28);
            group.add(stockBody);
            // Stock butt pad
            const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.05, 0.008), rubberMat);
            buttPad.position.set(0, 0.005, 0.32);
            group.add(buttPad);
            // Stock adjustment lever
            const adjLever = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.015), lightMetal);
            adjLever.position.set(0, -0.02, 0.25);
            group.add(adjLever);

            // Ejection port cover
            const ejPort = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.022, 0.032), darkMetal);
            ejPort.position.set(0.025, 0.02, 0.03);
            group.add(ejPort);
            // Forward assist
            const fwdAssist = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.01, 6), lightMetal);
            fwdAssist.rotation.z = Math.PI / 2;
            fwdAssist.position.set(0.027, 0.018, 0.06);
            group.add(fwdAssist);

            // Charging handle
            const chHandle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.015), lightMetal);
            chHandle.position.set(0, 0.035, 0.1);
            group.add(chHandle);

            // Bolt catch
            const boltCatch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.006), lightMetal);
            boltCatch.position.set(-0.025, -0.015, 0.04);
            group.add(boltCatch);

            // Selector switch
            const selector = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.01, 0.008), lightMetal);
            selector.position.set(-0.025, 0.0, 0.06);
            group.add(selector);

            // Sling mount (rear)
            const slingRear = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.008), gunMetal);
            slingRear.position.set(0, -0.01, 0.16);
            group.add(slingRear);

            group.position.set(0.26, -0.22, -0.48);
        }

        this.weaponMesh = group;
        this.weaponGroup.add(group);
    },

    switchWeapon(index) {
        if (index < 0 || index >= this.weapons.length) return;
        if (index === this.currentWeapon) return;
        if (this.isReloading) return;
        this.currentWeapon = index;
        this._buildWeaponModel(index);
        this.shootTimer = 0.15; // Small delay on switch
    },

    getWeapon() {
        return this.weapons[this.currentWeapon];
    },

    shoot(camera, enemies) {
        const w = this.getWeapon();
        if (this.isReloading) return [];
        if (this.shootTimer > 0) return [];
        if (w.ammo <= 0 && !w.melee) {
            AudioManager.play('empty', 0.5);
            if (w.reserve > 0) this.reload();
            return [];
        }

        if (!w.melee) w.ammo--;
        this.shootTimer = w.fireRate;
        this.totalShots++;
        this.recoilOffset = w.recoil;

        // Audio
        AudioManager.play(w.sound);
        
        // Muzzle flash (skip for chainsaw)
        if (!w.melee) this.muzzleFlash.material.opacity = 1.0;

        // Screen shake
        UTILS.addScreenShake(w.recoil * 2);

        // Raycast
        const hits = [];
        const pellets = w.pellets || 1;
        
        // Get world-space position and orientation of the camera
        // (camera is nested: yawObject > pitchObject > camera)
        const worldPos = new THREE.Vector3();
        camera.getWorldPosition(worldPos);
        const worldQuat = new THREE.Quaternion();
        camera.getWorldQuaternion(worldQuat);

        for (let p = 0; p < pellets; p++) {
            const dir = new THREE.Vector3(0, 0, -1);
            dir.x += (Math.random() - 0.5) * w.spread;
            dir.y += (Math.random() - 0.5) * w.spread;
            dir.applyQuaternion(worldQuat);
            dir.normalize();

            const origin = worldPos.clone();

            // Check enemy hits first
            let hitEnemy = false;
            for (const enemy of enemies) {
                if (!enemy.alive) continue;
                // Use hit center offset to account for model height
                const hitCenter = enemy.mesh.position.clone();
                hitCenter.y += (enemy.hitYOffset || 0);
                const toEnemy = hitCenter.clone().sub(origin);
                const projLen = toEnemy.dot(dir);
                if (projLen < 0 || projLen > w.range) continue;
                const closest = origin.clone().add(dir.clone().multiplyScalar(projLen));
                const dist = closest.distanceTo(hitCenter);
                if (dist < enemy.radius) {
                    hits.push({
                        type: 'enemy',
                        enemy: enemy,
                        point: closest,
                        distance: projLen,
                        damage: w.damage
                    });
                    hitEnemy = true;
                    this.totalHits++;
                    break;
                }
            }

            // Check wall hits
            if (!hitEnemy) {
                const wallHit = Physics.raycast(origin, dir, w.range, ['enemy', 'pickup']);
                if (wallHit) {
                    hits.push({
                        type: 'wall',
                        point: wallHit.point,
                        distance: wallHit.distance
                    });
                    // Bullet impact effect
                    this._createBulletImpact(wallHit.point);
                }
            }
        }

        // Auto-reload when empty
        if (w.ammo <= 0 && w.reserve > 0 && !w.melee) {
            setTimeout(() => this.reload(), 300);
        }

        return hits;
    },

    reload() {
        const w = this.getWeapon();
        if (this.isReloading) return;
        if (w.ammo >= w.maxAmmo || w.reserve <= 0) return;
        
        this.isReloading = true;
        this.reloadTimer = w.reloadTime;
        AudioManager.play('reload');
    },

    addAmmo(amount) {
        const w = this.getWeapon();
        w.reserve = Math.min(w.reserve + amount, w.maxReserve);
    },

    update(dt) {
        // Shoot timer
        if (this.shootTimer > 0) this.shootTimer -= dt;

        // Reload timer
        if (this.isReloading) {
            this.reloadTimer -= dt;
            if (this.reloadTimer <= 0) {
                const w = this.getWeapon();
                const needed = w.maxAmmo - w.ammo;
                const available = Math.min(needed, w.reserve);
                w.ammo += available;
                w.reserve -= available;
                this.isReloading = false;
            }
        }

        // Muzzle flash fade
        if (this.muzzleFlash.material.opacity > 0) {
            this.muzzleFlash.material.opacity -= dt * 15;
            if (this.muzzleFlash.material.opacity < 0) this.muzzleFlash.material.opacity = 0;
        }

        // Weapon sway and bob
        this.swayTime += dt;
        if (this.weaponMesh) {
            const baseY = this.weaponMesh.position.y;
            // Subtle idle sway
            this.weaponMesh.rotation.z = Math.sin(this.swayTime * 1.5) * 0.005;
            this.weaponMesh.rotation.x = Math.sin(this.swayTime * 2) * 0.003;
            
            // Recoil recovery
            if (this.recoilOffset > 0.01) {
                this.weaponMesh.rotation.x -= this.recoilOffset * 0.3;
                this.weaponMesh.position.z += this.recoilOffset * 0.05;
                this.recoilOffset *= Math.exp(-12 * dt);
            } else {
                this.recoilOffset = 0;
            }
        }
    },

    _createBulletImpact(point) {
        // Small particle burst at impact point
        const particleCount = 5;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = point.x + (Math.random() - 0.5) * 0.2;
            positions[i * 3 + 1] = point.y + (Math.random() - 0.5) * 0.2;
            positions[i * 3 + 2] = point.z + (Math.random() - 0.5) * 0.2;
        }
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({ color: 0xffaa44, size: 0.05, transparent: true, opacity: 1 });
        const particles = new THREE.Points(geo, mat);
        this.scene.add(particles);

        // Remove after a short time
        const startTime = Date.now();
        const animate = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            mat.opacity = 1 - elapsed * 3;
            if (elapsed < 0.35) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(particles);
                geo.dispose();
                mat.dispose();
            }
        };
        animate();
    },

    getAccuracy() {
        if (this.totalShots === 0) return 0;
        return Math.round((this.totalHits / this.totalShots) * 100);
    },

    reset() {
        this.totalShots = 0;
        this.totalHits = 0;
        this.isReloading = false;
        this.shootTimer = 0;
        this.currentWeapon = 0;
        // Reset all ammo
        for (const w of this.weapons) {
            w.ammo = w.maxAmmo;
            w.reserve = w.maxReserve;
        }
        if (this.weaponGroup) {
            this._buildWeaponModel(0);
        }
    }
};
