import * as THREE from 'three';
import {
    createSignTexture,
    createCheckerTexture,
    createWoodFloorTexture,
    buildHumanoid3D,
} from './threeHelpers';

/**
 * Zone 1: Narita Airport Immigration Hall (空港 — 到着 / 入国審査)
 * Clean sunlit terminal with floor-to-ceiling windows, ceiling light panels,
 * 5 immigration booths A1-A5, officers, passengers, and limousine bus exit.
 */
export const buildAirportScene = (scene) => {
    const root = new THREE.Group();
    scene.background = new THREE.Color('#dbeafe');
    scene.fog = new THREE.Fog('#dbeafe', 20, 48);

    root.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', 1.3));
    const dir = new THREE.DirectionalLight('#fff7ed', 1.15);
    dir.position.set(-8, 13, 6);
    dir.castShadow = true;
    root.add(dir);

    // Polished checkered airport floor
    const floorTex = createCheckerTexture('#dde4ee', '#ccd5e2', 10);
    floorTex.repeat.set(6, 5);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 20),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Yellow safety queue line
    const yellowLine = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 0.14),
        new THREE.MeshBasicMaterial({ color: '#facc15' })
    );
    yellowLine.rotation.x = -Math.PI / 2;
    yellowLine.position.set(0, 0.012, 1.9);
    root.add(yellowLine);

    // Walls & Ceiling with warm terminal light strips
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 6.2, 0.35), wallMat);
    backWall.position.set(0, 3.1, -5.2);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 20), wallMat);
    rightWall.position.set(10, 3.1, 2);
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 0.4), trimMat);
    baseboard.position.set(0, 0.125, -5.18);
    root.add(backWall, rightWall, baseboard);

    // Tall Sunlit Glass Terminal Window Wall on the Left (showing sky & sunrise outside)
    const skyGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(20, 5.4),
        new THREE.MeshBasicMaterial({ color: '#bae6fd' })
    );
    skyGlass.rotation.y = Math.PI / 2;
    skyGlass.position.set(-9.8, 2.9, 2);
    root.add(skyGlass);
    for (let wz = -4; wz <= 8; wz += 3) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.0, 0.18), trimMat);
        mullion.position.set(-9.65, 3.0, wz);
        root.add(mullion);
    }

    // Overhead ceiling beams & glowing light strips
    const lightStripMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    [-3.2, 0.8, 4.8].forEach((cz) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(20, 0.22, 0.35), trimMat);
        beam.position.set(0, 5.6, cz);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(12, 0.06, 0.22), lightStripMat);
        lamp.position.set(0, 5.47, cz);
        root.add(beam, lamp);
    });

    // Architectural columns
    [-8.5, 8.5].forEach((cx) => {
        [-1.8, 4.5].forEach((cz) => {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6, 0.65), wallMat);
            col.position.set(cx, 3, cz);
            root.add(col);
        });
    });

    // Big Japanese Immigration Wall Banners
    const immSignTex = createSignTexture({
        text: '入国審査 Immigration',
        subtext: 'Foreign Passports • 外国人',
        bg: '#0f172a',
        fg: '#facc15',
        subFg: '#f8fafc',
        width: 768,
        height: 160,
        fontSize: 56,
    });
    const immSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.3), new THREE.MeshBasicMaterial({ map: immSignTex }));
    immSign.position.set(0.2, 4.2, -4.98);
    root.add(immSign);

    const permitTex = createSignTexture({
        text: '資格外活動許可申請',
        subtext: 'Permission to Engage in Activity',
        bg: '#1e293b',
        fg: '#facc15',
        subFg: '#e2e8f0',
        border: '#facc15',
        width: 512,
        height: 160,
        fontSize: 38,
    });
    const permitSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.1), new THREE.MeshBasicMaterial({ map: permitTex }));
    permitSign.position.set(-6.0, 3.7, -4.96);
    root.add(permitSign);

    // 5 Immigration Booths: A1 - A5
    const deskMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
    const topMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.25, roughness: 0.1 });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.3 });
    const monitorMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 });
    const scannerMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.65 });

    const boothX = [-6.2, -3.6, -1.0, 1.6, 4.2];
    const officerTops = ['#475569', '#0f766e', '#1d4ed8', '#1e293b', '#334155'];

    boothX.forEach((bx, idx) => {
        const booth = new THREE.Group();
        booth.position.set(bx, 0, -0.9);

        const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 0.9), deskMat);
        base.position.y = 0.575;
        base.castShadow = true;
        base.receiveShadow = true;
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.02), topMat);
        top.position.y = 1.18;
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.04), glassMat);
        glass.position.set(0, 1.65, -0.2);

        const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.05), monitorMat);
        monitor.position.set(-0.28, 1.4, -0.05);
        const scannerBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.24), monitorMat);
        scannerBase.position.set(0.32, 1.25, 0.22);
        const scannerPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.16), scannerMat);
        scannerPad.position.set(0.32, 1.3, 0.22);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), poleMat);
        pole.position.set(0.55, 1.95, -0.15);

        const labelTex = createSignTexture({
            text: `A${idx + 1}`,
            bg: '#0f172a',
            fg: '#facc15',
            border: idx === 3 ? '#f59e0b' : null,
            width: 256,
            height: 160,
            fontSize: 96,
        });
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 0.06), new THREE.MeshBasicMaterial({ map: labelTex }));
        sign.position.set(0.15, 2.55, -0.15);

        booth.add(base, top, glass, monitor, scannerBase, scannerPad, pole, sign);

        if (idx === 0 || idx === 2 || idx === 3) {
            const officer = buildHumanoid3D({
                topColor: officerTops[idx],
                pantsColor: '#0f172a',
                tieColor: '#0ea5e9',
                hairColor: '#1e1b18',
                gender: idx === 0 ? 'female' : 'male',
            });
            officer.group.position.set(0, -0.12, -0.78);
            booth.add(officer.group);
        }
        root.add(booth);
    });

    // Waiting Passengers with luggage
    const passenger1 = buildHumanoid3D({ topColor: '#bae6fd', pantsColor: '#0f172a', hairColor: '#451a03', gender: 'female', glasses: true, withSuitcase: true });
    passenger1.group.position.set(-1.3, 0, 1.5);
    passenger1.group.rotation.y = Math.PI;
    const passenger2 = buildHumanoid3D({ topColor: '#f59e0b', pantsColor: '#334155', hairColor: '#1e1b18', gender: 'male', withSuitcase: true });
    passenger2.group.position.set(-4.2, 0, 3.2);
    passenger2.group.rotation.y = Math.PI;
    root.add(passenger1.group, passenger2.group);

    // Blue queue stanchions
    const beltMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 });
    [-4.5, -2.5, 4.8, 6.8].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 10), poleMat);
        post.position.set(px, 0.45, 3.6);
        root.add(post);
    });
    const beltL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.02), beltMat);
    beltL.position.set(-3.5, 0.82, 3.6);
    const beltR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.02), beltMat);
    beltR.position.set(5.8, 0.82, 3.6);
    root.add(beltL, beltR);

    // Limousine Bus Exit Doorway on Right Wall
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 2.2), new THREE.MeshStandardMaterial({ color: '#0f766e' }));
    doorFrame.position.set(9.72, 1.3, 4.6);
    const exitTex = createSignTexture({ text: '出口 • リムジンバス', subtext: 'Bus về Tokyo →', bg: '#059669', fg: '#ffffff', subFg: '#d1fae5', width: 512, height: 150, fontSize: 40 });
    const exitSign = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.1), new THREE.MeshBasicMaterial({ map: exitTex }));
    exitSign.position.set(9.55, 3.05, 4.6);
    exitSign.rotation.y = -Math.PI / 2;
    root.add(doorFrame, exitSign);

    scene.add(root);
    return { root, animatables: [] };
};

/**
 * Zone 2: Cozy Sunlit Tokyo 1K Apartment Room (マイホーム — 阿佐ヶ谷)
 * Detailed yet lightweight: wood floor, bordered Tatami + Futon, sunlit Balcony Window with curtains,
 * grounded Study Desk + Chair, TV Console with Switch/Camera/Guitar/Lamp, Coffee table with Remote/News/Tissues,
 * Bookshelf, Mini Fridge, Trash Bins, and Wooden Front Door on the RIGHT wall (zero camera obstruction!).
 */
export const buildApartmentScene = (scene) => {
    const root = new THREE.Group();
    scene.background = new THREE.Color('#fef3c7');
    scene.fog = new THREE.Fog('#fef3c7', 16, 36);

    root.add(new THREE.HemisphereLight('#fffbeb', '#cbd5e1', 1.25));
    const sunDir = new THREE.DirectionalLight('#ffedd5', 1.1);
    sunDir.position.set(-6, 7, 2);
    sunDir.castShadow = true;
    root.add(sunDir);
    const warmLamp = new THREE.PointLight('#fde68a', 0.9, 12);
    warmLamp.position.set(2.0, 2.5, -2.5);
    root.add(warmLamp);

    // Wood plank floor
    const woodTex = createWoodFloorTexture();
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 9),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Walls + Wooden Baseboards (Warm Japanese cream plaster)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f6f2e9', roughness: 0.9 });
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: '#784e2a', roughness: 0.7 });
    const lightWoodMat = new THREE.MeshStandardMaterial({ color: '#bc844c', roughness: 0.62 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.24), wallMat);
    backWall.position.set(0, 2.2, -4.3);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 9), wallMat);
    leftWall.position.set(-4.8, 2.2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 9), wallMat);
    rightWall.position.set(4.8, 2.2, 0);
    const trimBack = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 0.28), woodTrimMat);
    trimBack.position.set(0, 0.07, -4.24);
    const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 8.8), woodTrimMat);
    trimLeft.position.set(-4.74, 0.07, 0);
    const trimRight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 8.8), woodTrimMat);
    trimRight.position.set(4.74, 0.07, 0);
    root.add(backWall, leftWall, rightWall, trimBack, trimLeft, trimRight);

    // Sunlit Japanese Balcony Window with Curtains on LEFT wall
    const windowGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.2),
        new THREE.MeshBasicMaterial({ color: '#bae6fd' })
    );
    windowGlass.rotation.y = Math.PI / 2;
    windowGlass.position.set(-4.66, 2.1, 0.6);
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.32, 2.92), woodTrimMat);
    windowFrame.position.set(-4.7, 2.1, 0.6);
    const curtainMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.9 });
    const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.45), curtainMat);
    curtainL.position.set(-4.6, 2.05, -0.78);
    const curtainR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.45), curtainMat);
    curtainR.position.set(-4.6, 2.05, 1.98);
    root.add(windowFrame, windowGlass, curtainL, curtainR);

    // Woven Tatami Mat with dark emerald fabric border (縁) + Folded Futon + Cushion
    const tatamiBorder = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.04, 3.1), new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.95 }));
    tatamiBorder.position.set(-3.0, 0.02, -2.5);
    const tatamiCore = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.045, 2.92), new THREE.MeshStandardMaterial({ color: '#8ab178', roughness: 0.9 }));
    tatamiCore.position.set(-3.0, 0.024, -2.5);
    const futon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.55), new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.85 }));
    futon.position.set(-4.05, 0.15, -1.6);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.34), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }));
    pillow.position.set(-4.05, 0.3, -2.15);
    root.add(tatamiBorder, tatamiCore, futon, pillow);

    // Grounded SRS Study Desk WITH 4 proper legs + Wooden Chair + Glowing QuizKi Laptop
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.82), lightWoodMat);
    deskTop.position.set(-3.1, 0.74, -3.55);
    deskTop.castShadow = true;
    root.add(deskTop);
    [[-3.76, -3.9], [-2.44, -3.9], [-3.76, -3.2], [-2.44, -3.2]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.73, 0.07), woodTrimMat);
        leg.position.set(lx, 0.365, lz);
        root.add(leg);
    });
    // Study chair
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.48), lightWoodMat);
    chairSeat.position.set(-3.1, 0.44, -2.75);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.06), lightWoodMat);
    chairBack.position.set(-3.1, 0.7, -2.52);
    root.add(chairSeat, chairBack);
    [[-3.3, -2.95], [-2.9, -2.95], [-3.3, -2.55], [-2.9, -2.55]].forEach(([cx, cz]) => {
        const cl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), woodTrimMat);
        cl.position.set(cx, 0.22, cz);
        root.add(cl);
    });

    // Laptop + SRS Flashcard stack on desk
    const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.35), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    laptopBase.position.set(-3.15, 0.79, -3.5);
    const srsScreenTex = createSignTexture({ text: 'QuizKi SRS', subtext: 'Ôn tập thẻ', bg: '#0284c7', fg: '#ffffff', width: 256, height: 160, fontSize: 40 });
    const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.025), new THREE.MeshBasicMaterial({ map: srsScreenTex }));
    laptopScreen.position.set(-3.15, 0.95, -3.66);
    laptopScreen.rotation.x = -0.15;
    const cardDeck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: '#10b981' }));
    cardDeck.position.set(-2.6, 0.81, -3.45);
    root.add(laptopBase, laptopScreen, cardDeck);

    // Cream & brown woven center rug
    const rugOuter = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.022, 3.0), new THREE.MeshStandardMaterial({ color: '#785a40', roughness: 0.95 }));
    rugOuter.position.set(0, 0.011, 0.5);
    const rugInner = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.026, 2.55), new THREE.MeshStandardMaterial({ color: '#ebe3d5', roughness: 0.95 }));
    rugInner.position.set(0, 0.013, 0.5);
    root.add(rugOuter, rugInner);

    // Wall-mounted Air Conditioner (エアコン)
    const acBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.36), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
    acBody.position.set(0.2, 3.55, -4.0);
    const acVent = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.05), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    acVent.position.set(0.2, 3.39, -3.82);
    const acLed = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.02), new THREE.MeshBasicMaterial({ color: '#10b981' }));
    acLed.position.set(0.85, 3.52, -3.81);
    root.add(acBody, acVent, acLed);

    // Detailed Wooden TV Console + Flat-screen TV + Switch + Sakura Frame + Floor Lamp + Guitar
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.56, 0.66), lightWoodMat);
    tvStand.position.set(0.2, 0.36, -3.72);
    tvStand.castShadow = true;
    const tvDrawer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.38, 0.04), new THREE.MeshStandardMaterial({ color: '#e7dfd3', roughness: 0.7 }));
    tvDrawer.position.set(0.2, 0.35, -3.38);
    root.add(tvStand, tvDrawer);
    [[-0.95, -3.45], [1.35, -3.45], [-0.95, -3.95], [1.35, -3.95]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), woodTrimMat);
        leg.position.set(x, 0.06, z);
        root.add(leg);
    });

    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.0, 0.07), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 }));
    tvScreen.position.set(0.2, 1.28, -3.75);
    const tvBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.25), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    tvBase.position.set(0.2, 0.71, -3.75);
    root.add(tvScreen, tvBase);

    // Red/White/Blue Handheld Console + Sakura Frame + Floor Lamp + Acoustic Guitar
    const swMid = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.16), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    swMid.position.set(-0.72, 0.68, -3.6);
    const swL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.16), new THREE.MeshStandardMaterial({ color: '#ef4444' }));
    swL.position.set(-0.91, 0.68, -3.6);
    const swR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.16), new THREE.MeshStandardMaterial({ color: '#0ea5e9' }));
    swR.position.set(-0.53, 0.68, -3.6);
    const frameTex = createSignTexture({ text: '🌸', bg: '#7dd3fc', fg: '#fb7185', border: '#92400e', width: 128, height: 128, fontSize: 64 });
    const photoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.04), new THREE.MeshBasicMaterial({ map: frameTex }));
    photoFrame.position.set(1.15, 0.8, -3.58);
    root.add(swMid, swL, swR, photoFrame);

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    lampBase.position.set(1.92, 0.025, -3.65);
    const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.9, 10), new THREE.MeshStandardMaterial({ color: '#e2e8f0' }));
    lampStand.position.set(1.92, 0.96, -3.65);
    const lampShade = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fef08a', emissiveIntensity: 0.6 }));
    lampShade.position.set(1.92, 1.96, -3.65);
    root.add(lampBase, lampStand, lampShade);

    const guitar = new THREE.Group();
    const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.11, 16), new THREE.MeshStandardMaterial({ color: '#d99b52', roughness: 0.45 }));
    gBody.rotation.x = Math.PI / 2;
    gBody.position.y = 0.4;
    const gNeck = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.68, 0.045), new THREE.MeshStandardMaterial({ color: '#78350f' }));
    gNeck.position.y = 0.94;
    const gHole = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), new THREE.MeshBasicMaterial({ color: '#1c1917' }));
    gHole.position.set(0, 0.44, 0.06);
    guitar.add(gBody, gNeck, gHole);
    guitar.position.set(-1.55, 0, -3.82);
    guitar.rotation.set(-0.18, 0.25, -0.08);
    root.add(guitar);

    // Low Wooden Coffee Table with AC Remote, Newspaper, Magazine & Tissue Box
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.96), lightWoodMat);
    tableTop.position.set(0, 0.44, 0.5);
    tableTop.castShadow = true;
    root.add(tableTop);
    [[-0.62, 0.12], [0.62, 0.12], [-0.62, 0.88], [0.62, 0.88]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.07), woodTrimMat);
        leg.position.set(lx, 0.22, lz);
        root.add(leg);
    });

    const remote = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.09), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3 }));
    remote.position.set(-0.22, 0.495, 0.36);
    const newsTex = createSignTexture({ text: '新聞', bg: '#f8fafc', fg: '#0f172a', width: 256, height: 256, fontSize: 108 });
    const news = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.018, 0.48), new THREE.MeshBasicMaterial({ map: newsTex }));
    news.position.set(0.18, 0.49, 0.6);
    news.rotation.y = -0.12;
    const magTex = createSignTexture({ text: '雑誌', bg: '#e11d48', fg: '#ffffff', width: 256, height: 256, fontSize: 96 });
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.4), new THREE.MeshBasicMaterial({ map: magTex }));
    mag.position.set(-0.26, 0.49, 0.66);
    mag.rotation.y = 0.15;
    const tissueTex = createSignTexture({ text: 'ティッシュ', bg: '#bae6fd', fg: '#0369a1', border: '#ffffff', width: 256, height: 128, fontSize: 44 });
    const tissue = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.19), new THREE.MeshBasicMaterial({ map: tissueTex }));
    tissue.position.set(0.44, 0.535, 0.28);
    root.add(remote, news, mag, tissue);

    // Right Back: Mini Fridge + Trash Sorting Bins (燃えるゴミ / PET)
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.55, 0.72), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    fridge.position.set(4.15, 0.775, -3.55);
    const fridgeLine = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.025, 0.73), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    fridgeLine.position.set(4.15, 1.05, -3.55);
    root.add(fridge, fridgeLine);

    const bin1 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.38), new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '燃える', bg: '#f97316', fg: '#ffffff', width: 128, height: 128, fontSize: 36 }) }));
    bin1.position.set(2.95, 0.31, -3.65);
    const bin2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.38), new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'PET', bg: '#0ea5e9', fg: '#ffffff', width: 128, height: 128, fontSize: 46 }) }));
    bin2.position.set(3.48, 0.31, -3.65);
    root.add(bin1, bin2);

    // RIGHT WALL: Real Wooden Apartment Front Door (玄関) + Shoe Rack + Welcome Mat (Zero camera blocking!)
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.25, 1.1), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.55 }));
    doorPanel.position.set(4.65, 1.125, 1.6);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 1.24), woodTrimMat);
    doorFrame.position.set(4.7, 1.175, 1.6);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.6 }));
    doorKnob.position.set(4.56, 1.05, 1.2);
    const genkanMat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.02, 1.2), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95 }));
    genkanMat.position.set(4.15, 0.012, 1.6);
    const doorSign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.32),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '玄関 • 外へ', bg: '#0f766e', fg: '#ffffff', border: '#5eead4', width: 256, height: 96, fontSize: 38 }) })
    );
    doorSign.rotation.y = -Math.PI / 2;
    doorSign.position.set(4.58, 2.52, 1.6);
    root.add(doorFrame, doorPanel, doorKnob, genkanMat, doorSign);

    scene.add(root);
    return { root, animatables: [] };
};
