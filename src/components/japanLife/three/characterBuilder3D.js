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
 * Paints a crisp, warm, lifelike stylized human face onto an HD 1024x1024 CanvasTexture.
 * Mapped with LatheGeometry(phiStart = PI) so u = 0.5 (x = 512) is dead-center front (+Z).
 *   v = 0.50 (y_canvas = 512) -> y_3d ≈ +0.020 (eye level)
 *   v = 0.57 (y_canvas = 440) -> y_3d ≈ +0.046 (eyebrows)
 *   v = 0.35 (y_canvas = 666) -> y_3d ≈ -0.034 (lips / smile)
 */
const createHumanFaceTexture = ({ skinColor = '#f5cba7', hairColor = '#1e1b18', gender = 'male' }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const isFemale = gender === 'female';

    // Warm smooth human skin base
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle soft warm shading along lower jawline, chin & temples for natural 3D depth
    const chinGrad = ctx.createLinearGradient(0, 740, 0, 1024);
    chinGrad.addColorStop(0, 'rgba(130, 68, 38, 0)');
    chinGrad.addColorStop(1, 'rgba(120, 60, 32, 0.22)');
    ctx.fillStyle = chinGrad;
    ctx.fillRect(0, 740, 1024, 284);

    // Subtle soft shadow under bangs along top of forehead
    const browShadow = ctx.createLinearGradient(0, 260, 0, 390);
    browShadow.addColorStop(0, 'rgba(110, 58, 32, 0.14)');
    browShadow.addColorStop(1, 'rgba(110, 58, 32, 0)');
    ctx.fillStyle = browShadow;
    ctx.fillRect(300, 260, 424, 130);

    // Painted hair backing STRICTLY on top crown (y < 235) & back/sides (x < 304 or x > 720)
    // so there are zero bald gaps under the 3D hair while leaving the entire forehead 100% clean!
    ctx.fillStyle = hairColor;
    ctx.fillRect(0, 0, 1024, 235);
    ctx.fillRect(0, 210, 304, 570);
    ctx.fillRect(720, 210, 304, 570);

    // Soft natural arched hairline blending neatly under the 3D bangs
    ctx.beginPath();
    ctx.moveTo(300, 235);
    ctx.quadraticCurveTo(512, 272, 724, 235);
    ctx.lineTo(724, 200);
    ctx.lineTo(300, 200);
    ctx.closePath();
    ctx.fill();

    // Soft rosy human cheek glow (subtle & warm)
    [400, 624].forEach((bx) => {
        const bg = ctx.createRadialGradient(bx, 594, 6, bx, 594, 42);
        bg.addColorStop(0, isFemale ? 'rgba(238, 125, 120, 0.30)' : 'rgba(225, 120, 110, 0.18)');
        bg.addColorStop(1, 'rgba(235, 125, 120, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, 594, 42, 0, Math.PI * 2);
        ctx.fill();
    });

    // Lifelike stylized human eyes (cx = 444 & 580, cy = 508)
    const drawHumanEye = (cx, cy, isLeft) => {
        const rx = isFemale ? 31 : 29;
        const ry = isFemale ? 22 : 18;

        // Soft upper eyelid crease (adds real depth above the eye)
        ctx.strokeStyle = 'rgba(115, 64, 38, 0.45)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy + 8, rx + 4, Math.PI * 1.16, Math.PI * 1.84);
        ctx.stroke();

        // Almond white sclera with clip so iris stays neatly inside eye shape
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.clip();

        // Soft upper-lid ambient shadow across top of sclera
        const lidGrad = ctx.createLinearGradient(0, cy - ry, 0, cy + 4);
        lidGrad.addColorStop(0, 'rgba(71, 85, 105, 0.28)');
        lidGrad.addColorStop(1, 'rgba(71, 85, 105, 0)');
        ctx.fillStyle = lidGrad;
        ctx.fillRect(cx - rx, cy - ry, rx * 2, ry + 6);

        // Warm deep espresso/chestnut iris
        const irisR = isFemale ? 18.5 : 16.5;
        const irisGrad = ctx.createRadialGradient(cx, cy + 5, 2, cx, cy, irisR);
        irisGrad.addColorStop(0, '#4a2e1f');
        irisGrad.addColorStop(0.7, '#271710');
        irisGrad.addColorStop(1, '#120b08');
        ctx.fillStyle = irisGrad;
        ctx.beginPath();
        ctx.arc(cx, cy + 1, irisR, 0, Math.PI * 2);
        ctx.fill();

        // Subtle warm lower-iris amber glow (brings eyes to life!)
        ctx.fillStyle = 'rgba(180, 118, 72, 0.42)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + irisR * 0.46, irisR * 0.52, irisR * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        // Deep crisp pupil
        ctx.fillStyle = '#090b10';
        ctx.beginPath();
        ctx.arc(cx, cy + 1, irisR * 0.48, 0, Math.PI * 2);
        ctx.fill();

        // Crisp primary & secondary specular eye catchlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + 5.5, cy - 5.5, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 5.5, cy + 5.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp upper eyelash line framing eye naturally
        ctx.strokeStyle = '#181412';
        ctx.lineWidth = isFemale ? 6.8 : 5.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - rx - 1, cy + 2);
        ctx.quadraticCurveTo(cx, cy - ry - 4, cx + rx + 1, cy + 2);
        ctx.stroke();

        // Subtle lower lash hint
        ctx.strokeStyle = 'rgba(70, 42, 30, 0.35)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - rx * 0.72, cy + ry * 0.8);
        ctx.quadraticCurveTo(cx, cy + ry + 2, cx + rx * 0.72, cy + ry * 0.8);
        ctx.stroke();

        // Delicate outer lash wing for female characters
        if (isFemale) {
            const dir = isLeft ? -1 : 1;
            ctx.strokeStyle = '#181412';
            ctx.lineWidth = 5.0;
            ctx.beginPath();
            ctx.moveTo(cx + dir * rx, cy + 1);
            ctx.lineTo(cx + dir * (rx + 7), cy - 5);
            ctx.stroke();
        }
    };

    drawHumanEye(446, 512, true);
    drawHumanEye(578, 512, false);

    // Clean, natural tapered human eyebrows (y = 446 — clearly above eyes!)
    const drawEyebrow = (x1, y1, cx, cy, x2, y2) => {
        ctx.strokeStyle = hairColor;
        ctx.lineWidth = isFemale ? 7.5 : 10.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
    };
    drawEyebrow(412, 456, 446, 438, 480, 450);
    drawEyebrow(544, 450, 578, 438, 612, 456);

    // Soft subtle nose-base shading underneath the sculpted 3D nose
    ctx.fillStyle = 'rgba(130, 72, 44, 0.24)';
    ctx.beginPath();
    ctx.ellipse(512, 594, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural friendly human lips & warm smile (y = 664)
    const lipY = 664;
    // Soft tinted upper & lower lips
    ctx.fillStyle = isFemale ? 'rgba(214, 108, 106, 0.72)' : 'rgba(184, 108, 92, 0.54)';
    ctx.beginPath();
    ctx.moveTo(476, lipY);
    ctx.quadraticCurveTo(498, lipY - 10, 512, lipY - 5);
    ctx.quadraticCurveTo(526, lipY - 10, 548, lipY);
    ctx.quadraticCurveTo(512, lipY + 24, 476, lipY);
    ctx.closePath();
    ctx.fill();

    // Crisp warm smile line
    ctx.strokeStyle = isFemale ? '#9c4545' : '#8b473b';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(474, lipY - 1);
    ctx.quadraticCurveTo(512, lipY + 14, 550, lipY - 1);
    ctx.stroke();

    // Subtle soft lower-lip highlight & chin crease
    ctx.fillStyle = 'rgba(255, 240, 235, 0.36)';
    ctx.beginPath();
    ctx.ellipse(512, lipY + 11, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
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
 * Helper: Sculpted tapered organic hair lock curving naturally over the forehead/temples.
 * Built with LatheGeometry teardrop profile so bangs look like natural layered hair strands,
 * NEVER like chunky bars or clipping helmets!
 */
const createHairStrandGeo = () => {
    const pts = [
        new THREE.Vector2(0.001, -0.056), // tapered soft tip
        new THREE.Vector2(0.011, -0.036),
        new THREE.Vector2(0.017, -0.012),
        new THREE.Vector2(0.020, 0.016),
        new THREE.Vector2(0.016, 0.040),
        new THREE.Vector2(0.001, 0.052),  // root tucked cleanly inside hair crown
    ];
    return new THREE.LatheGeometry(pts, 12);
};
let sharedStrandGeo = null;
const getHairStrandGeo = () => {
    if (!sharedStrandGeo) sharedStrandGeo = createHairStrandGeo();
    return sharedStrandGeo;
};

/**
 * Builds realistic stylized 3D hair volume & layered parted bangs (tóc mái rẽ ngôi / mái thưa)
 * Mathematically positioned strictly OUTSIDE the forehead surface & ABOVE eyebrows (y >= 0.058)
 * so there is ZERO Z-fighting, ZERO black bar, and eyebrows + eyes are ALWAYS 100% clear!
 */
const buildCleanHairMesh = (hairStyle, gender, hairMat) => {
    const hairGroup = new THREE.Group();
    const resolvedStyle = hairStyle || (gender === 'female' ? 'bob' : 'short');
    const strandGeo = getHairStrandGeo();

    // 1. Clean Upper Crown Dome (thetaLength = 0.35*PI -> front rim sits strictly at y >= +0.076!)
    const topDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.130, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.35),
        hairMat
    );
    topDome.scale.set(1.01, 1.04, 1.06);
    topDome.position.set(0, 0.016, -0.006);
    topDome.castShadow = true;
    hairGroup.add(topDome);

    // 2. Full Smooth Back & Side Skull Volume (phiStart = 1.04*PI..1.96*PI -> strictly behind z <= +0.015!)
    const backCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.128, 22, 16, Math.PI * 1.04, Math.PI * 0.92, 0.18, Math.PI * 0.68),
        hairMat
    );
    backCap.scale.set(1.02, 1.04, 1.08);
    backCap.position.set(0, 0.006, -0.008);
    backCap.castShadow = true;
    hairGroup.add(backCap);

    // Lower nape hair smoothing seamlessly down the back of the head
    const nape = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14), hairMat);
    nape.scale.set(0.98, 0.92, 0.82);
    nape.position.set(0, -0.016, -0.042);
    hairGroup.add(nape);

    // 3. Neat Sideburns / Temple Framing Locks (just in front of ears, clean Asian haircut contour)
    [-1, 1].forEach((side) => {
        const temple = new THREE.Mesh(strandGeo, hairMat);
        temple.scale.set(0.95, resolvedStyle === 'bob' ? 1.85 : 1.15, 0.62);
        temple.position.set(side * 0.116, resolvedStyle === 'bob' ? -0.015 : 0.025, 0.026);
        temple.rotation.z = side * 0.08;
        temple.rotation.x = 0.08;
        hairGroup.add(temple);
    });

    // Helper to place a curved forehead bang strand cleanly OUTSIDE forehead skin & ABOVE eyebrows
    const addBangLock = ({ x, y, z, sx = 1.0, sy = 0.95, sz = 0.48, rx = -0.22, ry = 0, rz = 0 }) => {
        const lock = new THREE.Mesh(strandGeo, hairMat);
        lock.scale.set(sx, sy, sz);
        lock.position.set(x, y, z);
        lock.rotation.set(rx, ry, rz);
        lock.castShadow = true;
        hairGroup.add(lock);
    };

    // 4. Layered Natural 3D Bangs (tóc mái) tailored cleanly per hairstyle
    if (resolvedStyle === 'bob') {
        // Soft airy curved curtain / see-through bangs (mái thưa) + sleek chin-length bob framing
        [
            { x: -0.072, y: 0.095, z: 0.098, sx: 1.15, sy: 0.88, rz: -0.26, ry: -0.35, rx: -0.28 },
            { x: -0.036, y: 0.104, z: 0.114, sx: 0.92, sy: 0.78, rz: -0.10, ry: -0.14, rx: -0.32 },
            { x: 0.002,  y: 0.106, z: 0.118, sx: 0.85, sy: 0.74, rz: 0.04,  ry: 0.0,   rx: -0.34 },
            { x: 0.038,  y: 0.103, z: 0.113, sx: 0.92, sy: 0.80, rz: 0.14,  ry: 0.16,  rx: -0.32 },
            { x: 0.074,  y: 0.094, z: 0.096, sx: 1.15, sy: 0.90, rz: 0.28,  ry: 0.36,  rx: -0.28 },
        ].forEach(addBangLock);

        const bobBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.102, 0.125, 10, 18), hairMat);
        bobBack.scale.set(1.22, 1.0, 0.74);
        bobBack.position.set(0, -0.055, -0.056);
        bobBack.castShadow = true;
        hairGroup.add(bobBack);
    } else if (resolvedStyle === 'ponytail' || resolvedStyle === 'bun') {
        // Gentle 6/4 parted soft forehead framing bangs
        [
            { x: -0.076, y: 0.092, z: 0.096, sx: 1.1, sy: 0.95, rz: -0.32, ry: -0.38, rx: -0.26 },
            { x: -0.038, y: 0.106, z: 0.113, sx: 1.05, sy: 0.78, rz: -0.24, ry: -0.15, rx: -0.32 },
            { x: 0.028,  y: 0.106, z: 0.115, sx: 1.05, sy: 0.78, rz: 0.24,  ry: 0.14,  rx: -0.32 },
            { x: 0.074,  y: 0.092, z: 0.096, sx: 1.1, sy: 0.95, rz: 0.32,  ry: 0.38,  rx: -0.26 },
        ].forEach(addBangLock);
    } else if (resolvedStyle === 'spiky') {
        // Stylish airy swept diagonal bangs + layered spiky top
        [
            { x: -0.068, y: 0.098, z: 0.102, sx: 1.1, sy: 0.85, rz: -0.22, ry: -0.30, rx: -0.28 },
            { x: -0.025, y: 0.108, z: 0.116, sx: 1.1, sy: 0.80, rz: 0.20,  ry: -0.10, rx: -0.34 },
            { x: 0.022,  y: 0.107, z: 0.117, sx: 1.1, sy: 0.82, rz: 0.28,  ry: 0.10,  rx: -0.34 },
            { x: 0.066,  y: 0.098, z: 0.102, sx: 1.1, sy: 0.86, rz: 0.32,  ry: 0.30,  rx: -0.28 },
        ].forEach(addBangLock);
    } else {
        // Default 'short': Natural Asian 6/4 side-parted swept student bangs (mái chéo tự nhiên!)
        [
            { x: -0.076, y: 0.095, z: 0.096, sx: 1.12, sy: 0.88, rz: -0.28, ry: -0.36, rx: -0.26 },
            { x: -0.044, y: 0.106, z: 0.112, sx: 1.15, sy: 0.80, rz: -0.22, ry: -0.18, rx: -0.32 },
            { x: 0.008,  y: 0.108, z: 0.118, sx: 1.18, sy: 0.82, rz: 0.26,  ry: 0.04,  rx: -0.34 },
            { x: 0.046,  y: 0.103, z: 0.111, sx: 1.15, sy: 0.84, rz: 0.30,  ry: 0.22,  rx: -0.32 },
            { x: 0.078,  y: 0.093, z: 0.094, sx: 1.08, sy: 0.90, rz: 0.28,  ry: 0.38,  rx: -0.26 },
        ].forEach(addBangLock);
    }

    let tailPivot = null;
    if (resolvedStyle === 'ponytail') {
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
        [[-0.048, 0.145, 0.01, -0.26], [0, 0.158, 0.0, 0], [0.048, 0.145, 0.01, 0.26], [0, 0.142, -0.05, 0]].forEach(([sx, sy, sz, rz]) => {
            const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.082, 10), hairMat);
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

    // Subtle natural sculpted 3D human nose for authentic front & side profile!
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), skinMat);
    nose.scale.set(0.82, 1.38, 0.95);
    nose.position.set(0, -0.014, 0.121);
    head.add(nose);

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
