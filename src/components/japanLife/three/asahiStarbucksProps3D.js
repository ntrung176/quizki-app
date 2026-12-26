import * as THREE from 'three';
import { makeRoundedBox } from './threeHelpers';

/**
 * Handcrafted 3D Props & Illustrated Graphics for:
 * - Tiệm Báo ASAHI (ASA 朝日新聞販売所)
 * - Khu Phố Phát Báo (Honda Super Cub, Mailboxes, Japanese Houses, Stacked Flyers & Rain Wrap)
 * - Quán STARBUCKS Tokyo (Forest Green #00704A Emblem, Merchandise Tumblers, Pastry Bar)
 * Strictly zero purple/violet/indigo palette.
 */

const makeTex = (w, h, drawFn) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
};

/** Crisp ASA Asahi Shimbun Shop Signboard Graphic */
export const createAsahiShopSignTexture = () =>
    makeTex(640, 180, (ctx, w, h) => {
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(0, 0, w, h);
        // White & red rising sun emblem band on left
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, 14, 152, h - 28);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(90, 96, 36, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        for (let i = 0; i < 7; i++) {
            const a = Math.PI + (i / 6) * Math.PI;
            ctx.beginPath();
            ctx.moveTo(90 + Math.cos(a) * 40, 96 + Math.sin(a) * 40);
            ctx.lineTo(90 + Math.cos(a) * 56, 96 + Math.sin(a) * 56);
            ctx.stroke();
        }
        ctx.fillStyle = '#0369a1';
        ctx.font = '900 32px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ASA', 90, 134);

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.font = '900 54px "Noto Sans JP", sans-serif';
        ctx.fillText('朝日新聞販売所', 190, 82);
        ctx.fillStyle = '#bae6fd';
        ctx.font = '700 24px Inter, sans-serif';
        ctx.fillText('ASA 大阪天王寺店 • ASAHI KANSAI DELIVERY', 192, 134);
    });

/** Color-Coded Japanese Delivery Route Map Board (順路帳マップ) */
export const createJunroMapTexture = () =>
    makeTex(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(0, 0, w, 46);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 24px "Noto Sans JP", sans-serif';
        ctx.fillText('配達順路マップ (Aコース • 朝刊)', 18, 31);

        // Street grid
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(40, 165);
        ctx.lineTo(472, 165);
        ctx.moveTo(160, 62);
        ctx.lineTo(160, 295);
        ctx.moveTo(355, 62);
        ctx.lineTo(355, 295);
        ctx.stroke();

        // Red delivery route dashed path
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.moveTo(65, 165);
        ctx.lineTo(160, 165);
        ctx.lineTo(160, 102);
        ctx.lineTo(355, 102);
        ctx.lineTo(355, 235);
        ctx.lineTo(445, 235);
        ctx.stroke();
        ctx.setLineDash([]);

        // Numbered delivery house stops 1..4
        [
            [95, 118, '1', '#10b981'],
            [255, 102, '2', '#0ea5e9'],
            [355, 225, '3', '#f59e0b'],
            [435, 235, '4', '#ef4444'],
        ].forEach(([x, y, num, col]) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(x, y, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 22px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(num, x, y + 8);
        });
    });

/** Crisp Forest-Green Circular Starbucks Tokyo Emblem Texture (#00704A) */
export const createStarbucksEmblemTexture = () =>
    makeTex(256, 256, (ctx) => {
        ctx.clearRect(0, 0, 256, 256);
        // Signature Deep Forest Green Medallion
        ctx.fillStyle = '#00704a';
        ctx.beginPath();
        ctx.arc(128, 128, 122, 0, Math.PI * 2);
        ctx.fill();
        // Inner white border ring
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(128, 128, 104, 0, Math.PI * 2);
        ctx.stroke();
        // Stylized White Crown & Coffee Bean Waves Crest
        ctx.fillStyle = '#ffffff';
        // Crown peaks
        ctx.beginPath();
        ctx.moveTo(92, 92);
        ctx.lineTo(104, 64);
        ctx.lineTo(118, 84);
        ctx.lineTo(128, 56);
        ctx.lineTo(138, 84);
        ctx.lineTo(152, 64);
        ctx.lineTo(164, 92);
        ctx.closePath();
        ctx.fill();
        // Stylized emblem center cup/siren waves
        ctx.beginPath();
        ctx.arc(128, 126, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#00704a';
        ctx.beginPath();
        ctx.arc(128, 124, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        [-1, 1].forEach((s) => {
            ctx.beginPath();
            ctx.moveTo(128 + s * 32, 114);
            ctx.quadraticCurveTo(128 + s * 64, 136, 128 + s * 36, 174);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(128 + s * 46, 128);
            ctx.quadraticCurveTo(128 + s * 76, 148, 128 + s * 52, 184);
            ctx.stroke();
        });
        // Two crisp side stars
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', 50, 136);
        ctx.fillText('★', 206, 136);
    });

/** Stacked Asahi Newspapers + Colored Inserted Flyers (チラシ) + Optional Rain Plastic Wrap! */
export const buildNewspaperBundle3D = ({ wrappedRain = false, withFlyers = true, stackCount = 4 } = {}) => {
    const g = new THREE.Group();
    const paperTex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(12, 12, w - 24, 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px "Noto Sans JP", sans-serif';
        ctx.fillText('朝日新聞 ASAHI', 22, 36);
        ctx.fillStyle = '#475569';
        for (let y = 58; y < h - 16; y += 16) {
            ctx.fillRect(14, y, w - 28, 7);
        }
    });

    const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.8 });
    const flyerColors = ['#ef4444', '#facc15', '#10b981', '#38bdf8'];

    for (let i = 0; i < stackCount; i++) {
        const y = 0.025 + i * 0.048;
        const paper = new THREE.Mesh(makeRoundedBox(0.36, 0.036, 0.28, 0.008), paperMat);
        paper.position.set(0, y, 0);
        paper.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.04;
        g.add(paper);

        if (withFlyers) {
            const flyer = new THREE.Mesh(
                makeRoundedBox(0.33, 0.012, 0.25, 0.004),
                new THREE.MeshStandardMaterial({ color: flyerColors[i % flyerColors.length], roughness: 0.5 })
            );
            flyer.position.set(0.02, y + 0.02, 0.01);
            g.add(flyer);
        }
    }

    // Translucent glossy rain-protection plastic bag sleeve (ビニール袋)!
    if (wrappedRain) {
        const hTotal = stackCount * 0.05 + 0.03;
        const bag = new THREE.Mesh(
            makeRoundedBox(0.4, hTotal, 0.32, 0.02),
            new THREE.MeshPhysicalMaterial({
                color: '#e0f2fe',
                transparent: true,
                opacity: 0.42,
                roughness: 0.12,
                metalness: 0.05,
            })
        );
        bag.position.y = hTotal / 2;
        g.add(bag);
    }

    return g;
};

/** Authentic Japanese Honda Super Cub Asahi Newspaper Delivery Scooter 3D! */
export const buildSuperCubScooter3D = () => {
    const g = new THREE.Group();
    const blueMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35, metalness: 0.2 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.7, roughness: 0.25 });

    // Front & Rear Wheels
    [-0.52, 0.55].forEach((wz) => {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 20), darkMat);
        tire.rotation.y = Math.PI / 2;
        tire.position.set(0, 0.28, wz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14), chromeMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(0, 0.28, wz);
        g.add(tire, rim);
    });

    // Classic Super Cub Chassis & White Leg Shield
    const chassis = new THREE.Mesh(makeRoundedBox(0.26, 0.28, 1.15, 0.08), blueMat);
    chassis.position.set(0, 0.46, 0.05);
    const shield = new THREE.Mesh(makeRoundedBox(0.52, 0.54, 0.14, 0.05), whiteMat);
    shield.position.set(0, 0.62, -0.35);
    shield.rotation.x = 0.2;

    // Steering Column, Handlebars & Glowing Round Headlight
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.68, 10), blueMat);
    stem.position.set(0, 0.78, -0.44);
    stem.rotation.x = 0.16;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.06, -0.48);
    const headlight = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 14, 12),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.9 })
    );
    headlight.position.set(0, 1.0, -0.58);

    // Saddle Seat
    const seat = new THREE.Mesh(makeRoundedBox(0.32, 0.11, 0.42, 0.05), darkMat);
    seat.position.set(0, 0.72, 0.08);

    // Loaded Front & Rear Asahi Newspaper Baskets!
    const frontBasket = new THREE.Mesh(makeRoundedBox(0.42, 0.28, 0.32, 0.03), darkMat);
    frontBasket.position.set(0, 0.82, -0.68);
    const frontPapers = buildNewspaperBundle3D({ wrappedRain: true, stackCount: 3 });
    frontPapers.scale.setScalar(0.82);
    frontPapers.position.set(0, 0.88, -0.68);

    const rearBox = new THREE.Mesh(makeRoundedBox(0.54, 0.42, 0.48, 0.05), new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.4 }));
    rearBox.position.set(0, 0.86, 0.58);
    const rearPapers = buildNewspaperBundle3D({ wrappedRain: true, stackCount: 4 });
    rearPapers.scale.setScalar(0.95);
    rearPapers.position.set(0, 1.04, 0.58);

    g.add(chassis, shield, stem, bar, headlight, seat, frontBasket, frontPapers, rearBox, rearPapers);
    return g;
};

/** Authentic 3D Japanese Residential Mailbox Post (ポスト) with Nameplate & Optional Dog Sign */
export const buildJapaneseMailbox3D = ({ color = '#dc2626', label = '山田', hasDogWarning = false } = {}) => {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.02, 12), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55 }));
    post.position.y = 0.51;
    const box = new THREE.Mesh(makeRoundedBox(0.44, 0.34, 0.3, 0.05), new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
    box.position.y = 1.12;
    box.castShadow = true;
    const slot = new THREE.Mesh(makeRoundedBox(0.32, 0.055, 0.03, 0.01), new THREE.MeshStandardMaterial({ color: '#0f172a' }));
    slot.position.set(0, 1.18, 0.145);

    const plateTex = makeTex(192, 64, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 34px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, h / 2);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.11), new THREE.MeshBasicMaterial({ map: plateTex }));
    plate.position.set(0, 1.04, 0.155);
    g.add(post, box, slot, plate);

    if (hasDogWarning) {
        const dogTex = makeTex(192, 96, (ctx, w, h) => {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 8;
            ctx.strokeRect(4, 4, w - 8, h - 8);
            ctx.fillStyle = '#dc2626';
            ctx.font = '900 32px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🐕 猛犬注意', w / 2, 58);
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), new THREE.MeshBasicMaterial({ map: dogTex }));
        sign.position.set(0, 0.72, 0.08);
        g.add(sign);
    }

    return g;
};

/** Authentic 3D Japanese Residential House / Apartment Facade Block with Warm Lit Windows */
export const buildJapaneseHouse3D = ({
    width = 3.8,
    height = 3.6,
    depth = 2.6,
    wallColor = '#f1ece1',
    roofColor = '#334155',
    doorColor = '#78350f',
    isApartment = false,
} = {}) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(makeRoundedBox(width, height, depth, 0.08), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 }));
    body.position.y = height / 2;
    body.castShadow = true;
    const roof = new THREE.Mesh(makeRoundedBox(width + 0.45, 0.36, depth + 0.45, 0.08), new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 }));
    roof.position.y = height + 0.16;

    const door = new THREE.Mesh(makeRoundedBox(0.88, 1.95, 0.08, 0.03), new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.55 }));
    door.position.set(isApartment ? -width * 0.25 : 0, 0.98, depth / 2 + 0.02);

    const porchLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fde68a' })
    );
    porchLight.position.set(door.position.x + 0.56, 2.05, depth / 2 + 0.08);

    const warmWinMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.55 });
    const winPositions = isApartment
        ? [[-1.1, 2.85], [0, 2.85], [1.1, 2.85], [0.85, 1.35]]
        : [[-1.15, 2.65], [1.15, 2.65], [1.15, 1.25]];
    winPositions.forEach(([wx, wy]) => {
        const wMesh = new THREE.Mesh(makeRoundedBox(0.75, 0.78, 0.08, 0.02), warmWinMat);
        wMesh.position.set(wx, wy, depth / 2 + 0.02);
        g.add(wMesh);
    });

    g.add(body, roof, door, porchLight);
    return g;
};
