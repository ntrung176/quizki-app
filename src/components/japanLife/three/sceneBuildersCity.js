import * as THREE from 'three';
import {
    createSignTexture,
    createCheckerTexture,
    buildHumanoid3D,
} from './threeHelpers';

/**
 * Zone 3: Bright 24h Japanese Konbini (コンビニ — QUIZKI MART)
 * Multi-tier drink coolers, hot snack case, stocked bento/snack aisles, ceiling LED lights & SRS kiosk.
 */
export const buildKonbiniScene = (scene) => {
    const root = new THREE.Group();
    scene.background = new THREE.Color('#f0f9ff');
    scene.fog = new THREE.Fog('#f0f9ff', 18, 40);

    root.add(new THREE.HemisphereLight('#ffffff', '#e2e8f0', 1.4));
    const dir = new THREE.DirectionalLight('#ffffff', 0.9);
    dir.position.set(4, 10, 6);
    root.add(dir);

    const floorTex = createCheckerTexture('#f8fafc', '#e2e8f0', 8);
    floorTex.repeat.set(5, 4);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 14),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Walls + Konbini signature 3-stripe fascia (Orange / Emerald / Rose)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.3), wallMat);
    backWall.position.set(0, 2.4, -5.2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 14), wallMat);
    leftWall.position.set(-7.6, 2.4, 0.5);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 14), wallMat);
    rightWall.position.set(7.6, 2.4, 0.5);
    root.add(backWall, leftWall, rightWall);

    [{ y: 4.35, c: '#f97316' }, { y: 4.12, c: '#10b981' }, { y: 3.92, c: '#f43f5e' }].forEach((stripe) => {
        const barBack = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.18, 0.06), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barBack.position.set(0, stripe.y, -5.02);
        const barLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 13.5), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barLeft.position.set(-7.42, stripe.y, 0.5);
        const barRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 13.5), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barRight.position.set(7.42, stripe.y, 0.5);
        root.add(barBack, barLeft, barRight);
    });

    // Overhead fluorescent ceiling light panels
    [-2.2, 1.8].forEach((lz) => {
        [-3.2, 3.2].forEach((lx) => {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.55), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
            panel.position.set(lx, 4.65, lz);
            root.add(panel);
        });
    });

    // Main Sign
    const mainSign = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 1.2),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: 'QUIZKI MART 24H', subtext: 'お弁当 • おにぎり • コーヒー', bg: '#ffffff', fg: '#059669', subFg: '#475569', border: '#10b981', width: 512, height: 150, fontSize: 48 }),
        })
    );
    mainSign.position.set(0, 3.05, -5.02);
    root.add(mainSign);

    // Checkout Counter + Register + Hot Karaage/Nikuman Warmer Case + Coffee Machine + Sato-kun
    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.04, 1.0), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45 }));
    counter.position.set(0, 0.52, -3.1);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.08, 1.12), new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.4 }));
    counterTop.position.set(0, 1.08, -3.1);
    const reg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.4), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    reg.position.set(-0.6, 1.32, -3.0);
    const hotCase = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.5), new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }));
    hotCase.position.set(1.35, 1.36, -3.05);
    const coffeeMaker = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.42), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }));
    coffeeMaker.position.set(-2.15, 1.43, -3.1);
    root.add(counter, counterTop, reg, hotCase, coffeeMaker);

    const clerk = buildHumanoid3D({ topColor: '#10b981', pantsColor: '#1e293b', hairColor: '#1e1b18', gender: 'male' });
    clerk.group.position.set(0, 0, -4.0);
    root.add(clerk.group);

    // Left Chilled Bento & Onigiri Open Cooler
    const bentoBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.25, 4.6), new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.3 }));
    bentoBody.position.set(-5.8, 1.125, -0.5);
    const bentoHeader = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.44, 4.65),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'お弁当 • おにぎり • 半額', bg: '#f97316', fg: '#ffffff', width: 512, height: 120, fontSize: 40 }) })
    );
    bentoHeader.position.set(-5.8, 2.42, -0.5);
    root.add(bentoBody, bentoHeader);

    const boxColors = ['#ef4444', '#f59e0b', '#10b981', '#0ea5e9', '#fb7185'];
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 5; col++) {
            const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.54), new THREE.MeshStandardMaterial({ color: boxColors[(row + col) % boxColors.length] }));
            box.position.set(-5.15, 0.64 + row * 0.52, -2.1 + col * 0.8);
            root.add(box);
        }
    }

    // Back-Right Drink Cooler Wall (green tea, water, soda bottles)
    const drinkFridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.85), new THREE.MeshStandardMaterial({ color: '#cffafe', roughness: 0.25 }));
    drinkFridge.position.set(5.2, 1.2, -4.5);
    root.add(drinkFridge);
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
            const bottle = new THREE.Mesh(
                new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8),
                new THREE.MeshStandardMaterial({ color: ['#10b981', '#0ea5e9', '#f59e0b', '#ef4444'][(r + c) % 4] })
            );
            bottle.position.set(3.95 + c * 0.48, 0.65 + r * 0.58, -4.05);
            root.add(bottle);
        }
    }

    // Center stocked snack gondola
    const aisle = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.38, 0.9), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.55 }));
    aisle.position.set(0, 0.69, 1.35);
    root.add(aisle);
    [-0.9, -0.3, 0.3, 0.9].forEach((sx, idx) => {
        const snack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.22), new THREE.MeshStandardMaterial({ color: boxColors[idx % boxColors.length] }));
        snack.position.set(sx, 1.52, 1.35);
        root.add(snack);
    });

    // Right QuizKi SRS Terminal Kiosk
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 1.15), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    kiosk.position.set(5.5, 1.025, 0.4);
    const kioskScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 1.05),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'SRS 端末', subtext: 'Ôn thẻ QuizKi', bg: '#0284c7', fg: '#ffffff', width: 256, height: 256, fontSize: 48 }) })
    );
    kioskScreen.position.set(4.96, 1.34, 0.4);
    kioskScreen.rotation.y = -Math.PI / 2;
    root.add(kiosk, kioskScreen);

    scene.add(root);
    return { root, animatables: [] };
};

/**
 * Zone 4: Shinjuku Yamanote Line Station (新宿駅 — 山手線)
 * Platform roof canopy, LED departure display, waiting bench, animated Yamanote Line 3D train,
 * Suica ticket machine, Takahashi-san & automatic IC ticket gates.
 */
export const buildStationScene = (scene) => {
    const root = new THREE.Group();
    scene.background = new THREE.Color('#bae6fd');
    scene.fog = new THREE.Fog('#bae6fd', 22, 50);

    root.add(new THREE.HemisphereLight('#ffffff', '#94a3b8', 1.3));
    const sun = new THREE.DirectionalLight('#fffbeb', 1.15);
    sun.position.set(6, 14, 8);
    root.add(sun);

    const floorTex = createCheckerTexture('#cbd5e1', '#b6c2d1', 10);
    floorTex.repeat.set(6, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Yellow tactile safety paving strip
    const tactile = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.42), new THREE.MeshBasicMaterial({ color: '#facc15' }));
    tactile.rotation.x = -Math.PI / 2;
    tactile.position.set(0, 0.015, -2.8);
    root.add(tactile);

    // Platform Steel Canopy Roof + Pillars
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.45, roughness: 0.45 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.25, 9), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 }));
    canopy.position.set(0, 5.1, 0.5);
    root.add(canopy);
    [-7.0, 0.0, 7.0].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 5.1, 10), steelMat);
        pillar.position.set(px, 2.55, 3.8);
        root.add(pillar);
    });

    // Glowing LED Departure Signboard (山手線 次発 14:22)
    const ledBoard = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.72, 0.16),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: '山手線 14:22 渋谷方面', subtext: '次発 14:25 • まもなく到着', bg: '#090d16', fg: '#4ade80', subFg: '#fbbf24', border: '#334155', width: 512, height: 128, fontSize: 34 }),
        })
    );
    ledBoard.position.set(-4.8, 3.8, -2.3);
    root.add(ledBoard);

    // Waiting bench on platform
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.55), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.5 }));
    benchSeat.position.set(-1.8, 0.48, 3.6);
    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.08), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.5 }));
    benchBack.position.set(-1.8, 0.72, 3.86);
    root.add(benchSeat, benchBack);

    // Iconic Yamanote Line 3D Train with Headlights & Green Stripe
    const train = new THREE.Group();
    const trainBody = new THREE.Mesh(new THREE.BoxGeometry(16.5, 2.75, 2.35), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.38, roughness: 0.32 }));
    trainBody.position.y = 1.48;
    const greenStripe = new THREE.Mesh(new THREE.BoxGeometry(16.56, 0.4, 2.4), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
    greenStripe.position.y = 1.16;
    const roofAc = new THREE.Mesh(new THREE.BoxGeometry(10, 0.28, 1.2), new THREE.MeshStandardMaterial({ color: '#94a3b8' }));
    roofAc.position.y = 2.95;
    train.add(trainBody, greenStripe, roofAc);
    for (let x = -6.4; x <= 6.4; x += 2.1) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.85, 2.4), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.12, metalness: 0.25 }));
        win.position.set(x, 1.9, 0);
        train.add(win);
    }
    train.position.set(0, 0, -5.2);
    root.add(train);

    // Hanging Shinjuku Station Board
    const board = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.25, 0.14),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: '新宿 SHINJUKU', subtext: '山手線 14番ホーム (渋谷・品川方面)', bg: '#ffffff', fg: '#0f172a', subFg: '#059669', border: '#22c55e', width: 640, height: 192, fontSize: 56 }),
        })
    );
    board.position.set(0.4, 3.7, -2.5);
    root.add(board);

    // Suica Ticket Machine (券売機)
    const machine = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.15, 0.9), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.32 }));
    machine.position.set(-5.2, 1.075, -2.0);
    const machineScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.05, 0.95),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '券売機', subtext: 'Suica チャージ', bg: '#f0f9ff', fg: '#0369a1', width: 256, height: 224, fontSize: 52 }) })
    );
    machineScreen.position.set(-5.2, 1.38, -1.54);
    root.add(machine, machineScreen);

    // Station Staff Booth & Takahashi-san
    const staffBooth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.05, 0.9), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45 }));
    staffBooth.position.set(0.5, 0.525, -1.7);
    root.add(staffBooth);
    const staffNpc = buildHumanoid3D({ topColor: '#1e3a5f', pantsColor: '#0f172a', tieColor: '#facc15', hatColor: '#1e3a5f', gender: 'male' });
    staffNpc.group.position.set(0.5, 0, -2.35);
    root.add(staffNpc.group);

    // Automatic IC Ticket Gates (改札)
    [4.4, 5.6, 6.8].forEach((gx) => {
        const gate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 1.5), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.45, roughness: 0.35 }));
        gate.position.set(gx, 0.475, -0.5);
        const icPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.85 }));
        icPad.position.set(gx, 0.98, 0.05);
        root.add(gate, icPad);
    });
    const gateSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.72, 0.1),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '改札 • 新宿出口', subtext: 'Touch Suica →', bg: '#0f172a', fg: '#38bdf8', width: 512, height: 140, fontSize: 44 }) })
    );
    gateSign.position.set(5.6, 2.55, -0.5);
    root.add(gateSign);

    scene.add(root);
    return {
        root,
        animatables: [(t) => { train.position.x = Math.sin(t * 0.24) * 1.5; }],
    };
};

/**
 * Zone 5: Atmospheric Shinjuku Izakaya Night Street (新宿の夜 — 思い出横丁)
 * Flanked by warm wooden machiya storefronts, swaying glowing Chochin lanterns,
 * Izakaya counter with stools & sake bottles, vending machine & night SRS kiosk.
 */
export const buildStreetScene = (scene) => {
    const root = new THREE.Group();
    scene.background = new THREE.Color('#081220');
    scene.fog = new THREE.Fog('#081220', 14, 34);

    root.add(new THREE.HemisphereLight('#38bdf8', '#0f172a', 0.8));
    const lanternGlow = new THREE.PointLight('#fb923c', 2.8, 17);
    lanternGlow.position.set(0.2, 2.8, -1.6);
    const alleyGlow = new THREE.PointLight('#38bdf8', 1.4, 14);
    alleyGlow.position.set(-4.2, 2.0, 2.0);
    root.add(lanternGlow, alleyGlow);

    // Cobblestone dark night alley floor
    const floorTex = createCheckerTexture('#1e293b', '#151e2c', 10);
    floorTex.repeat.set(5, 5);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Side Machiya Buildings flanking the Shinjuku alley
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#3b1d0c', roughness: 0.85 });
    const warmWindowMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.65 });
    const leftBuilding = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 14), darkWoodMat);
    leftBuilding.position.set(-7.6, 2.6, 0.5);
    const rightBuilding = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 14), darkWoodMat);
    rightBuilding.position.set(7.6, 2.6, 0.5);
    root.add(leftBuilding, rightBuilding);

    // Glowing upstairs shoji windows along alley
    [-1.5, 2.0].forEach((wz) => {
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 1.4), warmWindowMat);
        wL.position.set(-6.75, 3.6, wz);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 1.4), warmWindowMat);
        wR.position.set(6.75, 3.6, wz);
        root.add(wL, wR);
    });

    // Main Wooden Izakaya Facade + Counter + Bar Stools + Sake Bottles + Master Kenji
    const facade = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.8, 1.2), darkWoodMat);
    facade.position.set(0.2, 2.4, -4.4);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.25, 1.5), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 }));
    eave.position.set(0.2, 3.3, -3.2);
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 0.9), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 }));
    barCounter.position.set(0.2, 0.525, -2.7);
    root.add(facade, eave, barCounter);

    // Wooden Bar Stools & Sake Bottles on counter
    [-1.6, -0.4, 0.8, 2.0].forEach((sx) => {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.65, 10), new THREE.MeshStandardMaterial({ color: '#78350f' }));
        stool.position.set(sx, 0.325, -1.85);
        root.add(stool);
    });
    [-1.8, -1.5, 1.8, 2.1].forEach((bx, i) => {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.34, 8), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#15803d' : '#b45309' }));
        bottle.position.set(bx, 1.22, -2.75);
        root.add(bottle);
    });

    const kenji = buildHumanoid3D({ topColor: '#0f172a', pantsColor: '#1e293b', hairColor: '#334155', gender: 'male' });
    kenji.group.position.set(0.2, 0, -3.55);
    root.add(kenji.group);

    // Teal & Sky Noren Curtains (酒 / 焼 / 鳥 / 呑 / 処)
    ['酒', '焼', '鳥', '呑', '処'].forEach((ch, idx) => {
        const noren = new THREE.Mesh(
            new THREE.PlaneGeometry(0.95, 0.95),
            new THREE.MeshBasicMaterial({
                map: createSignTexture({ text: ch, bg: idx % 2 === 0 ? '#0f766e' : '#0369a1', fg: '#fef3c7', border: '#e2e8f0', width: 128, height: 128, fontSize: 64 }),
                side: THREE.DoubleSide,
            })
        );
        noren.position.set(-2.0 + idx * 1.1, 2.55, -2.65);
        root.add(noren);
    });

    // Overhead Lantern Cable + Glowing Red & Amber Paper Lanterns (提灯)
    const cable = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: '#334155' }));
    cable.position.set(0, 3.4, 0.6);
    root.add(cable);

    const lanterns = [];
    [
        [-3.2, 2.85, -2.1], [-1.6, 2.85, -2.1], [2.0, 2.85, -2.1], [3.6, 2.85, -2.1],
        [-3.6, 3.05, 0.6], [-1.2, 3.05, 0.6], [1.2, 3.05, 0.6], [3.6, 3.05, 0.6],
    ].forEach(([lx, ly, lz], i) => {
        const lMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 14, 12),
            new THREE.MeshStandardMaterial({
                color: i % 2 === 0 ? '#ef4444' : '#f59e0b',
                emissive: i % 2 === 0 ? '#dc2626' : '#f59e0b',
                emissiveIntensity: 0.95,
            })
        );
        lMesh.scale.set(0.85, 1.25, 0.85);
        lMesh.position.set(lx, ly, lz);
        root.add(lMesh);
        lanterns.push(lMesh);
    });

    // Illuminated Japanese Vending Machine (自販機)
    const vendBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 1.35), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    vendBody.position.set(-5.3, 1.075, 1.6);
    const vendFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 1.38),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '自販機', subtext: 'あったか〜い / つめた〜い', bg: '#0f172a', fg: '#fb7185', subFg: '#38bdf8', border: '#38bdf8', width: 256, height: 256, fontSize: 54 }) })
    );
    vendFace.position.set(-4.71, 1.34, 1.6);
    vendFace.rotation.y = Math.PI / 2;
    root.add(vendBody, vendFace);

    // Night SRS Lantern Kiosk on Right
    const srsPillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 1.1), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }));
    srsPillar.position.set(5.2, 1.175, 0.8);
    const srsSign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.5),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '新宿 SRS', subtext: 'Săn Từ QuizKi', bg: '#059669', fg: '#fef08a', subFg: '#ffffff', border: '#34d399', width: 256, height: 320, fontSize: 48 }) })
    );
    srsSign.position.set(4.64, 1.36, 0.8);
    srsSign.rotation.y = -Math.PI / 2;
    root.add(srsPillar, srsSign);

    scene.add(root);
    return {
        root,
        animatables: [(t) => { lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.1 + i) * 0.08; }); }],
    };
};
