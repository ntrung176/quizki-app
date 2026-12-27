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
import { createVendingFrontTexture } from './propGraphics3D';
import { buildFloatingParticles3D } from './atmosphereFX3D';

/**
 * Dedicated Outdoor Daytime Residential Courtyard & Garbage Collection Zone
 * (アパート前・ゴミ集積所 — Khu Tập Kết Rác & Sân Chung Cư Osaka)
 * Clean, bright, completely separated from Izakaya night street!
 */
export const buildTrashYardScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#bae6fd');
    scene.fog = new THREE.Fog('#e0f2fe', 24, 58);

    root.add(new THREE.HemisphereLight('#ffffff', '#94a3b8', 1.35));
    const sun = new THREE.DirectionalLight('#fff7ed', 1.2);
    sun.position.set(8, 16, 10);
    sun.castShadow = true;
    root.add(sun);

    // Clean Japanese Interlocking Tile Courtyard Ground
    const floorTex = createCheckerTexture('#e2e8f0', '#cbd5e1', 12);
    floorTex.repeat.set(6, 5);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 14),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Low Concrete Block Perimeter Fence (Japanese ブロック塀)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
    const leftFence = new THREE.Mesh(makeRoundedBox(0.32, 1.65, 13.4, 0.04), wallMat);
    leftFence.position.set(-7.5, 0.825, 0.6);
    const rightFence = new THREE.Mesh(makeRoundedBox(0.32, 1.65, 13.4, 0.04), wallMat);
    rightFence.position.set(7.5, 0.825, 0.6);
    root.add(leftFence, rightFence);

    // Back: 2-Story Japanese Apartment Building Facade (アパート外観)
    const aptMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 });
    const aptRoofMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.55 });
    const aptBody = new THREE.Mesh(makeRoundedBox(15.2, 5.4, 2.2, 0.1), aptMat);
    aptBody.position.set(0, 2.7, -4.8);
    const aptRoof = new THREE.Mesh(makeRoundedBox(15.6, 0.45, 2.6, 0.06), aptRoofMat);
    aptRoof.position.set(0, 5.55, -4.8);
    // Entrance Door back into Apartment
    const entDoor = new THREE.Mesh(makeRoundedBox(1.5, 2.35, 0.16, 0.04), new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.45 }));
    entDoor.position.set(0, 1.18, -3.65);
    const entSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 0.62),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '🏠 メゾン天王寺 (Phòng trọ)', subtext: 'Lên phòng trọ Osaka', bg: '#0369a1', fg: '#ffffff', subFg: '#fef08a', border: '#bae6fd', width: 420, height: 100, fontSize: 30 }) })
    );
    entSign.position.set(0, 2.78, -3.62);
    // Warm Apartment Windows
    const winMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.2, metalness: 0.25 });
    [-4.8, -2.4, 2.4, 4.8].forEach((wx) => {
        const w2 = new THREE.Mesh(makeRoundedBox(1.25, 1.05, 0.08, 0.02), winMat);
        w2.position.set(wx, 4.05, -3.68);
        root.add(w2);
    });
    root.add(aptBody, aptRoof, entDoor, entSign);
    addBoxCollider(colliders, 0, -4.4, 15.2, 2.1);

    // 1. HERO PROP: DEDICATED JAPANESE GARBAGE COLLECTION STATION (ゴミ集積所 + 防鳥ネット!)
    const station = new THREE.Group();
    station.position.set(-3.4, 0, -1.9);
    const concreteBase = new THREE.Mesh(makeRoundedBox(3.4, 0.1, 1.75, 0.04), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.72 }));
    concreteBase.position.y = 0.05;
    const cageBarMat = new THREE.MeshStandardMaterial({ color: '#059669', metalness: 0.4, roughness: 0.4 });
    // Metal Shelter Roof & Corner Posts
    [[-1.55, -0.75], [1.55, -0.75], [-1.55, 0.75], [1.55, 0.75]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 10), cageBarMat);
        post.position.set(px, 0.92, pz);
        station.add(post);
    });
    const canopy = new THREE.Mesh(makeRoundedBox(3.35, 0.1, 1.85, 0.04), new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.5 }));
    canopy.position.set(0, 1.85, 0);
    // Green Anti-Crow Net Cover (防鳥ネット) draped neatly over sorted bags
    const greenNet = new THREE.Mesh(
        makeRoundedBox(2.85, 0.95, 1.35, 0.08),
        new THREE.MeshStandardMaterial({ color: '#10b981', transparent: true, opacity: 0.5, roughness: 0.6 })
    );
    greenNet.position.set(0, 0.58, 0);
    // 3 Color-Coded Recycling Crates & Tied Bags Inside
    const binSpecs = [
        { x: -0.95, color: '#f97316', label: '🔥 燃える' },
        { x: 0.0, color: '#10b981', label: '♻️ 資源' },
        { x: 0.95, color: '#0284c7', label: '🧴 プラ' },
    ];
    binSpecs.forEach(({ x, color }) => {
        const crate = new THREE.Mesh(makeRoundedBox(0.74, 0.56, 0.78, 0.05), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
        crate.position.set(x, 0.36, -0.05);
        const bag = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.4 }));
        bag.scale.set(1.0, 0.85, 0.9);
        bag.position.set(x, 0.68, 0.05);
        station.add(crate, bag);
    });
    // Official Osaka Schedule Board mounted right on top
    const schedBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(3.0, 0.72),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: '♻️ 大阪市 ゴミ集積所 (8:30まで)',
                subtext: '月・木:燃えるゴミ • 水:資源ゴミ • 火金土日:プラ',
                bg: '#065f46',
                fg: '#fef08a',
                subFg: '#d1fae5',
                border: '#34d399',
                width: 560,
                height: 140,
                fontSize: 32,
            }),
        })
    );
    schedBoard.position.set(0, 2.28, 0.88);
    station.add(concreteBase, canopy, greenNet, schedBoard);
    root.add(station);
    addBoxCollider(colliders, -3.4, -1.9, 3.55, 1.9);

    // 2. Landlord Tanaka-san greeting tenants cleanly beside the apartment walkway
    const tanaka = buildHumanoid3D({
        topColor: '#10b981',
        pantsColor: '#334155',
        hairColor: '#3b271c',
        hairStyle: 'bun',
        glasses: true,
        gender: 'female',
    });
    tanaka.group.position.set(0.6, 0, -1.65);
    npcs.push(tanaka);
    root.add(tanaka.group);
    addCircleCollider(colliders, 0.6, -1.65, 0.48);

    // 3. RIGHT SIDE: Covered Japanese Bicycle Parking Rack (駐輪場) with 3 Parked Mamachari Bikes!
    const rackGroup = new THREE.Group();
    rackGroup.position.set(5.1, 0, 0.2);
    const rackRoof = new THREE.Mesh(makeRoundedBox(2.2, 0.1, 3.8, 0.04), new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.6, roughness: 0.25 }));
    rackRoof.position.set(0, 2.25, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.45, roughness: 0.45 });
    [[-0.9, -1.6], [0.9, -1.6], [-0.9, 1.6], [0.9, 1.6]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8), poleMat);
        p.position.set(px, 1.125, pz);
        rackGroup.add(p);
    });
    [-1.0, 0.0, 1.0].forEach((bz, bi) => {
        const frameCol = ['#0284c7', '#f59e0b', '#10b981'][bi];
        const wheelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
        const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), wheelMat);
        w1.position.set(-0.4, 0.3, bz);
        const w2 = w1.clone();
        w2.position.x = 0.42;
        const bar = new THREE.Mesh(makeRoundedBox(0.95, 0.08, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: frameCol }));
        bar.position.set(0, 0.65, bz);
        const basket = new THREE.Mesh(makeRoundedBox(0.28, 0.22, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
        basket.position.set(-0.48, 0.85, bz);
        rackGroup.add(w1, w2, bar, basket);
    });
    const bikeSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.5),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '🚲 駐輪場 (防犯登録)', bg: '#0284c7', fg: '#ffffff', width: 360, height: 84, fontSize: 32 }) })
    );
    bikeSign.rotation.y = -Math.PI / 2;
    bikeSign.position.set(-1.1, 2.05, 0);
    rackGroup.add(rackRoof, bikeSign);
    root.add(rackGroup);
    addBoxCollider(colliders, 5.1, 0.2, 2.4, 4.0);

    // 4. LEFT SIDE: Courtyard Vending Machine (自動販売機)
    const vend = new THREE.Mesh(makeRoundedBox(1.15, 2.05, 1.25, 0.08), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    vend.position.set(-6.0, 1.025, 2.2);
    const vendFace = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.75), new THREE.MeshBasicMaterial({ map: createVendingFrontTexture() }));
    vendFace.rotation.y = Math.PI / 2;
    vendFace.position.set(-5.41, 1.05, 2.2);
    root.add(vend, vendFace);
    addBoxCollider(colliders, -6.0, 2.2, 1.35, 1.4);

    // 5. RIGHT-FRONT: Wooden Courtyard Bench under Sakura Tree (Sittable!)
    const benchWood = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.62 });
    const benchSeat = new THREE.Mesh(makeRoundedBox(0.55, 0.08, 1.65, 0.03), benchWood);
    benchSeat.position.set(3.25, 0.44, 3.3);
    const benchBack = new THREE.Mesh(makeRoundedBox(0.08, 0.45, 1.65, 0.03), benchWood);
    benchBack.position.set(3.52, 0.72, 3.3);
    [[3.05, 2.65], [3.45, 2.65], [3.05, 3.95], [3.45, 3.95]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 8), poleMat);
        leg.position.set(lx, 0.22, lz);
        root.add(leg);
    });
    const sakura = buildPottedPlant3D({ scale: 1.9, blossom: true, potColor: '#78350f' });
    sakura.position.set(5.4, 0, 4.3);
    const shrub = buildPottedPlant3D({ scale: 1.25, blossom: false, potColor: '#475569' });
    shrub.position.set(-5.6, 0, 4.6);
    root.add(benchSeat, benchBack, sakura, shrub);
    addBoxCollider(colliders, 3.32, 3.3, 0.72, 1.75);
    addCircleCollider(colliders, 5.4, 4.3, 0.55);
    addCircleCollider(colliders, -5.6, 4.6, 0.45);

    // Front Exit Gate Sign -> Tiệm Báo ASAHI
    const outGateSign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.65),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '📰 朝日新聞販売所へ →', subtext: 'Ra cổng tới Tiệm Báo ASAHI', bg: '#0f172a', fg: '#38bdf8', subFg: '#fef08a', border: '#38bdf8', width: 460, height: 100, fontSize: 32 }) })
    );
    outGateSign.rotation.y = Math.PI;
    outGateSign.position.set(0, 2.1, 6.2);
    root.add(outGateSign);

    const petals = buildFloatingParticles3D({ type: 'sakura', area: { minX: -6.5, maxX: 6.5, minY: 0.4, maxY: 4.5, minZ: -3.0, maxZ: 5.5 }, count: 28 });
    root.add(petals.points);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t, dt) => {
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i, 0));
            petals.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -7.0, maxX: 7.0, minZ: -3.2, maxZ: 5.8, maxY: 5.4 },
    };
};
