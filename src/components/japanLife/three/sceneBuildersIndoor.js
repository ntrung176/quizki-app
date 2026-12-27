import * as THREE from 'three';
import {
    makeRoundedBox,
    addBoxCollider,
    addCircleCollider,
    createSignTexture,
    createCheckerTexture,
    createWoodFloorTexture,
    createTatamiTexture,
    buildHumanoid3D,
    animateHumanoidWalk,
    buildPottedPlant3D,
    buildRoundedChair3D,
    buildPendantLamp3D,
    buildCup3D,
} from './threeHelpers';
import {
    createWindowViewTexture,
    createFujiArtworkTexture,
    createTvWeatherTexture,
    createSrsUiTexture,
    createCardboardParcelTexture,
    createNewspaperTexture,
    buildTrashBin3D,
    buildTissueBox3D,
    buildWallClock3D,
} from './propGraphics3D';
import {
    buildVolumetricSunbeams3D,
    buildFloatingParticles3D,
    buildSteamWisps3D,
} from './atmosphereFX3D';

/**
 * Zone 1: Narita Airport Immigration Hall (空港 — 到着 / 入国審査)
 * Soft rounded booths, sunlit glass terminal, SIM/Wi-Fi counter, Customs counter,
 * waiting bench, potted greenery & full solid colliders (zero walk-through).
 */
export const buildAirportScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#dbeafe');
    scene.fog = new THREE.Fog('#dbeafe', 22, 52);

    root.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', 1.35));
    const dir = new THREE.DirectionalLight('#fff7ed', 1.15);
    dir.position.set(-8, 14, 7);
    dir.castShadow = true;
    dir.shadow.camera.left = -12;
    dir.shadow.camera.right = 12;
    dir.shadow.camera.top = 12;
    dir.shadow.camera.bottom = -12;
    dir.shadow.bias = -0.0008;
    root.add(dir);

    // Polished checkered airport floor
    const floorTex = createCheckerTexture('#e2e8f0', '#d4dde8', 10);
    floorTex.repeat.set(6, 5);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 20),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.48 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Yellow safety queue line
    const yellowLine = new THREE.Mesh(
        new THREE.PlaneGeometry(15.5, 0.14),
        new THREE.MeshBasicMaterial({ color: '#facc15' })
    );
    yellowLine.rotation.x = -Math.PI / 2;
    yellowLine.position.set(0, 0.012, 0.45);
    root.add(yellowLine);

    // Walls & Architectural Rounded Columns
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.45 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 6.2, 0.35), wallMat);
    backWall.position.set(0, 3.1, -5.2);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 20), wallMat);
    rightWall.position.set(10, 3.1, 2);
    const baseboard = new THREE.Mesh(makeRoundedBox(24, 0.24, 0.42, 0.04), trimMat);
    baseboard.position.set(0, 0.12, -5.18);
    root.add(backWall, rightWall, baseboard);

    // Tall Sunlit Glass Terminal Window Wall on Left with Scenic Narita Runway & Mt. Fuji View
    const naritaViewTex = createWindowViewTexture('narita');
    const skyGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 5.2),
        new THREE.MeshBasicMaterial({ map: naritaViewTex })
    );
    skyGlass.rotation.y = Math.PI / 2;
    skyGlass.position.set(-9.78, 2.9, 1.8);
    root.add(skyGlass);
    for (let wz = -4; wz <= 8; wz += 3) {
        const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.0, 10), trimMat);
        mullion.position.set(-9.65, 3.0, wz);
        root.add(mullion);
    }

    // Overhead ceiling beams & soft rounded LED strips
    const lightStripMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    [-3.2, 0.8, 4.8].forEach((cz) => {
        const beam = new THREE.Mesh(makeRoundedBox(20, 0.22, 0.36, 0.05), trimMat);
        beam.position.set(0, 5.6, cz);
        const lamp = new THREE.Mesh(makeRoundedBox(12, 0.07, 0.24, 0.03), lightStripMat);
        lamp.position.set(0, 5.47, cz);
        root.add(beam, lamp);
    });

    // Cylindrical architectural columns (with solid circle colliders)
    [[-8.6, -1.8], [8.6, -1.8], [-8.6, 5.6], [8.6, 5.6]].forEach(([cx, cz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 6, 18), wallMat);
        col.position.set(cx, 3, cz);
        const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 20), trimMat);
        colRing.rotation.x = Math.PI / 2;
        colRing.position.set(cx, 0.06, cz);
        root.add(col, colRing);
        addCircleCollider(colliders, cx, cz, 0.42);
    });

    // Immigration Wall Banners
    const immSignTex = createSignTexture({
        text: '入国審査 Immigration',
        subtext: 'Foreign Passports • 外国人',
        bg: '#0f172a',
        fg: '#facc15',
        subFg: '#f8fafc',
        border: '#38bdf8',
        width: 768,
        height: 160,
        fontSize: 54,
    });
    const immSign = new THREE.Mesh(makeRoundedBox(6.4, 1.32, 0.1, 0.04), new THREE.MeshBasicMaterial({ map: immSignTex }));
    immSign.position.set(0.2, 4.2, -4.95);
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
    const permitSign = new THREE.Mesh(makeRoundedBox(3.8, 1.12, 0.09, 0.04), new THREE.MeshBasicMaterial({ map: permitTex }));
    permitSign.position.set(-6.0, 3.7, -4.95);
    root.add(permitSign);

    // 5 Rounded Immigration Booths: A1 - A5 (Solid Colliders!)
    const deskMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42 });
    const topMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.28, roughness: 0.1 });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.3 });
    const monitorMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3 });
    const scannerMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.65 });

    const boothX = [-6.2, -3.6, -1.0, 1.6, 4.2];
    const officerTops = ['#475569', '#0f766e', '#0369a1', '#1e293b', '#334155'];

    boothX.forEach((bx, idx) => {
        const booth = new THREE.Group();
        booth.position.set(bx, 0, -1.05);

        const base = new THREE.Mesh(makeRoundedBox(1.52, 1.15, 0.92, 0.08), deskMat);
        base.position.y = 0.575;
        base.castShadow = true;
        base.receiveShadow = true;
        const top = new THREE.Mesh(makeRoundedBox(1.66, 0.1, 1.06, 0.04), topMat);
        top.position.y = 1.19;
        const glass = new THREE.Mesh(makeRoundedBox(1.5, 0.9, 0.045, 0.02), glassMat);
        glass.position.set(0, 1.66, -0.18);

        const monitor = new THREE.Mesh(makeRoundedBox(0.46, 0.32, 0.055, 0.02), monitorMat);
        monitor.position.set(-0.28, 1.42, -0.05);
        const scannerBase = new THREE.Mesh(makeRoundedBox(0.28, 0.09, 0.25, 0.025), monitorMat);
        scannerBase.position.set(0.32, 1.26, 0.22);
        const scannerPad = new THREE.Mesh(makeRoundedBox(0.18, 0.025, 0.16, 0.01), scannerMat);
        scannerPad.position.set(0.32, 1.315, 0.22);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.5, 10), poleMat);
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
        const sign = new THREE.Mesh(makeRoundedBox(0.92, 0.58, 0.08, 0.03), new THREE.MeshBasicMaterial({ map: labelTex }));
        sign.position.set(0.15, 2.55, -0.15);

        booth.add(base, top, glass, monitor, scannerBase, scannerPad, pole, sign);

        if (idx === 0 || idx === 2 || idx === 3) {
            const officer = buildHumanoid3D({
                topColor: officerTops[idx],
                pantsColor: '#0f172a',
                tieColor: '#0ea5e9',
                hairColor: '#1e1b18',
                hairStyle: idx === 0 ? 'bun' : 'short',
                gender: idx === 0 ? 'female' : 'male',
            });
            officer.group.position.set(0, -0.08, -0.78);
            booth.add(officer.group);
            npcs.push(officer);
        }
        // Real 3D Passport & Desk Tray on Booth A4
        if (idx === 3) {
            const passport = new THREE.Mesh(makeRoundedBox(0.14, 0.02, 0.19, 0.005), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.45 }));
            passport.position.set(-0.02, 1.25, 0.24);
            passport.rotation.y = 0.22;
            const stamp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.09, 12), new THREE.MeshStandardMaterial({ color: '#dc2626' }));
            stamp.position.set(-0.22, 1.28, 0.28);
            booth.add(passport, stamp);
        }
        root.add(booth);
        addBoxCollider(colliders, bx, -1.25, 1.68, 1.72);
    });

    // Left-Side Rounded SIM 5G & Pocket Wi-Fi Counter with 3D Wi-Fi Router Displays (Solid Collider)
    const simGroup = new THREE.Group();
    simGroup.position.set(-7.15, 0, 3.2);
    const simDesk = new THREE.Mesh(makeRoundedBox(1.15, 1.05, 2.35, 0.09), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    simDesk.position.y = 0.525;
    simDesk.castShadow = true;
    const simTop = new THREE.Mesh(makeRoundedBox(1.26, 0.09, 2.48, 0.04), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 }));
    simTop.position.y = 1.08;
    // 3D Pocket Wi-Fi devices + glowing signal rings on desk
    [-0.55, 0.55].forEach((rz, i) => {
        const router = new THREE.Mesh(makeRoundedBox(0.18, 0.24, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: i === 0 ? '#0284c7' : '#10b981', roughness: 0.3 }));
        router.position.set(0.28, 1.24, rz);
        router.rotation.y = Math.PI / 2;
        simGroup.add(router);
    });
    const simSign = new THREE.Mesh(
        makeRoundedBox(0.1, 0.65, 2.2, 0.03),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: 'SIM • Wi-Fi', subtext: '5G Japan Pocket Wi-Fi', bg: '#0284c7', fg: '#ffffff', subFg: '#bae6fd', border: '#ffffff', width: 512, height: 150, fontSize: 54 }),
        })
    );
    simSign.position.set(-0.45, 2.15, 0);
    const simStaff = buildHumanoid3D({ topColor: '#0ea5e9', pantsColor: '#0f172a', hairColor: '#3b271c', hairStyle: 'ponytail', gender: 'female' });
    simStaff.group.position.set(-0.75, 0, 0);
    simStaff.group.rotation.y = Math.PI / 2;
    npcs.push(simStaff);
    simGroup.add(simDesk, simTop, simSign, simStaff.group);
    root.add(simGroup);
    addBoxCollider(colliders, -7.25, 3.2, 1.75, 2.52);

    // Right-Side Rounded Customs Declaration Counter (税関申告) with 3D Baggage Inspection Tray
    const custGroup = new THREE.Group();
    custGroup.position.set(6.95, 0, 1.15);
    const custDesk = new THREE.Mesh(makeRoundedBox(1.15, 1.05, 2.15, 0.09), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.42 }));
    custDesk.position.y = 0.525;
    custDesk.castShadow = true;
    const custTop = new THREE.Mesh(makeRoundedBox(1.25, 0.09, 2.26, 0.04), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.38 }));
    custTop.position.y = 1.08;
    const custTray = new THREE.Mesh(makeRoundedBox(0.55, 0.08, 0.72, 0.02), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 }));
    custTray.position.set(-0.18, 1.16, 0.45);
    const custSign = new THREE.Mesh(
        makeRoundedBox(0.1, 0.62, 2.0, 0.03),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: '税関 Customs', subtext: 'Khai báo hành lý', bg: '#0f766e', fg: '#fef08a', subFg: '#ccfbf1', border: '#5eead4', width: 512, height: 150, fontSize: 50 }),
        })
    );
    custSign.position.set(0.45, 2.1, 0);
    const custOfficer = buildHumanoid3D({ topColor: '#1e3a5f', pantsColor: '#0f172a', tieColor: '#f59e0b', hatColor: '#1e3a5f', gender: 'male' });
    custOfficer.group.position.set(0.72, 0, 0);
    custOfficer.group.rotation.y = -Math.PI / 2;
    npcs.push(custOfficer);
    custGroup.add(custDesk, custTop, custTray, custSign, custOfficer.group);
    root.add(custGroup);
    addBoxCollider(colliders, 7.1, 1.15, 1.75, 2.32);

    // Waiting Passengers with rounded luggage (with solid circle colliders)
    const passenger1 = buildHumanoid3D({ topColor: '#38bdf8', pantsColor: '#0f172a', hairColor: '#5c3d28', hairStyle: 'bob', gender: 'female', glasses: true, withSuitcase: true });
    passenger1.group.position.set(-1.4, 0, 1.85);
    passenger1.group.rotation.y = Math.PI;
    npcs.push(passenger1);
    addCircleCollider(colliders, -1.25, 1.85, 0.52);

    const passenger2 = buildHumanoid3D({ topColor: '#f59e0b', pantsColor: '#334155', hairColor: '#1e1b18', hairStyle: 'spiky', gender: 'male', withSuitcase: true });
    passenger2.group.position.set(-3.7, 0, 4.9);
    passenger2.group.rotation.y = Math.PI;
    npcs.push(passenger2);
    addCircleCollider(colliders, -3.55, 4.9, 0.52);
    root.add(passenger1.group, passenger2.group);

    // Rounded Airport Lounge Bench + Potted Ficus Plants
    const bench = new THREE.Group();
    bench.position.set(-1.1, 0, 6.45);
    const bSeat = new THREE.Mesh(makeRoundedBox(2.25, 0.14, 0.62, 0.05), new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.65 }));
    bSeat.position.y = 0.45;
    const bBack = new THREE.Mesh(makeRoundedBox(2.25, 0.42, 0.12, 0.04), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.65 }));
    bBack.position.set(0, 0.72, 0.25);
    [-0.9, 0.9].forEach((lx) => {
        const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 10), poleMat);
        bl.position.set(lx, 0.22, 0);
        bench.add(bl);
    });
    bench.add(bSeat, bBack);
    root.add(bench);
    addBoxCollider(colliders, -1.1, 6.45, 2.3, 0.72);

    [[-8.2, 6.3, 1.2], [8.1, -3.2, 1.25], [8.1, 6.4, 1.2]].forEach(([px, pz, sc]) => {
        const plant = buildPottedPlant3D({ scale: sc, potColor: '#f1f5f9', leafColor: '#10b981' });
        plant.position.set(px, 0, pz);
        root.add(plant);
        addCircleCollider(colliders, px, pz, 0.42);
    });

    // Queue stanchion belt left
    const beltMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 });
    [-3.9, -2.0].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 0.9, 12), poleMat);
        post.position.set(px, 0.45, 2.85);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), beltMat);
        cap.position.set(px, 0.91, 2.85);
        root.add(post, cap);
    });
    const beltL = new THREE.Mesh(makeRoundedBox(1.9, 0.07, 0.03, 0.01), beltMat);
    beltL.position.set(-2.95, 0.82, 2.85);
    root.add(beltL);
    addBoxCollider(colliders, -2.95, 2.85, 2.02, 0.24);

    // Front Entrance Wall (+Z = +8.85) & Full Airport Ceiling (zero white void from any 360° angle!)
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(20.4, 6.2, 0.35), wallMat);
    frontWall.position.set(0, 3.1, 8.85);
    const frontGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 3.2),
        new THREE.MeshBasicMaterial({ color: '#bae6fd' })
    );
    frontGlass.rotation.y = Math.PI;
    frontGlass.position.set(0, 1.8, 8.64);
    // Front-Right JR Haruka Express & ICOCA Card Kiosk (関西空港駅 JRはるか・ICOCA)
    const icocaGroup = new THREE.Group();
    icocaGroup.position.set(3.8, 0, 6.25);
    const icocaDesk = new THREE.Mesh(makeRoundedBox(1.75, 1.05, 0.92, 0.08), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    icocaDesk.position.y = 0.525;
    const icocaTop = new THREE.Mesh(makeRoundedBox(1.86, 0.09, 1.02, 0.04), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 }));
    icocaTop.position.y = 1.08;
    const icocaSign = new THREE.Mesh(
        makeRoundedBox(1.85, 0.65, 0.09, 0.03),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({ text: 'JRはるか • ICOCA', subtext: 'Tàu về Osaka / Namba / Kyoto', bg: '#0284c7', fg: '#ffffff', subFg: '#fef08a', border: '#bae6fd', width: 512, height: 150, fontSize: 44 }),
        })
    );
    icocaSign.rotation.y = Math.PI;
    icocaSign.position.set(0, 2.05, 0.25);
    const icocaStaff = buildHumanoid3D({ topColor: '#0369a1', pantsColor: '#0f172a', tieColor: '#facc15', hairStyle: 'bob', gender: 'female' });
    icocaStaff.group.position.set(0, 0, 0.72);
    icocaStaff.group.rotation.y = Math.PI;
    npcs.push(icocaStaff);
    icocaGroup.add(icocaDesk, icocaTop, icocaSign, icocaStaff.group);
    root.add(icocaGroup);
    addBoxCollider(colliders, 3.8, 6.4, 1.95, 1.35);

    const welcomeBanner = new THREE.Mesh(
        makeRoundedBox(6.8, 1.1, 0.1, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: 'ようこそ関西へ • KANSAI KIX',
                subtext: 'Kansai International Airport • Osaka',
                bg: '#0f172a',
                fg: '#facc15',
                subFg: '#e2e8f0',
                border: '#0ea5e9',
                width: 768,
                height: 140,
                fontSize: 46,
            }),
        })
    );
    welcomeBanner.rotation.y = Math.PI;
    welcomeBanner.position.set(0, 4.25, 8.62);

    const arrivalBoard = new THREE.Mesh(
        makeRoundedBox(3.4, 1.5, 0.1, 0.04),
        new THREE.MeshBasicMaterial({
            map: createSignTexture({
                text: 'ARRIVALS 到着便 (KIX)',
                subtext: 'VN320 SGN→KIX 07:20 ON TIME',
                bg: '#0f172a',
                fg: '#38bdf8',
                subFg: '#4ade80',
                border: '#334155',
                width: 512,
                height: 220,
                fontSize: 40,
            }),
        })
    );
    arrivalBoard.rotation.y = Math.PI;
    arrivalBoard.position.set(-5.8, 2.75, 8.62);

    const airportCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(20.6, 14.8),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.9 })
    );
    airportCeiling.rotation.x = Math.PI / 2;
    airportCeiling.position.set(0, 5.8, 1.8);
    root.add(frontWall, frontGlass, welcomeBanner, arrivalBoard, airportCeiling);

    // Limousine Bus Exit Doorway on Right Wall
    const doorFrame = new THREE.Mesh(makeRoundedBox(0.2, 2.65, 2.25, 0.06), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.45 }));
    doorFrame.position.set(9.72, 1.32, 4.8);
    const exitTex = createSignTexture({ text: '出口 • JRはるか・バス', subtext: 'Về Osaka / Tennoji →', bg: '#059669', fg: '#ffffff', subFg: '#d1fae5', border: '#6ee7b7', width: 512, height: 150, fontSize: 38 });
    const exitSign = new THREE.Mesh(makeRoundedBox(2.4, 0.72, 0.1, 0.03), new THREE.MeshBasicMaterial({ map: exitTex }));
    exitSign.position.set(9.52, 3.05, 4.8);
    exitSign.rotation.y = -Math.PI / 2;
    root.add(doorFrame, exitSign);

    // Volumetric Narita Sunrise Sunbeams & Floating Sunlit Dust Motes
    const beam1 = buildVolumetricSunbeams3D({ x: -8.2, y: 2.8, z: -0.5, width: 3.4, height: 5.2, rotY: Math.PI / 2, tilt: 0.42, color: '#fed7aa' });
    const beam2 = buildVolumetricSunbeams3D({ x: -8.2, y: 2.8, z: 4.5, width: 3.4, height: 5.2, rotY: Math.PI / 2, tilt: 0.42, color: '#fef3c7' });
    const airportDust = buildFloatingParticles3D({ type: 'dust', area: { minX: -8.5, maxX: 6, minY: 0.6, maxY: 4.6, minZ: -3.5, maxZ: 7 }, count: 36 });
    root.add(beam1, beam2, airportDust.points);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t, dt) => {
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 0.9, 0));
            airportDust.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -9.1, maxX: 9.1, minZ: -4.5, maxZ: 8.15, maxY: 5.1 },
    };
};

/**
 * Zone 2: Cozy Sunlit Tokyo 1K Apartment Room (マイホーム — 阿佐ヶ谷)
 * Soft rounded oak furniture, woven Tatami + plump Futon, cozy armchair, potted Sakura Bonsai,
 * steaming matcha mug, parcel delivery box, and 100% solid colliders (zero clipping!).
 */
export const buildApartmentScene = (scene, gfx = {}, opts = {}) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];
    const ownedDecor = new Set(Array.isArray(opts?.ownedDecor) ? opts.ownedDecor : []);

    scene.background = new THREE.Color('#fef3c7');
    scene.fog = new THREE.Fog('#fef3c7', 16, 36);

    root.add(new THREE.HemisphereLight('#fffbeb', '#cbd5e1', 1.3));
    const sunDir = new THREE.DirectionalLight('#ffedd5', 1.15);
    sunDir.position.set(-6, 8, 3);
    sunDir.castShadow = true;
    sunDir.shadow.camera.left = -8;
    sunDir.shadow.camera.right = 8;
    sunDir.shadow.camera.top = 8;
    sunDir.shadow.camera.bottom = -8;
    sunDir.shadow.bias = -0.0008;
    root.add(sunDir);
    const warmLamp = new THREE.PointLight('#fde68a', 0.95, 13);
    warmLamp.position.set(1.9, 2.4, -2.5);
    root.add(warmLamp);

    // Warm organic oak plank floor
    const woodTex = createWoodFloorTexture();
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 9.2),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // Walls + Rounded Wooden Baseboards
    const wallMat = new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.9 });
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: '#784e2a', roughness: 0.68 });
    const lightWoodMat = new THREE.MeshStandardMaterial({ color: '#c48c52', roughness: 0.58 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.24), wallMat);
    backWall.position.set(0, 2.2, -4.3);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 9.2), wallMat);
    leftWall.position.set(-4.8, 2.2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 9.2), wallMat);
    rightWall.position.set(4.8, 2.2, 0);
    const trimBack = new THREE.Mesh(makeRoundedBox(9.6, 0.15, 0.3, 0.03), woodTrimMat);
    trimBack.position.set(0, 0.075, -4.22);
    root.add(backWall, leftWall, rightWall, trimBack);

    // Cozy Hanging Dome Ceiling Lamp
    const ceilLamp = buildPendantLamp3D({ shadeColor: '#fef9c3', glowColor: '#fef08a', cordLen: 0.9 });
    ceilLamp.position.set(0, 3.65, 0.2);
    root.add(ceilLamp);

    // Sunlit Balcony Window with Painted Tokyo Sky & Neighborhood View + Soft Curtains
    const windowGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.2),
        new THREE.MeshBasicMaterial({ map: createWindowViewTexture('apartment') })
    );
    windowGlass.rotation.y = Math.PI / 2;
    windowGlass.position.set(-4.64, 2.1, 0.6);
    const windowFrame = new THREE.Mesh(makeRoundedBox(0.1, 2.34, 2.94, 0.03), woodTrimMat);
    windowFrame.position.set(-4.7, 2.1, 0.6);
    const curtainMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.88 });
    [-0.86, -0.7, 1.9, 2.06].forEach((cz) => {
        const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 2.48, 12), curtainMat);
        fold.position.set(-4.56, 2.05, cz);
        root.add(fold);
    });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.2, 10), woodTrimMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(-4.56, 3.32, 0.6);
    root.add(windowFrame, windowGlass, rod);

    // Woven Tatami Mat with Rounded Border + Puffy Futon & Pillow (Collider on Futon)
    const tatamiBorder = new THREE.Mesh(makeRoundedBox(3.3, 0.045, 3.1, 0.02), new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.92 }));
    tatamiBorder.position.set(-3.0, 0.022, -2.5);
    const tatamiCore = new THREE.Mesh(makeRoundedBox(3.12, 0.05, 2.92, 0.02), new THREE.MeshStandardMaterial({ map: createTatamiTexture(), roughness: 0.9 }));
    tatamiCore.position.set(-3.0, 0.026, -2.5);
    const futon = new THREE.Mesh(makeRoundedBox(1.06, 0.24, 1.52, 0.1), new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.88 }));
    futon.position.set(-4.08, 0.16, -1.45);
    const blanket = new THREE.Mesh(makeRoundedBox(1.08, 0.12, 0.92, 0.05), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.85 }));
    blanket.position.set(-4.08, 0.25, -1.2);
    const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 8, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }));
    pillow.rotation.z = Math.PI / 2;
    pillow.scale.set(0.75, 1, 1.15);
    pillow.position.set(-4.08, 0.31, -2.02);
    root.add(tatamiBorder, tatamiCore, futon, blanket, pillow);
    addBoxCollider(colliders, -4.08, -1.45, 1.12, 1.56);

    // Rounded Study Desk (4 tapered cylindrical legs) + Rounded Chair + QuizKi Laptop
    const deskTop = new THREE.Mesh(makeRoundedBox(1.52, 0.08, 0.84, 0.035), lightWoodMat);
    deskTop.position.set(-3.1, 0.74, -3.55);
    deskTop.castShadow = true;
    root.add(deskTop);
    [[-3.74, -3.88], [-2.46, -3.88], [-3.74, -3.22], [-2.46, -3.22]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.73, 12), woodTrimMat);
        leg.position.set(lx, 0.365, lz);
        root.add(leg);
    });
    const studyChair = buildRoundedChair3D({ woodColor: '#c48c52', cushionColor: '#0ea5e9' });
    studyChair.position.set(-3.1, 0, -2.85);
    root.add(studyChair);

    const laptopBase = new THREE.Mesh(makeRoundedBox(0.5, 0.032, 0.35, 0.012), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.3, roughness: 0.35 }));
    laptopBase.position.set(-3.15, 0.795, -3.5);
    const laptopScreen = new THREE.Mesh(makeRoundedBox(0.5, 0.32, 0.026, 0.01), new THREE.MeshStandardMaterial({ color: '#0f172a' }));
    laptopScreen.position.set(-3.15, 0.955, -3.66);
    laptopScreen.rotation.x = -0.15;
    const laptopDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#0ea5e9') }));
    laptopDisplay.position.set(-3.15, 0.955, -3.643);
    laptopDisplay.rotation.x = -0.15;
    const cardDeck = new THREE.Mesh(makeRoundedBox(0.22, 0.08, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: '#10b981' }));
    cardDeck.position.set(-2.6, 0.815, -3.45);
    // Floating wooden wall shelf above study desk with colorful 3D books!
    const wallShelf = new THREE.Mesh(makeRoundedBox(1.5, 0.06, 0.26, 0.015), woodTrimMat);
    wallShelf.position.set(-3.1, 1.95, -4.1);
    ['#ef4444', '#0ea5e9', '#10b981', '#f59e0b', '#0f766e'].forEach((bc, bi) => {
        const bk = new THREE.Mesh(makeRoundedBox(0.08, 0.28 + (bi % 2) * 0.04, 0.2, 0.012), new THREE.MeshStandardMaterial({ color: bc, roughness: 0.6 }));
        bk.position.set(-3.65 + bi * 0.11, 2.13, -4.08);
        root.add(bk);
    });
    const wallClock = buildWallClock3D();
    wallClock.position.set(-1.35, 2.75, -4.16);
    root.add(laptopBase, laptopScreen, laptopDisplay, cardDeck, wallShelf, wallClock);
    addBoxCollider(colliders, -3.1, -3.28, 1.62, 1.48);

    // Soft Rounded Cream & Oak Center Rug
    const rugOuter = new THREE.Mesh(makeRoundedBox(3.9, 0.024, 2.9, 0.012), new THREE.MeshStandardMaterial({ color: '#8a6849', roughness: 0.95 }));
    rugOuter.position.set(0, 0.012, 0.45);
    const rugInner = new THREE.Mesh(makeRoundedBox(3.45, 0.028, 2.45, 0.012), new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 0.95 }));
    rugInner.position.set(0, 0.014, 0.45);
    root.add(rugOuter, rugInner);

    // Soft Plump Zabuton Cushions on sides of table
    const zab1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.88 }));
    zab1.scale.set(1.1, 0.32, 1.1);
    zab1.position.set(-1.12, 0.09, 0.45);
    const zab2 = zab1.clone();
    zab2.material = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.88 });
    zab2.position.set(1.12, 0.09, 0.45);
    root.add(zab1, zab2);

    // Rounded Air Conditioner (エアコン)
    const acBody = new THREE.Mesh(makeRoundedBox(1.75, 0.44, 0.36, 0.09), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28 }));
    acBody.position.set(0.2, 3.55, -4.0);
    const acVent = new THREE.Mesh(makeRoundedBox(1.45, 0.07, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    acVent.position.set(0.2, 3.38, -3.82);
    const acLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: '#10b981' }));
    acLed.position.set(0.84, 3.52, -3.81);
    root.add(acBody, acVent, acLed);

    // Soft Rounded TV Console + Flat TV + Switch + Sakura Photo + Dome Lamp + Guitar
    const tvStand = new THREE.Mesh(makeRoundedBox(2.6, 0.56, 0.66, 0.06), lightWoodMat);
    tvStand.position.set(0.2, 0.38, -3.72);
    tvStand.castShadow = true;
    const tvDrawer = new THREE.Mesh(makeRoundedBox(2.32, 0.36, 0.06, 0.025), new THREE.MeshStandardMaterial({ color: '#efe8db', roughness: 0.7 }));
    tvDrawer.position.set(0.2, 0.37, -3.39);
    root.add(tvStand, tvDrawer);
    [[-0.95, -3.45], [1.35, -3.45], [-0.95, -3.95], [1.35, -3.95]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.14, 10), woodTrimMat);
        leg.position.set(x, 0.07, z);
        root.add(leg);
    });

    const tvScreen = new THREE.Mesh(makeRoundedBox(1.78, 1.02, 0.075, 0.03), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 }));
    tvScreen.position.set(0.2, 1.3, -3.75);
    const tvDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.9), new THREE.MeshBasicMaterial({ map: createTvWeatherTexture() }));
    tvDisplay.position.set(0.2, 1.3, -3.708);
    const tvBase = new THREE.Mesh(makeRoundedBox(0.46, 0.12, 0.24, 0.03), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    tvBase.position.set(0.2, 0.72, -3.75);
    root.add(tvScreen, tvDisplay, tvBase);

    const swMid = new THREE.Mesh(makeRoundedBox(0.3, 0.075, 0.16, 0.022), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    swMid.position.set(-0.72, 0.7, -3.6);
    const swL = new THREE.Mesh(makeRoundedBox(0.08, 0.08, 0.16, 0.025), new THREE.MeshStandardMaterial({ color: '#ef4444' }));
    swL.position.set(-0.91, 0.7, -3.6);
    const swR = new THREE.Mesh(makeRoundedBox(0.08, 0.08, 0.16, 0.025), new THREE.MeshStandardMaterial({ color: '#0ea5e9' }));
    swR.position.set(-0.53, 0.7, -3.6);
    const fujiTex = createFujiArtworkTexture();
    const photoFrame = new THREE.Mesh(makeRoundedBox(0.28, 0.34, 0.04, 0.015), woodTrimMat);
    photoFrame.position.set(1.15, 0.83, -3.58);
    const photoArt = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.28), new THREE.MeshBasicMaterial({ map: fujiTex }));
    photoArt.position.set(1.15, 0.83, -3.556);
    root.add(swMid, swL, swR, photoFrame, photoArt);

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 18), new THREE.MeshStandardMaterial({ color: '#cbd5e1' }));
    lampBase.position.set(1.92, 0.025, -3.65);
    const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.9, 12), new THREE.MeshStandardMaterial({ color: '#e2e8f0' }));
    lampStand.position.set(1.92, 0.96, -3.65);
    const lampShade = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fef08a', emissiveIntensity: 0.65 }));
    lampShade.position.set(1.92, 1.96, -3.65);
    root.add(lampBase, lampStand, lampShade);

    const guitar = new THREE.Group();
    const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.11, 20), new THREE.MeshStandardMaterial({ color: '#d99b52', roughness: 0.45 }));
    gBody.rotation.x = Math.PI / 2;
    gBody.position.y = 0.4;
    const gNeck = new THREE.Mesh(makeRoundedBox(0.075, 0.68, 0.045, 0.015), new THREE.MeshStandardMaterial({ color: '#78350f' }));
    gNeck.position.y = 0.94;
    const gHole = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), new THREE.MeshBasicMaterial({ color: '#1c1917' }));
    gHole.position.set(0, 0.44, 0.06);
    guitar.add(gBody, gNeck, gHole);
    guitar.position.set(-1.55, 0, -3.82);
    guitar.rotation.set(-0.18, 0.25, -0.08);
    root.add(guitar);
    addBoxCollider(colliders, 0.2, -3.7, 3.85, 0.88);

    // Low Rounded Oak Coffee Table with AC Remote, Newspaper, Magazine, Tissue Box & Matcha Cup (SOLID COLLIDER!)
    const tableTop = new THREE.Mesh(makeRoundedBox(1.48, 0.08, 0.98, 0.038), lightWoodMat);
    tableTop.position.set(0, 0.44, 0.45);
    tableTop.castShadow = true;
    root.add(tableTop);
    [[-0.6, 0.08], [0.6, 0.08], [-0.6, 0.82], [0.6, 0.82]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.44, 12), woodTrimMat);
        leg.position.set(lx, 0.22, lz);
        root.add(leg);
    });
    const remote = new THREE.Mesh(makeRoundedBox(0.24, 0.035, 0.09, 0.014), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3 }));
    remote.position.set(-0.22, 0.5, 0.32);
    const remoteLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.05), new THREE.MeshBasicMaterial({ color: '#bae6fd' }));
    remoteLcd.rotation.x = -Math.PI / 2;
    remoteLcd.position.set(-0.27, 0.519, 0.32);
    const remoteBtn = new THREE.Mesh(new THREE.CircleGeometry(0.015, 10), new THREE.MeshBasicMaterial({ color: '#10b981' }));
    remoteBtn.rotation.x = -Math.PI / 2;
    remoteBtn.position.set(-0.16, 0.519, 0.32);

    const news = new THREE.Mesh(makeRoundedBox(0.4, 0.018, 0.48, 0.006), new THREE.MeshStandardMaterial({ map: createNewspaperTexture(), roughness: 0.85 }));
    news.position.set(0.18, 0.494, 0.55);
    news.rotation.y = -0.12;
    const mag = new THREE.Mesh(makeRoundedBox(0.3, 0.018, 0.4, 0.006), new THREE.MeshStandardMaterial({ map: fujiTex, roughness: 0.45 }));
    mag.position.set(-0.26, 0.494, 0.62);
    mag.rotation.y = 0.15;
    const tissue = buildTissueBox3D();
    tissue.position.set(0.44, 0.48, 0.24);
    const matchaMug = buildCup3D({ cupColor: '#fef9c3', liquidColor: '#15803d' });
    matchaMug.position.set(-0.5, 0.48, 0.28);
    root.add(remote, remoteLcd, remoteBtn, news, mag, tissue, matchaMug);
    addBoxCollider(colliders, 0, 0.45, 1.52, 1.02);

    // Cozy Potted Sakura Bonsai by Left Balcony Window
    const bonsai = buildPottedPlant3D({ scale: 1.05, blossom: true, potColor: '#0f766e' });
    bonsai.position.set(-3.95, 0, 2.25);
    root.add(bonsai);
    addCircleCollider(colliders, -3.95, 2.25, 0.42);

    // Right Back: Rounded Mini Fridge + Authentic Swing-Lid Japanese Trash Bins + Potted Monstera
    const fridge = new THREE.Mesh(makeRoundedBox(0.76, 1.56, 0.72, 0.08), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 }));
    fridge.position.set(4.15, 0.78, -3.55);
    fridge.castShadow = true;
    const fridgeHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.24, 6, 8), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5 }));
    fridgeHandle.position.set(3.85, 1.25, -3.18);
    root.add(fridge, fridgeHandle);

    const bin1 = buildTrashBin3D('burnable');
    bin1.position.set(2.88, 0, -3.65);
    const bin2 = buildTrashBin3D('pet');
    bin2.position.set(3.44, 0, -3.65);
    root.add(bin1, bin2);
    addBoxCollider(colliders, 3.55, -3.58, 1.92, 0.92);

    const rightPlant = buildPottedPlant3D({ scale: 0.95, potColor: '#f59e0b', leafColor: '#16a34a' });
    rightPlant.position.set(4.15, 0, -2.35);
    root.add(rightPlant);
    addCircleCollider(colliders, 4.15, -2.35, 0.38);

    // Right-Front Real Cardboard Parcel Box (packing tape + barcode label) on Rounded Shoe Cabinet
    const shoeCab = new THREE.Mesh(makeRoundedBox(0.75, 0.52, 0.65, 0.05), lightWoodMat);
    shoeCab.position.set(3.9, 0.26, 2.95);
    const parcelBox = new THREE.Mesh(
        makeRoundedBox(0.48, 0.38, 0.44, 0.025),
        new THREE.MeshStandardMaterial({ map: createCardboardParcelTexture(), roughness: 0.85 })
    );
    parcelBox.position.set(3.9, 0.71, 2.95);
    parcelBox.rotation.y = -0.22;
    root.add(shoeCab, parcelBox);
    addBoxCollider(colliders, 3.9, 2.95, 0.84, 0.72);

    // Friendly Neighbor Suzuki-san visiting with welcome gift near front-left foyer
    const neighbor = buildHumanoid3D({ topColor: '#f59e0b', pantsColor: '#334155', hairColor: '#3b271c', hairStyle: 'bob', gender: 'female' });
    neighbor.group.position.set(-2.5, 0, 3.15);
    neighbor.group.rotation.y = Math.PI * 0.85;
    npcs.push(neighbor);
    root.add(neighbor.group);
    addCircleCollider(colliders, -2.5, 3.15, 0.42);

    // RIGHT WALL: Rounded Wooden Front Door (玄関) + Welcome Mat (Zero camera blocking!)
    const doorPanel = new THREE.Mesh(makeRoundedBox(0.11, 2.25, 1.1, 0.03), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.52 }));
    doorPanel.position.set(4.65, 1.125, 0.95);
    const doorFrame = new THREE.Mesh(makeRoundedBox(0.17, 2.36, 1.24, 0.04), woodTrimMat);
    doorFrame.position.set(4.7, 1.18, 0.95);
    const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.6 }));
    doorKnob.position.set(4.56, 1.05, 0.56);
    const genkanMat = new THREE.Mesh(makeRoundedBox(0.85, 0.025, 1.2, 0.012), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92 }));
    genkanMat.position.set(4.15, 0.013, 0.95);
    const doorSign = new THREE.Mesh(
        makeRoundedBox(0.05, 0.34, 0.98, 0.02),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '玄関 • 外へ', bg: '#0f766e', fg: '#ffffff', border: '#5eead4', width: 256, height: 96, fontSize: 38 }) })
    );
    doorSign.position.set(4.58, 2.52, 0.95);
    root.add(doorFrame, doorPanel, doorKnob, genkanMat, doorSign);

    // Front Wall (+Z = +4.45) with Japanese Oshiire Closet + Fuji Poster + Full Cozy Ceiling (ZERO void!)
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.24), wallMat);
    frontWall.position.set(0, 2.2, 4.45);
    const trimFront = new THREE.Mesh(makeRoundedBox(9.6, 0.15, 0.28, 0.03), woodTrimMat);
    trimFront.position.set(0, 0.075, 4.35);

    const closetFrame = new THREE.Mesh(makeRoundedBox(2.8, 2.35, 0.1, 0.03), woodTrimMat);
    closetFrame.position.set(-2.3, 1.25, 4.3);
    [-2.95, -1.65].forEach((cx) => {
        const panel = new THREE.Mesh(makeRoundedBox(1.24, 2.2, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: '#f3ebd8', roughness: 0.85 }));
        panel.position.set(cx, 1.25, 4.26);
        const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), woodTrimMat);
        pull.rotation.x = Math.PI / 2;
        pull.position.set(cx + (cx < -2.3 ? 0.45 : -0.45), 1.18, 4.21);
        root.add(panel, pull);
    });

    const fujiPosterFrame = new THREE.Mesh(makeRoundedBox(1.56, 1.1, 0.05, 0.02), woodTrimMat);
    fujiPosterFrame.position.set(1.4, 2.1, 4.3);
    const fujiPoster = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.98), new THREE.MeshBasicMaterial({ map: fujiTex }));
    fujiPoster.rotation.y = Math.PI;
    fujiPoster.position.set(1.4, 2.1, 4.27);

    const aptCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(10.2, 9.2),
        new THREE.MeshStandardMaterial({ color: '#f7f1e5', roughness: 0.92 })
    );
    aptCeiling.rotation.x = Math.PI / 2;
    aptCeiling.position.set(0, 4.32, 0.05);
    root.add(frontWall, trimFront, closetFrame, fujiPosterFrame, fujiPoster, aptCeiling);

    // =========================================================================
    // PURCHASABLE 3D APARTMENT UPGRADES (Visibly spawned when owned by player!)
    // =========================================================================
    if (ownedDecor.has('smart_tv')) {
        const tvFrame = new THREE.Mesh(makeRoundedBox(1.85, 1.06, 0.07, 0.03), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25 }));
        tvFrame.position.set(0.65, 2.25, -4.13);
        const tvScreen = new THREE.Mesh(
            new THREE.PlaneGeometry(1.72, 0.94),
            new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '📺 NHK大阪 LIVE', subtext: '関西ニュース • 4K SMART TV', bg: '#0369a1', fg: '#ffffff', subFg: '#fef08a', border: '#38bdf8', width: 420, height: 220, fontSize: 38 }) })
        );
        tvScreen.position.set(0.65, 2.25, -4.09);
        root.add(tvFrame, tvScreen);
    }
    if (ownedDecor.has('sakura_tree')) {
        const sakuraDecor = buildPottedPlant3D({ scale: 1.5, blossom: true, potColor: '#f43f5e' });
        sakuraDecor.position.set(-3.95, 0, 1.25);
        root.add(sakuraDecor);
    }
    if (ownedDecor.has('tea_set')) {
        const zabuton = new THREE.Mesh(makeRoundedBox(0.68, 0.07, 0.68, 0.03), new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.85 }));
        zabuton.position.set(-0.95, 0.035, 0.45);
        const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.3 }));
        teapot.scale.set(1.1, 0.82, 1.1);
        teapot.position.set(0.32, 0.5, 0.48);
        root.add(zabuton, teapot);
    }
    if (ownedDecor.has('guitar')) {
        const gGroup = new THREE.Group();
        const gBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.4 }));
        gBody.scale.set(0.95, 1.25, 0.36);
        gBody.position.y = 0.34;
        const gNeck = new THREE.Mesh(makeRoundedBox(0.07, 0.58, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: '#451a03' }));
        gNeck.position.y = 0.84;
        gGroup.add(gBody, gNeck);
        gGroup.position.set(-0.62, 0, 4.02);
        gGroup.rotation.set(-0.18, 0.25, 0.08);
        root.add(gGroup);
    }
    if (ownedDecor.has('study_pc')) {
        const pcMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.28 });
        const monL = new THREE.Mesh(makeRoundedBox(0.72, 0.44, 0.05, 0.02), pcMat);
        monL.position.set(-3.38, 1.14, -3.55);
        monL.rotation.y = 0.2;
        const monR = new THREE.Mesh(makeRoundedBox(0.72, 0.44, 0.05, 0.02), pcMat);
        monR.position.set(-2.65, 1.14, -3.55);
        monR.rotation.y = -0.2;
        const glowScr = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.37), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
        glowScr.position.set(-3.37, 1.14, -3.52);
        glowScr.rotation.y = 0.2;
        const glowScr2 = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.37), new THREE.MeshBasicMaterial({ color: '#10b981' }));
        glowScr2.position.set(-2.66, 1.14, -3.52);
        glowScr2.rotation.y = -0.2;
        root.add(monL, monR, glowScr, glowScr2);
    }

    // Cozy Sunlit Balcony Sunbeam + Matcha Mug Steam + Floating Dust Motes
    const aptBeam = buildVolumetricSunbeams3D({ x: -3.5, y: 2.0, z: 0.6, width: 2.4, height: 3.8, rotY: Math.PI / 2, tilt: 0.48, color: '#fef3c7' });
    const matchaSteam = buildSteamWisps3D(-0.5, 0.58, 0.28, 0.55);
    const aptDust = buildFloatingParticles3D({ type: 'dust', area: { minX: -4.2, maxX: 3.8, minY: 0.5, maxY: 3.6, minZ: -3.5, maxZ: 3.6 }, count: 28 });
    root.add(aptBeam, matchaSteam.group, aptDust.points);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t, dt) => {
            npcs.forEach((n, i) => animateHumanoidWalk(n, t + i, 0));
            matchaSteam.update(t);
            aptDust.update(t, dt);
        }],
        colliders,
        camBounds: { minX: -4.3, maxX: 4.3, minZ: -3.8, maxZ: 3.9, maxY: 3.85 },
    };
};
