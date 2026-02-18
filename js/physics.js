// ============================================================
// PHYSICS.JS — Collision detection and response
// ============================================================

const Physics = {
    colliders: [],      // Array of { type, mesh, min, max, ... }
    pickups: [],        // Health/ammo pickups

    reset() {
        this.colliders = [];
        this.pickups = [];
    },

    // Add AABB collider from a mesh
    addBoxCollider(mesh, tag = 'wall') {
        mesh.geometry.computeBoundingBox();
        const bb = mesh.geometry.boundingBox.clone();
        bb.translate(mesh.position);
        // Apply scale
        const min = new THREE.Vector3(
            mesh.position.x + bb.min.x * mesh.scale.x - mesh.position.x * mesh.scale.x,
            mesh.position.y + bb.min.y * mesh.scale.y - mesh.position.y * mesh.scale.y,
            mesh.position.z + bb.min.z * mesh.scale.z - mesh.position.z * mesh.scale.z
        );
        // Simpler approach: use world bounding box
        const box = new THREE.Box3().setFromObject(mesh);
        this.colliders.push({
            type: 'box',
            tag: tag,
            box: box,
            mesh: mesh
        });
        return this.colliders.length - 1;
    },

    // Add a generic AABB collider
    addAABB(minVec, maxVec, tag = 'wall') {
        const box = new THREE.Box3(minVec, maxVec);
        this.colliders.push({ type: 'box', tag, box, mesh: null });
        return this.colliders.length - 1;
    },

    // Check if a sphere intersects any collider
    sphereCollision(center, radius, excludeTags = []) {
        const sphere = new THREE.Sphere(center, radius);
        const results = [];
        for (const col of this.colliders) {
            if (excludeTags.includes(col.tag)) continue;
            if (col.type === 'box' && col.box.intersectsSphere(sphere)) {
                results.push(col);
            }
        }
        return results;
    },

    // Resolve player collision with walls (slide along walls)
    resolvePlayerCollision(position, radius, velocity) {
        const playerMin = new THREE.Vector3(
            position.x - radius, position.y - 0.9, position.z - radius
        );
        const playerMax = new THREE.Vector3(
            position.x + radius, position.y + 0.9, position.z + radius
        );
        const playerBox = new THREE.Box3(playerMin, playerMax);

        for (const col of this.colliders) {
            if (col.tag === 'pickup' || col.tag === 'enemy') continue;
            if (col.type === 'box' && playerBox.intersectsBox(col.box)) {
                // Push out of collision
                const overlap = new THREE.Box3();
                overlap.copy(playerBox).intersect(col.box);
                
                const overlapSize = new THREE.Vector3();
                overlap.getSize(overlapSize);

                // Find smallest overlap axis
                if (overlapSize.x < overlapSize.z && overlapSize.x < overlapSize.y) {
                    // Push on X
                    if (position.x < (col.box.min.x + col.box.max.x) / 2) {
                        position.x -= overlapSize.x;
                    } else {
                        position.x += overlapSize.x;
                    }
                    velocity.x = 0;
                } else if (overlapSize.z < overlapSize.x && overlapSize.z < overlapSize.y) {
                    // Push on Z
                    if (position.z < (col.box.min.z + col.box.max.z) / 2) {
                        position.z -= overlapSize.z;
                    } else {
                        position.z += overlapSize.z;
                    }
                    velocity.z = 0;
                } else {
                    // Push on Y
                    if (position.y < (col.box.min.y + col.box.max.y) / 2) {
                        position.y -= overlapSize.y;
                        velocity.y = 0;
                    } else {
                        position.y += overlapSize.y;
                        velocity.y = 0;
                    }
                }

                // Recompute player box
                playerMin.set(position.x - radius, position.y - 0.9, position.z - radius);
                playerMax.set(position.x + radius, position.y + 0.9, position.z + radius);
                playerBox.set(playerMin, playerMax);
            }
        }
        return position;
    },

    // Raycast against colliders
    raycast(origin, direction, maxDist = 100, excludeTags = []) {
        const ray = new THREE.Ray(origin, direction.clone().normalize());
        let closest = null;
        let closestDist = maxDist;

        for (const col of this.colliders) {
            if (excludeTags.includes(col.tag)) continue;
            if (col.type === 'box') {
                const hit = new THREE.Vector3();
                if (ray.intersectBox(col.box, hit)) {
                    const dist = origin.distanceTo(hit);
                    if (dist < closestDist) {
                        closestDist = dist;
                        closest = { collider: col, point: hit.clone(), distance: dist };
                    }
                }
            }
        }
        return closest;
    },

    // Add pickup item
    addPickup(position, type, amount, mesh) {
        const pickup = {
            position: position.clone(),
            type: type,       // 'health' or 'ammo'
            amount: amount,
            mesh: mesh,
            collected: false,
            respawnTimer: 0,
            respawnDelay: 15 // seconds
        };
        this.pickups.push(pickup);
        return pickup;
    },

    // Check pickup collisions with player
    checkPickups(playerPos, playerRadius) {
        const collected = [];
        for (const p of this.pickups) {
            if (p.collected) continue;
            const dist = UTILS.distance2D(playerPos, p.position);
            if (dist < playerRadius + 0.8) {
                collected.push(p);
                p.collected = true;
                p.respawnTimer = p.respawnDelay;
                if (p.mesh) p.mesh.visible = false;
            }
        }
        return collected;
    },

    // Update pickup respawns
    updatePickups(dt) {
        for (const p of this.pickups) {
            if (p.collected) {
                p.respawnTimer -= dt;
                if (p.respawnTimer <= 0) {
                    p.collected = false;
                    if (p.mesh) p.mesh.visible = true;
                }
            } else if (p.mesh) {
                // Rotate and bob pickups
                p.mesh.rotation.y += dt * 2;
                p.mesh.position.y = p.position.y + Math.sin(Date.now() * 0.003) * 0.15;
            }
        }
    }
};
