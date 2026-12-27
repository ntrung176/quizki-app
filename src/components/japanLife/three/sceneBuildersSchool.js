import * as THREE from 'three';
import {
    makeRoundedBox,
    addBoxCollider,
    createSignTexture,
    createWoodFloorTexture,
    buildHumanoid3D,
    animateHumanoidWalk,
    buildPottedPlant3D,
    buildRoundedChair3D,
} from './threeHelpers';
import { createSrsUiTexture, buildWallClock3D } from './propGraphics3D';

/**
 * Zone 12 (NEW): Trường Nhật Ngữ Hikari Osaka (ヒカリ日本語学校・大阪校)
 * Bright sunlit Japanese classroom with classic green chalkboard (黒板), Sensei Tanaka at podium,
 * 6 student desks with textbooks, Hikari classmates, JLPT bookshelf wall, and SRS study station!
 * Strictly zero purple/violet/indigo palette.
 */
export const buildLanguageSchoolScene = (scene) => {
    const root = new THREE.Group();
    const colliders = [];
    const npcs = [];

    scene.background = new THREE.Color('#e0f2fe');
    scene.fog = new THREE.Fog('#e0f2fe', 18, 42);

    root.add(new THREE.HemisphereLight('#ffffff', '#fef3c7', 1.38));
    const sunDir = new THREE.DirectionalLight('#fffbeb', 1.15);
    sunDir.position.set(-8, 11, 5);
    sunDir.castShadow = true;
    root.add(sunDir);

    // Warm Japanese Classroom Wood Plank Floor
    const floorTex = createWoodFloorTexture('#c99a6b', '#be8e5f', '#8a5d32');
    floorTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(14.5, 13.0),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'walkable_floor';
    root.add(floor);

    // 4 Enclosed Classroom Walls + Ceiling + Warm Wood Dado Wainscoting
    const wallMat = new THREE.MeshStandardMaterial({ color: '#fefce8', roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.65 });
    const woodDeskMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.58 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.35, roughness: 0.45 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 4.6, 0.3), wallMat);
    backWall.position.set(0, 2.3, -5.2);
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 4.6, 0.3), wallMat);
    frontWall.position.set(0, 2.3, 6.0);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.6, 12.2), wallMat);
    leftWall.position.set(-6.8, 2.3, 0.4);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.6, 12.2), wallMat);
    rightWall.position.set(6.8, 2.3, 0.4);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 11.6), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.55, 0.4);
    root.add(backWall, frontWall, leftWall, rightWall, ceiling);

    // Overhead Classroom LED Bars
    [-1.8, 2.0].forEach((lz) => {
        [-2.8, 2.8].forEach((lx) => {
            const bar = new THREE.Mesh(makeRoundedBox(3.0, 0.06, 0.34, 0.02), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
            bar.position.set(lx, 4.48, lz);
            root.add(bar);
        });
    });

    // Sunlit Classroom Windows along Left Wall (showing sky & blossoms outside)
    [-2.4, 0.4, 3.2].forEach((wz) => {
        const frame = new THREE.Mesh(makeRoundedBox(0.12, 2.0, 2.1, 0.03), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 }));
        frame.position.set(-6.62, 2.35, wz);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), new THREE.MeshBasicMaterial({ color: '#bae6fd' }));
        glass.rotation.y = Math.PI / 2;
        glass.position.set(-6.54, 2.35, wz);
        root.add(frame, glass);
    });

    // Front Classic Dark-Green Japanese Chalkboard (黒板) + School Motto + Clock
    const boardFrame = new THREE.Mesh(makeRoundedBox(6.8, 2.05, 0.12, 0.04), trimMat);
    boardFrame.position.set(0, 2.15, -4.98);
    const boardTex = createSignTexture({
        text: 'ヒカリ日本語学校 • 漢字・語彙・文法',
        subtext: 'N5 → N1 毎日ステップアップ！(1日目・2日目・3日目...)',
        bg: '#14532d',
        fg: '#ffffff',
        subFg: '#fde68a',
        border: '#166534',
        width: 768,
        height: 220,
        fontSize: 38,
    });
    const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 1.82), new THREE.MeshBasicMaterial({ map: boardTex }));
    boardFace.position.set(0, 2.15, -4.91);
    const clock = buildWallClock3D();
    clock.position.set(4.55, 3.2, -5.0);
    root.add(boardFrame, boardFace, clock);

    // Teacher Podium (教壇) + Sensei Tanaka (田中先生)
    const podiumStep = new THREE.Mesh(makeRoundedBox(5.6, 0.18, 1.5, 0.04), new THREE.MeshStandardMaterial({ color: '#b47b47', roughness: 0.6 }));
    podiumStep.position.set(0, 0.09, -4.1);
    const teacherDesk = new THREE.Mesh(makeRoundedBox(1.5, 0.86, 0.72, 0.05), woodDeskMat);
    teacherDesk.position.set(0.3, 0.6, -3.75);
    const sensei = buildHumanoid3D({
        topColor: '#0d9488',
        pantsColor: '#1e293b',
        hairColor: '#292524',
        hairStyle: 'bun',
        gender: 'female',
        glasses: true,
    });
    sensei.group.position.set(1.45, 0.18, -3.9);
    npcs.push(sensei);
    root.add(podiumStep, teacherDesk, sensei.group);
    addBoxCollider(colliders, 0.5, -4.0, 4.4, 1.55);

    // 6 Wooden Student Desks in 2 Clean Rows (Left, Center, Right) + Fellow Hikari Classmates!
    const deskPositions = [
        [-3.2, -0.7], [0.0, -0.7], [3.2, -0.7],
        [-3.2, 2.1], [0.0, 2.1], [3.2, 2.1],
    ];
    deskPositions.forEach(([dx, dz], idx) => {
        const top = new THREE.Mesh(makeRoundedBox(1.32, 0.07, 0.76, 0.03), woodDeskMat);
        top.position.set(dx, 0.76, dz);
        top.castShadow = true;
        const shelf = new THREE.Mesh(makeRoundedBox(1.18, 0.04, 0.58, 0.02), legMat);
        shelf.position.set(dx, 0.62, dz);
        [[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.75, 8), legMat);
            leg.position.set(dx + lx, 0.375, dz + lz);
            root.add(leg);
        });
        // Open textbook on every desk (Minna / Tango / Kanji colors!)
        const bookColor = idx % 3 === 0 ? '#0284c7' : idx % 3 === 1 ? '#10b981' : '#f59e0b';
        const book = new THREE.Mesh(makeRoundedBox(0.36, 0.04, 0.26, 0.01), new THREE.MeshStandardMaterial({ color: bookColor, roughness: 0.5 }));
        book.position.set(dx - 0.15, 0.815, dz);
        const chair = buildRoundedChair3D({ woodColor: '#b47b47', cushionColor: '#0284c7' });
        chair.position.set(dx, 0, dz + 0.58);
        root.add(top, shelf, book, chair);
        addBoxCollider(colliders, dx, dz + 0.15, 1.48, 1.32);
    });

    // Two Hikari Classmates Studying at Left & Back-Right Desks!
    const classmate1 = buildHumanoid3D({
        outfitStyle: 'hikari_polo',
        hairStyle: 'bob',
        gender: 'female',
    });
    classmate1.group.position.set(-4.35, 0, -0.7);
    classmate1.group.rotation.y = Math.PI * 0.65;
    const classmate2 = buildHumanoid3D({
        outfitStyle: 'hikari_jacket',
        hairStyle: 'spiky',
        gender: 'male',
    });
    classmate2.group.position.set(4.35, 0, 2.0);
    classmate2.group.rotation.y = -Math.PI * 0.65;
    npcs.push(classmate1, classmate2);
    root.add(classmate1.group, classmate2.group);

    // Right Wall: JLPT Grammar & Textbook Library Bookshelf (図書・文法コーナー) + SRS Station
    const bookshelf = new THREE.Mesh(makeRoundedBox(0.68, 2.15, 2.8, 0.05), trimMat);
    bookshelf.position.set(6.35, 1.08, -1.6);
    const shelfSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.45),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: 'JLPT N5〜N1 教科書棚', bg: '#0369a1', fg: '#ffffff', width: 420, height: 80, fontSize: 30 }) })
    );
    shelfSign.rotation.y = -Math.PI / 2;
    shelfSign.position.set(5.98, 2.48, -1.6);
    root.add(bookshelf, shelfSign);
    addBoxCollider(colliders, 6.25, -1.6, 0.95, 2.95);

    const srsBody = new THREE.Mesh(makeRoundedBox(0.95, 1.9, 1.0, 0.08), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
    srsBody.position.set(6.15, 0.95, 3.6);
    const srsUi = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.96), new THREE.MeshBasicMaterial({ map: createSrsUiTexture('#10b981') }));
    srsUi.rotation.y = -Math.PI / 2;
    srsUi.position.set(5.65, 1.25, 3.6);
    root.add(srsBody, srsUi);
    addBoxCollider(colliders, 6.15, 3.6, 1.1, 1.1);

    // Rear Sliding Classroom Door (廊下・出口)
    const exitDoor = new THREE.Mesh(makeRoundedBox(2.2, 2.6, 0.14, 0.04), new THREE.MeshStandardMaterial({ color: '#c48c52', roughness: 0.6 }));
    exitDoor.position.set(-3.2, 1.3, 5.82);
    const exitSign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.52),
        new THREE.MeshBasicMaterial({ map: createSignTexture({ text: '放課後 → 夕刊・帰宅 🚪', bg: '#ea580c', fg: '#ffffff', width: 400, height: 90, fontSize: 32 }) })
    );
    exitSign.rotation.y = Math.PI;
    exitSign.position.set(-3.2, 2.95, 5.8);
    root.add(exitDoor, exitSign);

    const plant = buildPottedPlant3D({ scale: 1.05, blossom: true });
    plant.position.set(-5.7, 0, -4.2);
    root.add(plant);
    addBoxCollider(colliders, -5.7, -4.2, 0.85, 0.85);

    scene.add(root);
    return {
        root,
        npcs,
        animatables: [(t) => { npcs.forEach((n, i) => animateHumanoidWalk(n, t + i * 0.8, 0)); }],
        colliders,
        camBounds: { minX: -6.1, maxX: 6.1, minZ: -4.6, maxZ: 5.3, maxY: 4.1 },
    };
};
