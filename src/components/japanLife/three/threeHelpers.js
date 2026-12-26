import * as THREE from 'three';

/**
 * Reusable Three.js Primitives for Tadaima Tokyo 3D
 * - Crisp Japanese CanvasTexture signage & floor tiles
 * - Articulated stylized 3D humanoid builder + smooth 60fps walk animation
 * - Floating glowing green '!' 3D hotspot beacon
 * Strictly zero purple/violet/indigo hex colors.
 */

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
        ctx.strokeStyle = border;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, width - 10, height - 10);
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
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

export const createWoodFloorTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9a6b3e';
    ctx.fillRect(0, 0, 512, 512);

    const planks = 8;
    const plankH = 512 / planks;
    for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#a37142' : '#8f6136';
        ctx.fillRect(0, i * plankH, 512, plankH - 2);
        ctx.fillStyle = '#6b4523';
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

/**
 * Builds an articulated stylized 3D humanoid character (player or NPC).
 * Returns { group, leftArm, rightArm, leftLeg, rightLeg, head, torso }.
 */
export const buildHumanoid3D = ({
    skinColor = '#f5cba7',
    hairColor = '#1e1b18',
    topColor = '#cbd5e1',
    pantsColor = '#1e293b',
    shoeColor = '#0f172a',
    gender = 'male',
    glasses = false,
    tieColor = null,
    hatColor = null,
    withSuitcase = false,
} = {}) => {
    const group = new THREE.Group();

    // Soft grounded shadow disc right under character feet
    const contactShadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 18),
        new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.24 })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.012;
    group.add(contactShadow);

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.75 });
    const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.8 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.6 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 });

    // Legs (pivoted at hip y = 0.82)
    const makeLeg = (xOffset) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 0.82, 0);

        const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.72, 12), pantsMat);
        legMesh.position.y = -0.36;
        legMesh.castShadow = true;
        pivot.add(legMesh);

        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), shoeMat);
        shoe.position.set(0, -0.76, 0.04);
        shoe.castShadow = true;
        pivot.add(shoe);

        return pivot;
    };

    const leftLeg = makeLeg(-0.12);
    const rightLeg = makeLeg(0.12);
    group.add(leftLeg, rightLeg);

    // Torso
    const torso = new THREE.Group();
    torso.position.y = 0.82;
    const chest = new THREE.Mesh(
        new THREE.BoxGeometry(gender === 'female' ? 0.38 : 0.44, 0.56, 0.24),
        topMat
    );
    chest.position.y = 0.28;
    chest.castShadow = true;
    torso.add(chest);

    if (tieColor) {
        const tie = new THREE.Mesh(
            new THREE.BoxGeometry(0.06, 0.32, 0.02),
            new THREE.MeshStandardMaterial({ color: tieColor, roughness: 0.5 })
        );
        tie.position.set(0, 0.3, 0.13);
        torso.add(tie);
    }

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.1, 10), skinMat);
    neck.position.y = 0.6;
    torso.add(neck);

    // Head
    const head = new THREE.Group();
    head.position.y = 0.77;

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 16), skinMat);
    headMesh.scale.set(0.95, 1.06, 0.96);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Hair cap + bangs
    const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.186, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
        hairMat
    );
    hairCap.position.y = 0.025;
    hairCap.castShadow = true;
    head.add(hairCap);

    const hairBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, gender === 'female' ? 0.34 : 0.18, 0.16),
        hairMat
    );
    hairBack.position.set(0, gender === 'female' ? -0.07 : 0.0, -0.09);
    head.add(hairBack);

    if (hatColor) {
        const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.6 });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.11, 16), hatMat);
        crown.position.y = 0.16;
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.14), hatMat);
        brim.position.set(0, 0.11, 0.14);
        head.add(crown, brim);
    }

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
    leftEye.position.set(-0.058, 0.02, 0.158);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.058;
    head.add(leftEye, rightEye);

    if (glasses) {
        const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.4, roughness: 0.3 });
        const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 16), frameMat);
        lRing.position.set(-0.058, 0.02, 0.17);
        const rRing = lRing.clone();
        rRing.position.x = 0.058;
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.008, 0.008), frameMat);
        bridge.position.set(0, 0.025, 0.17);
        head.add(lRing, rRing, bridge);
    }

    torso.add(head);

    // Arms (pivoted at shoulder)
    const makeArm = (xOffset) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 0.5, 0);

        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.46, 10), topMat);
        sleeve.position.y = -0.22;
        sleeve.castShadow = true;
        pivot.add(sleeve);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
        hand.position.y = -0.47;
        pivot.add(hand);

        return pivot;
    };

    const shoulderX = gender === 'female' ? 0.24 : 0.27;
    const leftArm = makeArm(-shoulderX);
    const rightArm = makeArm(shoulderX);
    torso.add(leftArm, rightArm);

    group.add(torso);

    // Optional rolling luggage beside passenger NPC
    if (withSuitcase) {
        const bag = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.5, 0.2),
            new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45 })
        );
        body.position.y = 0.28;
        body.castShadow = true;
        const handle = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.26, 0.03),
            new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5 })
        );
        handle.position.y = 0.62;
        bag.add(body, handle);
        bag.position.set(0.45, 0, -0.05);
        group.add(bag);
    }

    return { group, leftArm, rightArm, leftLeg, rightLeg, head, torso };
};

export const animateHumanoidWalk = (rig, timeSec, speed = 0) => {
    if (!rig) return;
    const isMoving = speed > 0.08;
    if (isMoving) {
        const phase = timeSec * 9.5;
        const amp = Math.min(0.65, speed * 0.22);
        rig.leftLeg.rotation.x = Math.sin(phase) * amp;
        rig.rightLeg.rotation.x = -Math.sin(phase) * amp;
        rig.leftArm.rotation.x = -Math.sin(phase) * amp * 0.85;
        rig.rightArm.rotation.x = Math.sin(phase) * amp * 0.85;
        rig.torso.position.y = 0.82 + Math.abs(Math.sin(phase)) * 0.035;
    } else {
        rig.leftLeg.rotation.x *= 0.82;
        rig.rightLeg.rotation.x *= 0.82;
        rig.leftArm.rotation.x *= 0.82;
        rig.rightArm.rotation.x *= 0.82;
        rig.torso.position.y = 0.82 + Math.sin(timeSec * 2.2) * 0.01;
    }
};

/**
 * Builds a sleek, unobtrusive glowing floor ring + tiny floating crystal beacon
 * (Replaces giant blocky 3D sprites so the scene stays super clean and readable).
 */
export const buildHotspotBeacon3D = (type = 'dialogue') => {
    const group = new THREE.Group();
    const color = type === 'srs' ? '#0ea5e9' : type === 'travel' ? '#f97316' : '#10b981';

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.34, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.024;
    group.add(ring);

    // Subtle floating glowing crystal pip instead of a huge blocking billboard
    const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.09, 0),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, roughness: 0.2 })
    );
    crystal.position.y = 1.35;
    group.add(crystal);

    return { group, ring, sprite: crystal };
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
