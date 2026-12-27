import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Sparkles, User, Shirt, Plane, Home } from 'lucide-react';
import {
    CHARACTER_ROLES,
    APPEARANCE_PRESETS,
    DEFAULT_CHARACTER,
} from '../../data/japanLife3DData';
import { INITIAL_JAPAN_YEN } from '../../data/japanLifeEconomyData';
import { buildHumanoid3D, animateHumanoidWalk, disposeThreeHierarchy } from './three/threeHelpers';
import { playGameAiVoice, playAirportChime } from '../../services/japanLifeAudioEngine';

/**
 * 3D Character Creator Stage + Onboarding Choice ("Bạn đã từng sống ở Nhật chưa?")
 * + Atmospheric Kansai (KIX) Arrival Cutscene
 */
const JapanCharacterCreator3D = ({
    initialCharacter = DEFAULT_CHARACTER,
    defaultName = 'Học viên',
    onFinishSetup,
}) => {
    const [phase, setPhase] = useState('creator'); // 'creator' | 'experience' | 'arrival'
    const [panelTab, setPanelTab] = useState('character'); // 'character' | 'appearance'
    const [charState, setCharState] = useState(() => ({
        ...DEFAULT_CHARACTER,
        ...initialCharacter,
        roleId: 'student', // Always Du học sinh Báo ASAHI
        name: initialCharacter?.name || defaultName || 'Học viên',
    }));

    const stageRef = useRef(null);
    const activeRole = CHARACTER_ROLES[0];

    // Live 3D Rotating Character Stage (matches Tadaima amber glowing pedestal)
    useEffect(() => {
        if (phase !== 'creator') return;
        const container = stageRef.current;
        if (!container) return;

        const w = container.clientWidth || 520;
        const h = container.clientHeight || 420;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#64748b');

        const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
        camera.position.set(0, 1.15, 2.95);
        camera.lookAt(0, 0.96, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight('#ffffff', '#334155', 1.35));
        const keyLight = new THREE.DirectionalLight('#fffbeb', 1.25);
        keyLight.position.set(3, 6, 4);
        scene.add(keyLight);

        // Glowing amber character pedestal ring
        const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.82, 0.88, 0.08, 32),
            new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 })
        );
        disc.position.y = -0.04;
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.84, 0.045, 12, 48),
            new THREE.MeshBasicMaterial({ color: '#f59e0b' })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.01;
        scene.add(disc, ring);

        const rig = buildHumanoid3D({
            skinColor: charState.skinColor,
            hairColor: charState.hairColor,
            hairStyle: charState.hairStyle || (charState.gender === 'female' ? 'bob' : 'short'),
            outfitStyle: charState.outfitStyle || 'hikari_polo',
            topColor: charState.topColor,
            pantsColor: charState.pantsColor,
            gender: charState.gender,
            glasses: charState.glasses,
            withBackpack: Boolean(charState.withBackpack),
        });
        scene.add(rig.group);

        let userYaw = 0;
        let dragging = false;
        let lastX = 0;
        const onDown = (e) => { dragging = true; lastX = e.clientX; };
        const onMove = (e) => {
            if (!dragging) return;
            userYaw += (e.clientX - lastX) * 0.012;
            lastX = e.clientX;
        };
        const onUp = () => { dragging = false; };
        renderer.domElement.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);

        const onResize = () => {
            if (!container) return;
            const nw = container.clientWidth || 520;
            const nh = container.clientHeight || 420;
            camera.aspect = nw / nh;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, nh);
        };
        window.addEventListener('resize', onResize);

        const clock = new THREE.Clock();
        let rafId = 0;
        const animate = () => {
            rafId = requestAnimationFrame(animate);
            const t = clock.elapsedTime;
            rig.group.rotation.y = userYaw + Math.sin(t * 0.7) * 0.25;
            animateHumanoidWalk(rig, t, 0);
            renderer.render(scene, camera);
        };
        animate();

        return () => {
            cancelAnimationFrame(rafId);
            renderer.domElement.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('resize', onResize);
            disposeThreeHierarchy(scene);
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
            container.innerHTML = '';
        };
    }, [phase, charState.skinColor, charState.hairColor, charState.hairStyle, charState.outfitStyle, charState.topColor, charState.pantsColor, charState.gender, charState.glasses, charState.withBackpack]);

    if (phase === 'experience') {
        return (
            <div key="phase-experience" className="relative rounded-3xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 min-h-[520px] flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-orange-200 via-amber-100 to-sky-200 dark:from-slate-950 dark:via-slate-900 dark:to-cyan-950 shadow-2xl">
                <div className="w-full max-w-md rounded-3xl bg-white/95 dark:bg-slate-900/95 border-2 border-emerald-700/80 dark:border-emerald-600 p-6 shadow-2xl space-y-4 animate-fade-in">
                    <div>
                        <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                            TRƯỚC KHI BẮT ĐẦU
                        </span>
                        <h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                            Bạn đã từng sống ở Nhật chưa?
                        </h2>
                        <p className="text-sm font-japanese font-bold text-slate-600 dark:text-slate-300 mt-1">
                            日本に住んだことがありますか。
                        </p>
                    </div>

                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={() => {
                                setPhase('arrival');
                                playAirportChime();
                                setTimeout(() => playGameAiVoice('ようこそ大阪へ！関西国際空港に到着しました。', 'female'), 950);
                            }}
                            className="w-full text-left p-4 rounded-2xl bg-orange-500 hover:bg-orange-400 border-b-4 border-orange-700 active:translate-y-0.5 active:border-b-2 text-white transition-all cursor-pointer space-y-1 shadow-sm"
                        >
                            <div className="font-black text-sm flex items-center gap-2">
                                <Plane className="w-4 h-4" /> Lần đầu sang Nhật
                            </div>
                            <p className="text-xs text-orange-50 leading-relaxed">
                                Hạ cánh Sân bay Quốc tế Kansai (Osaka) với <b>¥{INITIAL_JAPAN_YEN.toLocaleString()} (10 man)</b> vốn mang theo, làm thủ tục nhập cảnh nhận Thẻ cư trú 在留カード, rồi về phòng trọ Tennoji bắt đầu hành trình Du học sinh Báo ASAHI!
                            </p>
                        </button>

                        <button
                            type="button"
                            onClick={() => onFinishSetup({ character: { ...charState, roleId: 'student' }, mode: 'experienced' })}
                            className="w-full text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border-2 border-b-4 border-slate-300 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 text-slate-900 dark:text-white transition-all cursor-pointer space-y-1"
                        >
                            <div className="font-black text-sm flex items-center gap-2">
                                <Home className="w-4 h-4 text-emerald-500" /> Đã từng sống ở Nhật
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                Bỏ qua sân bay. Vào thẳng Phòng trọ Osaka 3D với đầy đủ giấy tờ & <b>¥{INITIAL_JAPAN_YEN.toLocaleString()} (10 man)</b> vốn đầu game, tự do đi làm báo ASAHI, học Trường Nhật ngữ Hikari & ôn SRS!
                            </p>
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (phase === 'arrival') {
        return (
            <div key="phase-arrival" className="relative rounded-3xl overflow-hidden border-2 border-slate-800 min-h-[520px] flex flex-col justify-between bg-gradient-to-b from-sky-300 via-amber-100 to-orange-200 dark:from-slate-900 dark:via-cyan-950 dark:to-amber-950/60 shadow-2xl animate-fade-in">
                {/* Stylized Narita Terminal Window & Mt. Fuji Sunrise Artwork */}
                <svg viewBox="0 0 900 420" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
                    <defs>
                        <linearGradient id="naritaSky" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#7dd3fc" />
                            <stop offset="55%" stopColor="#fed7aa" />
                            <stop offset="100%" stopColor="#fef3c7" />
                        </linearGradient>
                    </defs>
                    <rect width="900" height="420" fill="url(#naritaSky)" />
                    {/* Mt Fuji */}
                    <path d="M260 300 L385 180 L430 180 L555 300 Z" fill="#64748b" opacity="0.55" />
                    <path d="M385 180 L430 180 L452 204 L414 196 L398 206 L364 202 Z" fill="#ffffff" opacity="0.9" />
                    {/* Airplane on tarmac */}
                    <rect x="65" y="255" width="240" height="32" rx="16" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                    <path d="M90 255 L60 212 L88 212 L120 255 Z" fill="#0ea5e9" />
                    <path d="M160 278 L255 308 L230 315 L140 282 Z" fill="#cbd5e1" />
                    {/* Terminal Floor & Glass Mullions */}
                    <rect x="0" y="305" width="900" height="115" fill="#e2e8f0" opacity="0.92" />
                    {[90, 180, 270, 360, 450, 540, 630, 720, 810].map((x) => (
                        <line key={x} x1={x} y1="0" x2={x} y2="305" stroke="#92400e" strokeWidth="5" opacity="0.4" />
                    ))}
                    {/* Hanging Airport Sign */}
                    <rect x="495" y="95" width="285" height="58" rx="10" fill="#1e293b" stroke="#f59e0b" strokeWidth="3" />
                    <text x="637" y="131" textAnchor="middle" fill="#facc15" fontSize="22" fontWeight="900">関西空港 KANSAI KIX ✈</text>
                </svg>

                <div className="relative z-10 p-4 flex justify-end">
                    <button
                        type="button"
                        onClick={() => onFinishSetup({ character: { ...charState, roleId: 'student' }, mode: 'first_time' })}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-950/75 hover:bg-slate-900 text-white text-xs font-black backdrop-blur-xs cursor-pointer"
                    >
                        Bỏ qua ⏭
                    </button>
                </div>

                <div className="relative z-10 p-6 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent text-center space-y-3">
                    <p className="text-xs font-mono font-bold text-amber-300">
                        2026/04/03 (金) 午前 07:20 • Vốn mang theo: ¥{INITIAL_JAPAN_YEN.toLocaleString()} (10 man)
                    </p>
                    <p className="text-base sm:text-xl font-black text-white drop-shadow-sm">
                        ✈️ Đã hạ cánh xuống <span className="font-japanese text-amber-300">関西国際空港</span> — Sân bay Kansai (Osaka) — <span className="font-japanese">ようこそ大阪へ</span>
                    </p>
                    <button
                        type="button"
                        onClick={() => onFinishSetup({ character: { ...charState, roleId: 'student' }, mode: 'first_time' })}
                        className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 active:translate-y-0.5 text-slate-950 font-black text-sm inline-flex items-center gap-2 cursor-pointer shadow-lg"
                    >
                        <Play className="w-4 h-4 fill-current" /> Bước vào Sảnh Nhập Cảnh Kansai 3D
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div key="phase-creator" className="rounded-3xl overflow-hidden border-2 border-slate-200 dark:border-slate-800 bg-slate-900 shadow-xl grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
            {/* Left 3D Character Turntable Preview */}
            <div className="relative lg:col-span-7 min-h-[320px] lg:min-h-[540px] bg-slate-500">
                <div ref={stageRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-xl bg-slate-950/85 border-2 border-amber-400 text-amber-300 text-sm font-black shadow-md pointer-events-none whitespace-nowrap">
                    {charState.name || 'Học viên'}
                </div>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/60 text-slate-200 text-[11px] font-bold backdrop-blur-xs pointer-events-none">
                    ↔ Kéo để xoay nhân vật 3D
                </div>
            </div>

            {/* Right Character Customization Panel */}
            <div className="lg:col-span-5 bg-slate-950 text-white p-5 flex flex-col justify-between gap-4 border-t-2 lg:border-t-0 lg:border-l-2 border-amber-500/80">
                <div className="space-y-4">
                    <div>
                        <h2 className="text-lg font-black text-white">Tạo nhân vật</h2>
                        <p className="text-xs text-slate-400 font-semibold mt-0.5">
                            {activeRole.visaLabel} • {activeRole.visaDetail}
                        </p>
                    </div>

                    {/* Tabs: Nhân vật / Ngoại hình */}
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setPanelTab('character')}
                            className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                panelTab === 'character'
                                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                            }`}
                        >
                            <User className="w-3.5 h-3.5" /> Nhân vật
                        </button>
                        <button
                            type="button"
                            onClick={() => setPanelTab('appearance')}
                            className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                panelTab === 'appearance'
                                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                            }`}
                        >
                            <Shirt className="w-3.5 h-3.5" /> Ngoại hình
                        </button>
                    </div>

                    {panelTab === 'character' ? (
                        <div className="space-y-4">
                            <div>
                                <label className="text-[11px] font-bold text-slate-400 block mb-1">
                                    Tên hiển thị trên đầu nhân vật
                                </label>
                                <input
                                    type="text"
                                    maxLength={20}
                                    value={charState.name}
                                    onChange={(e) => setCharState((s) => ({ ...s, name: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-sm font-bold text-white outline-none"
                                    placeholder="Nhập tên của bạn..."
                                />
                            </div>

                            {/* Single Authentic Role Card: Du học sinh Báo ASAHI */}
                            <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400 flex items-center justify-between gap-3">
                                <div>
                                    <span className="text-[10px] font-japanese text-amber-200 block">{activeRole.reading}</span>
                                    <span className="text-base font-japanese font-black text-amber-300 block">{activeRole.ja}</span>
                                    <span className="text-xs font-bold text-white block mt-0.5">{activeRole.label}</span>
                                </div>
                                <div className="text-right">
                                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-black block">
                                        📰 Vốn ¥{INITIAL_JAPAN_YEN.toLocaleString()}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-semibold block mt-1">
                                        Học + Phát báo Osaka
                                    </span>
                                </div>
                            </div>

                            {/* Gender & JLPT Level */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <span className="text-[11px] font-bold text-slate-400 block mb-1.5">Giới tính</span>
                                    <div className="flex gap-1.5">
                                        {[{ id: 'male', label: '👦 Nam' }, { id: 'female', label: '👧 Nữ' }].map((g) => (
                                            <button
                                                key={g.id}
                                                type="button"
                                                onClick={() => setCharState((s) => ({
                                                    ...s,
                                                    gender: g.id,
                                                    hairStyle: g.id === 'female' ? 'bob' : 'short',
                                                }))}
                                                className={`flex-1 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all ${
                                                    charState.gender === g.id
                                                        ? 'bg-amber-400 text-slate-950'
                                                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                                                }`}
                                            >
                                                {g.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <span className="text-[11px] font-bold text-slate-400 block mb-1.5">Trình độ</span>
                                    <div className="flex gap-1">
                                        {['N5', 'N4', 'N3+'].map((lv) => (
                                            <button
                                                key={lv}
                                                type="button"
                                                onClick={() => setCharState((s) => ({ ...s, level: lv }))}
                                                className={`flex-1 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all ${
                                                    charState.level === lv
                                                        ? 'bg-amber-400 text-slate-950'
                                                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                                                }`}
                                            >
                                                {lv}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {/* Official Hikari Academy Uniform Selector */}
                            <div>
                                <span className="text-[11px] font-bold text-slate-400 block mb-1.5">Đồng phục Hikari Academy / Kiểu áo</span>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {APPEARANCE_PRESETS.outfitStyles.map((os) => (
                                        <button
                                            key={os.id}
                                            type="button"
                                            onClick={() => setCharState((s) => ({ ...s, outfitStyle: os.id }))}
                                            className={`py-2 px-2 rounded-xl text-[11px] font-black cursor-pointer transition-all text-center ${
                                                (charState.outfitStyle || 'hikari_polo') === os.id
                                                    ? 'bg-sky-400 text-slate-950 shadow-sm'
                                                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                                            }`}
                                        >
                                            {os.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {[
                                ...((charState.outfitStyle || 'hikari_polo') === 'casual' ? [{ label: 'Màu áo tự chọn', key: 'topColor', list: APPEARANCE_PRESETS.topColors }] : []),
                                { label: 'Màu quần / váy', key: 'pantsColor', list: APPEARANCE_PRESETS.pantsColors },
                                { label: 'Màu tóc', key: 'hairColor', list: APPEARANCE_PRESETS.hairColors },
                                { label: 'Màu da', key: 'skinColor', list: APPEARANCE_PRESETS.skinColors },
                            ].map((row) => (
                                <div key={row.key}>
                                    <span className="text-[11px] font-bold text-slate-400 block mb-1.5">{row.label}</span>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {row.list.map((hex) => (
                                            <button
                                                key={hex}
                                                type="button"
                                                onClick={() => setCharState((s) => ({ ...s, [row.key]: hex }))}
                                                style={{ backgroundColor: hex }}
                                                className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                                                    charState[row.key] === hex
                                                        ? 'border-amber-400 scale-115 ring-2 ring-amber-400/40'
                                                        : 'border-slate-700 hover:scale-105'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))}

                            {/* Sculpted Rounded Hairstyles */}
                            <div>
                                <span className="text-[11px] font-bold text-slate-400 block mb-1.5">Kiểu tóc 3D</span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    {APPEARANCE_PRESETS.hairStyles.map((hs) => (
                                        <button
                                            key={hs.id}
                                            type="button"
                                            onClick={() => setCharState((s) => ({ ...s, hairStyle: hs.id }))}
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                                                (charState.hairStyle || 'short') === hs.id
                                                    ? 'bg-amber-400 text-slate-950'
                                                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                                            }`}
                                        >
                                            {hs.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                                    <span className="text-xs font-bold text-slate-200">👓 Kính cận</span>
                                    <input
                                        type="checkbox"
                                        checked={charState.glasses}
                                        onChange={(e) => setCharState((s) => ({ ...s, glasses: e.target.checked }))}
                                        className="w-4 h-4 accent-amber-400"
                                    />
                                </label>
                                <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                                    <span className="text-xs font-bold text-slate-200">🎒 Ba lô</span>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(charState.withBackpack)}
                                        onChange={(e) => setCharState((s) => ({ ...s, withBackpack: e.target.checked }))}
                                        className="w-4 h-4 accent-amber-400"
                                    />
                                </label>
                            </div>
                        </div>
                    )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-400" /> Liên kết thẻ & SRS QuizKi
                    </span>
                    <button
                        type="button"
                        onClick={() => setPhase('experience')}
                        className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 active:translate-y-0.5 text-slate-950 font-black text-sm inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                        <Play className="w-4 h-4 fill-current" /> Bắt đầu
                    </button>
                </div>
            </div>
        </div>
    );
};

export default JapanCharacterCreator3D;
