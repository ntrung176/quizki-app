import * as THREE from 'three';

/**
 * Natural Seamless Stylized 3D Human Character Builder for Tadaima Tokyo 3D
 * - Uses smooth elliptical LatheGeometry for continuous torso, sloped shoulders, hips & tapered limbs
 * - Official Hikari Academy 3D Uniforms:
 *   1) 'hikari_polo'   — Sky-blue Polo shirt with white shoulder stripes, chest emblem & multicolor NHẬT NGỮ HIKARI back print
 *   2) 'hikari_jacket' — Sky-blue Windbreaker jacket with navy stand-up collar/zipper/cuffs, red-yellow sleeve stripes & Hikari logo
 *   3) 'casual'        — Custom color casual crewneck
 * - Clean, normal painted human face CanvasTexture mapped onto sculpted oval head
 * Strictly zero purple/violet/indigo hex colors.
 */

let cachedHikariImg = null;
const hikariLoadListeners = [];

const getHikariEmblemImage = (onReady) => {
    if (cachedHikariImg && cachedHikariImg.complete && cachedHikariImg.naturalWidth > 0) {
        return cachedHikariImg;
    }
    if (onReady) hikariLoadListeners.push(onReady);
    if (!cachedHikariImg && typeof Image !== 'undefined') {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
        img.src = `${base.replace(/\/$/, '')}/images/hikari-emblem.png`;
        img.onload = () => {
            hikariLoadListeners.splice(0).forEach((fn) => {
                try { fn(img); } catch { /* ignore */ }
            });
        };
        cachedHikariImg = img;
    }
    return null;
};

/** Draws crisp Hikari Academy emblem with aspect-ratio correction for elliptical torso */
const drawHikariEmblem = (ctx, cx, cy, size, img, scaleX = 1.26) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scaleX, 1);
    if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
        return;
    }
    const s = size / 100;
    ctx.fillStyle = '#174276';
    ctx.beginPath();
    ctx.arc(0, -4 * s, 38 * s, 0.15 * Math.PI, 0.92 * Math.PI);
    ctx.quadraticCurveTo(8 * s, 16 * s, 32 * s, -22 * s);
    ctx.closePath();
    ctx.fill();
    [
        ['#29a9e1', -10],
        ['#f59e0b', -3],
        ['#dc2626', 4],
    ].forEach(([col, oy]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 7 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-24 * s, (oy + 4) * s);
        ctx.quadraticCurveTo(6 * s, (oy - 16) * s, 30 * s, (oy + 8) * s);
        ctx.stroke();
    });
    ctx.restore();
};

/** Draws razor-sharp HD multicolor NHẬT NGỮ HIKARI back print (2048x1024 torso canvas) */
const drawHikariBackPrint = (ctx, cx, img) => {
    // Crisp large Hikari emblem centered on upper back (aspect-corrected, zero squashing)
    drawHikariEmblem(ctx, cx, 300, 126, img, 1.28);

    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(1.24, 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Crisp bold NHẬT NGỮ with subtle contrast shadow so every Vietnamese diacritic is super clear
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 50px Georgia, "Times New Roman", serif';
    ctx.fillText('NHẬT NGỮ', 0, 402);

    // Official multicolor H I K A R I (Red, Navy, Yellow, Yellow, Red, Navy)
    const letters = [
        ['H', '#dc2626'],
        ['I', '#173a64'],
        ['K', '#fde047'],
        ['A', '#fde047'],
        ['R', '#dc2626'],
        ['I', '#173a64'],
    ];
    ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
    ctx.shadowBlur = 3;
    ctx.font = '900 84px Georgia, "Times New Roman", serif';
    const widths = letters.map(([ch]) => ctx.measureText(ch).width + 5);
    const totalW = widths.reduce((a, b) => a + b, 0);
    let cursorX = -totalW / 2;
    letters.forEach(([ch, col], idx) => {
        ctx.fillStyle = col;
        ctx.fillText(ch, cursorX + widths[idx] / 2, 488);
        cursorX += widths[idx];
    });

    // Crisp large legible website URL
    ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Inter, Arial, sans-serif';
    ctx.fillText('www.hikariacademy.edu.vn', 0, 560);
    ctx.restore();
};

const createSoftShadowTexture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
};

/**
 * Paints a clean, normal, friendly human face onto a 512x512 CanvasTexture.
 * Mapped with LatheGeometry(phiStart = PI) so u = 0.5 (x = 256) is dead-center front (+Z).
 */
const createHumanFaceTexture = ({ skinColor = '#f5cba7', hairColor = '#1e1b18', gender = 'male' }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Warm smooth skin base
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft shading under chin & around upper forehead
    const chinGrad = ctx.createLinearGradient(0, 390, 0, 512);
    chinGrad.addColorStop(0, 'rgba(120, 65, 35, 0)');
    chinGrad.addColorStop(1, 'rgba(120, 65, 35, 0.18)');
    ctx.fillStyle = chinGrad;
    ctx.fillRect(0, 390, 512, 122);

    // Painted base hairline covering crown & back of skull so there are zero bald gaps
    ctx.fillStyle = hairColor;
    ctx.fillRect(0, 0, 512, 148); // Top crown
    // Back & sides of head (away from front face center x=256)
    ctx.fillRect(0, 120, 152, 265);
    ctx.fillRect(360, 120, 152, 265);
    // Natural curved forehead hairline (stays well ABOVE eyebrows at y=224!)
    ctx.beginPath();
    ctx.moveTo(150, 148);
    ctx.quadraticCurveTo(256, 178, 362, 148);
    ctx.lineTo(362, 120);
    ctx.lineTo(150, 120);
    ctx.closePath();
    ctx.fill();

    // Subtle sideburn tapers near temples
    ctx.beginPath();
    ctx.moveTo(150, 145);
    ctx.quadraticCurveTo(164, 210, 152, 275);
    ctx.lineTo(142, 275);
    ctx.lineTo(142, 145);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(362, 145);
    ctx.quadraticCurveTo(348, 210, 360, 275);
    ctx.lineTo(370, 275);
    ctx.lineTo(370, 145);
    ctx.fill();

    // Clean, normal human eyes (centered around x = 256 ± 31, y = 258)
    const drawNormalEye = (cx, cy, isLeft) => {
        // Subtle upper eyelid crease
        ctx.strokeStyle = 'rgba(110, 65, 40, 0.32)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 15, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();

        // White sclera almond
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 13.5, gender === 'female' ? 9.5 : 8.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Natural dark warm brown iris
        ctx.fillStyle = '#291d16';
        ctx.beginPath();
        ctx.arc(cx, cy + 0.5, gender === 'female' ? 7.6 : 6.8, 0, Math.PI * 2);
        ctx.fill();

        // Crisp dark pupil center
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, cy + 0.5, 3.8, 0, Math.PI * 2);
        ctx.fill();

        // Subtle natural tiny eye catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + 2.5, cy - 2.2, 2.0, 0, Math.PI * 2);
        ctx.fill();

        // Clean upper eyelash line
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = gender === 'female' ? 3.2 : 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 13.5, cy + 1);
        ctx.quadraticCurveTo(cx, cy - (gender === 'female' ? 11.5 : 9.5), cx + 13.5, cy + 1);
        ctx.stroke();

        // Subtle outer lash flick for female
        if (gender === 'female') {
            const dir = isLeft ? -1 : 1;
            ctx.beginPath();
            ctx.moveTo(cx + dir * 13, cy + 0.5);
            ctx.lineTo(cx + dir * 16.5, cy - 2.5);
            ctx.stroke();
        }
    };

    drawNormalEye(224, 258, true);
    drawNormalEye(288, 258, false);

    // Clean natural arched eyebrows (y = 228)
    ctx.strokeStyle = hairColor;
    ctx.lineWidth = gender === 'female' ? 3.4 : 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(207, 232);
    ctx.quadraticCurveTo(224, 224, 240, 230);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(272, 230);
    ctx.quadraticCurveTo(288, 224, 305, 232);
    ctx.stroke();

    // Very subtle soft human nose contour (y = 294)
    ctx.strokeStyle = 'rgba(130, 75, 45, 0.34)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(256, 272);
    ctx.lineTo(255, 294);
    ctx.quadraticCurveTo(256, 299, 261, 296);
    ctx.stroke();

    // Gentle natural skin blush (very soft & natural)
    [206, 306].forEach((bx) => {
        const bg = ctx.createRadialGradient(bx, 292, 2, bx, 292, 16);
        bg.addColorStop(0, 'rgba(235, 130, 125, 0.22)');
        bg.addColorStop(1, 'rgba(235, 130, 125, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, 292, 16, 0, Math.PI * 2);
        ctx.fill();
    });

    // Clean natural friendly smile (y = 330)
    ctx.strokeStyle = '#9f5244';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(242, 329);
    ctx.quadraticCurveTo(256, 338, 270, 329);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
};

/**
 * Paints HD 2048x1024 clothing details (Hikari Polo, Hikari Windbreaker Jacket, casual, apron, tie, lab coat)
 * seamlessly onto uniformly-spaced LatheGeometry torso (phiStart = 1.5*PI):
 *   u = 0.25 (x = 512 on 2048px canvas)  = DEAD-CENTER FRONT CHEST (+Z)
 *   u = 0.75 (x = 1536 on 2048px canvas) = DEAD-CENTER BACK PRINT (-Z, zero UV seam!)
 */
const createTorsoClothingTexture = ({
    topColor = '#38bdf8',
    pantsColor = '#1e293b',
    skinColor = '#f5cba7',
    outfitStyle = 'casual', // 'hikari_polo' | 'hikari_jacket' | 'casual'
    tieColor = null,
    apronColor = null,
    labCoat = false,
}) => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const isHikariPolo = outfitStyle === 'hikari_polo' && !tieColor && !apronColor && !labCoat;
    const isHikariJacket = outfitStyle === 'hikari_jacket' && !tieColor && !apronColor && !labCoat;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    const paint = (emblemImg) => {
        const baseTop = labCoat
            ? '#f8fafc'
            : isHikariPolo
                ? '#33b5f5'
                : isHikariJacket
                    ? '#4fc3f7'
                    : topColor;

        // Main top clothing color (y = 0..760 on uniform 1024px height -> down to hip level!)
        ctx.fillStyle = baseTop;
        ctx.fillRect(0, 0, 2048, 760);

        // Subtle soft vertical fabric shading
        const shade = ctx.createLinearGradient(0, 0, 0, 760);
        shade.addColorStop(0, 'rgba(255,255,255,0.08)');
        shade.addColorStop(0.75, 'rgba(0,0,0,0)');
        shade.addColorStop(1, 'rgba(0,0,0,0.12)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 2048, 760);

        // Seamless pelvis / upper pants region (y = 754..1024)
        ctx.fillStyle = pantsColor;
        ctx.fillRect(0, 754, 2048, 270);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
        ctx.fillRect(0, 744, 2048, 18);

        // Center front = x:512, Center back = x:1536
        const fCx = 512;
        const bCx = 1536;

        if (isHikariPolo) {
            // Polo V-neck collar opening + stitched placket + 2 crisp white buttons
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(fCx - 50, 48);
            ctx.lineTo(fCx + 50, 48);
            ctx.lineTo(fCx, 204);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 6;
            ctx.strokeRect(fCx - 26, 174, 52, 148);
            ctx.fillStyle = '#ffffff';
            [216, 278].forEach((by) => {
                ctx.beginPath();
                ctx.arc(fCx, by, 9, 0, Math.PI * 2);
                ctx.fill();
            });

            // Twin crisp white athletic shoulder stripes (at u=0, 0.5, 1.0)
            ctx.fillStyle = '#ffffff';
            [0, 1024, 2048].forEach((sx) => {
                ctx.fillRect(sx - 50, 96, 30, 224);
                ctx.fillRect(sx + 16, 96, 30, 224);
            });

            // Prominent Crisp Front Left Chest Hikari Emblem + crisp HIKARI mini mark!
            drawHikariEmblem(ctx, fCx + 150, 326, 114, emblemImg, 1.24);
            ctx.save();
            ctx.translate(fCx + 150, 404);
            ctx.scale(1.2, 1);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 22px Georgia, serif';
            ctx.fillText('HIKARI', 0, 0);
            ctx.restore();

            // Official full HD multicolor NHẬT NGỮ HIKARI back print!
            drawHikariBackPrint(ctx, bCx, emblemImg);
        } else if (isHikariJacket) {
            // Iconic Navy Stand-Up Collar band (top y = 0..176)
            ctx.fillStyle = '#173a64';
            ctx.fillRect(0, 0, 2048, 176);
            // Clean Navy Ribbed Bottom Jacket Hem (y = 700..760)
            ctx.fillRect(0, 700, 2048, 60);

            // Full-length Navy Center Front Zipper
            ctx.fillStyle = '#173a64';
            ctx.fillRect(fCx - 16, 160, 32, 600);
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(fCx, 174);
            ctx.lineTo(fCx, 748);
            ctx.stroke();

            // Red + Yellow + White Racing Shoulder Trim flowing smoothly into outer sleeves!
            [0, 1024, 2048].forEach((sx) => {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(sx - 72, 176, 144, 150);
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(sx - 60, 176, 120, 150);
                ctx.fillStyle = '#facc15';
                ctx.fillRect(sx - 24, 176, 48, 150);
            });

            // Front side pocket diagonal zippers
            ctx.strokeStyle = '#173a64';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(fCx - 164, 520);
            ctx.lineTo(fCx - 128, 646);
            ctx.moveTo(fCx + 164, 520);
            ctx.lineTo(fCx + 128, 646);
            ctx.stroke();

            // Prominent Larger Front Left Chest Hikari Emblem + crisp HIKARI mini mark!
            drawHikariEmblem(ctx, fCx + 150, 336, 120, emblemImg, 1.24);
            ctx.save();
            ctx.translate(fCx + 150, 416);
            ctx.scale(1.2, 1);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#173a64';
            ctx.font = '900 22px Georgia, serif';
            ctx.fillText('HIKARI', 0, 0);
            ctx.restore();

            // Full HD multicolor NHẬT NGỮ HIKARI back print!
            drawHikariBackPrint(ctx, bCx, emblemImg);
        } else if (labCoat) {
            ctx.fillStyle = topColor;
            ctx.beginPath();
            ctx.moveTo(fCx - 88, 60);
            ctx.lineTo(fCx + 88, 60);
            ctx.lineTo(fCx + 32, 520);
            ctx.lineTo(fCx - 32, 520);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(fCx, 510);
            ctx.lineTo(fCx, 748);
            ctx.stroke();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.moveTo(fCx - 84, 96);
            ctx.quadraticCurveTo(fCx, 350, fCx + 84, 96);
            ctx.stroke();
        } else if (tieColor) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(fCx - 80, 52);
            ctx.lineTo(fCx + 80, 52);
            ctx.lineTo(fCx, 420);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = tieColor;
            ctx.beginPath();
            ctx.moveTo(fCx - 18, 100);
            ctx.lineTo(fCx + 18, 100);
            ctx.lineTo(fCx + 28, 356);
            ctx.lineTo(fCx, 408);
            ctx.lineTo(fCx - 28, 356);
            ctx.closePath();
            ctx.fill();
        } else if (apronColor) {
            ctx.fillStyle = apronColor;
            ctx.fillRect(fCx - 156, 240, 312, 504);
            ctx.lineWidth = 20;
            ctx.strokeStyle = apronColor;
            ctx.beginPath();
            ctx.moveTo(fCx - 102, 250);
            ctx.lineTo(fCx - 82, 90);
            ctx.moveTo(fCx + 102, 250);
            ctx.lineTo(fCx + 82, 90);
            ctx.stroke();
            ctx.fillRect(0, 646, 2048, 36);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(fCx - 88, 464, 176, 104);
        } else {
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.arc(fCx, 72, 72, 0, Math.PI);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 16;
            ctx.beginPath();
            ctx.arc(fCx, 72, 76, 0.08 * Math.PI, 0.92 * Math.PI);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(fCx, 152);
            ctx.lineTo(fCx, 720);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.lineWidth = 5;
            ctx.strokeRect(fCx + 40, 264, 68, 68);
        }

        tex.needsUpdate = true;
    };

    const readyImg = (isHikariPolo || isHikariJacket)
        ? getHikariEmblemImage((loadedImg) => paint(loadedImg))
        : null;
    paint(readyImg);
    return tex;
};

/**
 * Paints crisp HD 512x512 sleeve + outer racing stripe + skin forearm/hand onto tapered arm LatheGeometry
 */
const createArmTexture = ({ topColor = '#10b981', skinColor = '#f5cba7', outfitStyle = 'casual', labCoat = false }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    if (outfitStyle === 'hikari_polo' && !labCoat) {
        // Short sky-blue polo sleeve (y = 0..214) + bare skin lower forearm & hand (y = 214..512)
        ctx.fillStyle = '#33b5f5';
        ctx.fillRect(0, 0, 512, 214);
        // Twin crisp white athletic stripes running down outer side of short sleeve
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(216, 0, 28, 206);
        ctx.fillRect(264, 0, 28, 206);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 204, 512, 10);
        ctx.fillStyle = skinColor;
        ctx.fillRect(0, 214, 512, 298);
    } else if (outfitStyle === 'hikari_jacket' && !labCoat) {
        // Full sky-blue windbreaker sleeve (y = 0..318)
        ctx.fillStyle = '#4fc3f7';
        ctx.fillRect(0, 0, 512, 318);
        // Signature Hikari Jacket Red + Yellow + White outer sleeve racing stripe!
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(184, 0, 144, 284);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(196, 0, 120, 284);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(232, 0, 48, 284);
        // Dark Navy ribbed cuff at wrist (y = 280..324)
        ctx.fillStyle = '#173a64';
        ctx.fillRect(0, 280, 512, 44);
        // Skin hand below cuff
        ctx.fillStyle = skinColor;
        ctx.fillRect(0, 324, 512, 188);
    } else {
        ctx.fillStyle = labCoat ? '#f8fafc' : topColor;
        ctx.fillRect(0, 0, 512, 324);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.fillRect(0, 312, 512, 14);
        ctx.fillStyle = skinColor;
        ctx.fillRect(0, 324, 512, 188);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
};

/**
 * Builds clean sculpted hair volume sitting strictly ABOVE the forehead & around the back/sides
 * so the face, eyebrows & eyes are ALWAYS 100% clear and natural!
 */
const buildCleanHairMesh = (hairStyle, gender, hairMat) => {
    const hairGroup = new THREE.Group();
    const resolvedStyle = hairStyle || (gender === 'female' ? 'bob' : 'short');

    // Smooth upper-back skull cap tilted slightly backward so front edge sits neatly above forehead
    const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
    );
    crown.scale.set(0.96, 1.04, 1.03);
    crown.position.set(0, 0.014, -0.012);
    crown.rotation.x = -0.32;
    crown.castShadow = true;
    hairGroup.add(crown);

    // Smooth back skull fill (strictly behind z <= -0.01)
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.126, 18, 14), hairMat);
    backCap.scale.set(0.95, 1.0, 0.85);
    backCap.position.set(0, 0.0, -0.036);
    hairGroup.add(backCap);

    // Subtle upper forehead fringe (strictly at y >= 0.088, NEVER reaching eyebrows!)
    const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.09, 6, 12), hairMat);
    fringe.rotation.z = Math.PI / 2 - 0.08;
    fringe.scale.set(1.0, 1.0, 0.55);
    fringe.position.set(0.01, 0.092, 0.095);
    hairGroup.add(fringe);

    let tailPivot = null;
    if (resolvedStyle === 'bob') {
        // Smooth curved shoulder-length bob framing the back & sides cleanly behind cheeks
        const bobBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.12, 10, 18), hairMat);
        bobBack.scale.set(1.22, 1.0, 0.72);
        bobBack.position.set(0, -0.055, -0.058);
        bobBack.castShadow = true;
        hairGroup.add(bobBack);

        [-1, 1].forEach((side) => {
            const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.14, 6, 12), hairMat);
            sideLock.position.set(side * 0.114, -0.035, 0.005);
            sideLock.rotation.z = side * 0.08;
            hairGroup.add(sideLock);
        });
    } else if (resolvedStyle === 'ponytail') {
        tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0.04, -0.135);
        const tieBand = new THREE.Mesh(
            new THREE.TorusGeometry(0.032, 0.01, 8, 16),
            new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 })
        );
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 8, 14), hairMat);
        tail.position.set(0, -0.11, -0.045);
        tail.rotation.x = 0.32;
        tail.castShadow = true;
        tailPivot.add(tieBand, tail);
        hairGroup.add(tailPivot);
    } else if (resolvedStyle === 'bun') {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), hairMat);
        bun.position.set(0, 0.135, -0.09);
        const band = new THREE.Mesh(
            new THREE.TorusGeometry(0.044, 0.01, 8, 16),
            new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.45 })
        );
        band.position.set(0, 0.112, -0.075);
        band.rotation.x = Math.PI * 0.35;
        hairGroup.add(bun, band);
    } else if (resolvedStyle === 'spiky') {
        [[-0.05, 0.142, 0.01, -0.25], [0, 0.155, 0.0, 0], [0.05, 0.142, 0.01, 0.25]].forEach(([sx, sy, sz, rz]) => {
            const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.085, 10), hairMat);
            tuft.position.set(sx, sy, sz);
            tuft.rotation.z = rz;
            hairGroup.add(tuft);
        });
    }

    return { hairGroup, tailPivot };
};

/**
 * Builds an anatomically proportioned, seamless stylized 3D human character (~1.70m tall).
 * Returns { group, leftArm, rightArm, leftLeg, rightLeg, head, torso, tailPivot }.
 */
export const buildHumanoid3D = ({
    skinColor = '#f5cba7',
    hairColor = '#1e1b18',
    hairStyle = null,
    outfitStyle = 'casual', // 'hikari_polo' | 'hikari_jacket' | 'casual'
    topColor = '#33b5f5',
    pantsColor = '#1e293b',
    shoeColor = '#1e293b',
    gender = 'male',
    glasses = false,
    tieColor = null,
    hatColor = null,
    apronColor = null,
    labCoat = false,
    withBackpack = false,
    withSuitcase = false,
} = {}) => {
    const group = new THREE.Group();
    const isFemale = gender === 'female';

    // Soft feathered ground contact shadow
    const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.76),
        new THREE.MeshBasicMaterial({ map: createSoftShadowTexture(), transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.01;
    group.add(contactShadow);

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.56 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.78 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.48 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });

    // -------------------------------------------------------------------------
    // 1. CONTINUOUS TAPERED HUMAN LEGS (nested smoothly inside pelvis — ZERO gap!)
    // -------------------------------------------------------------------------
    const legProfile = [
        new THREE.Vector2(0.001, 0.055),
        new THREE.Vector2(0.068, 0.045),  // rounded hip ball inside pelvis
        new THREE.Vector2(0.082, -0.06),  // upper thigh
        new THREE.Vector2(0.072, -0.24),  // mid thigh
        new THREE.Vector2(0.060, -0.39),  // knee
        new THREE.Vector2(0.063, -0.54),  // calf
        new THREE.Vector2(0.048, -0.73),  // ankle
        new THREE.Vector2(0.001, -0.75),
    ];
    const legGeo = new THREE.LatheGeometry(legProfile, 16);

    const makeLeg = (xOffset) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 0.84, 0);

        const legMesh = new THREE.Mesh(legGeo, pantsMat);
        legMesh.scale.set(1.0, 1.0, 1.06);
        legMesh.castShadow = true;
        pivot.add(legMesh);

        // Sleek contoured human sneaker (soft ellipsoid upper + low rubber sole)
        const shoeUpper = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 12), shoeMat);
        shoeUpper.scale.set(0.95, 0.68, 1.85);
        shoeUpper.position.set(0, -0.775, 0.042);
        shoeUpper.castShadow = true;

        const shoeSole = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.064, 0.024, 16), soleMat);
        shoeSole.scale.set(0.98, 1.0, 1.88);
        shoeSole.position.set(0, -0.818, 0.042);

        pivot.add(shoeUpper, shoeSole);
        return pivot;
    };

    const leftLeg = makeLeg(isFemale ? -0.084 : -0.092);
    const rightLeg = makeLeg(isFemale ? 0.084 : 0.092);
    group.add(leftLeg, rightLeg);

    // -------------------------------------------------------------------------
    // 2. SEAMLESS SCULPTED HUMAN TORSO + SLOPED SHOULDERS + PELVIS (LatheGeometry)
    // -------------------------------------------------------------------------
    const torso = new THREE.Group();
    torso.position.y = 0.82;

    const hipW = isFemale ? 0.178 : 0.172;
    const waistW = isFemale ? 0.132 : 0.155;
    const chestW = isFemale ? 0.175 : 0.198;
    const shoulderW = isFemale ? 0.184 : 0.212;

    // Uniformly vertically-spaced 13-point torso profile (ZERO vertical text/logo stretching!)
    const torsoProfile = [
        new THREE.Vector2(0.001, -0.05),
        new THREE.Vector2(hipW * 0.88, 0.004),
        new THREE.Vector2(hipW, 0.058),
        new THREE.Vector2(hipW * 0.92, 0.112),
        new THREE.Vector2(waistW, 0.167),
        new THREE.Vector2((waistW + chestW) * 0.5, 0.221),
        new THREE.Vector2(chestW * 0.96, 0.275),
        new THREE.Vector2(chestW, 0.329),
        new THREE.Vector2(shoulderW * 0.96, 0.383),
        new THREE.Vector2(shoulderW, 0.438),
        new THREE.Vector2(shoulderW * 0.94, 0.492),
        new THREE.Vector2(shoulderW * 0.62, 0.546),
        new THREE.Vector2(0.052, 0.60),
    ];
    // phiStart = 1.5*PI puts seam invisibly under right arm, u=0.25 front chest (+Z), u=0.75 seamless back (-Z)!
    const torsoGeo = new THREE.LatheGeometry(torsoProfile, 28, Math.PI * 1.5, Math.PI * 2);
    const torsoTex = createTorsoClothingTexture({ topColor, pantsColor, skinColor, outfitStyle, tieColor, apronColor, labCoat });
    const torsoMesh = new THREE.Mesh(
        torsoGeo,
        new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.7 })
    );
    torsoMesh.scale.set(1.0, 1.0, 0.64);
    torsoMesh.castShadow = true;
    torso.add(torsoMesh);

    // Sculpted 3D Collar Detail for Official Hikari Polo & Hikari Windbreaker Jacket!
    if (outfitStyle === 'hikari_polo' && !tieColor && !apronColor && !labCoat) {
        const poloCollar = new THREE.Mesh(
            new THREE.TorusGeometry(0.068, 0.02, 10, 22),
            new THREE.MeshStandardMaterial({ color: '#33b5f5', roughness: 0.65 })
        );
        poloCollar.rotation.x = Math.PI / 2;
        poloCollar.scale.set(1.06, 0.88, 1.0);
        poloCollar.position.set(0, 0.595, -0.004);
        torso.add(poloCollar);
    } else if (outfitStyle === 'hikari_jacket' && !tieColor && !apronColor && !labCoat) {
        const standCollar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.064, 0.072, 0.075, 20),
            new THREE.MeshStandardMaterial({ color: '#173a64', roughness: 0.55 })
        );
        standCollar.scale.set(1.04, 1.0, 0.92);
        standCollar.position.set(0, 0.618, 0);
        torso.add(standCollar);
    }

    // Optional soft flared pleated skirt for casual female outfit
    if (isFemale && !tieColor && !labCoat) {
        const skirt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.145, 0.22, 0.28, 22, 1, false),
            pantsMat
        );
        skirt.scale.set(1.0, 1.0, 0.78);
        skirt.position.y = -0.02;
        skirt.castShadow = true;
        torso.add(skirt);
    }

    // Optional sleek rounded backpack resting snugly against upper back
    if (withBackpack) {
        const packMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.62 });
        const packBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), packMat);
        packBody.scale.set(0.82, 1.15, 0.5);
        packBody.position.set(0, 0.34, -0.145);
        packBody.castShadow = true;
        const pocket = new THREE.Mesh(
            new THREE.SphereGeometry(0.105, 14, 12),
            new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.52 })
        );
        pocket.scale.set(0.95, 0.75, 0.42);
        pocket.position.set(0, 0.26, -0.205);
        torso.add(packBody, pocket);
    }

    // -------------------------------------------------------------------------
    // 3. SLENDER ANATOMICAL NECK & SCULPTED OVAL HUMAN HEAD + PAINTED NORMAL FACE
    // -------------------------------------------------------------------------
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.11, 16), skinMat);
    neck.position.y = 0.635;
    torso.add(neck);

    const head = new THREE.Group();
    head.position.y = 0.785;

    // Sculpted anatomical oval head profile (soft jawline & chin at bottom, rounded crown on top)
    // Uniformly spaced Y from -0.125 (chin) to +0.135 (crown) so CanvasTexture UV maps accurately
    const headProfile = [
        new THREE.Vector2(0.001, -0.125),
        new THREE.Vector2(0.058, -0.108), // chin
        new THREE.Vector2(0.092, -0.072), // jaw
        new THREE.Vector2(0.112, -0.025), // lower cheek
        new THREE.Vector2(0.118, 0.022),  // eye level / temples
        new THREE.Vector2(0.114, 0.070),  // forehead
        new THREE.Vector2(0.094, 0.110),  // upper crown
        new THREE.Vector2(0.048, 0.130),
        new THREE.Vector2(0.001, 0.135),
    ];
    const headGeo = new THREE.LatheGeometry(headProfile, 26, Math.PI, Math.PI * 2);
    const faceTex = createHumanFaceTexture({ skinColor, hairColor, gender });
    const headMesh = new THREE.Mesh(
        headGeo,
        new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.58 })
    );
    headMesh.scale.set(0.98, 1.0, 1.04);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Subtle natural ears tucked neatly on sides of head
    [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), skinMat);
        ear.scale.set(0.45, 1.05, 0.72);
        ear.position.set(side * 0.115, -0.005, -0.01);
        head.add(ear);
    });

    // Clean sculpted hair sitting cleanly above forehead & around back/sides
    const { hairGroup, tailPivot } = buildCleanHairMesh(hairStyle, gender, hairMat);
    head.add(hairGroup);

    // Optional rounded Station Staff / Officer Cap
    if (hatColor) {
        const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.52 });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.124, 0.13, 0.08, 20), hatMat);
        crown.position.set(0, 0.12, -0.005);
        const goldBand = new THREE.Mesh(
            new THREE.TorusGeometry(0.128, 0.009, 8, 22),
            new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.5, roughness: 0.3 })
        );
        goldBand.rotation.x = Math.PI / 2;
        goldBand.position.set(0, 0.088, -0.005);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.016, 16, 1, false, -0.85, 1.7), hatMat);
        brim.position.set(0, 0.082, 0.08);
        head.add(crown, goldBand, brim);
    }

    // Optional thin rounded glasses aligned cleanly with painted eyes
    if (glasses) {
        const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.45, roughness: 0.25 });
        const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 8, 20), frameMat);
        lRing.position.set(-0.044, 0.005, 0.126);
        const rRing = lRing.clone();
        rRing.position.x = 0.044;
        const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.026, 6), frameMat);
        bridge.rotation.z = Math.PI / 2;
        bridge.position.set(0, 0.008, 0.127);
        head.add(lRing, rRing, bridge);
    }

    torso.add(head);

    // -------------------------------------------------------------------------
    // 4. CONTINUOUS TAPERED ARMS NESTED INTO SLOPED SHOULDERS (ZERO floating balls!)
    // -------------------------------------------------------------------------
    const armProfile = [
        new THREE.Vector2(0.001, -0.54),   // fingertip
        new THREE.Vector2(0.030, -0.51),   // palm
        new THREE.Vector2(0.032, -0.45),   // hand base
        new THREE.Vector2(0.028, -0.41),   // wrist
        new THREE.Vector2(0.040, -0.26),   // forearm
        new THREE.Vector2(0.045, -0.14),   // elbow / upper arm
        new THREE.Vector2(0.054, -0.02),   // upper deltoid
        new THREE.Vector2(0.042, 0.022),   // smooth rounded shoulder cap
        new THREE.Vector2(0.001, 0.038),
    ];
    const armGeo = new THREE.LatheGeometry(armProfile, 18);
    const armTex = createArmTexture({ topColor, skinColor, outfitStyle, labCoat });
    const armMat = new THREE.MeshStandardMaterial({ map: armTex, roughness: 0.72 });

    const makeArm = (side) => {
        const pivot = new THREE.Group();
        const sx = isFemale ? 0.160 : 0.184;
        pivot.position.set(side * sx, 0.468, 0);
        // Relaxed natural human resting drape
        pivot.rotation.z = side * 0.075;

        const armMesh = new THREE.Mesh(armGeo, armMat);
        // Orient outer sleeve stripe cleanly facing OUTWARD (+X on left arm, -X on right arm!)
        armMesh.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        armMesh.castShadow = true;
        pivot.add(armMesh);
        return pivot;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    torso.add(leftArm, rightArm);
    group.add(torso);

    // Optional rounded wheeled travel suitcase for airport passengers
    if (withSuitcase) {
        const bag = new THREE.Group();
        const shellMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.38 });
        const trimDark = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.45, roughness: 0.4 });
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 8, 16), shellMat);
        body.scale.set(1.15, 1.0, 0.72);
        body.position.y = 0.3;
        body.castShadow = true;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8), trimDark);
        bar.position.y = 0.62;
        const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.12, 4, 8), trimDark);
        grip.rotation.z = Math.PI / 2;
        grip.position.y = 0.77;
        bag.add(body, bar, grip);
        bag.position.set(0.38, 0, -0.02);
        group.add(bag);
    }

    return { group, leftArm, rightArm, leftLeg, rightLeg, head, torso, tailPivot };
};

export const animateHumanoidWalk = (rig, timeSec, speed = 0) => {
    if (!rig) return;
    const isMoving = speed > 0.08;

    if (isMoving) {
        const phase = timeSec * 9.2;
        const amp = Math.min(0.58, speed * 0.19);
        rig.leftLeg.rotation.x = Math.sin(phase) * amp;
        rig.rightLeg.rotation.x = -Math.sin(phase) * amp;
        rig.leftArm.rotation.x = -Math.sin(phase) * amp * 0.78;
        rig.rightArm.rotation.x = Math.sin(phase) * amp * 0.78;
        rig.torso.position.y = 0.82 + Math.abs(Math.sin(phase)) * 0.028;
        rig.torso.rotation.z = Math.sin(phase) * 0.022;
        rig.head.rotation.y = Math.sin(phase * 0.5) * 0.04;
        if (rig.tailPivot) rig.tailPivot.rotation.z = Math.sin(phase) * 0.15;
    } else {
        rig.leftLeg.rotation.x *= 0.82;
        rig.rightLeg.rotation.x *= 0.82;
        rig.leftArm.rotation.x *= 0.82;
        rig.rightArm.rotation.x *= 0.82;
        rig.torso.position.y = 0.82 + Math.sin(timeSec * 2.1) * 0.008;
        rig.torso.rotation.z *= 0.85;
        rig.head.rotation.y = Math.sin(timeSec * 0.8) * 0.05;
        if (rig.tailPivot) rig.tailPivot.rotation.z = Math.sin(timeSec * 1.6) * 0.04;
    }
};
