import * as THREE from 'three';

/**
 * Lightweight Real-Time 3D Atmospheric VFX Engine for Tadaima Tokyo 3D
 * - Volumetric sunlit light shafts (sunbeams) pouring through windows
 * - Drifting Sakura petals, sunlit dust motes & evening fireflies
 * - Rising warm steam wisps for Ramen, Yakitori, Matcha & Takoyaki
 * - Live blooming 3D Hanabi Fireworks for Asakusa Matsuri Night Festival
 * - Natural NPC head-tracking toward player when approaching within 3.6m
 * Strictly zero purple/violet/indigo palette.
 */

const createSoftGlowSpriteTex = (innerColor = 'rgba(255,255,255,0.9)', outerColor = 'rgba(255,255,255,0)') => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.5, innerColor.replace(/[\d.]+\)$/, '0.35)'));
    g.addColorStop(1, outerColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
};

const createSunbeamTex = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(255, 248, 220, 0.24)');
    g.addColorStop(0.55, 'rgba(255, 243, 199, 0.10)');
    g.addColorStop(1, 'rgba(255, 243, 199, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(102, 0);
    ctx.lineTo(128, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
};

/** Diagonal sunlit volumetric window shafts (soft additive planes, 0 lag) */
export const buildVolumetricSunbeams3D = ({
    x = -4.2,
    y = 2.0,
    z = 0.5,
    width = 2.4,
    height = 3.6,
    rotY = Math.PI / 2,
    tilt = 0.45,
    color = '#fef3c7',
} = {}) => {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
        map: createSunbeamTex(),
        color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    beam.rotation.set(tilt, rotY, 0);
    group.add(beam);
    group.position.set(x, y, z);
    return group;
};

/** Rising translucent steam wisps for Ramen, Yakitori, Matcha & Takoyaki */
export const buildSteamWisps3D = (x, y, z, scale = 1) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const tex = createSoftGlowSpriteTex('rgba(255,255,255,0.55)', 'rgba(255,255,255,0)');
    const wisps = [];
    for (let i = 0; i < 5; i++) {
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.4, depthWrite: false });
        const sp = new THREE.Sprite(mat);
        sp.scale.setScalar(0.18 * scale);
        group.add(sp);
        wisps.push({ sp, phase: i * 0.2, offsetX: (i - 2) * 0.03 * scale });
    }
    const update = (t) => {
        wisps.forEach((w) => {
            const p = (t * 0.42 + w.phase) % 1;
            w.sp.position.set(
                w.offsetX + Math.sin(t * 2.1 + w.phase * 10) * 0.04 * scale,
                p * 0.65 * scale,
                Math.cos(t * 1.7 + w.phase * 8) * 0.03 * scale
            );
            const fade = Math.sin(p * Math.PI);
            w.sp.material.opacity = fade * 0.36;
            const s = (0.12 + p * 0.22) * scale;
            w.sp.scale.set(s, s, 1);
        });
    };
    return { group, update };
};

/** Lightweight drifting Sakura petals, sunlit dust motes, or glowing evening fireflies */
export const buildFloatingParticles3D = ({
    type = 'sakura',
    area = { minX: -6, maxX: 6, minY: 0.3, maxY: 4.0, minZ: -4, maxZ: 5 },
    count = 42,
} = {}) => {
    const positions = new Float32Array(count * 3);
    const seeds = [];
    const spanX = area.maxX - area.minX;
    const spanY = area.maxY - area.minY;
    const spanZ = area.maxZ - area.minZ;

    for (let i = 0; i < count; i++) {
        const px = area.minX + Math.random() * spanX;
        const py = area.minY + Math.random() * spanY;
        const pz = area.minZ + Math.random() * spanZ;
        positions[i * 3] = px;
        positions[i * 3 + 1] = py;
        positions[i * 3 + 2] = pz;
        seeds.push({
            baseX: px,
            baseZ: pz,
            speed: 0.22 + Math.random() * 0.35,
            phase: Math.random() * Math.PI * 2,
            sway: 0.25 + Math.random() * 0.45,
        });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const colorMap = {
        sakura: { inner: 'rgba(253, 164, 175, 0.95)', size: 0.14, blend: THREE.NormalBlending },
        dust: { inner: 'rgba(254, 243, 199, 0.72)', size: 0.085, blend: THREE.AdditiveBlending },
        fireflies: { inner: 'rgba(250, 204, 21, 0.95)', size: 0.13, blend: THREE.AdditiveBlending },
    };
    const cfg = colorMap[type] || colorMap.sakura;

    const mat = new THREE.PointsMaterial({
        map: createSoftGlowSpriteTex(cfg.inner, 'rgba(255,255,255,0)'),
        size: cfg.size,
        transparent: true,
        opacity: type === 'dust' ? 0.65 : 0.92,
        blending: cfg.blend,
        depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);

    const update = (t, dt = 0.016) => {
        const pos = geo.attributes.position;
        for (let i = 0; i < count; i++) {
            const s = seeds[i];
            let y = pos.getY(i);
            if (type === 'sakura') {
                y -= s.speed * dt * 1.15;
                if (y < area.minY) y = area.maxY;
                pos.setXYZ(
                    i,
                    s.baseX + Math.sin(t * 1.1 + s.phase) * s.sway,
                    y,
                    s.baseZ + Math.cos(t * 0.9 + s.phase) * s.sway * 0.6
                );
            } else {
                y += Math.sin(t * 0.8 + s.phase) * dt * 0.22;
                if (y < area.minY) y = area.minY;
                if (y > area.maxY) y = area.maxY;
                pos.setXYZ(
                    i,
                    s.baseX + Math.sin(t * 0.65 + s.phase) * s.sway * 0.5,
                    y,
                    s.baseZ + Math.cos(t * 0.55 + s.phase) * s.sway * 0.5
                );
            }
        }
        pos.needsUpdate = true;
    };

    return { points, update };
};

/** Live Animated Blooming 3D Japanese Hanabi Fireworks in the Night Sky */
export const buildFireworks3D = () => {
    const group = new THREE.Group();
    const tex = createSoftGlowSpriteTex('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)');
    const bursts = [
        { cx: -5.5, cy: 7.4, cz: -10.5, color: '#fb7185', period: 4.2, offset: 0.0 },
        { cx: 0.5, cy: 8.6, cz: -12.0, color: '#facc15', period: 4.8, offset: 1.4 },
        { cx: 6.0, cy: 7.2, cz: -10.2, color: '#38bdf8', period: 4.5, offset: 2.8 },
        { cx: -2.2, cy: 8.0, cz: -11.5, color: '#34d399', period: 5.1, offset: 3.6 },
    ];

    const SPARKS = 26;
    const burstObjs = bursts.map((b) => {
        const pos = new Float32Array(SPARKS * 3);
        const dirs = [];
        for (let i = 0; i < SPARKS; i++) {
            const theta = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.2;
            const phi = ((i % 5) - 2) * 0.42;
            dirs.push([
                Math.cos(theta) * Math.cos(phi),
                Math.sin(phi),
                Math.sin(theta) * Math.cos(phi) * 0.5,
            ]);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
            map: tex,
            color: b.color,
            size: 0.42,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        const pts = new THREE.Points(geo, mat);
        pts.position.set(b.cx, b.cy, b.cz);
        group.add(pts);
        return { b, geo, mat, dirs };
    });

    const update = (t) => {
        burstObjs.forEach(({ b, geo, mat, dirs }) => {
            const cycle = ((t + b.offset) % b.period) / b.period;
            const pos = geo.attributes.position;
            if (cycle < 0.72) {
                const p = cycle / 0.72; // 0..1 expansion
                const radius = Math.pow(p, 0.55) * 2.55;
                const gravity = p * p * 0.85;
                for (let i = 0; i < SPARKS; i++) {
                    const [dx, dy, dz] = dirs[i];
                    pos.setXYZ(i, dx * radius, dy * radius - gravity, dz * radius);
                }
                pos.needsUpdate = true;
                mat.opacity = p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85);
            } else {
                mat.opacity = 0;
            }
        });
    };

    return { group, update };
};

/** Lightweight falling 3D rain streaks for Rainy Early-Morning Newspaper Delivery */
export const buildRainParticles3D = ({
    area = { minX: -9, maxX: 9, minY: 0.1, maxY: 6.5, minZ: -7, maxZ: 8 },
    count = 260,
} = {}) => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const spanX = area.maxX - area.minX;
    const spanY = area.maxY - area.minY;
    const spanZ = area.maxZ - area.minZ;

    for (let i = 0; i < count; i++) {
        positions[i * 3] = area.minX + Math.random() * spanX;
        positions[i * 3 + 1] = area.minY + Math.random() * spanY;
        positions[i * 3 + 2] = area.minZ + Math.random() * spanZ;
        speeds[i] = 7.5 + Math.random() * 4.5;
    }

    // Crisp vertical rain streak sprite
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(186, 230, 253, 0)');
    g.addColorStop(0.5, 'rgba(224, 242, 254, 0.75)');
    g.addColorStop(1, 'rgba(186, 230, 253, 0.15)');
    ctx.fillStyle = g;
    ctx.fillRect(6, 0, 4, 64);
    const tex = new THREE.CanvasTexture(c);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
        map: tex,
        size: 0.36,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);

    const update = (_t, dt = 0.016) => {
        const pos = geo.attributes.position;
        for (let i = 0; i < count; i++) {
            let y = pos.getY(i) - speeds[i] * dt;
            let x = pos.getX(i) - 0.8 * dt;
            if (y < area.minY) {
                y = area.maxY;
                x = area.minX + Math.random() * spanX;
            }
            pos.setXYZ(i, x, y, pos.getZ(i));
        }
        pos.needsUpdate = true;
    };

    return { points, update };
};

/** Gently rotates an NPC's head toward the player when the player approaches within 3.6m */
export const updateNpcHeadLook = (npcRig, playerPos) => {
    if (!npcRig?.head || !npcRig?.group || !playerPos) return;
    const npcWorld = new THREE.Vector3();
    npcRig.group.getWorldPosition(npcWorld);
    const dx = playerPos.x - npcWorld.x;
    const dz = playerPos.z - npcWorld.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 3.6 && dist > 0.25) {
        const npcWorldQuat = new THREE.Quaternion();
        npcRig.group.getWorldQuaternion(npcWorldQuat);
        const npcEuler = new THREE.Euler().setFromQuaternion(npcWorldQuat, 'YXZ');
        const targetWorldYaw = Math.atan2(dx, dz);
        let relYaw = targetWorldYaw - npcEuler.y;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        const clamped = Math.max(-0.55, Math.min(0.55, relYaw));
        npcRig.head.rotation.y += (clamped - npcRig.head.rotation.y) * 0.1;
    }
};
