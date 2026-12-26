import * as THREE from 'three';
import {
    makeRoundedBox,
    addBoxCollider,
    addCircleCollider,
    createSignTexture,
    createCheckerTexture,
    createWoodFloorTexture,
    buildHumanoid3D,
    animateHumanoidWalk,
    buildPottedPlant3D,
    buildRoundedChair3D,
    buildPendantLamp3D,
    buildCup3D,
} from './threeHelpers';
import {
    createWindowViewTexture,
    createSrsUiTexture,
    createMedicalChartTexture,
    createOfficeChartTexture,
    createFujiArtworkTexture,
    buildCoffeeMachine3D,
    buildWallClock3D,
} from './propGraphics3D';
import {
    buildVolumetricSunbeams3D,
    buildFloatingParticles3D,
    buildSteamWisps3D,
} from './atmosphereFX3D';
import { createStarbucksEmblemTexture } from './asahiStarbucksProps3D';

/**
 * Zone 6: Cozy Shibuya Arubaito Café (渋谷カフェ・バイト)
 * Real 3D espresso machine, cakes in glass dome, scenic Shibuya windows,
 * visual SRS tablet, live breathing NPCs, enclosed 4 walls + ceiling & solid colliders.
 */
export const buildCafeScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#ffedd5');
    scene.fog = new THREE.Fog('#ffedd5', 18, 42);

    root.add(new THREE.HemisphereLight('#fff7ed', '#cbd5e1', 1.3));
    const warmSun = new THREE.DirectionalLight('#fed7aa', 1.15);
    warmSun.position.set(-6, 10, 6);
    warmSun.castShadow = true;
    root.add(warmSun);
    const barLight = new THREE.PointLight('#fde68a', 1.2, 14);
    barLight.position.set(0, 2.7, -2.4);
    root.add(barLight);

    const floorTex = createWoodFloorTexture('#b5814e', '#a47241', '#784e2a');
    floorTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(15, 13),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    const creamWall = new THREE.MeshStandardMaterial({ color: '#fdf8f0', roughness: 0.88 });
    const sbGreenMat = new THREE.MeshStandardMaterial({ color: '#00704a', roughness: 0.52 });
    const darkWood = new THREE.MeshStandardMaterial({ color: '#5c361a', roughness: 0.62 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(15, 4.8, 0.3), creamWall);
    backWall.position.set(0, 2.4, -4.8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 13), creamWall);
    leftWall.position.set(-7.2, 2.4, 0.6);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 13), creamWall);
    rightWall.position.set(7.2, 2.4, 0.6);
    const wainscot = new THREE.Mesh(makeRoundedBox(14.5, 1.1, 0.34, 0.04), sbGreenMat);
    wainscot.position.set(0, 0.55, -4.74);
    root.add(backWall, leftWall, rightWall, wainscot);

    // Scenic Sunlit Shibuya Window View on Left Wall
    const viewTex = createWindowViewTexture('apartment');
    const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.5), new THREE.MeshBasicMaterial({ map: viewTex }));
    winGlass.rotation.y = Math.PI / 2;
    winGlass.position.set(-7.0, 2.35, 1.6);
    const winFrame = new THREE.Mesh(makeRoundedBox(0.12, 2.66, 5.7, 0.04), darkWood);
    winFrame.position.set(-7.06, 2.35, 1.6);
    root.add(winFrame, winGlass);

    // Authentic Starbucks Shibuya Menu Board + Signature Forest-Green Medallion + Tumbler Shelf!
    const sbEmblemTex = createStarbucksEmblemTexture();
    const menuBoard = new THREE.Mesh(
        makeRoundedBox(4.4, 1.45, 0.09, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: 'STARBUCKS NAMBA ☕',
                subtext: '抹茶フラペチーノ • 難波・大阪 • S / T / G / V',
                bg: '#00704a',
                fg: '#ffffff',
                subFg: '#a7f3d0',
                border: '#ffffff',
                width: 640,
                height: 200,
                fontSize: 44,
            }),
        })
    );
    menuBoard.position.set(0, 2.95, -4.6);
    const sbMedallionL = new THREE.Mesh(new THREE.CircleGeometry(0.58, 28), new THREE.MeshBasicMaterial({ map: sbEmblemTex }));
    sbMedallionL.position.set(-3.9, 2.95, -4.62);
    const clock = buildWallClock3D();
    clock.position.set(-5.4, 3.05, -4.6);
    // Starbucks Merchandise Tumbler Wall Shelf (cốc giữ nhiệt xanh trắng)
    const merchShelf = new THREE.Mesh(makeRoundedBox(1.8, 0.08, 0.34, 0.02), darkWood);
    merchShelf.position.set(4.1, 2.0, -4.5);
    ['#00704a', '#ffffff', '#10b981', '#0f172a', '#fb7185'].forEach((tc, ti) => {
        const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.28, 12), new THREE.MeshStandardMaterial({ color: tc, roughness: 0.25, metalness: 0.3 }));
        tumbler.position.set(3.45 + ti * 0.32, 2.18, -4.48);
        root.add(tumbler);
    });
    const artFrame = new THREE.Mesh(makeRoundedBox(1.5, 1.05, 0.06, 0.02), darkWood);
    artFrame.position.set(4.1, 3.1, -4.6);
    const artImg = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.92), new THREE.MeshBasicMaterial({ map: createFujiArtworkTexture() }));
    artImg.position.set(4.1, 3.1, -4.565);
    root.add(menuBoard, sbMedallionL, clock, merchShelf, artFrame, artImg);

    [-1.8, 0, 1.8].forEach((lx) => {
        const lamp = buildPendantLamp3D({ shadeColor: '#f59e0b', glowColor: '#fef08a', cordLen: 1.1 });
        lamp.position.set(lx, 3.4, -2.95);
        root.add(lamp);
    });

    // Curved Espresso Bar + 3D Coffee Machine + Glass Dome with Strawberry Shortcake & Matcha Roll
    const barBody = new THREE.Mesh(makeRoundedBox(5.6, 1.04, 1.02, 0.09), darkWood);
    barBody.position.set(0, 0.52, -3.0);
    const barTop = new THREE.Mesh(makeRoundedBox(5.76, 0.09, 1.16, 0.04), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.35 }));
    barTop.position.set(0, 1.08, -3.0);

    const espresso = buildCoffeeMachine3D();
    espresso.position.set(-1.75, 1.12, -3.05);
    const pastryDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.1 })
    );
    pastryDome.position.set(1.65, 1.12, -2.95);
    const cakeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.13, 18), new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.6 }));
    cakeBase.position.set(1.65, 1.2, -2.95);
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 }));
    berry.position.set(1.65, 1.29, -2.95);
    const reg = new THREE.Mesh(makeRoundedBox(0.46, 0.34, 0.36, 0.04), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    reg.position.set(0.4, 1.28, -2.95);
    root.add(barBody, barTop, espresso, pastryDome, cakeBase, berry, reg);

    const haruka = buildHumanoid3D({
        topColor: '#1e293b',
        apronColor: '#00704a',
        pantsColor: '#0f172a',
        hairColor: '#5c3d28',
        hairStyle: 'ponytail',
        gender: 'female',
    });
    haruka.group.position.set(0, 0, -3.95);
    npcs.push(haruka);
    root.add(haruka.group);
    addBoxCollider(colliders, 0, -3.25, 5.82, 1.82);

    const buildRoundCafeTable = (tx, tz, withCustomer = false) => {
        const g = new THREE.Group();
        g.position.set(tx, 0, tz);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.07, 24), new THREE.MeshStandardMaterial({ color: '#d99b52', roughness: 0.52 }));
        top.position.y = 0.75;
        top.castShadow = true;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 14), darkWood);
        post.position.y = 0.36;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 18), darkWood);
        base.position.y = 0.025;
        const cup = buildCup3D({ cupColor: '#ffffff', liquidColor: '#16a34a' });
        cup.position.set(0.15, 0.79, 0.08);
        g.add(top, post, base, cup);

        const chL = buildRoundedChair3D({ woodColor: '#b47b47', cushionColor: '#f59e0b' });
        chL.position.set(-0.78, 0, 0);
        chL.rotation.y = Math.PI / 2;
        const chR = buildRoundedChair3D({ woodColor: '#b47b47', cushionColor: '#0ea5e9' });
        chR.position.set(0.78, 0, 0);
        chR.rotation.y = -Math.PI / 2;
        g.add(chL, chR);

        if (withCustomer) {
            const guest = buildHumanoid3D({ topColor: '#f43f5e', pantsColor: '#334155', hairColor: '#3b271c', hairStyle: 'bob', gender: 'female', glasses: true });
            guest.group.position.set(-0.2, 0, -0.82);
            guest.group.rotation.y = 0.3;
            npcs.push(guest);
            g.add(guest.group);
        }
        root.add(g);
        addCircleCollider(colliders, tx, tz, withCustomer ? 1.02 : 0.92);
    };

    buildRoundCafeTable(-3.6, 0.65, true);
    buildRoundCafeTable(-3.6, 3.35, false);

    // Right-Side Cozy SRS Study Counter Table + Visual QuizKi Flashcard Tablet
    const studyBar = new THREE.Mesh(makeRoundedBox(1.15, 0.09, 2.35, 0.04), new THREE.MeshStandardMaterial({ color: '#c48c52', roughness: 0.55 }));
    studyBar.position.set(4.65, 0.76, 0.5);
    [[4.25, -0.5], [5.05, -0.5], [4.25, 1.5], [5.05, 1.5]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.75, 10), darkWood);
        leg.position.set(lx, 0.375, lz);
        root.add(leg);
    });
    const tabletFrame = new THREE.Mesh(makeRoundedBox(0.06, 0.48, 0.66, 0.02), new THREE.MeshStandardMaterial({ color: '#0f172a' }));
    tabletFrame.position.set(4.65, 1.04, 0.5);
    const tabletUi = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.42), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#0ea5e9') }));
    tabletUi.rotation.y = -Math.PI / 2;
    tabletUi.position.set(4.615, 1.04, 0.5);
    const studyCup = buildCup3D({ cupColor: '#fef9c3', liquidColor: '#78350f' });
    studyCup.position.set(4.5, 0.81, -0.18);
    root.add(studyBar, tabletFrame, tabletUi, studyCup);
    addBoxCollider(colliders, 4.65, 0.5, 1.32, 2.45);

    [[-5.8, -3.5, false], [5.8, -3.5, true], [-5.8, 4.7, false]].forEach(([px, pz, blossom]) => {
        const p = buildPottedPlant3D({ scale: 1.18, blossom, potColor: '#f59e0b', leafColor: '#15803d' });
        p.position.set(px, 0, pz);
        root.add(p);
        addCircleCollider(colliders, px, pz, 0.44);
    });

    const exitDoor = new THREE.Mesh(makeRoundedBox(0.18, 2.55, 2.05, 0.05), sbGreenMat);
    exitDoor.position.set(7.02, 1.28, 3.8);
    const exitSign = new THREE.Mesh(
        makeRoundedBox(0.08, 0.66, 2.15, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '天王寺区役所・病院へ →', subtext: 'Ủy ban Quận & Phòng khám Osaka', bg: '#00704a', fg: '#ffffff', border: '#a7f3d0', width: 512, height: 150, fontSize: 36 }) })
    );
    exitSign.position.set(6.88, 2.9, 3.8);
    root.add(exitDoor, exitSign);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(15, 4.8, 0.3), creamWall);
    frontWall.position.set(0, 2.4, 6.35);
    const frontWainscot = new THREE.Mesh(makeRoundedBox(14.5, 1.05, 0.34, 0.04), sbGreenMat);
    frontWainscot.position.set(0, 0.525, 6.28);
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.45), new THREE.MeshBasicMaterial({ map: viewTex }));
    frontGlass.rotation.y = Math.PI;
    frontGlass.position.set(-1.5, 2.45, 6.17);
    const openSign = new THREE.Mesh(
        makeRoundedBox(2.4, 0.78, 0.08, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'STARBUCKS ☕', subtext: 'いらっしゃいませ', bg: '#00704a', fg: '#ffffff', subFg: '#a7f3d0', border: '#ffffff', width: 384, height: 140, fontSize: 42 }) })
    );
    openSign.rotation.y = Math.PI;
    openSign.position.set(4.1, 2.65, 6.15);
    const frontMedallion = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ map: sbEmblemTex }));
    frontMedallion.rotation.y = Math.PI;
    frontMedallion.position.set(4.1, 3.65, 6.15);
    const cafeCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(15.2, 11.8),
        new THREE.MeshStandardMaterial({ color: '#f5ece0', roughness: 0.9 })
    );
    cafeCeiling.rotation.x = Math.PI / 2;
    cafeCeiling.position.set(0, 4.72, 0.75);
    root.add(frontWall, frontWainscot, frontGlass, openSign, frontMedallion, cafeCeiling);

    const cafeBeam = buildVolumetricSunbeams3D({ x: -5.6, y: 2.2, z: 1.6, width: 3.4, height: 4.4, rotY: Math.PI / 2, tilt: 0.45, color: '#fed7aa' });
    const espSteam = buildSteamWisps3D(-1.75, 1.85, -3.05, 0.72);
    const cafeDust = buildFloatingParticles3D({ type: 'dust', area: { minX: -6, maxX: 5.5, minY: 0.5, maxY: 3.8, minZ: -3.5, maxZ: 5 }, count: 32 });
    root.add(cafeBeam, espSteam.group, cafeDust.points);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t, dt) => {
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 1.1, 0));
            espSteam.update(t);
            cafeDust.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -6.5, maxX: 6.5, minZ: -4.1, maxZ: 5.75, maxY: 4.2 },
    };
};

/**
 * Zone 7: Tokyo Ward Office & Clinic + Pharmacy (市役所・東京クリニック・薬局)
 * Real ECG medical display board, stocked medicine shelf, visual SRS kiosk,
 * exit to Marunouchi Office, live NPCs & enclosed 4 walls + ceiling.
 */
export const buildClinicScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#ecfeff');
    scene.fog = new THREE.Fog('#ecfeff', 20, 46);

    root.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', 1.4));
    const dir = new THREE.DirectionalLight('#f0fdfa', 1.05);
    dir.position.set(4, 12, 6);
    root.add(dir);

    const floorTex = createCheckerTexture('#f8fafc', '#e6f4f1', 10);
    floorTex.repeat.set(5, 4);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(17, 13.5),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.46 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
    const mintMat = new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.48 });
    const birchMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.55 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(17, 4.8, 0.3), wallMat);
    backWall.position.set(0, 2.4, -4.8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 13.5), wallMat);
    leftWall.position.set(-7.6, 2.4, 0.6);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 13.5), wallMat);
    rightWall.position.set(7.6, 2.4, 0.6);
    const stripe = new THREE.Mesh(makeRoundedBox(16.6, 0.22, 0.08, 0.03), mintMat);
    stripe.position.set(0, 3.85, -4.62);
    root.add(backWall, leftWall, rightWall, stripe);

    // LEFT WING: Ward Office Service Desk
    const wardDesk = new THREE.Mesh(makeRoundedBox(3.4, 1.05, 1.0, 0.09), birchMat);
    wardDesk.position.set(-4.35, 0.525, -2.4);
    const wardTop = new THREE.Mesh(makeRoundedBox(3.52, 0.09, 1.12, 0.04), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.4 }));
    wardTop.position.set(-4.35, 1.08, -2.4);
    const wardSign = new THREE.Mesh(
        makeRoundedBox(3.5, 0.88, 0.09, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '天王寺区役所 • 市民課', subtext: '転入届 • 国民健康保険', bg: '#0f766e', fg: '#ffffff', subFg: '#99f6e4', border: '#5eead4', width: 512, height: 150, fontSize: 40 }) })
    );
    wardSign.position.set(-4.35, 2.8, -4.6);
    const wardClerk = buildHumanoid3D({ topColor: '#e2e8f0', pantsColor: '#1e293b', tieColor: '#0d9488', hairStyle: 'bun', gender: 'female', glasses: true });
    wardClerk.group.position.set(-4.35, 0, -3.25);
    npcs.push(wardClerk);
    root.add(wardDesk, wardTop, wardSign, wardClerk.group);
    addBoxCollider(colliders, -4.35, -2.65, 3.6, 1.8);

    // CENTER-RIGHT WING: Dr. Aoi Clinic Consultation Desk + Visual ECG Medical Display Board!
    const docDesk = new THREE.Mesh(makeRoundedBox(2.7, 1.02, 1.0, 0.09), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    docDesk.position.set(0.9, 0.51, -2.4);
    const docTop = new THREE.Mesh(makeRoundedBox(2.82, 0.09, 1.12, 0.04), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.36 }));
    docTop.position.set(0.9, 1.05, -2.4);
    const medChartFrame = new THREE.Mesh(makeRoundedBox(2.6, 1.35, 0.08, 0.03), new THREE.MeshStandardMaterial({ color: '#0284c7' }));
    medChartFrame.position.set(0.9, 2.65, -4.6);
    const medChart = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.2), new THREE.MeshBasicMaterial({ map: createMedicalChartTexture() }));
    medChart.position.set(0.9, 2.65, -4.555);
    const drAoi = buildHumanoid3D({ topColor: '#38bdf8', labCoat: true, pantsColor: '#334155', hairColor: '#3b271c', hairStyle: 'bob', gender: 'female' });
    drAoi.group.position.set(0.9, 0, -3.25);
    npcs.push(drAoi);
    root.add(docDesk, docTop, medChartFrame, medChart, drAoi.group);
    addBoxCollider(colliders, 0.9, -2.65, 2.9, 1.8);

    // RIGHT WING: Japanese Pharmacy Counter + 3D Medicine Boxes Shelf!
    const pharmDesk = new THREE.Mesh(makeRoundedBox(1.15, 1.04, 2.75, 0.09), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    pharmDesk.position.set(5.35, 0.52, 0.5);
    const pharmTop = new THREE.Mesh(makeRoundedBox(1.26, 0.09, 2.88, 0.04), new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35 }));
    pharmTop.position.set(5.35, 1.08, 0.5);
    const medBag = new THREE.Mesh(makeRoundedBox(0.18, 0.24, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }));
    medBag.position.set(4.95, 1.24, 0.3);
    // Colorful stocked medicine wall shelf behind pharmacist
    const medShelf = new THREE.Mesh(makeRoundedBox(0.32, 2.1, 2.4, 0.04), new THREE.MeshStandardMaterial({ color: '#f1f5f9' }));
    medShelf.position.set(7.25, 1.2, 0.5);
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
            const pillBox = new THREE.Mesh(
                makeRoundedBox(0.18, 0.22, 0.32, 0.02),
                new THREE.MeshStandardMaterial({ color: ['#10b981', '#38bdf8', '#f59e0b', '#ffffff'][(r + c) % 4] })
            );
            pillBox.position.set(7.08, 0.75 + r * 0.55, -0.35 + c * 0.42);
            root.add(pillBox);
        }
    }
    const pharmacist = buildHumanoid3D({ topColor: '#10b981', labCoat: true, pantsColor: '#1e293b', hairStyle: 'short', gender: 'male', glasses: true });
    pharmacist.group.position.set(6.2, 0, 0.5);
    pharmacist.group.rotation.y = -Math.PI / 2;
    npcs.push(pharmacist);
    root.add(pharmDesk, pharmTop, medBag, medShelf, pharmacist.group);
    addBoxCollider(colliders, 5.55, 0.5, 1.82, 2.95);

    // Waiting Room Sofa + Magazine Table + 3D Water Cooler
    const sofaBase = new THREE.Mesh(makeRoundedBox(2.4, 0.44, 0.82, 0.12), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.75 }));
    sofaBase.position.set(-1.5, 0.26, 2.45);
    const sofaBack = new THREE.Mesh(makeRoundedBox(2.4, 0.52, 0.24, 0.1), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.75 }));
    sofaBack.position.set(-1.5, 0.62, 2.8);
    const magTable = new THREE.Mesh(makeRoundedBox(1.25, 0.36, 0.55, 0.06), birchMat);
    magTable.position.set(-1.5, 0.18, 1.52);
    root.add(sofaBase, sofaBack, magTable);
    addBoxCollider(colliders, -1.5, 2.15, 2.52, 1.85);

    // Left-Front Visual Health SRS Terminal
    const srsBody = new THREE.Mesh(makeRoundedBox(1.06, 2.0, 1.12, 0.09), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    srsBody.position.set(-5.65, 1.0, 2.2);
    const srsFace = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#14b8a6') }));
    srsFace.rotation.y = Math.PI / 2;
    srsFace.position.set(-5.1, 1.32, 2.2);
    root.add(srsBody, srsFace);
    addBoxCollider(colliders, -5.65, 2.2, 1.24, 1.26);

    // Right-Front Exit to Zone 8: Marunouchi Corporate Office!
    const officeExit = new THREE.Mesh(
        makeRoundedBox(0.09, 0.68, 2.1, 0.03),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '梅田オフィスへ →', subtext: 'Đi Văn phòng Umeda (Osaka)', bg: '#0284c7', fg: '#ffffff', border: '#bae6fd', width: 512, height: 150, fontSize: 40 }) })
    );
    officeExit.position.set(7.35, 2.55, 4.1);
    root.add(officeExit);

    [[-6.4, -3.5], [6.2, -3.5]].forEach(([px, pz]) => {
        const p = buildPottedPlant3D({ scale: 1.1, potColor: '#f8fafc', leafColor: '#10b981' });
        p.position.set(px, 0, pz);
        root.add(p);
        addCircleCollider(colliders, px, pz, 0.42);
    });

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(17, 4.8, 0.3), wallMat);
    frontWall.position.set(0, 2.4, 6.35);
    const frontStripe = new THREE.Mesh(makeRoundedBox(16.6, 0.22, 0.08, 0.03), mintMat);
    frontStripe.position.set(0, 3.85, 6.16);
    const entranceGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), new THREE.MeshBasicMaterial({ map: createWindowViewTexture('apartment') }));
    entranceGlass.rotation.y = Math.PI;
    entranceGlass.position.set(0, 1.45, 6.17);
    const noticeBoard = new THREE.Mesh(
        makeRoundedBox(3.4, 1.35, 0.09, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'お知らせ • 大阪市天王寺区', subtext: '転入届は14日以内に窓口へ', bg: '#0f766e', fg: '#ffffff', subFg: '#fef08a', border: '#99f6e4', width: 512, height: 192, fontSize: 38 }) })
    );
    noticeBoard.rotation.y = Math.PI;
    noticeBoard.position.set(-4.5, 2.25, 6.14);
    const clinicCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(17.2, 11.8),
        new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 })
    );
    clinicCeiling.rotation.x = Math.PI / 2;
    clinicCeiling.position.set(0, 4.72, 0.75);
    root.add(frontWall, frontStripe, entranceGlass, noticeBoard, clinicCeiling);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t) => { npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 0.85, 0)); }],
        colliders,
        camBounds: { minX: -6.9, maxX: 6.9, minZ: -4.1, maxZ: 5.75, maxY: 4.2 },
    };
};

/**
 * Zone 8 (NEW!): Modern Tokyo Marunouchi Corporate Office (丸の内オフィス • Công sở & Kính ngữ N3)
 * Panoramic Tokyo Tower skyline windows, Yamada-senpai workstation with KPI monitors,
 * Executive Conference Table with Manager Tanaka-buchō, HR reception, SRS Booth & full colliders.
 */
export const buildOfficeScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#e0f2fe');
    scene.fog = new THREE.Fog('#e0f2fe', 20, 46);

    root.add(new THREE.HemisphereLight('#ffffff', '#94a3b8', 1.35));
    const sun = new THREE.DirectionalLight('#fffbeb', 1.1);
    sun.position.set(-7, 12, 6);
    root.add(sun);

    // Modern Corporate Carpet Tile Floor
    const floorTex = createCheckerTexture('#cbd5e1', '#bfc9d6', 10);
    floorTex.repeat.set(5, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 13.5), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
    const oakMat = new THREE.MeshStandardMaterial({ color: '#c48c52', roughness: 0.55 });
    const slateMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });

    // Enclosed 4 Walls + Recessed LED Office Ceiling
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
    root.add(backWall, frontWall, leftWall, rightWall, ceiling);

    // Panoramic Marunouchi & Tokyo Tower Window Wall on Back!
    const towerView = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 3.0), new THREE.MeshBasicMaterial({ map: createWindowViewTexture('office') }));
    towerView.position.set(0, 2.45, -4.62);
    root.add(towerView);

    // 1. Left Workstation Desk: Yamada-senpai (報連相 Hō-Ren-Sō) with KPI Monitor Graphic
    const desk1 = new THREE.Mesh(makeRoundedBox(2.4, 0.09, 1.1, 0.04), oakMat);
    desk1.position.set(-3.8, 0.76, -2.2);
    [[-4.8, -2.65], [-2.8, -2.65], [-4.8, -1.75], [-2.8, -1.75]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.75, 10), slateMat);
        leg.position.set(lx, 0.375, lz);
        root.add(leg);
    });
    const monFrame = new THREE.Mesh(makeRoundedBox(0.95, 0.58, 0.05, 0.02), slateMat);
    monFrame.position.set(-4.1, 1.18, -2.42);
    const monUi = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.5), new THREE.MeshBasicMaterial({ map: createOfficeChartTexture() }));
    monUi.position.set(-4.1, 1.18, -2.39);
    const senpai = buildHumanoid3D({ topColor: '#334155', pantsColor: '#0f172a', tieColor: '#0ea5e9', hairStyle: 'short', glasses: true, gender: 'male' });
    senpai.group.position.set(-3.4, 0, -3.1);
    npcs.push(senpai);
    root.add(desk1, monFrame, monUi, senpai.group);
    addBoxCollider(colliders, -3.8, -2.45, 2.55, 1.9);

    // 2. Right Executive Conference Table: Manager Tanaka-buchō (名刺交換 Business Cards!)
    const confTable = new THREE.Mesh(makeRoundedBox(3.0, 0.09, 1.35, 0.14), oakMat);
    confTable.position.set(2.4, 0.76, -2.0);
    [[1.3, -2.0], [3.5, -2.0]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.75, 12), slateMat);
        leg.position.set(lx, 0.375, lz);
        root.add(leg);
    });
    const cup1 = buildCup3D({ cupColor: '#ffffff', liquidColor: '#15803d' });
    cup1.position.set(1.7, 0.81, -1.9);
    const cup2 = buildCup3D({ cupColor: '#ffffff', liquidColor: '#15803d' });
    cup2.position.set(3.0, 0.81, -2.05);
    const manager = buildHumanoid3D({ topColor: '#0f172a', pantsColor: '#0f172a', tieColor: '#f59e0b', hairColor: '#334155', hairStyle: 'short', gender: 'male' });
    manager.group.position.set(2.4, 0, -3.05);
    npcs.push(manager);
    root.add(confTable, cup1, cup2, manager.group);
    addBoxCollider(colliders, 2.4, -2.35, 3.15, 2.15);

    // 3. Left-Front HR & Reception Desk (有給休暇 / 遅延証明書)
    const hrDesk = new THREE.Mesh(makeRoundedBox(1.1, 1.02, 2.4, 0.08), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    hrDesk.position.set(-5.25, 0.51, 2.4);
    const hrTop = new THREE.Mesh(makeRoundedBox(1.22, 0.08, 2.52, 0.04), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 }));
    hrTop.position.set(-5.25, 1.05, 2.4);
    const hrStaff = buildHumanoid3D({ topColor: '#e2e8f0', pantsColor: '#1e293b', hairColor: '#3b271c', hairStyle: 'bun', gender: 'female' });
    hrStaff.group.position.set(-6.1, 0, 2.4);
    hrStaff.group.rotation.y = Math.PI / 2;
    npcs.push(hrStaff);
    root.add(hrDesk, hrTop, hrStaff.group);
    addBoxCollider(colliders, -5.45, 2.4, 1.75, 2.6);

    // 4. Right Business SRS Study Booth
    const srsBody = new THREE.Mesh(makeRoundedBox(1.06, 2.0, 1.12, 0.09), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    srsBody.position.set(5.45, 1.0, 1.4);
    const srsUi = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#f59e0b') }));
    srsUi.rotation.y = -Math.PI / 2;
    srsUi.position.set(4.9, 1.32, 1.4);
    root.add(srsBody, srsUi);
    addBoxCollider(colliders, 5.45, 1.4, 1.24, 1.26);

    // Potted Ficus Plants + Exit Sign Back Home to Apartment
    [[-6.4, -3.6], [6.4, -3.6], [6.2, 4.8]].forEach(([px, pz]) => {
        const p = buildPottedPlant3D({ scale: 1.2, potColor: '#e2e8f0', leafColor: '#15803d' });
        p.position.set(px, 0, pz);
        root.add(p);
        addCircleCollider(colliders, px, pz, 0.44);
    });

    const homeSign = new THREE.Mesh(
        makeRoundedBox(3.4, 0.85, 0.09, 0.04),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'お疲れ様でした • 帰宅', subtext: 'Tan làm về Phòng trọ Osaka', bg: '#0f766e', fg: '#ffffff', subFg: '#fef08a', border: '#5eead4', width: 512, height: 140, fontSize: 40 }) })
    );
    homeSign.rotation.y = Math.PI;
    homeSign.position.set(0, 2.65, 6.0);
    root.add(homeSign);

    const offBeam = buildVolumetricSunbeams3D({ x: 0, y: 2.4, z: -3.4, width: 6.4, height: 4.2, rotY: 0, tilt: 0.42, color: '#e0f2fe' });
    const offDust = buildFloatingParticles3D({ type: 'dust', area: { minX: -6, maxX: 6, minY: 0.5, maxY: 3.8, minZ: -3.5, maxZ: 4.8 }, count: 28 });
    root.add(offBeam, offDust.points);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t, dt) => {
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 1.0, 0));
            offDust.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -6.7, maxX: 6.7, minZ: -4.1, maxZ: 5.55, maxY: 4.2 },
    };
};
