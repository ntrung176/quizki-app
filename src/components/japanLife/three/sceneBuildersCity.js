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
    buildCup3D,
} from './threeHelpers';
import {
    createWindowViewTexture,
    createSkyscraperFacadeTexture,
    createSrsUiTexture,
    createVendingFrontTexture,
    createTicketMachineTexture,
    createCoinLockerTexture,
    buildOnigiri3D,
    buildBentoBox3D,
    buildRamenBowl3D,
    buildChochinLantern3D,
    buildCoffeeMachine3D,
} from './propGraphics3D';
import {
    buildFloatingParticles3D,
    buildSteamWisps3D,
} from './atmosphereFX3D';

/**
 * Zone 3: Bright 24h Japanese Konbini (コンビニ — QUIZKI MART)
 * Rounded coolers, coffee/ATM station, stocked shelves, exit to Shinjuku Station & solid colliders.
 */
export const buildKonbiniScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];

    scene.background = new THREE.Color('#f0f9ff');
    scene.fog = new THREE.Fog('#f0f9ff', 18, 42);

    root.add(new THREE.HemisphereLight('#ffffff', '#e2e8f0', 1.42));
    const dir = new THREE.DirectionalLight('#ffffff', 0.92);
    dir.position.set(4, 11, 6);
    root.add(dir);

    const floorTex = createCheckerTexture('#f8fafc', '#e6edf5', 8);
    floorTex.repeat.set(5, 4);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 14),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.4 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Walls + Signature 3-Stripe Konbini Fascia
    const wallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.8, 0.3), wallMat);
    backWall.position.set(0, 2.4, -5.2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 14), wallMat);
    leftWall.position.set(-7.6, 2.4, 0.5);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 14), wallMat);
    rightWall.position.set(7.6, 2.4, 0.5);
    root.add(backWall, leftWall, rightWall);

    [{ y: 4.35, c: '#f97316' }, { y: 4.12, c: '#10b981' }, { y: 3.92, c: '#f43f5e' }].forEach((stripe) => {
        const barBack = new THREE.Mesh(makeRoundedBox(15.2, 0.17, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barBack.position.set(0, stripe.y, -5.02);
        const barLeft = new THREE.Mesh(makeRoundedBox(0.07, 0.17, 13.5, 0.02), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barLeft.position.set(-7.42, stripe.y, 0.5);
        const barRight = new THREE.Mesh(makeRoundedBox(0.07, 0.17, 13.5, 0.02), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barRight.position.set(7.42, stripe.y, 0.5);
        root.add(barBack, barLeft, barRight);
    });

    [-2.2, 1.8].forEach((lz) => {
        [-3.2, 3.2].forEach((lx) => {
            const panel = new THREE.Mesh(makeRoundedBox(3.6, 0.08, 0.56, 0.03), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
            panel.position.set(lx, 4.65, lz);
            root.add(panel);
        });
    });

    const mainSign = new THREE.Mesh(
        makeRoundedBox(4.4, 1.22, 0.08, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: 'QUIZKI MART 24H', subtext: 'お弁当 • おにぎり • コーヒー', bg: '#ffffff', fg: '#059669', subFg: '#475569', border: '#10b981', width: 512, height: 150, fontSize: 48 }),
        })
    );
    mainSign.position.set(0, 3.05, -5.02);
    root.add(mainSign);

    // Rounded Checkout Counter + Register + Steaming Nikuman Warmer + Coffee + Clerk Sato-kun
    const counter = new THREE.Mesh(makeRoundedBox(5.8, 1.04, 1.02, 0.08), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.42 }));
    counter.position.set(0, 0.52, -3.1);
    const counterTop = new THREE.Mesh(makeRoundedBox(5.94, 0.09, 1.14, 0.04), new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.36 }));
    counterTop.position.set(0, 1.08, -3.1);
    const reg = new THREE.Mesh(makeRoundedBox(0.56, 0.42, 0.4, 0.04), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    reg.position.set(-0.6, 1.32, -3.0);
    const hotCase = new THREE.Mesh(makeRoundedBox(0.88, 0.5, 0.52, 0.05), new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.25, transparent: true, opacity: 0.45 }));
    hotCase.position.set(1.35, 1.37, -3.05);
    // Real 3D Steaming Nikuman buns inside hot snack warmer!
    [-0.22, 0, 0.22].forEach((nx) => {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.7 }));
        bun.scale.set(1, 0.78, 1);
        bun.position.set(1.35 + nx, 1.24, -3.05);
        root.add(bun);
    });
    const coffeeMaker = buildCoffeeMachine3D();
    coffeeMaker.position.set(-2.15, 1.12, -3.1);
    root.add(counter, counterTop, reg, hotCase, coffeeMaker);

    const clerk = buildHumanoid3D({ topColor: '#f8fafc', apronColor: '#10b981', pantsColor: '#1e293b', hairColor: '#1e1b18', hairStyle: 'short', gender: 'male' });
    clerk.group.position.set(0, 0, -4.0);
    root.add(clerk.group);
    addBoxCollider(colliders, 0, -3.35, 6.0, 1.85);

    // Left Rounded Chilled Bento & Onigiri Open Cooler with REAL 3D Bentos & Onigiris!
    const bentoBody = new THREE.Mesh(makeRoundedBox(1.12, 2.25, 4.6, 0.08), new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.28 }));
    bentoBody.position.set(-5.8, 1.125, -0.5);
    const bentoHeader = new THREE.Mesh(
        makeRoundedBox(1.18, 0.46, 4.68, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'お弁当 • おにぎり • 半額', bg: '#f97316', fg: '#ffffff', width: 512, height: 120, fontSize: 40 }) })
    );
    bentoHeader.position.set(-5.8, 2.43, -0.5);
    root.add(bentoBody, bentoHeader);

    const boxColors = ['#ef4444', '#f59e0b', '#10b981', '#0ea5e9', '#fb7185'];
    for (let col = 0; col < 5; col++) {
        // Bottom shelf: detailed 3D Bento boxes
        const bento = buildBentoBox3D();
        bento.position.set(-5.12, 0.62, -2.1 + col * 0.8);
        bento.rotation.y = Math.PI / 2;
        root.add(bento);
        // Middle & top shelves: authentic triangular 3D Onigiri rice balls!
        const oni1 = buildOnigiri3D();
        oni1.position.set(-5.14, 1.16, -2.1 + col * 0.8);
        oni1.rotation.y = Math.PI / 2;
        const oni2 = buildOnigiri3D();
        oni2.position.set(-5.14, 1.66, -2.1 + col * 0.8);
        oni2.rotation.y = Math.PI / 2;
        root.add(oni1, oni2);
    }
    addBoxCollider(colliders, -5.8, -0.5, 1.38, 4.72);

    // Left-Front Konbini Coffee Machine & Visual ATM Terminal (no raw text boxes!)
    const atmBody = new THREE.Mesh(makeRoundedBox(1.15, 1.95, 0.92, 0.08), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
    atmBody.position.set(-5.35, 0.975, 3.25);
    const atmScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 1.05),
        new THREE.MeshBasicMaterial({ map: createTicketMachineTexture() })
    );
    atmScreen.rotation.y = Math.PI / 2;
    atmScreen.position.set(-4.76, 1.28, 3.25);
    const cafeBar = new THREE.Mesh(makeRoundedBox(1.15, 1.0, 0.95, 0.07), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.55 }));
    cafeBar.position.set(-5.35, 0.5, 4.22);
    const selfCoffee = buildCoffeeMachine3D();
    selfCoffee.rotation.y = Math.PI / 2;
    selfCoffee.position.set(-5.4, 1.0, 4.22);
    const coffeeCup = buildCup3D({ cupColor: '#ffffff', liquidColor: '#451a03' });
    coffeeCup.position.set(-4.95, 1.0, 4.35);
    root.add(atmBody, atmScreen, cafeBar, selfCoffee, coffeeCup);
    addBoxCollider(colliders, -5.35, 3.72, 1.32, 1.96);

    // Back-Right Drink Cooler Wall
    const drinkFridge = new THREE.Mesh(makeRoundedBox(3.2, 2.4, 0.88, 0.08), new THREE.MeshStandardMaterial({ color: '#cffafe', roughness: 0.25 }));
    drinkFridge.position.set(5.2, 1.2, -4.5);
    root.add(drinkFridge);
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
            const bottle = new THREE.Mesh(
                new THREE.CapsuleGeometry(0.068, 0.18, 6, 10),
                new THREE.MeshStandardMaterial({ color: ['#10b981', '#0ea5e9', '#f59e0b', '#ef4444'][(r + c) % 4], roughness: 0.35 })
            );
            bottle.position.set(3.95 + c * 0.48, 0.65 + r * 0.58, -4.02);
            root.add(bottle);
        }
    }
    addBoxCollider(colliders, 5.2, -4.5, 3.32, 1.05);

    // Center Rounded Snack Gondola (Solid Collider)
    const aisle = new THREE.Mesh(makeRoundedBox(2.7, 1.38, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }));
    aisle.position.set(0, 0.69, 1.4);
    root.add(aisle);
    [-0.9, -0.3, 0.3, 0.9].forEach((sx, idx) => {
        const snack = new THREE.Mesh(makeRoundedBox(0.42, 0.32, 0.24, 0.04), new THREE.MeshStandardMaterial({ color: boxColors[idx % boxColors.length], roughness: 0.5 }));
        snack.position.set(sx, 1.54, 1.4);
        root.add(snack);
    });
    addBoxCollider(colliders, 0, 1.4, 2.82, 1.02);

    // Right Rounded QuizKi SRS Terminal Kiosk with Visual Flashcard UI
    const kiosk = new THREE.Mesh(makeRoundedBox(1.06, 2.05, 1.16, 0.09), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    kiosk.position.set(5.5, 1.025, 0.4);
    const kioskScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 1.05),
        new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#0ea5e9') })
    );
    kioskScreen.rotation.y = -Math.PI / 2;
    kioskScreen.position.set(4.95, 1.34, 0.4);
    root.add(kiosk, kioskScreen);
    addBoxCollider(colliders, 5.5, 0.4, 1.24, 1.3);

    // Potted Plant & Right-Front Automatic Sliding Glass Exit to Shinjuku Station
    const plant = buildPottedPlant3D({ scale: 1.05, potColor: '#10b981', leafColor: '#16a34a' });
    plant.position.set(-6.15, 0, -4.15);
    root.add(plant);
    addCircleCollider(colliders, -6.15, -4.15, 0.42);

    const exitDoor = new THREE.Mesh(makeRoundedBox(0.18, 2.55, 2.1, 0.05), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 }));
    exitDoor.position.set(7.38, 1.28, 3.8);
    const exitSign = new THREE.Mesh(
        makeRoundedBox(0.08, 0.65, 2.1, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '大阪駅へ →', subtext: 'Ra Ga JR Osaka', bg: '#0284c7', fg: '#ffffff', border: '#7dd3fc', width: 512, height: 150, fontSize: 46 }) })
    );
    exitSign.position.set(7.24, 2.9, 3.8);
    root.add(exitDoor, exitSign);

    // Front Konbini Glass Storefront Wall (+Z = +6.85) + 3-Color Stripes + Full Bright Ceiling (ZERO void!)
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 4.8, 0.3), wallMat);
    frontWall.position.set(0, 2.4, 6.85);
    [{ y: 4.35, c: '#f97316' }, { y: 4.12, c: '#10b981' }, { y: 3.92, c: '#f43f5e' }].forEach((stripe) => {
        const barFront = new THREE.Mesh(makeRoundedBox(15.2, 0.17, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: stripe.c }));
        barFront.position.set(0, stripe.y, 6.68);
        root.add(barFront);
    });
    const frontWindow = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 2.5), new THREE.MeshBasicMaterial({ map: createWindowViewTexture('apartment') }));
    frontWindow.rotation.y = Math.PI;
    frontWindow.position.set(0, 2.1, 6.67);
    const autoDoorBanner = new THREE.Mesh(
        makeRoundedBox(3.2, 0.65, 0.08, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '自動ドア • 24H営業', subtext: 'いらっしゃいませ', bg: '#059669', fg: '#ffffff', subFg: '#d1fae5', border: '#ffffff', width: 512, height: 128, fontSize: 42 }) })
    );
    autoDoorBanner.rotation.y = Math.PI;
    autoDoorBanner.position.set(0, 3.35, 6.66);
    const kbCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(15.8, 12.6),
        new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 })
    );
    kbCeiling.rotation.x = Math.PI / 2;
    kbCeiling.position.set(0, 4.74, 0.8);
    root.add(frontWall, frontWindow, autoDoorBanner, kbCeiling);

    const hotSteam = buildSteamWisps3D(1.35, 1.56, -3.05, 0.72);
    root.add(hotSteam.group);

    scene.add(root);
    return {
        root,
        npcs: [clerk],
        animatables: [(t) => {
            animateHumanoidWalk(clerk, t, 0);
            hotSteam.update(t);
        }],
        colliders,
        camBounds: { minX: -6.9, maxX: 6.9, minZ: -4.5, maxZ: 6.2, maxY: 4.3 },
    };
};

/**
 * Zone 4: Shinjuku Yamanote Line Station (新宿駅 — 山手線)
 * Smooth aerodynamic Yamanote train, rounded benches, Coin Lockers, Suica machine,
 * Takahashi-san, automatic IC gates & complete solid colliders.
 */
export const buildStationScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];

    scene.background = new THREE.Color('#bae6fd');
    scene.fog = new THREE.Fog('#bae6fd', 22, 52);

    root.add(new THREE.HemisphereLight('#ffffff', '#94a3b8', 1.35));
    const sun = new THREE.DirectionalLight('#fffbeb', 1.15);
    sun.position.set(6, 14, 8);
    root.add(sun);

    const floorTex = createCheckerTexture('#cbd5e1', '#bac6d6', 10);
    floorTex.repeat.set(6, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    const tactile = new THREE.Mesh(new THREE.PlaneGeometry(20, 0.42), new THREE.MeshBasicMaterial({ color: '#facc15' }));
    tactile.rotation.x = -Math.PI / 2;
    tactile.position.set(0, 0.015, -2.7);
    root.add(tactile);

    // Platform Steel Canopy Roof + Cylindrical Pillars (Solid Circle Colliders)
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.42, roughness: 0.42 });
    const canopy = new THREE.Mesh(makeRoundedBox(20, 0.26, 9.2, 0.06), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 }));
    canopy.position.set(0, 5.1, 0.5);
    root.add(canopy);
    [-7.0, 0.4, 7.0].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 5.1, 16), steelMat);
        pillar.position.set(px, 2.55, 3.9);
        root.add(pillar);
        addCircleCollider(colliders, px, 3.9, 0.3);
    });

    // LED Departure Signboard
    const ledBoard = new THREE.Mesh(
        makeRoundedBox(3.4, 0.74, 0.16, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: '大阪環状線 14:22 難波・天王寺方面', subtext: '次発 14:25 • まもなく到着', bg: '#090d16', fg: '#4ade80', subFg: '#fbbf24', border: '#334155', width: 512, height: 128, fontSize: 30 }),
        })
    );
    ledBoard.position.set(-4.8, 3.8, -2.3);
    root.add(ledBoard);

    // Rounded Platform Waiting Bench (Solid Collider)
    const benchSeat = new THREE.Mesh(makeRoundedBox(2.25, 0.12, 0.56, 0.04), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.45 }));
    benchSeat.position.set(-1.6, 0.48, 3.85);
    const benchBack = new THREE.Mesh(makeRoundedBox(2.25, 0.45, 0.1, 0.04), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45 }));
    benchBack.position.set(-1.6, 0.74, 4.12);
    [-2.5, -0.7].forEach((bx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.46, 10), steelMat);
        leg.position.set(bx, 0.23, 3.85);
        root.add(leg);
    });
    root.add(benchSeat, benchBack);
    addBoxCollider(colliders, -1.6, 3.88, 2.35, 0.72);

    // Japanese Coin Lockers with Authentic 3x4 Door Grid & Occupancy LEDs (Solid Collider)
    const lockerBody = new THREE.Mesh(makeRoundedBox(2.25, 2.05, 0.78, 0.08), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 }));
    lockerBody.position.set(3.2, 1.025, 4.45);
    const lockerFace = new THREE.Mesh(
        new THREE.PlaneGeometry(2.08, 1.82),
        new THREE.MeshBasicMaterial({ map: createCoinLockerTexture() })
    );
    lockerFace.rotation.y = Math.PI;
    lockerFace.position.set(3.2, 1.04, 4.05);
    root.add(lockerBody, lockerFace);
    addBoxCollider(colliders, 3.2, 4.45, 2.35, 0.92);

    // Friendly Commuter NPC waiting on platform
    const commuter = buildHumanoid3D({ topColor: '#334155', pantsColor: '#0f172a', tieColor: '#ef4444', hairStyle: 'short', glasses: true, gender: 'male' });
    commuter.group.position.set(-3.2, 0, 2.4);
    commuter.group.rotation.y = Math.PI * 0.9;
    root.add(commuter.group);
    addCircleCollider(colliders, -3.2, 2.4, 0.42);

    // Sleek Rounded Yamanote Line 3D Train
    const train = new THREE.Group();
    const trainBody = new THREE.Mesh(makeRoundedBox(16.6, 2.75, 2.38, 0.22), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.35, roughness: 0.28 }));
    trainBody.position.y = 1.48;
    const greenStripe = new THREE.Mesh(makeRoundedBox(16.68, 0.42, 2.44, 0.06), new THREE.MeshBasicMaterial({ color: '#f97316' }));
    greenStripe.position.y = 1.16;
    const roofAc = new THREE.Mesh(makeRoundedBox(10, 0.28, 1.2, 0.08), new THREE.MeshStandardMaterial({ color: '#94a3b8' }));
    roofAc.position.y = 2.95;
    train.add(trainBody, greenStripe, roofAc);
    for (let x = -6.4; x <= 6.4; x += 2.1) {
        const win = new THREE.Mesh(makeRoundedBox(1.35, 0.85, 2.44, 0.08), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.12, metalness: 0.25 }));
        win.position.set(x, 1.9, 0);
        train.add(win);
    }
    train.position.set(0, 0, -5.2);
    root.add(train);

    const board = new THREE.Mesh(
        makeRoundedBox(4.4, 1.25, 0.15, 0.05),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: '大阪 OSAKA', subtext: '大阪環状線 1番ホーム (天王寺・難波・京都方面)', bg: '#ffffff', fg: '#0f172a', subFg: '#ea580c', border: '#f97316', width: 640, height: 192, fontSize: 54 }),
        })
    );
    board.position.set(0.4, 3.7, -2.5);
    root.add(board);

    // Rounded Suica Ticket Machine with Detailed Touch-UI & IC Card Reader Graphic
    const machine = new THREE.Mesh(makeRoundedBox(1.42, 2.15, 0.92, 0.09), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.3 }));
    machine.position.set(-5.2, 1.075, -2.0);
    const machineScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.16, 1.55),
        new THREE.MeshBasicMaterial({ map: createTicketMachineTexture() })
    );
    machineScreen.position.set(-5.2, 1.18, -1.53);
    root.add(machine, machineScreen);
    addBoxCollider(colliders, -5.2, -2.0, 1.56, 1.05);

    // Rounded Station Staff Booth & Takahashi-san (Solid Collider)
    const staffBooth = new THREE.Mesh(makeRoundedBox(1.62, 1.05, 0.92, 0.08), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.42 }));
    staffBooth.position.set(0.5, 0.525, -1.75);
    root.add(staffBooth);
    const staffNpc = buildHumanoid3D({ topColor: '#1e3a5f', pantsColor: '#0f172a', tieColor: '#facc15', hatColor: '#1e3a5f', gender: 'male' });
    staffNpc.group.position.set(0.5, 0, -2.35);
    root.add(staffNpc.group);
    addBoxCollider(colliders, 0.5, -1.9, 1.76, 1.45);

    // Rounded Automatic IC Ticket Gates (Solid Colliders on Gate Posts!)
    [4.4, 5.6, 6.8].forEach((gx) => {
        const gate = new THREE.Mesh(makeRoundedBox(0.32, 0.96, 1.52, 0.06), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.42, roughness: 0.32 }));
        gate.position.set(gx, 0.48, -0.5);
        const icPad = new THREE.Mesh(makeRoundedBox(0.24, 0.055, 0.28, 0.02), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.85 }));
        icPad.position.set(gx, 0.99, 0.05);
        root.add(gate, icPad);
        addBoxCollider(colliders, gx, -0.5, 0.36, 1.58);
    });
    const gateSign = new THREE.Mesh(
        makeRoundedBox(2.65, 0.72, 0.12, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '改札 • 道頓堀出口', subtext: 'Touch ICOCA →', bg: '#0f172a', fg: '#38bdf8', width: 512, height: 140, fontSize: 44 }) })
    );
    gateSign.position.set(5.6, 2.55, -0.5);
    root.add(gateSign);

    // 360° Shinjuku Station Enclosure: Rear Concourse Wall (+Z = +6.5), Platform Windbreaks & Tokyo Skyline Backdrop!
    const concourseWall = new THREE.Mesh(
        new THREE.BoxGeometry(22, 5.2, 0.35),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.82 })
    );
    concourseWall.position.set(0, 2.6, 6.55);
    const stationStripe = new THREE.Mesh(makeRoundedBox(21.6, 0.36, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: '#f97316' }));
    stationStripe.position.set(0, 3.85, 6.35);
    const routeMap = new THREE.Mesh(
        makeRoundedBox(4.8, 1.7, 0.09, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: 'JR 大阪環状線 路線図',
                subtext: '大阪 → 天満 → 京橋 → 大阪城公園 → 天王寺 → 難波',
                bg: '#ffffff',
                fg: '#ea580c',
                subFg: '#0f172a',
                border: '#f97316',
                width: 640,
                height: 224,
                fontSize: 42,
            }),
        })
    );
    routeMap.rotation.y = Math.PI;
    routeMap.position.set(-2.5, 2.35, 6.32);

    const exitBoard = new THREE.Mesh(
        makeRoundedBox(3.8, 1.0, 0.09, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: '← 梅田 Umeda • 難波 Namba →',
                subtext: 'JR OSAKA STATION • KANSAI',
                bg: '#0f172a',
                fg: '#facc15',
                subFg: '#e2e8f0',
                border: '#38bdf8',
                width: 512,
                height: 140,
                fontSize: 32,
            }),
        })
    );
    exitBoard.rotation.y = Math.PI;
    exitBoard.position.set(3.5, 3.05, 6.32);

    // Side platform end windbreak walls
    const endWallL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 13.5), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78 }));
    endWallL.position.set(-10.2, 2.6, 0.5);
    const endWallR = endWallL.clone();
    endWallR.position.x = 10.2;

    // Distant Shinjuku Skyscraper Skyline with Glass Window Grids beyond the Yamanote Tracks (-Z)
    const dayCityTex = createSkyscraperFacadeTexture(false);
    const cityBuildings = [
        [-13, 5.5, -13, 3.6, 11, 3.2],
        [-8.5, 7.5, -14.5, 4.2, 15, 3.8],
        [-3.2, 6.0, -13.5, 3.8, 12, 3.2],
        [2.2, 8.5, -15.0, 4.4, 17, 3.8],
        [7.6, 6.5, -13.8, 3.8, 13, 3.4],
        [12.5, 5.0, -13.0, 3.4, 10, 3.2],
    ];
    cityBuildings.forEach(([bx, by, bz, bw, bh, bd]) => {
        const bldg = new THREE.Mesh(makeRoundedBox(bw, bh, bd, 0.12), new THREE.MeshStandardMaterial({ map: dayCityTex, roughness: 0.65 }));
        bldg.position.set(bx, by, bz);
        root.add(bldg);
    });
    const oppPlatform = new THREE.Mesh(new THREE.BoxGeometry(26, 1.3, 4.5), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 }));
    oppPlatform.position.set(0, 0.65, -9.2);
    root.add(concourseWall, stationStripe, routeMap, exitBoard, endWallL, endWallR, oppPlatform);

    scene.add(root);
    return {
        root,
        npcs: [staffNpc, commuter],
        animatables: [(t) => {
            train.position.x = Math.sin(t * 0.24) * 1.5;
            animateHumanoidWalk(staffNpc, t, 0);
            animateHumanoidWalk(commuter, t + 1.3, 0);
        }],
        colliders,
        camBounds: { minX: -9.3, maxX: 9.3, minZ: -2.4, maxZ: 5.9, maxY: 4.55 },
    };
};

/**
 * Zone 5: Atmospheric Shinjuku Izakaya Night Street (新宿の夜 — 思い出横丁)
 * Glowing Machiya townhouses, swaying curved Chochin lanterns, Izakaya counter,
 * NEW Late-Night Ramen Yatai Cart, Blooming Night Sakura Trees & complete solid colliders.
 */
export const buildStreetScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];

    scene.background = new THREE.Color('#081220');
    scene.fog = new THREE.Fog('#081220', 15, 36);

    root.add(new THREE.HemisphereLight('#38bdf8', '#0f172a', 0.85));
    const lanternGlow = new THREE.PointLight('#fb923c', 3.0, 18);
    lanternGlow.position.set(0.2, 2.8, -1.6);
    const alleyGlow = new THREE.PointLight('#38bdf8', 1.4, 15);
    alleyGlow.position.set(-4.2, 2.2, 2.5);
    const ramenGlow = new THREE.PointLight('#f59e0b', 1.8, 10);
    ramenGlow.position.set(-4.2, 2.3, 4.3);
    root.add(lanternGlow, alleyGlow, ramenGlow);

    const floorTex = createCheckerTexture('#1e293b', '#151e2c', 10);
    floorTex.repeat.set(5, 5);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.74 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Side Machiya Buildings flanking alley
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#3b1d0c', roughness: 0.82 });
    const warmWindowMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.7 });
    const leftBuilding = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 14), darkWoodMat);
    leftBuilding.position.set(-7.6, 2.6, 0.5);
    const rightBuilding = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 14), darkWoodMat);
    rightBuilding.position.set(7.6, 2.6, 0.5);
    root.add(leftBuilding, rightBuilding);

    [-1.5, 2.0].forEach((wz) => {
        const wL = new THREE.Mesh(makeRoundedBox(0.12, 1.1, 1.4, 0.04), warmWindowMat);
        wL.position.set(-6.75, 3.6, wz);
        const wR = new THREE.Mesh(makeRoundedBox(0.12, 1.1, 1.4, 0.04), warmWindowMat);
        wR.position.set(6.75, 3.6, wz);
        root.add(wL, wR);
    });

    // Main Wooden Izakaya Facade + Rounded Counter + Stools + Sake Bottles + Master Kenji
    const facade = new THREE.Mesh(makeRoundedBox(11.5, 4.8, 1.2, 0.08), darkWoodMat);
    facade.position.set(0.2, 2.4, -4.4);
    const eave = new THREE.Mesh(makeRoundedBox(11.8, 0.26, 1.55, 0.06), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.68 }));
    eave.position.set(0.2, 3.3, -3.2);
    const barCounter = new THREE.Mesh(makeRoundedBox(5.6, 1.05, 0.92, 0.08), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.55 }));
    barCounter.position.set(0.2, 0.525, -2.7);
    root.add(facade, eave, barCounter);

    [-1.6, -0.4, 0.8, 2.0].forEach((sx) => {
        const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#b45309' }));
        stoolSeat.position.set(sx, 0.64, -1.85);
        const stoolBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#78350f' }));
        stoolBase.position.set(sx, 0.3, -1.85);
        root.add(stoolSeat, stoolBase);
    });
    [-1.8, -1.5, 1.8, 2.1].forEach((bx, i) => {
        const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#15803d' : '#b45309' }));
        bottle.position.set(bx, 1.22, -2.75);
        root.add(bottle);
    });
    // Authentic Glowing Yakitori Charcoal Grill & Skewers on Izakaya Counter!
    const grill = new THREE.Mesh(makeRoundedBox(0.95, 0.16, 0.36, 0.03), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
    grill.position.set(0.2, 1.13, -2.72);
    const embers = new THREE.Mesh(makeRoundedBox(0.82, 0.04, 0.24, 0.01), new THREE.MeshBasicMaterial({ color: '#f97316' }));
    embers.position.set(0.2, 1.21, -2.72);
    root.add(grill, embers);

    const kenji = buildHumanoid3D({ topColor: '#0f172a', apronColor: '#0f766e', pantsColor: '#1e293b', hairColor: '#334155', hairStyle: 'spiky', gender: 'male' });
    kenji.group.position.set(0.2, 0, -3.55);
    root.add(kenji.group);
    addBoxCollider(colliders, 0.2, -2.45, 5.85, 1.72);

    // Noren Curtains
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

    // Blooming Night Sakura Trees in rounded planters (Solid Circle Colliders)
    [[-5.4, -1.6], [5.4, -1.6]].forEach(([sx, sz]) => {
        const sakura = buildPottedPlant3D({ scale: 1.55, blossom: true, potColor: '#334155' });
        sakura.position.set(sx, 0, sz);
        root.add(sakura);
        addCircleCollider(colliders, sx, sz, 0.52);
    });

    // Overhead Lantern Cable + Swaying Rounded Chochin Lanterns
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 13.5, 6), new THREE.MeshBasicMaterial({ color: '#334155' }));
    cable.rotation.z = Math.PI / 2;
    cable.position.set(0, 3.4, 0.6);
    root.add(cable);

    const lanterns = [];
    [
        [-3.2, 2.85, -2.1], [-1.6, 2.85, -2.1], [2.0, 2.85, -2.1], [3.6, 2.85, -2.1],
        [-3.6, 3.05, 0.6], [-1.2, 3.05, 0.6], [1.2, 3.05, 0.6], [3.6, 3.05, 0.6],
    ].forEach(([lx, ly, lz], i) => {
        const lMesh = buildChochinLantern3D(i % 2 === 0 ? '#ef4444' : '#f59e0b');
        lMesh.position.set(lx, ly, lz);
        root.add(lMesh);
        lanterns.push(lMesh);
    });

    // Detailed Japanese Vending Machine with 18 Illustrated Bottles + HOT/COLD Buttons (No crude text!)
    const vendBody = new THREE.Mesh(makeRoundedBox(1.16, 2.15, 1.38, 0.09), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 }));
    vendBody.position.set(-5.3, 1.075, 1.6);
    const vendFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.26, 1.96),
        new THREE.MeshBasicMaterial({ map: createVendingFrontTexture() })
    );
    vendFace.rotation.y = Math.PI / 2;
    vendFace.position.set(-4.71, 1.1, 1.6);
    root.add(vendBody, vendFace);
    addBoxCollider(colliders, -5.3, 1.6, 1.34, 1.5);

    // Late-Night Ramen Yatai Stall with Authentic 3D Steaming Ramen Bowl & Hanging Red Lantern
    const ramenCart = new THREE.Group();
    ramenCart.position.set(-4.9, 0, 4.35);
    const cartBase = new THREE.Mesh(makeRoundedBox(1.25, 1.02, 2.05, 0.08), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 }));
    cartBase.position.y = 0.51;
    const cartRoof = new THREE.Mesh(makeRoundedBox(1.55, 0.16, 2.35, 0.05), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 }));
    cartRoof.position.y = 2.45;
    [[-0.52, -0.9], [0.52, -0.9], [-0.52, 0.9], [0.52, 0.9]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.48, 8), darkWoodMat);
        post.position.set(px, 1.72, pz);
        ramenCart.add(post);
    });
    const ramenSign = new THREE.Mesh(
        makeRoundedBox(0.08, 0.56, 1.95, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '屋台ラーメン', subtext: '豚骨・味玉 ¥850', bg: '#dc2626', fg: '#fef08a', subFg: '#ffffff', border: '#ffffff', width: 512, height: 150, fontSize: 54 }) })
    );
    ramenSign.position.set(0.68, 2.08, 0);
    const ramenBowl = buildRamenBowl3D();
    ramenBowl.position.set(0.32, 1.02, 0);
    const yataiLantern = buildChochinLantern3D('#ef4444');
    yataiLantern.scale.setScalar(0.75);
    yataiLantern.position.set(0.75, 2.05, 1.08);
    const ramenChef = buildHumanoid3D({ topColor: '#ffffff', apronColor: '#b91c1c', pantsColor: '#1e293b', hairStyle: 'short', gender: 'male' });
    ramenChef.group.position.set(-0.68, 0, 0);
    ramenChef.group.rotation.y = Math.PI / 2;
    ramenCart.add(cartBase, cartRoof, ramenSign, ramenBowl, yataiLantern, ramenChef.group);
    root.add(ramenCart);
    addBoxCollider(colliders, -4.9, 4.35, 1.72, 2.25);

    // Night SRS Lantern Kiosk on Right with Visual Flashcard UI
    const srsPillar = new THREE.Mesh(makeRoundedBox(1.12, 2.35, 1.12, 0.09), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 }));
    srsPillar.position.set(5.2, 1.175, 0.6);
    const srsSign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 1.15),
        new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#10b981') })
    );
    srsSign.rotation.y = -Math.PI / 2;
    srsSign.position.set(4.63, 1.36, 0.6);
    root.add(srsPillar, srsSign);
    addBoxCollider(colliders, 5.2, 0.6, 1.26, 1.26);

    // NEW: Illuminated Shibuya Café Passage Sign on Right-Front
    const cafePortal = new THREE.Mesh(
        makeRoundedBox(0.12, 0.78, 2.1, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'スタバ難波へ →', subtext: 'Sang Starbucks Namba', bg: '#00704a', fg: '#ffffff', subFg: '#a7f3d0', border: '#ffffff', width: 512, height: 160, fontSize: 44 }) })
    );
    cafePortal.position.set(6.65, 2.25, 4.2);
    root.add(cafePortal);

    // 360° Shinjuku Alley Entrance Archway (+Z = +7.6) & Night Skyscraper Ring (ZERO empty void!)
    const gatePillarL = new THREE.Mesh(makeRoundedBox(0.55, 4.6, 0.55, 0.06), darkWoodMat);
    gatePillarL.position.set(-4.6, 2.3, 7.55);
    const gatePillarR = gatePillarL.clone();
    gatePillarR.position.x = 4.6;
    const gateCross = new THREE.Mesh(makeRoundedBox(10.6, 0.45, 0.65, 0.08), new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 }));
    gateCross.position.set(0, 4.55, 7.55);
    const alleyArchSign = new THREE.Mesh(
        makeRoundedBox(5.6, 1.15, 0.14, 0.05),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: '道頓堀 • 大阪ミナミ',
                subtext: 'Dōtonbori Night • Kansai Osaka',
                bg: '#7f1d1d',
                fg: '#fef08a',
                subFg: '#fde68a',
                border: '#f59e0b',
                width: 640,
                height: 150,
                fontSize: 48,
            }),
        })
    );
    alleyArchSign.rotation.y = Math.PI;
    alleyArchSign.position.set(0, 3.85, 7.25);

    // Rear night skyline towers visible behind +Z archway and above alley rooftops
    const nightTowers = [
        [-9.5, 6.5, 13.5, 3.8, 13, 3.2],
        [-4.2, 8.0, 14.5, 4.2, 16, 3.6],
        [1.8, 7.2, 14.0, 3.8, 14.4, 3.4],
        [7.8, 6.0, 13.2, 3.8, 12, 3.2],
        [-8.0, 7.5, -11.5, 4.0, 15, 3.4],
        [0.0, 9.0, -12.5, 4.6, 18, 3.8],
        [8.0, 7.0, -11.5, 4.0, 14, 3.4],
    ];
    const nightCityTex = createSkyscraperFacadeTexture(true);
    const towerMat = new THREE.MeshStandardMaterial({ map: nightCityTex, emissive: '#1e293b', emissiveIntensity: 0.45, roughness: 0.7 });
    nightTowers.forEach(([tx, ty, tz, tw, th, td], idx) => {
        const t = new THREE.Mesh(makeRoundedBox(tw, th, td, 0.1), towerMat);
        t.position.set(tx, ty, tz);
        const beacon = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 10, 8),
            new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? '#38bdf8' : '#f59e0b' })
        );
        beacon.position.set(tx, ty + th / 2 + 0.2, tz);
        root.add(t, beacon);
    });
    root.add(gatePillarL, gatePillarR, gateCross, alleyArchSign);

    // Rising Steam from Izakaya Yakitori Grill & Ramen Bowl + Drifting Night Sakura Petals & Fireflies!
    const yakitoriSteam = buildSteamWisps3D(0.2, 1.24, -2.72, 1.0);
    const ramenSteam = buildSteamWisps3D(-4.58, 1.2, 4.35, 0.9);
    const streetSakura = buildFloatingParticles3D({ type: 'sakura', area: { minX: -6.5, maxX: 6.5, minY: 0.2, maxY: 4.6, minZ: -3.5, maxZ: 6.5 }, count: 44 });
    const streetFireflies = buildFloatingParticles3D({ type: 'fireflies', area: { minX: -6, maxX: 6, minY: 0.8, maxY: 3.5, minZ: -3, maxZ: 6 }, count: 22 });
    root.add(yakitoriSteam.group, ramenSteam.group, streetSakura.points, streetFireflies.points);

    scene.add(root);
    return {
        root,
        npcs: [kenji, ramenChef],
        animatables: [(t, dt) => {
            lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.1 + i) * 0.08; });
            animateHumanoidWalk(kenji, t, 0);
            animateHumanoidWalk(ramenChef, t + 1.1, 0);
            yakitoriSteam.update(t);
            ramenSteam.update(t);
            streetSakura.update(t, dt);
            streetFireflies.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -6.4, maxX: 6.4, minZ: -3.2, maxZ: 6.95, maxY: 4.8 },
    };
};
