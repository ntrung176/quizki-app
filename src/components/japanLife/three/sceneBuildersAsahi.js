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
    createVendingFrontTexture,
    createSkyscraperFacadeTexture,
    buildWallClock3D,
} from './propGraphics3D';
import {
    createAsahiShopSignTexture,
    createJunroMapTexture,
    createStarbucksEmblemTexture,
    buildNewspaperBundle3D,
    buildSuperCubScooter3D,
    buildJapaneseMailbox3D,
    buildJapaneseHouse3D,
} from './asahiStarbucksProps3D';
import { buildRainParticles3D } from './atmosphereFX3D';

/**
 * Zone A (NEW): Tiệm Báo ASAHI — 朝日新聞販売所 (ASA) lúc 02:15 sáng
 * - Long Orikomi flyer-inserting & Rain-Wrap workbench loaded with Asahi bundles & colored flyers
 * - Route Map Board (順路帳), Manager Saito's desk, Senpai in Hikari Jacket
 * - Authentic 3D Honda Super Cub newspaper delivery scooter ready for 03:00 AM run
 * - Enclosed 4 walls + bright LED ceiling + full solid colliders.
 */
export const buildAsahiShopScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#e0f2fe');
    scene.fog = new THREE.Fog('#e0f2fe', 20, 46);

    root.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', 1.4));
    const dir = new THREE.DirectionalLight('#fffbeb', 1.05);
    dir.position.set(4, 12, 6);
    dir.castShadow = true;
    root.add(dir);

    // Bright Industrial Linoleum Floor
    const floorTex = createCheckerTexture('#e2e8f0', '#d5dee8', 10);
    floorTex.repeat.set(5, 4);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 13.5),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.52 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Enclosed 4 Walls + Ceiling + Bright Fluorescent Ceiling Strips
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
    const asahiBlueMat = new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.48 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#c48c52', roughness: 0.6 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.4, roughness: 0.4 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.3), wallMat);
    backWall.position.set(0, 2.4, -4.8);
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.3), wallMat);
    frontWall.position.set(0, 2.4, 6.2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 13.5), wallMat);
    leftWall.position.set(-7.4, 2.4, 0.7);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 13.5), wallMat);
    rightWall.position.set(7.4, 2.4, 0.7);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 11.8), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.72, 0.7);

    // Blue ASA Fascia Stripe around room
    const stripeBack = new THREE.Mesh(makeRoundedBox(15.2, 0.24, 0.08, 0.03), asahiBlueMat);
    stripeBack.position.set(0, 4.1, -4.62);
    const stripeFront = stripeBack.clone();
    stripeFront.position.z = 6.02;
    root.add(backWall, frontWall, leftWall, rightWall, ceiling, stripeBack, stripeFront);

    // Overhead Fluorescent Lights
    [-2.0, 2.0].forEach((lz) => {
        [-3.0, 3.0].forEach((lx) => {
            const lamp = new THREE.Mesh(makeRoundedBox(3.4, 0.07, 0.42, 0.02), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
            lamp.position.set(lx, 4.62, lz);
            root.add(lamp);
        });
    });

    // Iconic Back Wall ASA 朝日新聞販売所 Signboard + Junro Route Map + Wall Clock
    const asaSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.45), new THREE.MeshBasicMaterial({ map: createAsahiShopSignTexture() }));
    asaSign.position.set(0.2, 3.0, -4.62);
    const mapFrame = new THREE.Mesh(makeRoundedBox(2.55, 1.65, 0.08, 0.03), asahiBlueMat);
    mapFrame.position.set(-4.6, 2.45, -4.6);
    const routeMap = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ map: createJunroMapTexture() }));
    routeMap.position.set(-4.6, 2.45, -4.55);
    const clock = buildWallClock3D();
    clock.position.set(4.5, 3.05, -4.6);
    root.add(asaSign, mapFrame, routeMap, clock);

    // 1. LEFT WORKBENCH: Orikomi Flyer-Inserting & Rain Plastic Wrap Table (lồng tờ rơi & bọc nilong!)
    const workTop = new THREE.Mesh(makeRoundedBox(1.65, 0.09, 4.2, 0.04), woodMat);
    workTop.position.set(-4.4, 0.84, 0.2);
    workTop.castShadow = true;
    [[-5.05, -1.6], [-3.75, -1.6], [-5.05, 2.0], [-3.75, 2.0]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.82, 10), steelMat);
        leg.position.set(lx, 0.41, lz);
        root.add(leg);
    });

    // Stacked Asahi Newspapers, Colored Flyers & Rain-Wrapped Bundles on Workbench!
    const b1 = buildNewspaperBundle3D({ wrappedRain: false, withFlyers: false, stackCount: 6 });
    b1.position.set(-4.45, 0.88, -1.1);
    const b2 = buildNewspaperBundle3D({ wrappedRain: false, withFlyers: true, stackCount: 5 });
    b2.position.set(-4.4, 0.88, -0.15);
    const b3 = buildNewspaperBundle3D({ wrappedRain: true, withFlyers: true, stackCount: 5 });
    b3.position.set(-4.4, 0.88, 0.85);
    // Transparent rain plastic wrap roll holder (cuộn túi nilong bọc mưa)
    const rollStand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.48, 16), new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.2 }));
    rollStand.rotation.x = Math.PI / 2;
    rollStand.position.set(-4.4, 1.05, 1.72);
    // Yellow Raincoat (カッパ) hanging rack nearby
    const kappa = new THREE.Mesh(makeRoundedBox(0.52, 0.85, 0.14, 0.05), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 }));
    kappa.position.set(-7.1, 1.85, 0.5);

    // Senpai Minh in Official Hikari Jacket prepping newspapers beside workbench!
    const senpai = buildHumanoid3D({
        outfitStyle: 'hikari_jacket',
        pantsColor: '#1e293b',
        hairStyle: 'short',
        gender: 'male',
    });
    senpai.group.position.set(-5.65, 0, 0.3);
    senpai.group.rotation.y = Math.PI / 2;
    npcs.push(senpai);
    root.add(workTop, b1, b2, b3, rollStand, kappa, senpai.group);
    addBoxCollider(colliders, -4.45, 0.2, 1.9, 4.35);

    // 2. BACK-CENTER: Manager Saito's Desk (所長・斎藤さん)
    const mgrDesk = new THREE.Mesh(makeRoundedBox(2.6, 0.96, 1.0, 0.08), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45 }));
    mgrDesk.position.set(0.2, 0.48, -2.6);
    const mgrTop = new THREE.Mesh(makeRoundedBox(2.7, 0.08, 1.1, 0.03), asahiBlueMat);
    mgrTop.position.set(0.2, 0.99, -2.6);
    const junroBook = new THREE.Mesh(makeRoundedBox(0.32, 0.05, 0.4, 0.01), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 }));
    junroBook.position.set(-0.3, 1.05, -2.45);
    const manager = buildHumanoid3D({
        topColor: '#0369a1',
        pantsColor: '#0f172a',
        tieColor: '#ef4444',
        hairColor: '#334155',
        hairStyle: 'short',
        glasses: true,
        gender: 'male',
    });
    manager.group.position.set(0.2, 0, -3.45);
    npcs.push(manager);
    root.add(mgrDesk, mgrTop, junroBook, manager.group);
    addBoxCollider(colliders, 0.2, -2.9, 2.75, 1.75);

    // 3. RIGHT BAY: Authentic 3D Honda Super Cub Asahi Delivery Scooter!
    const cub = buildSuperCubScooter3D();
    cub.position.set(4.6, 0, -1.2);
    cub.rotation.y = -0.35;
    root.add(cub);
    addBoxCollider(colliders, 4.6, -1.2, 1.45, 2.05);

    const departBanner = new THREE.Mesh(
        makeRoundedBox(0.09, 0.72, 2.2, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '配達出発 🛵 →', subtext: 'Ra Khu phố phát báo 03:00', bg: '#0284c7', fg: '#ffffff', subFg: '#fef08a', border: '#bae6fd', width: 512, height: 150, fontSize: 44 }) })
    );
    departBanner.position.set(7.15, 2.45, -1.2);
    root.add(departBanner);

    // 4. RIGHT-FRONT: Visual QuizKi SRS Study Stand for Newspaper Students
    const srsBody = new THREE.Mesh(makeRoundedBox(1.06, 2.0, 1.12, 0.09), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    srsBody.position.set(5.3, 1.0, 2.4);
    const srsUi = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#0284c7') }));
    srsUi.rotation.y = -Math.PI / 2;
    srsUi.position.set(4.74, 1.32, 2.4);
    root.add(srsBody, srsUi);
    addBoxCollider(colliders, 5.3, 2.4, 1.25, 1.25);

    // Front Garage Roll-up Shutter Door (for early morning newspaper truck delivery!)
    const shutter = new THREE.Mesh(makeRoundedBox(6.8, 3.2, 0.14, 0.04), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.35, roughness: 0.5 }));
    shutter.position.set(0, 1.6, 6.02);
    const truckSign = new THREE.Mesh(
        makeRoundedBox(4.4, 0.72, 0.08, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '朝刊トラック搬入口 🚚', subtext: '02:00 AM Newspaper Arrival', bg: '#0f172a', fg: '#facc15', subFg: '#e2e8f0', border: '#38bdf8', width: 512, height: 140, fontSize: 38 }) })
    );
    truckSign.rotation.y = Math.PI;
    truckSign.position.set(0, 3.65, 6.0);
    root.add(shutter, truckSign);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t) => { npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 0.9, 0)); }],
        colliders,
        camBounds: { minX: -6.7, maxX: 6.7, minZ: -4.1, maxZ: 5.5, maxY: 4.2 },
    };
};

/**
 * Zone B (EXPANDED 44m x 44m LOOPABLE NEIGHBORHOOD): Khu Phố Phát Báo Asahi Lúc 03:30 Sáng
 * - Wide drivable 2-lane looping Tokyo residential grid (Central Cross + 4-Sided Outer Loop Road)
 * - Authentic Japanese crosswalks, red STOP ("止まれ") markings, curved road mirrors, streetlamps & live 3D rain
 * - 8 Real Interactive Delivery Mailboxes (ポスト) + Japanese Houses, Sakura Haitsu Apartment, Flower Shop, Mini-Park,
 *   ASA Morning Refill Truck, Early-Riser Grandpa, Guard Dog near Tanaka House, & Starbucks Shibuya Corner!
 */
export const buildAsahiRouteScene = (scene, gfx = {}) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];
    const maxLights = gfx?.streetLightsCount ?? 4;
    const rainCount = gfx?.rainCount ?? 300;

    scene.background = new THREE.Color('#0b1628');
    scene.fog = new THREE.Fog('#0b1628', 22, gfx?.farClip ? Math.min(62, gfx.farClip) : 56);

    root.add(new THREE.HemisphereLight('#7dd3fc', '#1e293b', maxLights <= 2 ? 1.25 : 0.95));
    const moonDir = new THREE.DirectionalLight('#bae6fd', maxLights <= 2 ? 0.72 : 0.55);
    moonDir.position.set(12, 22, 10);
    root.add(moonDir);

    // Wet Dark Asphalt Base Covering Entire 46m x 46m Drivable Neighborhood
    const road = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 46),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.24, metalness: 0.16 })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    road.name = 'walkable_floor';
    root.add(road);

    // 4 Raised Residential Inner City Blocks (leaves crisp 5.2m drivable Central Cross + Outer Perimeter Loop!)
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.65 });
    [
        [-7.2, -7.2],
        [7.2, -7.2],
        [-7.2, 7.2],
        [7.2, 7.2],
    ].forEach(([bx, bz]) => {
        const block = new THREE.Mesh(makeRoundedBox(7.2, 0.08, 7.2, 0.12), sidewalkMat);
        block.position.set(bx, 0.04, bz);
        block.receiveShadow = true;
        root.add(block);
    });

    // Outer Perimeter Sidewalks framing the 4-Sided Loop Road
    [
        [0, -19.2, 44, 4.2],
        [0, 19.2, 44, 4.2],
        [-19.2, 0, 4.2, 36],
        [19.2, 0, 4.2, 36],
    ].forEach(([sx, sz, sw, sd]) => {
        const swMesh = new THREE.Mesh(makeRoundedBox(sw, 0.09, sd, 0.05), curbMat);
        swMesh.position.set(sx, 0.045, sz);
        root.add(swMesh);
    });

    // Crisp White Dashed Road Lane Markings (Central Cross + 4 Outer Loop Roads)
    const dashMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.78 });
    for (let p = -15.5; p <= 15.5; p += 2.6) {
        if (Math.abs(p) > 3.2) {
            const dNS = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.25), dashMat);
            dNS.rotation.x = -Math.PI / 2;
            dNS.position.set(0, 0.015, p);
            const dEW = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.14), dashMat);
            dEW.rotation.x = -Math.PI / 2;
            dEW.position.set(p, 0.015, 0);
            root.add(dNS, dEW);
        }
        // Outer loop road dashed lines along X=±14 and Z=±14
        if (Math.abs(p) < 13.5) {
            [-14, 14].forEach((lane) => {
                const lNS = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.25), dashMat);
                lNS.rotation.x = -Math.PI / 2;
                lNS.position.set(lane, 0.015, p);
                const lEW = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.14), dashMat);
                lEW.rotation.x = -Math.PI / 2;
                lEW.position.set(p, 0.015, lane);
                root.add(lNS, lEW);
            });
        }
    }

    // Authentic Japanese Crosswalk Zebra Stripes (横断歩道) at Central Intersection (0, 0)
    const zebraMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.88 });
    [-1.8, -1.0, -0.2, 0.6, 1.4].forEach((offset) => {
        [3.1, -3.1].forEach((zPos) => {
            const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.4), zebraMat);
            strip.rotation.x = -Math.PI / 2;
            strip.position.set(offset, 0.018, zPos);
            root.add(strip);
        });
        [3.1, -3.1].forEach((xPos) => {
            const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), zebraMat);
            strip.rotation.x = -Math.PI / 2;
            strip.position.set(xPos, 0.018, offset);
            root.add(strip);
        });
    });

    // Iconic Japanese Red "止まれ" (STOP) Asphalt Road Marking & Corner Curve Mirrors
    const stopTex = createSignTexture({ text: '止まれ', bg: '#b91c1c', fg: '#ffffff', width: 256, height: 128, fontSize: 64 });
    [[1.3, 4.6, 0], [-1.3, -4.6, Math.PI]].forEach(([tx, tz, ry]) => {
        const stopDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: stopTex }));
        stopDecal.rotation.x = -Math.PI / 2;
        stopDecal.rotation.z = ry;
        stopDecal.position.set(tx, 0.02, tz);
        root.add(stopDecal);
    });

    // Warm Japanese Streetlamps & Orange Curve Mirrors (カーブミラー) around the Grid
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.45, roughness: 0.45 });
    const mirrorRimMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 });
    const mirrorGlassMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', metalness: 0.85, roughness: 0.1 });
    [
        [-3.9, -3.9, true], [3.9, -3.9, false], [-3.9, 3.9, false], [3.9, 3.9, true],
        [-10.6, -10.6, false], [10.6, -10.6, true], [-10.6, 10.6, true], [10.6, 10.6, false],
        [-16.8, -8.0, false], [16.8, -6.0, false], [0, -16.8, false], [0, 16.8, false],
    ].forEach(([px, pz, withMirror], idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 10), poleMat);
        pole.position.set(px, 2.2, pz);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
        bulb.position.set(px, 4.42, pz);
        root.add(pole, bulb);
        if (idx < maxLights) {
            const pt = new THREE.PointLight('#fde68a', 2.4, 19);
            pt.position.set(px, 4.2, pz);
            root.add(pt);
        }
        if (withMirror) {
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), mirrorRimMat);
            rim.rotation.z = Math.PI / 2;
            rim.position.set(px, 2.85, pz);
            const glass = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), mirrorGlassMat);
            glass.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2;
            glass.position.set(px + (px < 0 ? 0.04 : -0.04), 2.85, pz);
            root.add(rim, glass);
        }
        addCircleCollider(colliders, px, pz, 0.22);
    });

    // =========================================================================
    // BLOCK NW: Nhà cụ Yamada (山田 1-2-1) & Nhà bác Watanabe (渡辺 2-1-4)
    // =========================================================================
    const hYamada = buildJapaneseHouse3D({ width: 3.4, height: 3.5, depth: 2.6, wallColor: '#f1ece1', roofColor: '#334155', doorColor: '#78350f' });
    hYamada.position.set(-7.1, 0.08, -5.8);
    hYamada.rotation.y = Math.PI / 2;
    const mbYamada = buildJapaneseMailbox3D({ color: '#dc2626', label: '山田 1-2-1' });
    mbYamada.position.set(-3.55, 0.08, -6.2);
    mbYamada.rotation.y = Math.PI / 2;
    root.add(hYamada, mbYamada);

    const hWatanabe = buildJapaneseHouse3D({ width: 3.6, height: 3.3, depth: 2.5, wallColor: '#e2e8f0', roofColor: '#0369a1', doorColor: '#0f172a' });
    hWatanabe.position.set(-7.2, 0.08, -9.1);
    hWatanabe.rotation.y = Math.PI;
    const mbWatanabe = buildJapaneseMailbox3D({ color: '#0284c7', label: '渡辺 2-1-4' });
    mbWatanabe.position.set(-7.0, 0.08, -11.15);
    mbWatanabe.rotation.y = Math.PI;
    root.add(hWatanabe, mbWatanabe);
    addBoxCollider(colliders, -7.2, -7.3, 6.7, 6.8);

    // =========================================================================
    // BLOCK NE: Chung cư Sakura Haitsu (201 止め / 203 佐藤) & Tiệm hoa Takahashi (2部!)
    // =========================================================================
    const aptSakura = buildJapaneseHouse3D({ width: 4.0, height: 4.7, depth: 3.2, wallColor: '#e2e8f0', roofColor: '#0f766e', doorColor: '#0284c7', isApartment: true });
    aptSakura.position.set(7.2, 0.08, -6.0);
    aptSakura.rotation.y = -Math.PI / 2;
    const mbSakura201 = buildJapaneseMailbox3D({ color: '#f43f5e', label: '201(止め)' });
    mbSakura201.position.set(3.55, 0.08, -5.4);
    mbSakura201.rotation.y = -Math.PI / 2;
    const mbSakura203 = buildJapaneseMailbox3D({ color: '#0ea5e9', label: '203 佐藤' });
    mbSakura203.position.set(3.55, 0.08, -7.2);
    mbSakura203.rotation.y = -Math.PI / 2;
    // Protective Apartment Awning Roof over Sakura Haitsu Mailboxes (屋根あり!)
    const awning = new THREE.Mesh(makeRoundedBox(1.1, 0.08, 3.2, 0.03), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.4 }));
    awning.position.set(3.85, 2.25, -6.3);
    const aptSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.48),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'さくらハイツ 集合ポスト', subtext: '屋根あり • 201(止め) 203(佐藤)', bg: '#0f172a', fg: '#facc15', subFg: '#e2e8f0', width: 384, height: 100, fontSize: 28 }) })
    );
    aptSign.rotation.y = -Math.PI / 2;
    aptSign.position.set(3.55, 2.65, -6.3);
    root.add(aptSakura, mbSakura201, mbSakura203, awning, aptSign);

    const hFlower = buildJapaneseHouse3D({ width: 3.8, height: 3.2, depth: 2.4, wallColor: '#fef9c3', roofColor: '#15803d', doorColor: '#b45309' });
    hFlower.position.set(7.2, 0.08, -9.2);
    hFlower.rotation.y = Math.PI;
    const flowerSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.5),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '🌸 高橋花店 (2部)', bg: '#15803d', fg: '#ffffff', width: 320, height: 84, fontSize: 34 }) })
    );
    flowerSign.rotation.y = Math.PI;
    flowerSign.position.set(7.2, 2.7, -10.45);
    const mbTakahashi = buildJapaneseMailbox3D({ color: '#16a34a', label: '高橋花店' });
    mbTakahashi.position.set(7.0, 0.08, -11.15);
    mbTakahashi.rotation.y = Math.PI;
    root.add(hFlower, flowerSign, mbTakahashi);
    addBoxCollider(colliders, 7.2, -7.3, 6.8, 6.8);

    // =========================================================================
    // BLOCK SW: Nhà chị Suzuki (チラシ不要) + Công viên Mini Asagaya + Máy bán nước
    // =========================================================================
    const hSuzuki = buildJapaneseHouse3D({ width: 3.6, height: 3.4, depth: 2.6, wallColor: '#e0f2fe', roofColor: '#1e293b', doorColor: '#0369a1' });
    hSuzuki.position.set(-7.0, 0.08, 6.1);
    hSuzuki.rotation.y = Math.PI / 2;
    const mbSuzuki = buildJapaneseMailbox3D({ color: '#10b981', label: '鈴木 1-3-2' });
    mbSuzuki.position.set(-3.55, 0.08, 6.2);
    mbSuzuki.rotation.y = Math.PI / 2;
    const vend = new THREE.Mesh(makeRoundedBox(1.0, 1.9, 1.2, 0.08), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    vend.position.set(-4.35, 1.03, 9.5);
    const vendFace = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.7), new THREE.MeshBasicMaterial({ map: createVendingFrontTexture() }));
    vendFace.rotation.y = Math.PI / 2;
    vendFace.position.set(-3.84, 1.05, 9.5);
    const parkTree = buildPottedPlant3D({ scale: 1.85, blossom: true, potColor: '#334155' });
    parkTree.position.set(-8.6, 0.08, 9.2);
    root.add(hSuzuki, mbSuzuki, vend, vendFace, parkTree);
    addBoxCollider(colliders, -7.2, 7.2, 6.7, 6.7);

    // =========================================================================
    // BLOCK SE: Nhà cô Tanaka (猛犬注意 + Chó canh 3D!) + Cụ đi bộ + Góc STARBUCKS!
    // =========================================================================
    const hTanaka = buildJapaneseHouse3D({ width: 3.6, height: 3.5, depth: 2.6, wallColor: '#fef3c7', roofColor: '#9a3412', doorColor: '#0f766e' });
    hTanaka.position.set(7.0, 0.08, 6.1);
    hTanaka.rotation.y = -Math.PI / 2;
    const mbTanaka = buildJapaneseMailbox3D({ color: '#0284c7', label: '田中 1-2-5', hasDogWarning: true });
    mbTanaka.position.set(3.55, 0.08, 6.2);
    mbTanaka.rotation.y = -Math.PI / 2;

    // Cute 3D Shiba Inu Guard Dog sitting behind Tanaka's porch!
    const dogGroup = new THREE.Group();
    const shibaMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.72 });
    const shibaCream = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.8 });
    const dogBody = new THREE.Mesh(makeRoundedBox(0.32, 0.28, 0.52, 0.08), shibaMat);
    dogBody.position.y = 0.26;
    const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), shibaMat);
    dogHead.position.set(0, 0.45, 0.22);
    const dogSnout = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), shibaCream);
    dogSnout.position.set(0, 0.42, 0.34);
    const dogTail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), shibaMat);
    dogTail.position.set(0, 0.38, -0.26);
    dogGroup.add(dogBody, dogHead, dogSnout, dogTail);
    dogGroup.position.set(4.55, 0.08, 5.1);
    dogGroup.rotation.y = -Math.PI * 0.45;

    // Early-Riser Grandpa walking beside curb
    const grandpa = buildHumanoid3D({ topColor: '#475569', pantsColor: '#1e293b', hairColor: '#cbd5e1', hairStyle: 'short', glasses: true, gender: 'male' });
    grandpa.group.position.set(4.15, 0.08, 4.15);
    grandpa.group.rotation.y = -Math.PI * 0.55;
    npcs.push(grandpa);

    // Glowing STARBUCKS Corner Signpost on East Edge of SE Block (facing East Loop Road!)
    const sbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.0, 12), new THREE.MeshStandardMaterial({ color: '#00704a' }));
    sbPost.position.set(10.35, 1.5, 8.6);
    const sbBadge = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), new THREE.MeshBasicMaterial({ map: createStarbucksEmblemTexture(), side: THREE.DoubleSide }));
    sbBadge.rotation.y = Math.PI / 2;
    sbBadge.position.set(10.48, 3.15, 8.6);
    const sbSign = new THREE.Mesh(
        makeRoundedBox(0.12, 0.7, 2.4, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'STARBUCKS →', subtext: 'Uống cà phê & Ôn SRS', bg: '#00704a', fg: '#ffffff', subFg: '#a7f3d0', border: '#ffffff', width: 512, height: 150, fontSize: 44 }) })
    );
    sbSign.position.set(10.45, 2.15, 8.6);
    root.add(hTanaka, mbTanaka, dogGroup, grandpa.group, sbPost, sbBadge, sbSign);
    addBoxCollider(colliders, 7.2, 7.2, 6.8, 6.8);

    // =========================================================================
    // OUTER WEST CURB: Nhà cụ Kobayashi (小林 2-3-8) — Final Loop Stop!
    // =========================================================================
    const hKobayashi = buildJapaneseHouse3D({ width: 3.8, height: 3.5, depth: 2.8, wallColor: '#f8fafc', roofColor: '#0f172a', doorColor: '#b45309' });
    hKobayashi.position.set(-19.5, 0.08, 0.0);
    hKobayashi.rotation.y = Math.PI / 2;
    const mbKobayashi = buildJapaneseMailbox3D({ color: '#f59e0b', label: '小林 2-3-8' });
    mbKobayashi.position.set(-16.9, 0.08, 0.0);
    mbKobayashi.rotation.y = Math.PI / 2;
    root.add(hKobayashi, mbKobayashi);
    addBoxCollider(colliders, -18.8, 0.0, 3.4, 4.2);

    // =========================================================================
    // OUTER SOUTH CURB: Tiệm Báo ASAHI Gate + Xe Tải Bổ Sung Báo (朝刊トラック)
    // =========================================================================
    const asaGate = new THREE.Mesh(
        makeRoundedBox(3.6, 1.05, 0.14, 0.04),
        new THREE.MeshBasicMaterial({ map: createAsahiShopSignTexture() })
    );
    asaGate.rotation.y = Math.PI;
    asaGate.position.set(-6.5, 2.35, 17.4);
    const gatePostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 10), poleMat);
    gatePostL.position.set(-8.1, 1.25, 17.4);
    const gatePostR = gatePostL.clone();
    gatePostR.position.x = -4.9;
    root.add(asaGate, gatePostL, gatePostR);
    addBoxCollider(colliders, -6.5, 17.6, 3.8, 1.0);

    // Parked Asahi 02:00 AM Newspaper Delivery Truck on South-East Curb!
    const truck = new THREE.Group();
    const truckBox = new THREE.Mesh(makeRoundedBox(2.2, 2.1, 4.2, 0.08), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    truckBox.position.set(0, 1.45, 0);
    const truckBand = new THREE.Mesh(makeRoundedBox(2.24, 0.55, 4.24, 0.03), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 }));
    truckBand.position.set(0, 1.6, 0);
    const truckCab = new THREE.Mesh(makeRoundedBox(2.05, 1.55, 1.4, 0.08), new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.35 }));
    truckCab.position.set(0, 1.15, -2.75);
    truck.add(truckBox, truckBand, truckCab);
    truck.position.set(7.4, 0.08, 18.2);
    truck.rotation.y = Math.PI / 2;
    root.add(truck);
    addBoxCollider(colliders, 7.4, 18.2, 6.2, 2.6);

    // Decorative Outer Houses & 360° Tokyo Dawn Apartment Skyline Ring
    const nightTex = createSkyscraperFacadeTexture(true);
    const skylineMat = new THREE.MeshStandardMaterial({ map: nightTex, emissive: '#1e293b', emissiveIntensity: 0.35, roughness: 0.78 });
    [
        [-14, 6, -24, 9, 12, 4], [0, 7, -25, 10, 14, 4], [14, 6, -24, 9, 12, 4],
        [-14, 6, 24, 9, 12, 4], [0, 7, 25, 10, 14, 4], [14, 6, 24, 9, 12, 4],
        [-25, 6, -12, 4, 12, 9], [-25, 6, 12, 4, 12, 9],
        [25, 6, -12, 4, 12, 9], [25, 7, 0, 4, 14, 9], [25, 6, 12, 4, 12, 9],
    ].forEach(([bx, by, bz, bw, bh, bd]) => {
        const b = new THREE.Mesh(makeRoundedBox(bw, bh, bd, 0.12), skylineMat);
        b.position.set(bx, by, bz);
        root.add(b);
    });

    // LIVE 3D FALLING RAIN STREAKS SCALED TO DEVICE GRAPHICS PRESET!
    const rainFx = buildRainParticles3D({
        area: { minX: -22, maxX: 22, minY: 0.1, maxY: 7.4, minZ: -22, maxZ: 22 },
        count: rainCount,
    });
    root.add(rainFx.points);

    scene.add(root);
    return {
        root,
        npcs,
        hasDrivableVehicle: true,
        vehicleSpawn: [1.35, 0, 14.0],
        animatables: [(t, dt) => {
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i, 0));
            dogTail.rotation.z = Math.sin(t * 9) * 0.35;
            dogHead.rotation.y = Math.sin(t * 2.1) * 0.25;
            rainFx.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -20.5, maxX: 20.5, minZ: -20.5, maxZ: 20.5, maxY: 7.5 },
    };
};
