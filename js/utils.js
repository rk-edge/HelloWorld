// ============================================================
// UTILS.JS — Utility functions and constants
// ============================================================

const UTILS = {
    // Constants
    DEG2RAD: Math.PI / 180,
    RAD2DEG: 180 / Math.PI,
    GRAVITY: -20,
    
    // Random number between min and max
    rand(min, max) {
        return Math.random() * (max - min) + min;
    },

    // Random integer between min and max (inclusive)
    randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // Clamp value between min and max
    clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    },

    // Linear interpolation
    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    // Smooth damping
    damp(a, b, lambda, dt) {
        return UTILS.lerp(a, b, 1 - Math.exp(-lambda * dt));
    },

    // Distance between two 3D points
    distance(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    },

    // Distance 2D (xz plane)
    distance2D(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dz * dz);
    },

    // Create a simple procedural texture
    createProceduralTexture(width, height, drawFn) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        drawFn(ctx, width, height);
        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    },

    // Generate a noise-like pattern
    noise2D(x, y) {
        const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        return n - Math.floor(n);
    },

    // Format time as M:SS
    formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    },

    // Ease in-out cubic
    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    },

    // Create box geometry with material
    createBox(w, h, d, material, x = 0, y = 0, z = 0) {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mesh = new THREE.Mesh(geo, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
    },

    // Screen shake state
    shakeAmount: 0,
    shakeDecay: 5,

    addScreenShake(amount) {
        this.shakeAmount = Math.max(this.shakeAmount, amount);
    },

    updateScreenShake(dt, camera) {
        if (this.shakeAmount > 0.01) {
            camera.position.x += (Math.random() - 0.5) * this.shakeAmount * 0.1;
            camera.position.y += (Math.random() - 0.5) * this.shakeAmount * 0.05;
            this.shakeAmount *= Math.exp(-this.shakeDecay * dt);
        } else {
            this.shakeAmount = 0;
        }
    }
};

// Texture Library — procedural textures for materials
const TEXTURES = {
    // Concrete floor texture
    concrete() {
        return UTILS.createProceduralTexture(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#5a5a5a';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 8000; i++) {
                const x = Math.random() * w;
                const y = Math.random() * h;
                const g = 70 + Math.random() * 40;
                ctx.fillStyle = `rgb(${g},${g},${g})`;
                ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
            }
            // Subtle cracks
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 5; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random() * w, Math.random() * h);
                for (let j = 0; j < 4; j++) {
                    ctx.lineTo(Math.random() * w, Math.random() * h);
                }
                ctx.stroke();
            }
        });
    },

    // Metal panel texture
    metal() {
        return UTILS.createProceduralTexture(256, 256, (ctx, w, h) => {
            const gradient = ctx.createLinearGradient(0, 0, w, h);
            gradient.addColorStop(0, '#4a4a5a');
            gradient.addColorStop(0.5, '#5a5a6a');
            gradient.addColorStop(1, '#3a3a4a');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            // Rivets
            ctx.fillStyle = '#6a6a7a';
            for (let x = 16; x < w; x += 64) {
                for (let y = 16; y < h; y += 64) {
                    ctx.beginPath();
                    ctx.arc(x, y, 3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            // Panel lines
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.lineWidth = 2;
            ctx.strokeRect(8, 8, w - 16, h - 16);
            ctx.strokeRect(w/2 - 1, 8, 2, h - 16);
        });
    },

    // Brick wall texture
    brick() {
        return UTILS.createProceduralTexture(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(0, 0, w, h);
            const brickW = 64, brickH = 32;
            for (let row = 0; row < h / brickH; row++) {
                const offset = (row % 2) * brickW / 2;
                for (let col = -1; col < w / brickW + 1; col++) {
                    const x = col * brickW + offset;
                    const y = row * brickH;
                    const r = 120 + Math.random() * 40;
                    const g = 50 + Math.random() * 30;
                    const b = 20 + Math.random() * 20;
                    ctx.fillStyle = `rgb(${r},${g},${b})`;
                    ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
                }
            }
            // Noise
            for (let i = 0; i < 3000; i++) {
                const x = Math.random() * w;
                const y = Math.random() * h;
                ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`;
                ctx.fillRect(x, y, 2, 2);
            }
        });
    },

    // Sci-fi panel with glow
    sciFi() {
        return UTILS.createProceduralTexture(256, 256, (ctx, w, h) => {
            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(0, 0, w, h);
            // Grid lines
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
            ctx.lineWidth = 1;
            for (let i = 0; i < w; i += 32) {
                ctx.beginPath();
                ctx.moveTo(i, 0); ctx.lineTo(i, h);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, i); ctx.lineTo(w, i);
                ctx.stroke();
            }
            // Glow accents
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.6)';
            ctx.lineWidth = 2;
            ctx.strokeRect(4, 4, w - 8, h - 8);
            // Center glow
            const grd = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/3);
            grd.addColorStop(0, 'rgba(16, 185, 129, 0.1)');
            grd.addColorStop(1, 'transparent');
            ctx.fillStyle = grd;
            ctx.fillRect(0, 0, w, h);
        });
    },

    // Rubble/dirt texture
    dirt() {
        return UTILS.createProceduralTexture(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#5a4a3a';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 10000; i++) {
                const x = Math.random() * w;
                const y = Math.random() * h;
                const r = 70 + Math.random() * 50;
                const g = 55 + Math.random() * 40;
                const b = 35 + Math.random() * 30;
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x, y, Math.random() * 4 + 1, Math.random() * 4 + 1);
            }
        });
    },

    // Glowing alien surface
    alien() {
        return UTILS.createProceduralTexture(256, 256, (ctx, w, h) => {
            ctx.fillStyle = '#0a0a1a';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 20; i++) {
                const cx = Math.random() * w;
                const cy = Math.random() * h;
                const r = 20 + Math.random() * 60;
                const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
                grd.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
                grd.addColorStop(1, 'transparent');
                ctx.fillStyle = grd;
                ctx.fillRect(0, 0, w, h);
            }
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 15; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random() * w, Math.random() * h);
                ctx.bezierCurveTo(
                    Math.random() * w, Math.random() * h,
                    Math.random() * w, Math.random() * h,
                    Math.random() * w, Math.random() * h
                );
                ctx.stroke();
            }
        });
    },

    // === GEARS OF WAR TEXTURES ===

    // Imulsion — glowing yellow-amber liquid
    imulsion() {
        return UTILS.createProceduralTexture(256, 256, (ctx, w, h) => {
            ctx.fillStyle = '#1a1500';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 30; i++) {
                const cx = Math.random() * w;
                const cy = Math.random() * h;
                const r = 15 + Math.random() * 50;
                const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
                grd.addColorStop(0, 'rgba(255, 200, 0, 0.35)');
                grd.addColorStop(0.5, 'rgba(200, 150, 0, 0.15)');
                grd.addColorStop(1, 'transparent');
                ctx.fillStyle = grd;
                ctx.fillRect(0, 0, w, h);
            }
            ctx.strokeStyle = 'rgba(255, 220, 50, 0.12)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 10; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random() * w, Math.random() * h);
                ctx.bezierCurveTo(Math.random()*w, Math.random()*h, Math.random()*w, Math.random()*h, Math.random()*w, Math.random()*h);
                ctx.stroke();
            }
        });
    },

    // Gothic stone — Locust architecture  
    gothicStone() {
        return UTILS.createProceduralTexture(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#3a3530';
            ctx.fillRect(0, 0, w, h);
            // Stone block pattern
            const blockH = 64, blockW = 128;
            for (let row = 0; row < h / blockH; row++) {
                const offset = (row % 2) * blockW / 2;
                for (let col = -1; col < w / blockW + 1; col++) {
                    const x = col * blockW + offset;
                    const y = row * blockH;
                    const v = 45 + Math.random() * 25;
                    ctx.fillStyle = `rgb(${v+5},${v},${v-5})`;
                    ctx.fillRect(x + 2, y + 2, blockW - 4, blockH - 4);
                }
            }
            // Cracks & weathering
            ctx.strokeStyle = 'rgba(0,0,0,0.2)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 8; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random()*w, Math.random()*h);
                for (let j = 0; j < 5; j++) ctx.lineTo(Math.random()*w, Math.random()*h);
                ctx.stroke();
            }
            // Moss stains
            for (let i = 0; i < 15; i++) {
                const grd = ctx.createRadialGradient(Math.random()*w, Math.random()*h, 0, Math.random()*w, Math.random()*h, 20+Math.random()*30);
                grd.addColorStop(0, 'rgba(30,50,20,0.15)');
                grd.addColorStop(1, 'transparent');
                ctx.fillStyle = grd;
                ctx.fillRect(0, 0, w, h);
            }
        });
    },

    // Rusted metal — post-apocalyptic  
    rustedMetal() {
        return UTILS.createProceduralTexture(256, 256, (ctx, w, h) => {
            const gradient = ctx.createLinearGradient(0, 0, w, h);
            gradient.addColorStop(0, '#4a3a2a');
            gradient.addColorStop(0.5, '#5a4030');
            gradient.addColorStop(1, '#3a2a1a');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, w, h);
            // Rust spots
            for (let i = 0; i < 300; i++) {
                const r = 80 + Math.random() * 80;
                const g = 40 + Math.random() * 50;
                const b = 10 + Math.random() * 30;
                ctx.fillStyle = `rgba(${r},${g},${b},0.4)`;
                ctx.fillRect(Math.random()*w, Math.random()*h, 2+Math.random()*6, 2+Math.random()*6);
            }
            // Rivets
            ctx.fillStyle = '#6a5a4a';
            for (let x = 16; x < w; x += 64) {
                for (let y = 16; y < h; y += 64) {
                    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI*2); ctx.fill();
                }
            }
        });
    },

    // War-torn asphalt
    asphalt() {
        return UTILS.createProceduralTexture(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#2a2a2a';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 12000; i++) {
                const v = 30 + Math.random() * 35;
                ctx.fillStyle = `rgb(${v},${v},${v})`;
                ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*3+1, Math.random()*3+1);
            }
            // Cracks
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) {
                ctx.beginPath();
                let cx = Math.random()*w, cy = Math.random()*h;
                ctx.moveTo(cx, cy);
                for (let j = 0; j < 6; j++) {
                    cx += (Math.random()-0.5)*80;
                    cy += (Math.random()-0.5)*80;
                    ctx.lineTo(cx, cy);
                }
                ctx.stroke();
            }
        });
    },

    // Locust cavern rock
    cavernRock() {
        return UTILS.createProceduralTexture(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 8000; i++) {
                const v = 25 + Math.random() * 40;
                ctx.fillStyle = `rgb(${v+3},${v},${v-2})`;
                ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*5+1, Math.random()*5+1);
            }
            // Mineral veins
            ctx.strokeStyle = 'rgba(160,130,60,0.12)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 8; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random()*w, Math.random()*h);
                ctx.bezierCurveTo(Math.random()*w, Math.random()*h, Math.random()*w, Math.random()*h, Math.random()*w, Math.random()*h);
                ctx.stroke();
            }
        });
    }
};

// Material Library
const MATERIALS = {
    cache: {},
    get(name) {
        if (this.cache[name]) return this.cache[name];
        let mat;
        switch (name) {
            case 'concrete':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.concrete(), roughness: 0.9, metalness: 0.1 
                });
                mat.map.repeat.set(4, 4);
                break;
            case 'concrete_wall':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.concrete(), roughness: 0.85, metalness: 0.05 
                });
                mat.map.repeat.set(2, 1);
                break;
            case 'metal':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.metal(), roughness: 0.4, metalness: 0.8 
                });
                break;
            case 'metal_dark':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.metal(), roughness: 0.5, metalness: 0.7, color: 0x333344 
                });
                break;
            case 'brick':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.brick(), roughness: 0.85, metalness: 0.05 
                });
                break;
            case 'scifi':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.sciFi(), roughness: 0.3, metalness: 0.6, 
                    emissiveMap: TEXTURES.sciFi(), emissive: 0x10b981, emissiveIntensity: 0.3
                });
                break;
            case 'dirt':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.dirt(), roughness: 0.95, metalness: 0.0 
                });
                mat.map.repeat.set(8, 8);
                break;
            case 'alien':
                mat = new THREE.MeshStandardMaterial({ 
                    map: TEXTURES.alien(), roughness: 0.4, metalness: 0.3,
                    emissiveMap: TEXTURES.alien(), emissive: 0x10b981, emissiveIntensity: 0.5 
                });
                break;
            case 'crate':
                mat = new THREE.MeshStandardMaterial({ 
                    color: 0x8B6914, roughness: 0.8, metalness: 0.1 
                });
                break;
            case 'glass':
                mat = new THREE.MeshStandardMaterial({ 
                    color: 0x88ccff, transparent: true, opacity: 0.3, 
                    roughness: 0.1, metalness: 0.9 
                });
                break;
            case 'emissive_green':
                mat = new THREE.MeshStandardMaterial({
                    color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 2,
                    roughness: 0.3, metalness: 0.5
                });
                break;
            case 'emissive_red':
                mat = new THREE.MeshStandardMaterial({
                    color: 0xff3333, emissive: 0xff3333, emissiveIntensity: 1.5,
                    roughness: 0.3, metalness: 0.5
                });
                break;
            case 'emissive_blue':
                mat = new THREE.MeshStandardMaterial({
                    color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1,
                    roughness: 0.3, metalness: 0.5
                });
                break;
            // === GEARS OF WAR MATERIALS ===
            case 'imulsion':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.imulsion(), color: 0xffcc00,
                    emissive: 0xffaa00, emissiveIntensity: 1.5,
                    transparent: true, opacity: 0.85,
                    roughness: 0.2, metalness: 0.3
                });
                break;
            case 'gothic_stone':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.gothicStone(), roughness: 0.9, metalness: 0.05
                });
                mat.map.repeat.set(2, 2);
                break;
            case 'gothic_stone_wall':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.gothicStone(), roughness: 0.85, metalness: 0.05
                });
                mat.map.repeat.set(3, 1);
                break;
            case 'rusted_metal':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.rustedMetal(), roughness: 0.7, metalness: 0.6
                });
                break;
            case 'asphalt':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.asphalt(), roughness: 0.95, metalness: 0.0
                });
                mat.map.repeat.set(6, 6);
                break;
            case 'cavern_rock':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.cavernRock(), roughness: 0.95, metalness: 0.05
                });
                mat.map.repeat.set(4, 4);
                break;
            case 'cavern_wall':
                mat = new THREE.MeshStandardMaterial({
                    map: TEXTURES.cavernRock(), roughness: 0.9, metalness: 0.05
                });
                mat.map.repeat.set(2, 1);
                break;
            case 'cog_metal':
                mat = new THREE.MeshStandardMaterial({
                    color: 0x3a4550, roughness: 0.5, metalness: 0.7
                });
                break;
            case 'locust_bone':
                mat = new THREE.MeshStandardMaterial({
                    color: 0x8a7a60, roughness: 0.8, metalness: 0.1
                });
                break;
            case 'emissive_imulsion':
                mat = new THREE.MeshStandardMaterial({
                    color: 0xffcc00, emissive: 0xffaa00, emissiveIntensity: 2.5,
                    roughness: 0.2, metalness: 0.3
                });
                break;
            default:
                mat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.7 });
        }
        this.cache[name] = mat;
        return mat;
    }
};
