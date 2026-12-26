import * as THREE from 'three';
import { makeRoundedBox } from './threeHelpers';

/**
 * Illustrated Procedural Graphics & Handcrafted Low-Poly 3D Prop Builders
 * Replaces raw text-on-box placeholders with crisp visual artwork & authentic Japanese objects.
 * Strictly zero purple/violet/indigo palette.
 */

const makeCanvasTex = (w, h, drawFn) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
};

// =========================================================================
// 1. SCENIC WINDOW VIEWS & ARCHITECTURAL FACADE GRAPHICS
// =========================================================================

export const createWindowViewTexture = (variant = 'apartment') =>
    makeCanvasTex(512, 320, (ctx, w, h) => {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        if (variant === 'narita') {
            sky.addColorStop(0, '#7dd3fc');
            sky.addColorStop(0.58, '#fed7aa');
            sky.addColorStop(1, '#fef3c7');
        } else if (variant === 'office') {
            sky.addColorStop(0, '#38bdf8');
            sky.addColorStop(0.65, '#bae6fd');
            sky.addColorStop(1, '#e0f2fe');
        } else {
            sky.addColorStop(0, '#60a5fa');
            sky.addColorStop(0.65, '#bae6fd');
            sky.addColorStop(1, '#fef9c3');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Soft fluffy clouds
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        [[95, 70, 34], [125, 66, 26], [360, 82, 38], [395, 78, 28], [230, 52, 22]].forEach(([cx, cy, r]) => {
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
        });

        if (variant === 'narita') {
            // Distant snow-capped Mt. Fuji + runway + airplane silhouette
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(220, 235);
            ctx.lineTo(325, 130);
            ctx.lineTo(360, 130);
            ctx.lineTo(465, 235);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(325, 130);
            ctx.lineTo(360, 130);
            ctx.lineTo(378, 152);
            ctx.lineTo(342, 146);
            ctx.lineTo(310, 152);
            ctx.fill();
            // Tarmac & parked white plane
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(0, 235, w, 85);
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.roundRect(45, 200, 165, 24, 12);
            ctx.fill();
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath();
            ctx.moveTo(60, 200);
            ctx.lineTo(38, 168);
            ctx.lineTo(62, 168);
            ctx.lineTo(84, 200);
            ctx.fill();
        } else if (variant === 'office') {
            // Tokyo skyline + iconic red/white Tokyo Tower
            const towers = [[20, 140, 62, 180], [95, 110, 58, 210], [170, 155, 68, 165], [340, 120, 66, 200], [420, 150, 74, 170]];
            towers.forEach(([x, y, bw, bh]) => {
                ctx.fillStyle = '#475569';
                ctx.fillRect(x, y, bw, bh);
                ctx.fillStyle = 'rgba(186,230,253,0.45)';
                for (let ry = y + 10; ry < h - 10; ry += 16) {
                    for (let rx = x + 8; rx < x + bw - 10; rx += 14) {
                        ctx.fillRect(rx, ry, 8, 9);
                    }
                }
            });
            // Tokyo Tower silhouette
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(286, 65);
            ctx.lineTo(318, 320);
            ctx.lineTo(254, 320);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(272, 145, 28, 16);
            ctx.fillRect(264, 218, 44, 18);
        } else {
            // Cozy Tokyo neighborhood rooftops & cherry trees
            ctx.fillStyle = '#64748b';
            ctx.fillRect(0, 228, w, 92);
            [[24, 188, 95, 80, '#e2e8f0'], [138, 170, 110, 98, '#fef3c7'], [275, 195, 96, 75, '#f1f5f9'], [392, 176, 102, 92, '#e2e8f0']].forEach(([x, y, bw, bh, c]) => {
                ctx.fillStyle = c;
                ctx.fillRect(x, y, bw, bh);
                ctx.fillStyle = '#334155';
                ctx.fillRect(x - 4, y - 8, bw + 8, 12);
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(x + 14, y + 18, 24, 24);
                ctx.fillRect(x + bw - 38, y + 18, 24, 24);
            });
            // Soft sakura & green treetops
            ctx.fillStyle = '#fda4af';
            [75, 260, 445].forEach((tx) => {
                ctx.beginPath();
                ctx.arc(tx, 255, 28, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Crisp subtle glass mullions
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w / 2, h);
        ctx.moveTo(0, h * 0.52);
        ctx.lineTo(w, h * 0.52);
        ctx.stroke();
    });

export const createSkyscraperFacadeTexture = (night = false) => {
    const tex = makeCanvasTex(256, 512, (ctx, w, h) => {
        ctx.fillStyle = night ? '#0f172a' : '#475569';
        ctx.fillRect(0, 0, w, h);
        for (let y = 16; y < h - 16; y += 24) {
            for (let x = 14; x < w - 14; x += 26) {
                const hash = (x * 31 + y * 17) % 11;
                if (night) {
                    ctx.fillStyle = hash < 3 ? '#fef08a' : hash === 4 ? '#38bdf8' : hash === 5 ? '#fb923c' : '#1e293b';
                } else {
                    ctx.fillStyle = hash < 4 ? '#bae6fd' : '#94a3b8';
                }
                ctx.fillRect(x, y, 16, 13);
            }
        }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
};

// =========================================================================
// 2. ILLUSTRATED GRAPHICS FOR OBJECTS & MACHINES (NO LAZY TEXT BOXES!)
// =========================================================================

export const createFujiArtworkTexture = () =>
    makeCanvasTex(384, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#fb923c');
        g.addColorStop(0.55, '#fde68a');
        g.addColorStop(1, '#38bdf8');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // Setting Sun
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(285, 76, 32, 0, Math.PI * 2);
        ctx.fill();
        // Mt. Fuji
        ctx.fillStyle = '#1e3a5f';
        ctx.beginPath();
        ctx.moveTo(45, 200);
        ctx.lineTo(170, 74);
        ctx.lineTo(214, 74);
        ctx.lineTo(340, 200);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(170, 74);
        ctx.lineTo(214, 74);
        ctx.lineTo(238, 108);
        ctx.lineTo(205, 98);
        ctx.lineTo(185, 112);
        ctx.lineTo(148, 104);
        ctx.fill();
        // Lake reflection + Red Torii Gate
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 198, w, 58);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(62, 162, 54, 8);
        ctx.fillRect(68, 174, 42, 5);
        ctx.fillRect(72, 168, 6, 40);
        ctx.fillRect(100, 168, 6, 40);
        // Sakura branch corner
        ctx.fillStyle = '#fda4af';
        [[25, 32, 18], [52, 24, 14], [44, 48, 12], [72, 36, 11]].forEach(([x, y, r]) => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        });
    });

export const createTvWeatherTexture = () =>
    makeCanvasTex(384, 224, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0c4a6e');
        g.addColorStop(1, '#0284c7');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // Sun & Cloud weather icon
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(115, 92, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(138, 112, 24, 0, Math.PI * 2);
        ctx.arc(166, 112, 20, 0, Math.PI * 2);
        ctx.arc(116, 116, 18, 0, Math.PI * 2);
        ctx.fill();
        // Temperature bar & Japan island curve graphic
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 42px Inter, sans-serif';
        ctx.fillText('24°C', 218, 108);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(218, 126, 120, 10);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, h - 36, w, 36);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(18, h - 24, 58, 12);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(88, h - 24, 180, 12);
    });

export const createSrsUiTexture = (accent = '#0ea5e9') =>
    makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        // Top header bar
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, w, 40);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(24, 20, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(42, 15, 88, 10);
        // White flashcard center visual
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(24, 56, w - 48, 124, 16);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 54px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('語', w / 2, 130);
        // Progress line inside card
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.roundRect(68, 154, 120, 10, 5);
        ctx.fill();
        // 4 Anki Rating Colored Buttons at bottom
        const cols = ['#ef4444', '#f59e0b', '#10b981', '#0ea5e9'];
        cols.forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.roundRect(20 + i * 55, 198, 46, 36, 8);
            ctx.fill();
        });
    });

export const createVendingFrontTexture = () =>
    makeCanvasTex(256, 384, (ctx, w, h) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, h);
        // Illuminated upper glass display case
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(14, 16, w - 28, 210);
        const drinkColors = ['#10b981', '#38bdf8', '#f59e0b', '#ef4444', '#fb7185', '#fef08a'];
        for (let row = 0; row < 3; row++) {
            const ry = 26 + row * 68;
            // White shelf backing
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(20, ry + 42, w - 40, 5);
            for (let col = 0; col < 6; col++) {
                const cx = 28 + col * 34;
                // Miniature drink bottle / can
                ctx.fillStyle = drinkColors[(row * 3 + col) % drinkColors.length];
                ctx.beginPath();
                ctx.roundRect(cx, ry + 6, 22, 34, 5);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(cx + 3, ry + 14, 16, 10);
                // Red HOT or Blue COLD selection button strip below each bottle
                ctx.fillStyle = row === 2 ? '#ef4444' : '#0284c7';
                ctx.fillRect(cx, ry + 49, 22, 10);
            }
        }
        // Middle payment panel (coin slot + IC touch pad + bill slot)
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(14, 236, w - 28, 52);
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.roundRect(26, 246, 56, 32, 6);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(160, 252, 64, 14);
        ctx.beginPath();
        ctx.arc(124, 260, 10, 0, Math.PI * 2);
        ctx.fill();
        // Bottom dark pickup flap
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(22, 304, w - 44, 60, 10);
        ctx.fill();
    });

export const createTicketMachineTexture = () =>
    makeCanvasTex(256, 320, (ctx, w, h) => {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 0, w, h);
        // Touchscreen interface graphic
        ctx.fillStyle = '#f0f9ff';
        ctx.beginPath();
        ctx.roundRect(18, 20, w - 36, 142, 10);
        ctx.fill();
        // Big green Suica charge tile + fare grid tiles
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.roundRect(28, 32, 92, 54, 8);
        ctx.fill();
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.roundRect(130, 32, 96, 54, 8);
        ctx.fill();
        [0, 1, 2, 3].forEach((i) => {
            ctx.fillStyle = i === 0 ? '#f59e0b' : '#cbd5e1';
            ctx.beginPath();
            ctx.roundRect(28 + i * 51, 98, 44, 48, 6);
            ctx.fill();
        });
        // IC Card tray + coin/bill acceptor panel
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(18, 178, w - 36, 122);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(32, 198, 72, 46, 8);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(130, 204, 86, 12);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.roundRect(32, 260, w - 64, 28, 6);
        ctx.fill();
    });

export const createCoinLockerTexture = () =>
    makeCanvasTex(512, 384, (ctx, w, h) => {
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(0, 0, w, h);
        const cols = 4;
        const rows = 3;
        const pad = 10;
        const cw = (w - pad * (cols + 1)) / cols;
        const ch = (h - pad * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = pad + c * (cw + pad);
                const y = pad + r * (ch + pad);
                const isPayment = c === 1 && r === 1;
                ctx.fillStyle = isPayment ? '#0f172a' : '#e0f2fe';
                ctx.beginPath();
                ctx.roundRect(x, y, cw, ch, 8);
                ctx.fill();
                if (isPayment) {
                    ctx.fillStyle = '#38bdf8';
                    ctx.fillRect(x + 12, y + 14, cw - 24, 44);
                    ctx.fillStyle = '#10b981';
                    ctx.fillRect(x + 16, y + 70, cw - 32, 18);
                } else {
                    // Door handle + Green (available) / Rose (occupied) LED
                    ctx.fillStyle = '#64748b';
                    ctx.fillRect(x + cw - 18, y + ch * 0.42, 8, 28);
                    ctx.fillStyle = (r + c) % 3 === 0 ? '#ef4444' : '#10b981';
                    ctx.beginPath();
                    ctx.arc(x + 18, y + 18, 6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    });

export const createCardboardParcelTexture = () =>
    makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#c89258';
        ctx.fillRect(0, 0, w, h);
        // Subtle corrugated lines
        ctx.fillStyle = 'rgba(120, 68, 25, 0.08)';
        for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, w, 3);
        // Center packing tape strip
        ctx.fillStyle = 'rgba(245, 222, 179, 0.78)';
        ctx.fillRect(w / 2 - 18, 0, 36, h);
        // Crisp white shipping label with barcode & red accent
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(28, 36, 98, 72);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(28, 36, 98, 16);
        ctx.fillStyle = '#0f172a';
        for (let bx = 36; bx < 116; bx += 6) {
            ctx.fillRect(bx, 62, (bx % 12 === 0 ? 4 : 2), 34);
        }
    });

export const createNewspaperTexture = () =>
    makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(14, 14, w - 28, 28);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(14, 54, 110, 82);
        ctx.fillStyle = '#475569';
        for (let y = 56; y < 236; y += 14) {
            const startX = y < 146 ? 136 : 14;
            ctx.fillRect(startX, y, w - startX - 16, 6);
        }
    });

export const createMedicalChartTexture = () =>
    makeCanvasTex(384, 224, (ctx, w, h) => {
        ctx.fillStyle = '#f0fdfa';
        ctx.fillRect(0, 0, w, h);
        // Clean green medical cross badge
        ctx.fillStyle = '#10b981';
        ctx.fillRect(48, 62, 24, 72);
        ctx.fillRect(24, 86, 72, 24);
        // ECG heartbeat waveform graphic
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(124, 110);
        ctx.lineTo(175, 110);
        ctx.lineTo(192, 62);
        ctx.lineTo(212, 152);
        ctx.lineTo(232, 88);
        ctx.lineTo(250, 110);
        ctx.lineTo(350, 110);
        ctx.stroke();
        // Pill capsule icon
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.roundRect(140, 162, 60, 22, 11);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(170, 162, 30, 22);
    });

export const createOfficeChartTexture = () =>
    makeCanvasTex(384, 224, (ctx, w, h) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        // Rising bar chart + donut ring KPI dashboard
        const bars = [52, 84, 68, 112, 140];
        bars.forEach((bh, i) => {
            ctx.fillStyle = i === 4 ? '#10b981' : '#38bdf8';
            ctx.beginPath();
            ctx.roundRect(36 + i * 36, 186 - bh, 24, bh, 4);
            ctx.fill();
        });
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(300, 112, 46, -Math.PI / 2, Math.PI * 1.15);
        ctx.stroke();
        ctx.strokeStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(300, 112, 46, Math.PI * 1.15, Math.PI * 1.5);
        ctx.stroke();
    });

// =========================================================================
// 3. HANDCRAFTED 3D JAPANESE PROPS (FOOD, APPLIANCES, FURNITURE, LANTERNS)
// =========================================================================

/** Cute 3D Japanese Onigiri rice triangle wrapped in nori seaweed */
export const buildOnigiri3D = () => {
    const g = new THREE.Group();
    const rice = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 0.08, 3),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 })
    );
    rice.rotation.x = Math.PI / 2;
    rice.position.y = 0.075;
    const nori = new THREE.Mesh(
        makeRoundedBox(0.09, 0.075, 0.09, 0.01),
        new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.85 })
    );
    nori.position.y = 0.045;
    g.add(rice, nori);
    return g;
};

/** Detailed 3D Japanese Bento Tray (black box + rice + umeboshi + karaage + greens) */
export const buildBentoBox3D = () => {
    const g = new THREE.Group();
    const tray = new THREE.Mesh(makeRoundedBox(0.32, 0.065, 0.24, 0.015), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }));
    tray.position.y = 0.032;
    const rice = new THREE.Mesh(makeRoundedBox(0.13, 0.035, 0.19, 0.012), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }));
    rice.position.set(-0.075, 0.065, 0);
    const ume = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: '#ef4444' }));
    ume.position.set(-0.075, 0.085, 0);
    const karaage1 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.8 }));
    karaage1.position.set(0.065, 0.072, -0.04);
    const karaage2 = karaage1.clone();
    karaage2.position.set(0.08, 0.072, 0.035);
    const veg = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshStandardMaterial({ color: '#16a34a' }));
    veg.position.set(0.02, 0.072, 0.05);
    g.add(tray, rice, ume, karaage1, karaage2, veg);
    return g;
};

/** Authentic 3D Steaming Ramen Bowl (lacquer bowl + broth + chashu + egg + naruto + chopsticks) */
export const buildRamenBowl3D = () => {
    const g = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.1, 0.14, 20), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 }));
    bowl.position.y = 0.07;
    const broth = new THREE.Mesh(new THREE.CircleGeometry(0.172, 18), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.25 }));
    broth.rotation.x = -Math.PI / 2;
    broth.position.y = 0.132;
    const eggWhite = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    eggWhite.scale.set(1, 0.4, 1.2);
    eggWhite.position.set(-0.06, 0.138, 0.03);
    const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), new THREE.MeshStandardMaterial({ color: '#f59e0b' }));
    yolk.scale.set(1, 0.45, 1);
    yolk.position.set(-0.06, 0.148, 0.03);
    const chashu = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 14), new THREE.MeshStandardMaterial({ color: '#b45309' }));
    chashu.position.set(0.06, 0.14, -0.02);
    const naruto = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 14), new THREE.MeshStandardMaterial({ color: '#fda4af' }));
    naruto.position.set(0.01, 0.14, -0.08);
    const stickMat = new THREE.MeshStandardMaterial({ color: '#78350f' });
    [-0.02, 0.02].forEach((o) => {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.34, 6), stickMat);
        stick.rotation.z = Math.PI / 2;
        stick.position.set(0.04, 0.155, 0.14 + o);
        g.add(stick);
    });
    g.add(bowl, broth, eggWhite, yolk, chashu, naruto);
    return g;
};

/** Cute 3D Japanese Swing-Lid Trash Bin with graphic badge (no crude text!) */
export const buildTrashBin3D = (type = 'burnable') => {
    const g = new THREE.Group();
    const isPet = type === 'pet';
    const bodyColor = isPet ? '#0ea5e9' : '#f97316';
    const body = new THREE.Mesh(makeRoundedBox(0.42, 0.56, 0.36, 0.06), new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.48 }));
    body.position.y = 0.28;
    body.castShadow = true;
    const lid = new THREE.Mesh(makeRoundedBox(0.45, 0.12, 0.39, 0.05), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    lid.position.y = 0.6;
    const slot = new THREE.Mesh(makeRoundedBox(0.24, 0.03, 0.14, 0.01), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    slot.position.set(0, 0.655, 0.04);
    // Clean visual icon badge on front (flame icon vs bottle icon)
    const iconTex = makeCanvasTex(128, 128, (ctx) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(64, 64, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bodyColor;
        if (isPet) {
            ctx.fillRect(54, 24, 20, 12);
            ctx.beginPath();
            ctx.roundRect(44, 38, 40, 64, 10);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.moveTo(64, 22);
            ctx.quadraticCurveTo(96, 62, 82, 94);
            ctx.quadraticCurveTo(64, 110, 46, 94);
            ctx.quadraticCurveTo(32, 62, 64, 22);
            ctx.fill();
        }
    });
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.11, 18), new THREE.MeshBasicMaterial({ map: iconTex }));
    badge.position.set(0, 0.32, 0.185);
    g.add(body, lid, slot, badge);
    return g;
};

/** Authentic 3D Japanese Tissue Box with a real white tissue sheet poking out! */
export const buildTissueBox3D = () => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(makeRoundedBox(0.32, 0.1, 0.17, 0.02), new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.6 }));
    box.position.y = 0.05;
    const slit = new THREE.Mesh(makeRoundedBox(0.14, 0.01, 0.03, 0.004), new THREE.MeshStandardMaterial({ color: '#0369a1' }));
    slit.position.y = 0.102;
    const sheet = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.095, 5),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 })
    );
    sheet.scale.set(1.2, 1, 0.35);
    sheet.position.set(0, 0.14, 0);
    sheet.rotation.z = 0.18;
    g.add(box, slit, sheet);
    return g;
};

/** Authentic Japanese Ribbed Paper Lantern (提灯) with wood top/bottom caps */
export const buildChochinLantern3D = (color = '#ef4444') => {
    const g = new THREE.Group();
    const capMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.65 });
    const paper = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 14),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.45 })
    );
    paper.scale.set(0.84, 1.28, 0.84);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.045, 14), capMat);
    capTop.position.y = 0.27;
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.045, 14), capMat);
    capBot.position.y = -0.27;
    g.add(paper, capTop, capBot);
    return g;
};

/** Round Wooden Japanese Wall Clock with Hour & Minute Hands */
export const buildWallClock3D = () => {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), new THREE.MeshStandardMaterial({ color: '#784e2a', roughness: 0.55 }));
    frame.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), new THREE.MeshBasicMaterial({ color: '#fffbeb' }));
    face.position.z = 0.028;
    const handMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.01), handMat);
    hourHand.position.set(-0.03, 0.04, 0.034);
    hourHand.rotation.z = 0.65;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.18, 0.01), handMat);
    minHand.position.set(0.04, 0.05, 0.036);
    minHand.rotation.z = -0.6;
    g.add(frame, face, hourHand, minHand);
    return g;
};

/** Detailed Japanese Self-Serve Konbini/Café Coffee Machine */
export const buildCoffeeMachine3D = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(makeRoundedBox(0.54, 0.68, 0.44, 0.05), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.32 }));
    body.position.y = 0.34;
    const beanHopper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.07, 0.22, 14),
        new THREE.MeshPhysicalMaterial({ color: '#451a03', transparent: true, opacity: 0.78, roughness: 0.2 })
    );
    beanHopper.position.set(0, 0.78, -0.02);
    const chrome = new THREE.Mesh(makeRoundedBox(0.42, 0.26, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.25 }));
    chrome.position.set(0, 0.22, 0.21);
    const btnHot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    btnHot.position.set(-0.08, 0.5, 0.22);
    const btnIce = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    btnIce.position.set(0.08, 0.5, 0.22);
    g.add(body, beanHopper, chrome, btnHot, btnIce);
    return g;
};
