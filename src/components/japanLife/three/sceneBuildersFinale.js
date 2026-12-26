import * as THREE from 'three';
import {
    makeRoundedBox,
    addBoxCollider,
    addCircleCollider,
    createSignTexture,
    createCheckerTexture,
    buildHumanoid3D,
    animateHumanoidWalk,
    buildPottedPlant3D,
} from './threeHelpers';
import {
    createSrsUiTexture,
    buildChochinLantern3D,
} from './propGraphics3D';
import {
    buildFloatingParticles3D,
    buildSteamWisps3D,
    buildFireworks3D,
} from './atmosphereFX3D';

/**
 * Zone 9 (FINALE): Asakusa Sensō-ji Shrine & Summer Hanabi Matsuri (浅草・夏祭り)
 * - Vermilion Kaminarimon Torii Gate with giant glowing 雷門 paper lantern
 * - Sensō-ji Offering Hall (拝殿) with golden bell, Saisen-bako box, Omikuji & Miko-san
 * - Sizzling Takoyaki Festival Yatai Stall with steam wisps & Yuna-san beneath blooming Sakura
 * - Live animated 3D Hanabi Fireworks in the starry Tokyo sky + Tokyo Skytree tower!
 * - 360° festival lantern courtyard enclosure & full solid colliders.
 */
export const buildMatsuriScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#07101f');
    scene.fog = new THREE.Fog('#07101f', 18, 46);

    root.add(new THREE.HemisphereLight('#38bdf8', '#0f172a', 0.85));
    const shrineGlow = new THREE.PointLight('#fb923c', 3.4, 20);
    shrineGlow.position.set(0, 3.6, -2.5);
    const stallGlow = new THREE.PointLight('#facc15', 2.4, 14);
    stallGlow.position.set(-4.0, 2.4, 1.5);
    const sakuraGlow = new THREE.PointLight('#fda4af', 1.8, 14);
    sakuraGlow.position.set(4.2, 2.4, 1.8);
    root.add(shrineGlow, stallGlow, sakuraGlow);

    // Traditional Stone-Paved Shrine Courtyard Floor
    const floorTex = createCheckerTexture('#334155', '#273447', 10);
    floorTex.repeat.set(6, 6);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(20, 18),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Central Red-Bordered Shrine Stone Walkway (参道)
    const pathway = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 13.5),
        new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.7 })
    );
    pathway.rotation.x = -Math.PI / 2;
    pathway.position.set(0, 0.015, 0.8);
    root.add(pathway);

    const vermilionMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#29150b', roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.65, roughness: 0.25 });

    // 1. Towering Vermilion Torii / Kaminarimon Shrine Gate near Front Entrance (+Z = +5.8)
    const toriiL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 16), vermilionMat);
    toriiL.position.set(-3.4, 2.3, 6.2);
    const toriiR = toriiL.clone();
    toriiR.position.x = 3.4;
    const toriiTop = new THREE.Mesh(makeRoundedBox(8.6, 0.38, 0.56, 0.08), vermilionMat);
    toriiTop.position.set(0, 4.55, 6.2);
    const toriiCap = new THREE.Mesh(makeRoundedBox(9.0, 0.18, 0.64, 0.05), darkWoodMat);
    toriiCap.position.set(0, 4.8, 6.2);
    const toriiBeam = new THREE.Mesh(makeRoundedBox(7.2, 0.24, 0.34, 0.05), vermilionMat);
    toriiBeam.position.set(0, 3.8, 6.2);

    // Iconic Giant Red Kaminarimon Paper Lantern (雷門) hanging under Torii!
    const giantLantern = buildChochinLantern3D('#dc2626');
    giantLantern.scale.set(2.3, 2.3, 2.3);
    giantLantern.position.set(0, 2.95, 6.2);
    root.add(toriiL, toriiR, toriiTop, toriiCap, toriiBeam, giantLantern);
    addCircleCollider(colliders, -3.4, 6.2, 0.36);
    addCircleCollider(colliders, 3.4, 6.2, 0.36);

    // 2. Sensō-ji Shrine Main Offering Hall (浅草寺・拝殿) at Back (-Z = -3.8)
    const hallBase = new THREE.Mesh(makeRoundedBox(8.8, 0.45, 3.4, 0.06), new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.8 }));
    hallBase.position.set(0, 0.225, -4.4);
    const hallBody = new THREE.Mesh(makeRoundedBox(8.2, 3.4, 2.8, 0.08), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }));
    hallBody.position.set(0, 2.1, -4.6);
    const hallRoof = new THREE.Mesh(makeRoundedBox(9.8, 0.42, 4.2, 0.1), darkWoodMat);
    hallRoof.position.set(0, 3.95, -4.2);
    const hallRoofTop = new THREE.Mesh(makeRoundedBox(7.2, 0.55, 2.8, 0.12), darkWoodMat);
    hallRoofTop.position.set(0, 4.35, -4.4);
    [-3.6, -1.6, 1.6, 3.6].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.6, 14), vermilionMat);
        col.position.set(px, 2.1, -3.15);
        root.add(col);
    });

    // Wooden Offering Box (賽銭箱) + Golden Bell (鈴) + Hanging White Rope + Omikuji Box
    const saisenBox = new THREE.Mesh(makeRoundedBox(1.85, 0.92, 0.88, 0.06), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 }));
    saisenBox.position.set(0, 0.68, -2.6);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), goldMat);
    bell.position.set(0, 2.95, -2.55);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.45, 10), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 }));
    rope.position.set(0, 2.05, -2.55);
    const shrineSign = new THREE.Mesh(
        makeRoundedBox(2.4, 0.68, 0.1, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '大阪天満宮 ⛩️', subtext: '天神祭 • おみくじ • 合格祈願', bg: '#7f1d1d', fg: '#fef08a', subFg: '#fde68a', border: '#facc15', width: 512, height: 150, fontSize: 48 }) })
    );
    shrineSign.position.set(0, 3.5, -3.0);

    // Friendly Shrine Maiden Miko-san (white kimono top + vermilion hakama skirt)
    const miko = buildHumanoid3D({
        topColor: '#ffffff',
        pantsColor: '#dc2626',
        hairColor: '#1e1b18',
        hairStyle: 'ponytail',
        gender: 'female',
    });
    miko.group.position.set(1.9, 0.42, -3.35);
    npcs.push(miko);
    root.add(hallBase, hallBody, hallRoof, hallRoofTop, saisenBox, bell, rope, shrineSign, miko.group);
    addBoxCollider(colliders, 0, -3.55, 8.8, 3.2);

    // 3. Left Festival Takoyaki Yatai Stall (たこ焼き屋台) with Sizzling Octopus Balls + Steam!
    const takoGroup = new THREE.Group();
    takoGroup.position.set(-5.1, 0, 1.4);
    const stallCounter = new THREE.Mesh(makeRoundedBox(1.3, 1.02, 2.5, 0.08), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 }));
    stallCounter.position.y = 0.51;
    const stallRoof = new THREE.Mesh(makeRoundedBox(1.65, 0.18, 2.75, 0.05), vermilionMat);
    stallRoof.position.y = 2.48;
    [[-0.55, -1.1], [0.55, -1.1], [-0.55, 1.1], [0.55, 1.1]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 8), darkWoodMat);
        post.position.set(px, 1.75, pz);
        takoGroup.add(post);
    });
    const takoSign = new THREE.Mesh(
        makeRoundedBox(0.09, 0.58, 2.35, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '名物 たこ焼き 🐙', subtext: 'アツアツ 8個 ¥500', bg: '#b91c1c', fg: '#fef08a', subFg: '#ffffff', border: '#facc15', width: 512, height: 150, fontSize: 48 }) })
    );
    takoSign.position.set(0.7, 2.1, 0);
    // Black cast-iron Takoyaki griddle with 9 golden sizzling takoyaki balls!
    const griddle = new THREE.Mesh(makeRoundedBox(0.5, 0.06, 0.85, 0.02), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 }));
    griddle.position.set(0.25, 1.05, 0);
    for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65 }));
            ball.position.set(0.25 + r * 0.13, 1.09, c * 0.2);
            takoGroup.add(ball);
        }
    }
    const takoChef = buildHumanoid3D({ topColor: '#0f172a', apronColor: '#dc2626', pantsColor: '#1e293b', hairStyle: 'spiky', gender: 'male' });
    takoChef.group.position.set(-0.75, 0, 0);
    takoChef.group.rotation.y = Math.PI / 2;
    npcs.push(takoChef);
    takoGroup.add(stallCounter, stallRoof, takoSign, griddle, takoChef.group);
    root.add(takoGroup);
    addBoxCollider(colliders, -5.1, 1.4, 1.85, 2.7);

    // Rising warm steam from Takoyaki griddle!
    const takoSteam = buildSteamWisps3D(-4.8, 1.18, 1.4, 1.15);
    root.add(takoSteam.group);

    // Friend Yuna-san waiting by Takoyaki & Illuminated Night Sakura!
    const yuna = buildHumanoid3D({
        topColor: '#fb7185',
        pantsColor: '#f97316',
        hairColor: '#3b271c',
        hairStyle: 'bun',
        gender: 'female',
    });
    yuna.group.position.set(-3.1, 0, 2.8);
    yuna.group.rotation.y = Math.PI * 0.35;
    npcs.push(yuna);
    root.add(yuna.group);
    addCircleCollider(colliders, -3.1, 2.8, 0.42);

    // 4. Right Wing: Illuminated Sakura Trees + Shrine SRS Power Spot (合格SRS)
    const srsBody = new THREE.Mesh(makeRoundedBox(1.12, 2.15, 1.15, 0.09), new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.4 }));
    srsBody.position.set(5.2, 1.075, 0.6);
    const srsUi = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.1), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#f59e0b') }));
    srsUi.rotation.y = -Math.PI / 2;
    srsUi.position.set(4.62, 1.32, 0.6);
    root.add(srsBody, srsUi);
    addBoxCollider(colliders, 5.2, 0.6, 1.28, 1.3);

    // Blooming Night Sakura Trees & Traditional Stone Lanterns (石灯籠)
    [[-5.8, -2.6, 1.75], [5.8, -2.6, 1.75], [5.5, 4.2, 1.5], [-5.8, 4.6, 1.45]].forEach(([sx, sz, sc]) => {
        const sakura = buildPottedPlant3D({ scale: sc, blossom: true, potColor: '#334155' });
        sakura.position.set(sx, 0, sz);
        root.add(sakura);
        addCircleCollider(colliders, sx, sz, 0.55);
    });

    // Festival Courtyard Perimeter Fence + Overhead Glowing Chochin Lantern Strings (360° enclosure!)
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#3b1d0c', roughness: 0.85 });
    const leftFence = new THREE.Mesh(makeRoundedBox(0.35, 2.2, 15.5, 0.05), fenceMat);
    leftFence.position.set(-7.6, 1.1, 1.0);
    const rightFence = leftFence.clone();
    rightFence.position.x = 7.6;
    const frontFenceL = new THREE.Mesh(makeRoundedBox(4.4, 2.2, 0.35, 0.05), fenceMat);
    frontFenceL.position.set(-5.6, 1.1, 7.6);
    const frontFenceR = frontFenceL.clone();
    frontFenceR.position.x = 5.6;
    root.add(leftFence, rightFence, frontFenceL, frontFenceR);

    const lanterns = [];
    [-3.6, -1.2, 1.2, 3.6].forEach((lx, i) => {
        const l1 = buildChochinLantern3D(i % 2 === 0 ? '#ef4444' : '#f59e0b');
        l1.position.set(lx, 3.35, -0.5);
        const l2 = buildChochinLantern3D(i % 2 === 0 ? '#f59e0b' : '#ef4444');
        l2.position.set(lx, 3.35, 3.2);
        root.add(l1, l2);
        lanterns.push(l1, l2);
    });

    // Distant Illuminated Tokyo Skytree Spire rising gracefully behind the Shrine!
    const skytree = new THREE.Group();
    skytree.position.set(7.5, 0, -16.5);
    const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 1.25, 19, 12),
        new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#0284c7', emissiveIntensity: 0.75, roughness: 0.3 })
    );
    spire.position.y = 9.5;
    const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 0.95, 0.75, 16),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    deck.position.y = 11.5;
    skytree.add(spire, deck);
    root.add(skytree);

    // Live Falling Glowing Sakura Petals + Evening Fireflies + LIVE ANIMATED 3D FIREWORKS!
    const sakuraParticles = buildFloatingParticles3D({
        type: 'sakura',
        area: { minX: -7, maxX: 7, minY: 0.2, maxY: 4.8, minZ: -3.5, maxZ: 6.5 },
        count: 55,
    });
    const fireflies = buildFloatingParticles3D({
        type: 'fireflies',
        area: { minX: -6.5, maxX: 6.5, minY: 0.6, maxY: 3.6, minZ: -3, maxZ: 6 },
        count: 26,
    });
    const fireworks = buildFireworks3D();
    root.add(sakuraParticles.points, fireflies.points, fireworks.group);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t, dt) => {
            lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.0 + i) * 0.08; });
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 0.95, 0));
            takoSteam.update(t);
            sakuraParticles.update(t, dt);
            fireflies.update(t, dt);
            fireworks.update(t);
        }],
        colliders,
        camBounds: { minX: -6.8, maxX: 6.8, minZ: -2.4, maxZ: 6.8, maxY: 5.2 },
    };
};
