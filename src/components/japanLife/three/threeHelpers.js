import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { buildHumanoid3D, animateHumanoidWalk } from './characterBuilder3D';

/**
 * Reusable Three.js Primitives, Soft Rounded Geometry Builders & Sliding Collision Engine
 * for Tadaima Tokyo 3D. Strictly zero purple/violet/indigo hex colors.
 */

// =========================================================================
// 1. ROUNDED GEOMETRY & SOLID COLLISION PHYSICS ENGINE
// =========================================================================

/** Creates a lightweight bevelled RoundedBoxGeometry with safe clamped corner radius */
export const makeRoundedBox = (w, h, d, radius = 0.05, segments = 3) => {
    const safeR = Math.min(radius, w * 0.44, h * 0.44, d * 0.44);
    return new RoundedBoxGeometry(w, h, d, segments, Math.max(0.004, safeR));
};

/** Registers a solid AABB box obstacle centered at (cx, cz) with size (width, depth) */
export const addBoxCollider = (colliders, cx, cz, width, depth, pad = 0.04) => {
    if (!colliders) return;
    colliders.push({
        type: 'box',
        minX: cx - width / 2 - pad,
        maxX: cx + width / 2 + pad,
        minZ: cz - depth / 2 - pad,
        maxZ: cz + depth / 2 + pad,
    });
};

/** Registers a solid circular obstacle (pillar, NPC, round table, potted plant) */
export const addCircleCollider = (colliders, cx, cz, radius) => {
    if (!colliders) return;
    colliders.push({ type: 'circle', x: cx, z: cz, r: radius });
};

/**
 * Smooth iterative Circle-vs-AABB & Circle-vs-Circle sliding collision resolver.
 * Prevents the player from ever walking through desks, counters, walls, pillars, or NPCs
 * while allowing smooth wall/furniture sliding with zero snagging.
 */
export const resolveCollisionXZ = (x, z, playerRadius, bounds, colliders = []) => {
    let rx = x;
    let rz = z;

    for (let iter = 0; iter < 4; iter++) {
        // Clamp to room walkable boundaries
        if (bounds) {
            rx = Math.max(bounds.minX, Math.min(bounds.maxX, rx));
            rz = Math.max(bounds.minZ, Math.min(bounds.maxZ, rz));
        }

        for (let i = 0; i < colliders.length; i++) {
            const c = colliders[i];
            if (c.type === 'circle') {
                const dx = rx - c.x;
                const dz = rz - c.z;
                const minDist = playerRadius + c.r;
                const distSq = dx * dx + dz * dz;
                if (distSq < minDist * minDist) {
                    const dist = Math.sqrt(distSq);
                    if (dist > 0.0001) {
                        const push = minDist - dist;
                        rx += (dx / dist) * push;
                        rz += (dz / dist) * push;
                    } else {
                        rz += minDist;
                    }
                }
            } else {
                // Closest point on AABB to circle center
                const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
                const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
                const dx = rx - closestX;
                const dz = rz - closestZ;
                const distSq = dx * dx + dz * dz;

                if (distSq < playerRadius * playerRadius) {
                    if (distSq > 0.000001) {
                        const dist = Math.sqrt(distSq);
                        const push = playerRadius - dist;
                        rx += (dx / dist) * push;
                        rz += (dz / dist) * push;
                    } else {
                        // Circle center is inside the AABB — push out along shallowest edge
                        const penLeft = Math.abs(rx - c.minX);
                        const penRight = Math.abs(c.maxX - rx);
                        const penTop = Math.abs(rz - c.minZ);
                        const penBottom = Math.abs(c.maxZ - rz);
                        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
                        if (minPen === penLeft) rx = c.minX - playerRadius;
                        else if (minPen === penRight) rx = c.maxX + playerRadius;
                        else if (minPen === penTop) rz = c.minZ - playerRadius;
                        else rz = c.maxZ + playerRadius;
                    }
                }
            }
        }
    }

    if (bounds) {
        rx = Math.max(bounds.minX, Math.min(bounds.maxX, rx));
        rz = Math.max(bounds.minZ, Math.min(bounds.maxZ, rz));
    }
    return { x: rx, z: rz };
};

// =========================================================================
// 2. CRISP PROCEDURAL TEXTURES (SIGNS, WOOD, TATAMI, FLOOR TILES)
// =========================================================================

const drawRoundRect = (ctx, x, y, w, h, r) => {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
};

export const createSignTexture = ({
    text = '',
    subtext = '',
    bg = '#0f172a',
    fg = '#facc15',
    subFg = '#e2e8f0',
    border = null,
    width = 512,
    height = 192,
    fontSize = 62,
}) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    if (border) {
        drawRoundRect(ctx, 8, 8, width - 16, height - 16, 22);
        ctx.strokeStyle = border;
        ctx.lineWidth = 9;
        ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.font = `900 ${fontSize}px "Noto Sans JP", "Inter", sans-serif`;
    ctx.fillText(text, width / 2, subtext ? height * 0.4 : height * 0.52);

    if (subtext) {
        ctx.fillStyle = subFg;
        ctx.font = `700 ${Math.round(fontSize * 0.42)}px "Inter", "Noto Sans JP", sans-serif`;
        ctx.fillText(subtext, width / 2, height * 0.74);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
};

export const createCheckerTexture = (colorA = '#cbd5e1', colorB = '#b8c4d4', tiles = 8) => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const step = size / tiles;

    for (let y = 0; y < tiles; y++) {
        for (let x = 0; x < tiles; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
            ctx.fillRect(x * step, y * step, step, step);
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.05)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

export const createWoodFloorTexture = (baseA = '#a97748', baseB = '#996a3e', seam = '#744c28') => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseA;
    ctx.fillRect(0, 0, 512, 512);

    const planks = 8;
    const plankH = 512 / planks;
    for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? baseA : baseB;
        ctx.fillRect(0, i * plankH, 512, plankH - 2);
        // Soft organic wood grain streaks
        ctx.fillStyle = 'rgba(255, 245, 230, 0.07)';
        ctx.fillRect(0, i * plankH + plankH * 0.28, 512, 5);
        ctx.fillStyle = 'rgba(70, 40, 15, 0.06)';
        ctx.fillRect(0, i * plankH + plankH * 0.65, 512, 4);

        ctx.fillStyle = seam;
        ctx.fillRect(0, (i + 1) * plankH - 2, 512, 2);
        const seamX = ((i * 173) % 400) + 50;
        ctx.fillRect(seamX, i * plankH, 2, plankH);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

export const createTatamiTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#97ba83';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,83,45,0.06)';
        ctx.fillRect(0, y, 256, 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

// =========================================================================
// 3. SOFT ORGANIC & ROUNDED REUSABLE 3D SCENERY PROPS
// =========================================================================

/** Cozy potted Japanese indoor plant or Sakura tree (rounded ceramic pot + soft foliage spheres) */
export const buildPottedPlant3D = ({
    scale = 1,
    blossom = false,
    potColor = '#d97706',
    leafColor = '#16a34a',
} = {}) => {
    const g = new THREE.Group();
    const potMat = new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.65 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 16), potMat);
    pot.position.y = 0.18;
    pot.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.028, 8, 18), potMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.36;
    const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.03, 14),
        new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.95 })
    );
    soil.position.y = 0.35;
    const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.048, 0.62, 10),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 })
    );
    stem.position.y = 0.64;
    g.add(pot, rim, soil, stem);

    const fColors = blossom ? ['#fda4af', '#fb7185', '#fecdd3'] : [leafColor, '#22c55e', '#15803d'];
    [
        [0, 1.05, 0, 0.28],
        [-0.17, 0.92, 0.1, 0.2],
        [0.18, 0.95, -0.08, 0.21],
        [0.05, 0.9, 0.17, 0.18],
        [-0.08, 1.18, -0.06, 0.19],
    ].forEach(([fx, fy, fz, r], i) => {
        const puff = new THREE.Mesh(
            new THREE.SphereGeometry(r, 14, 12),
            new THREE.MeshStandardMaterial({ color: fColors[i % fColors.length], roughness: 0.78 })
        );
        puff.position.set(fx, fy, fz);
        puff.castShadow = true;
        g.add(puff);
    });

    g.scale.setScalar(scale);
    return g;
};

/** Soft rounded wooden chair with tapered cylindrical legs & plump seat cushion */
export const buildRoundedChair3D = ({ woodColor = '#b47b47', cushionColor = '#0d9488' } = {}) => {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.6 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#784e2a', roughness: 0.68 });
    const cushMat = new THREE.MeshStandardMaterial({ color: cushionColor, roughness: 0.85 });

    const seat = new THREE.Mesh(makeRoundedBox(0.5, 0.065, 0.48, 0.028), woodMat);
    seat.position.y = 0.44;
    seat.castShadow = true;

    const cushion = new THREE.Mesh(makeRoundedBox(0.42, 0.055, 0.4, 0.024), cushMat);
    cushion.position.y = 0.49;

    const back = new THREE.Mesh(makeRoundedBox(0.48, 0.36, 0.06, 0.025), woodMat);
    back.position.set(0, 0.76, 0.21);
    back.castShadow = true;

    [[-0.19, 0.19], [0.19, 0.19], [-0.19, -0.19], [0.19, -0.19]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.019, 0.44, 10), legMat);
        leg.position.set(lx, 0.22, lz);
        g.add(leg);
    });
    [-0.18, 0.18].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.34, 8), legMat);
        post.position.set(px, 0.61, 0.21);
        g.add(post);
    });

    g.add(seat, cushion, back);
    return g;
};

/** Warm hanging Japanese/Café dome pendant lamp */
export const buildPendantLamp3D = ({ shadeColor = '#fef3c7', glowColor = '#fde047', cordLen = 0.8 } = {}) => {
    const g = new THREE.Group();
    const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, cordLen, 6),
        new THREE.MeshStandardMaterial({ color: '#334155' })
    );
    cord.position.y = cordLen / 2;
    const shade = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: shadeColor, roughness: 0.45, side: THREE.DoubleSide })
    );
    const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 10),
        new THREE.MeshBasicMaterial({ color: glowColor })
    );
    bulb.position.y = -0.02;
    g.add(cord, shade, bulb);
    return g;
};

/** Soft ceramic coffee mug or Japanese teacup */
export const buildCup3D = ({ cupColor = '#ffffff', liquidColor = '#78350f' } = {}) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.042, 0.095, 14),
        new THREE.MeshStandardMaterial({ color: cupColor, roughness: 0.35 })
    );
    body.position.y = 0.048;
    const liq = new THREE.Mesh(
        new THREE.CircleGeometry(0.045, 12),
        new THREE.MeshBasicMaterial({ color: liquidColor })
    );
    liq.rotation.x = -Math.PI / 2;
    liq.position.y = 0.092;
    const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.028, 0.008, 8, 12, Math.PI),
        new THREE.MeshStandardMaterial({ color: cupColor, roughness: 0.35 })
    );
    handle.position.set(0.048, 0.05, 0);
    handle.rotation.z = -Math.PI / 2;
    g.add(body, liq, handle);
    return g;
};

/** Sleek, soft glowing floor ring + gentle floating orb beacon (zero visual clutter) */
export const buildHotspotBeacon3D = (type = 'dialogue') => {
    const group = new THREE.Group();
    const color = type === 'srs' ? '#0ea5e9' : type === 'travel' ? '#f97316' : '#10b981';

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.3, 0.028, 10, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    const orbGroup = new THREE.Group();
    orbGroup.position.y = 1.35;
    const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 14),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8, roughness: 0.2 })
    );
    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.012, 8, 22),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.65 })
    );
    halo.rotation.x = Math.PI * 0.35;
    orbGroup.add(orb, halo);
    group.add(orbGroup);

    return { group, ring, sprite: orbGroup };
};

export const disposeThreeHierarchy = (obj) => {
    if (!obj) return;
    obj.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => {
                if (m.map) m.map.dispose();
                m.dispose();
            });
        }
    });
};
