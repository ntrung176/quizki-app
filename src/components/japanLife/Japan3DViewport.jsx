import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
    buildHumanoid3D,
    animateHumanoidWalk,
    buildHotspotBeacon3D,
    disposeThreeHierarchy,
} from './three/threeHelpers';
import { buildAirportScene, buildApartmentScene } from './three/sceneBuildersIndoor';
import { buildKonbiniScene, buildStationScene, buildStreetScene } from './three/sceneBuildersCity';
import { playFootstepSfx } from '../../services/japanLifeAudioEngine';

const SCENE_BUILDERS = {
    airport: buildAirportScene,
    apartment: buildApartmentScene,
    konbini: buildKonbiniScene,
    station: buildStationScene,
    street: buildStreetScene,
};

/**
 * Interactive 60fps Three.js 3D Walkable World Viewport
 * Supports WASD/Arrows, Mobile Virtual D-Pad, Click-to-Walk, Auto-Walk to Mission,
 * Drag-to-Orbit Camera, Third-Person ("Sau lưng") & First-Person ("Góc nhìn 1"),
 * plus smooth Cinematic Dialogue Camera framing.
 */
const Japan3DViewport = ({
    zone,
    character,
    cameraMode = 'third', // 'third' | 'first'
    soundEnabled = true,
    activeHotspot = null,
    completedHotspots = {},
    autoWalkRequest = null, // { hotspotId, seq }
    onReachHotspot,
}) => {
    const mountRef = useRef(null);
    const keysRef = useRef({});
    const padVecRef = useRef({ x: 0, z: 0 });
    const cameraModeRef = useRef(cameraMode);
    const soundEnabledRef = useRef(soundEnabled);
    const activeHotspotRef = useRef(activeHotspot);
    const onReachHotspotRef = useRef(onReachHotspot);
    const walkTargetRef = useRef(null); // { x, z, pendingHotspot }

    const [projectedHotspots, setProjectedHotspots] = useState([]);
    const [nearbyHotspot, setNearbyHotspot] = useState(null);

    useEffect(() => { cameraModeRef.current = cameraMode; }, [cameraMode]);
    useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);
    useEffect(() => { activeHotspotRef.current = activeHotspot; }, [activeHotspot]);
    useEffect(() => { onReachHotspotRef.current = onReachHotspot; }, [onReachHotspot]);

    // Handle external "🚶 Đi" auto-walk requests from Mission Banner
    useEffect(() => {
        if (!autoWalkRequest?.hotspotId || !zone) return;
        const targetHs = zone.hotspots.find((h) => h.id === autoWalkRequest.hotspotId);
        if (!targetHs) return;
        const [sx, , sz] = targetHs.standPos || targetHs.pos;
        walkTargetRef.current = { x: sx, z: sz, pendingHotspot: targetHs };
    }, [autoWalkRequest, zone]);

    const triggerHotspotWalk = useCallback((hs) => {
        if (!hs) return;
        const [sx, , sz] = hs.standPos || hs.pos;
        walkTargetRef.current = { x: sx, z: sz, pendingHotspot: hs };
    }, []);

    useEffect(() => {
        const container = mountRef.current;
        if (!container || !zone) return;

        const width = container.clientWidth || 800;
        const height = container.clientHeight || 520;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);

        const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // Build current 3D Zone Environment
        const builder = SCENE_BUILDERS[zone.id] || buildAirportScene;
        const { animatables = [] } = builder(scene);

        // Build Controllable 3D Player Character
        const playerRig = buildHumanoid3D({
            skinColor: character?.skinColor || '#f5cba7',
            hairColor: character?.hairColor || '#1e1b18',
            topColor: character?.topColor || '#cbd5e1',
            pantsColor: character?.pantsColor || '#1e293b',
            gender: character?.gender || 'male',
            glasses: Boolean(character?.glasses),
        });
        const [spawnX, spawnY, spawnZ] = zone.spawn || [0, 0, 4];
        playerRig.group.position.set(spawnX, spawnY, spawnZ);
        playerRig.group.rotation.y = Math.PI; // face forward (-Z)
        scene.add(playerRig.group);

        // Floor click-to-walk indicator ring
        const walkRing = new THREE.Mesh(
            new THREE.RingGeometry(0.22, 0.34, 24),
            new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        walkRing.rotation.x = -Math.PI / 2;
        walkRing.position.y = 0.025;
        walkRing.visible = false;
        scene.add(walkRing);

        // Build 3D Glowing Beacons for each Hotspot
        const beaconEntries = zone.hotspots.map((hs) => {
            const beacon = buildHotspotBeacon3D(hs.type);
            beacon.group.position.set(hs.pos[0], 0, hs.pos[2]);
            beacon.sprite.position.y = Math.max(1.55, (hs.pos[1] || 0) + 1.15);
            beacon.group.userData = { hotspotId: hs.id };
            scene.add(beacon.group);
            return { hs, beacon };
        });

        // Orbit state
        let camYaw = 0; // behind player looking toward -Z
        let camPitch = 0.34;
        let isDragging = false;
        let dragMoved = false;
        let lastPointerX = 0;
        let lastPointerY = 0;

        const raycaster = new THREE.Raycaster();
        const pointerNdc = new THREE.Vector2();

        const onPointerDown = (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            isDragging = true;
            dragMoved = false;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
        };

        const onPointerMove = (e) => {
            if (!isDragging) return;
            const dx = e.clientX - lastPointerX;
            const dy = e.clientY - lastPointerY;
            if (Math.hypot(dx, dy) > 4) dragMoved = true;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            camYaw -= dx * 0.0065;
            camPitch = Math.max(0.12, Math.min(0.85, camPitch + dy * 0.0045));
        };

        const onPointerUp = (e) => {
            if (!isDragging) return;
            isDragging = false;
            if (dragMoved || activeHotspotRef.current) return;

            // Raycast click-to-walk on floor
            const rect = renderer.domElement.getBoundingClientRect();
            pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);

            const floorObj = scene.getObjectByName('walkable_floor');
            if (floorObj) {
                const hits = raycaster.intersectObject(floorObj, false);
                if (hits.length > 0) {
                    const pt = hits[0].point;
                    const clampedX = Math.max(zone.bounds.minX, Math.min(zone.bounds.maxX, pt.x));
                    const clampedZ = Math.max(zone.bounds.minZ, Math.min(zone.bounds.maxZ, pt.z));
                    walkTargetRef.current = { x: clampedX, z: clampedZ, pendingHotspot: null };
                }
            }
        };

        const domEl = renderer.domElement;
        domEl.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);

        const onKeyDown = (e) => {
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            keysRef.current[e.code] = true;
            if (e.code === 'KeyE' && !activeHotspotRef.current) {
                const px = playerRig.group.position.x;
                const pz = playerRig.group.position.z;
                const closest = zone.hotspots.find((h) => {
                    const [hx, , hz] = h.standPos || h.pos;
                    return Math.hypot(px - hx, pz - hz) < 2.1;
                });
                if (closest && onReachHotspotRef.current) {
                    onReachHotspotRef.current(closest);
                }
            }
        };
        const onKeyUp = (e) => {
            keysRef.current[e.code] = false;
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        const onResize = () => {
            if (!container) return;
            const w = container.clientWidth || 800;
            const h = container.clientHeight || 520;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        };
        window.addEventListener('resize', onResize);

        // Smooth camera vectors
        const desiredCamPos = new THREE.Vector3(spawnX, 2.5, spawnZ + 4.2);
        const currentLookAt = new THREE.Vector3(spawnX, 1.35, spawnZ - 1);
        const desiredLookAt = new THREE.Vector3();
        camera.position.copy(desiredCamPos);

        const clock = new THREE.Clock();
        let rafId = 0;
        let lastUiSync = 0;

        const animate = () => {
            rafId = requestAnimationFrame(animate);
            const dt = Math.min(0.05, clock.getDelta());
            const elapsed = clock.elapsedTime;

            // Animate scene props (trains, lanterns...)
            animatables.forEach((fn) => fn(elapsed, dt));

            // Animate hotspot beacons
            beaconEntries.forEach(({ hs, beacon }, i) => {
                const baseY = Math.max(1.25, (hs.pos[1] || 0) + 0.85);
                beacon.sprite.position.y = baseY + Math.sin(elapsed * 3.2 + i) * 0.08;
                beacon.sprite.rotation.y += dt * 2.2;
                const s = 1 + Math.sin(elapsed * 3.5 + i) * 0.1;
                beacon.ring.scale.set(s, s, 1);
            });

            // Player movement (paused during dialogue overlay)
            let speed = 0;
            if (!activeHotspotRef.current) {
                const k = keysRef.current;
                let inputX = padVecRef.current.x;
                let inputZ = padVecRef.current.z;
                if (k.KeyW || k.ArrowUp) inputZ -= 1;
                if (k.KeyS || k.ArrowDown) inputZ += 1;
                if (k.KeyA || k.ArrowLeft) inputX -= 1;
                if (k.KeyD || k.ArrowRight) inputX += 1;

                const moveSpeed = 3.8;
                if (Math.hypot(inputX, inputZ) > 0.05) {
                    walkTargetRef.current = null; // manual input overrides click-to-walk
                    const len = Math.hypot(inputX, inputZ);
                    const nx = inputX / len;
                    const nz = inputZ / len;
                    // Rotate movement vector by camYaw
                    const cos = Math.cos(camYaw);
                    const sin = Math.sin(camYaw);
                    const worldDx = nx * cos + nz * sin;
                    const worldDz = -nx * sin + nz * cos;

                    playerRig.group.position.x = Math.max(
                        zone.bounds.minX,
                        Math.min(zone.bounds.maxX, playerRig.group.position.x + worldDx * moveSpeed * dt)
                    );
                    playerRig.group.position.z = Math.max(
                        zone.bounds.minZ,
                        Math.min(zone.bounds.maxZ, playerRig.group.position.z + worldDz * moveSpeed * dt)
                    );

                    const targetYaw = Math.atan2(worldDx, worldDz);
                    let diff = targetYaw - playerRig.group.rotation.y;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    playerRig.group.rotation.y += diff * Math.min(1, dt * 12);
                    speed = moveSpeed;
                } else if (walkTargetRef.current) {
                    const wt = walkTargetRef.current;
                    const dx = wt.x - playerRig.group.position.x;
                    const dz = wt.z - playerRig.group.position.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist < 0.22) {
                        playerRig.group.position.x = wt.x;
                        playerRig.group.position.z = wt.z;
                        const hs = wt.pendingHotspot;
                        walkTargetRef.current = null;
                        if (hs) {
                            const lx = hs.lookAt[0] - playerRig.group.position.x;
                            const lz = hs.lookAt[2] - playerRig.group.position.z;
                            playerRig.group.rotation.y = Math.atan2(lx, lz);
                            if (onReachHotspotRef.current) onReachHotspotRef.current(hs);
                        }
                    } else {
                        const step = Math.min(dist, moveSpeed * dt);
                        playerRig.group.position.x += (dx / dist) * step;
                        playerRig.group.position.z += (dz / dist) * step;
                        const targetYaw = Math.atan2(dx, dz);
                        let diff = targetYaw - playerRig.group.rotation.y;
                        while (diff > Math.PI) diff -= Math.PI * 2;
                        while (diff < -Math.PI) diff += Math.PI * 2;
                        playerRig.group.rotation.y += diff * Math.min(1, dt * 12);
                        speed = moveSpeed;
                    }
                }
            }

            // Update floor walk target ring
            if (walkTargetRef.current) {
                walkRing.visible = true;
                walkRing.position.set(walkTargetRef.current.x, 0.03, walkTargetRef.current.z);
                const pulse = 1 + Math.sin(elapsed * 8) * 0.14;
                walkRing.scale.set(pulse, pulse, 1);
            } else {
                walkRing.visible = false;
            }

            animateHumanoidWalk(playerRig, elapsed, speed);
            if (speed > 0.2 && soundEnabledRef.current) {
                playFootstepSfx(zone.id);
            }

            // Camera Positioning: Cinematic Dialogue Cam vs Third-Person vs First-Person
            const hsActive = activeHotspotRef.current;
            if (hsActive && hsActive.camPos && hsActive.lookAt) {
                playerRig.group.visible = true;
                desiredCamPos.set(hsActive.camPos[0], hsActive.camPos[1], hsActive.camPos[2]);
                desiredLookAt.set(hsActive.lookAt[0], hsActive.lookAt[1], hsActive.lookAt[2]);
            } else if (cameraModeRef.current === 'first') {
                playerRig.group.visible = false;
                const px = playerRig.group.position.x;
                const pz = playerRig.group.position.z;
                desiredCamPos.set(px, 1.58, pz);
                desiredLookAt.set(
                    px - Math.sin(camYaw) * 4,
                    1.58 - Math.sin(camPitch - 0.25) * 2.5,
                    pz - Math.cos(camYaw) * 4
                );
            } else {
                playerRig.group.visible = true;
                const dist = 4.1;
                const px = playerRig.group.position.x;
                const pz = playerRig.group.position.z;
                desiredCamPos.set(
                    px + Math.sin(camYaw) * Math.cos(camPitch) * dist,
                    1.45 + Math.sin(camPitch) * dist,
                    pz + Math.cos(camYaw) * Math.cos(camPitch) * dist
                );
                desiredLookAt.set(px, 1.32, pz);
            }

            const lerpAlpha = Math.min(1, dt * 6.5);
            camera.position.lerp(desiredCamPos, lerpAlpha);
            currentLookAt.lerp(desiredLookAt, lerpAlpha);
            camera.lookAt(currentLookAt);

            renderer.render(scene, camera);

            // Project 3D Hotspot Positions to 2D Screen Coordinates (throttled ~18fps for ultra-light React UI)
            if (elapsed - lastUiSync > 0.055) {
                lastUiSync = elapsed;
                const w = container.clientWidth || 800;
                const h = container.clientHeight || 520;
                const px = playerRig.group.position.x;
                const pz = playerRig.group.position.z;
                let near = null;

                const nextProjected = zone.hotspots.map((hs) => {
                    const worldPt = new THREE.Vector3(
                        hs.pos[0],
                        Math.max(1.85, (hs.pos[1] || 0) + 1.45),
                        hs.pos[2]
                    );
                    worldPt.project(camera);
                    const visible = worldPt.z < 1 && worldPt.x >= -0.96 && worldPt.x <= 0.96 && worldPt.y >= -0.92 && worldPt.y <= 0.92;
                    const sx = (worldPt.x * 0.5 + 0.5) * w;
                    const sy = (-worldPt.y * 0.5 + 0.5) * h;

                    const [tx, , tz] = hs.standPos || hs.pos;
                    const d = Math.hypot(px - tx, pz - tz);
                    if (d < 2.1 && !near) near = hs;

                    return { id: hs.id, hs, x: sx, y: sy, visible };
                });

                setProjectedHotspots(nextProjected);
                setNearbyHotspot(near);
            }
        };

        animate();

        return () => {
            cancelAnimationFrame(rafId);
            domEl.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('resize', onResize);
            disposeThreeHierarchy(scene);
            renderer.dispose();
        };
    }, [zone, character]);

    // Mobile virtual D-pad helper
    const setPad = (x, z) => {
        padVecRef.current = { x, z };
    };

    return (
        <div className="relative w-full h-full overflow-hidden select-none touch-none">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Clean Circular Minimalist 3D Hotspot Markers (Zero Clutter / Zero Overlap!) */}
            {!activeHotspot && projectedHotspots.map(({ id, hs, x, y, visible }) => {
                if (!visible) return null;
                const isDone = Boolean(completedHotspots?.[id]);
                const circleStyle = hs.type === 'srs'
                    ? 'bg-sky-500 hover:bg-sky-400 border-white text-white shadow-sky-500/40'
                    : hs.type === 'travel'
                        ? 'bg-orange-500 hover:bg-orange-400 border-white text-white shadow-orange-500/40'
                        : isDone
                            ? 'bg-emerald-600/90 hover:bg-emerald-500 border-white/90 text-white'
                            : 'bg-emerald-500 hover:bg-emerald-400 border-white text-white shadow-emerald-500/40';

                return (
                    <button
                        key={id}
                        type="button"
                        onClick={() => triggerHotspotWalk(hs)}
                        style={{ left: `${x}px`, top: `${y}px` }}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center cursor-pointer transition-transform hover:scale-110 active:scale-95"
                        title={hs.title}
                    >
                        <span className={`w-9 h-9 rounded-full border-3 shadow-lg flex items-center justify-center text-sm font-black ${circleStyle}`}>
                            {hs.type === 'srs' ? '⚡' : hs.type === 'travel' ? '→' : isDone ? '✓' : '!'}
                        </span>
                        <span className="mt-1 px-2 py-0.5 rounded-lg bg-slate-950/80 text-white text-[10px] font-black whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                            {hs.title}
                        </span>
                    </button>
                );
            })}

            {/* Nearby Quick Interact Prompt */}
            {!activeHotspot && nearbyHotspot && (
                <div className="absolute bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 animate-fade-in">
                    <button
                        type="button"
                        onClick={() => onReachHotspot && onReachHotspot(nearbyHotspot)}
                        className="px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-b-4 border-emerald-700 text-white text-xs sm:text-sm font-black shadow-xl cursor-pointer active:translate-y-0.5 flex items-center gap-2"
                    >
                        <span className="px-1.5 py-0.5 rounded bg-white/25 font-mono text-[11px]">E</span>
                        <span>Tương tác: {nearbyHotspot.title}</span>
                    </button>
                </div>
            )}

            {/* Compact Tactile Virtual D-Pad (Bottom-Left — great on mobile & mouse!) */}
            {!activeHotspot && (
                <div className="absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1 opacity-90">
                    <button
                        type="button"
                        onPointerDown={() => setPad(0, -1)}
                        onPointerUp={() => setPad(0, 0)}
                        onPointerLeave={() => setPad(0, 0)}
                        className="w-9 h-9 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/20 text-white text-xs font-black flex items-center justify-center backdrop-blur-xs cursor-pointer active:bg-emerald-500"
                        title="Đi tới (W)"
                    >
                        ▲
                    </button>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onPointerDown={() => setPad(-1, 0)}
                            onPointerUp={() => setPad(0, 0)}
                            onPointerLeave={() => setPad(0, 0)}
                            className="w-9 h-9 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/20 text-white text-xs font-black flex items-center justify-center backdrop-blur-xs cursor-pointer active:bg-emerald-500"
                            title="Sang trái (A)"
                        >
                            ◀
                        </button>
                        <button
                            type="button"
                            onPointerDown={() => setPad(0, 1)}
                            onPointerUp={() => setPad(0, 0)}
                            onPointerLeave={() => setPad(0, 0)}
                            className="w-9 h-9 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/20 text-white text-xs font-black flex items-center justify-center backdrop-blur-xs cursor-pointer active:bg-emerald-500"
                            title="Đi lùi (S)"
                        >
                            ▼
                        </button>
                        <button
                            type="button"
                            onPointerDown={() => setPad(1, 0)}
                            onPointerUp={() => setPad(0, 0)}
                            onPointerLeave={() => setPad(0, 0)}
                            className="w-9 h-9 rounded-xl bg-slate-900/75 hover:bg-slate-800 border border-white/20 text-white text-xs font-black flex items-center justify-center backdrop-blur-xs cursor-pointer active:bg-emerald-500"
                            title="Sang phải (D)"
                        >
                            ▶
                        </button>
                    </div>
                </div>
            )}

            {/* Subtle Desktop Control Hint */}
            {!activeHotspot && (
                <div className="hidden sm:flex absolute bottom-3 left-36 z-10 px-3 py-1.5 rounded-xl bg-slate-950/65 text-slate-200 text-[11px] font-bold backdrop-blur-xs border border-white/10 pointer-events-none">
                    WASD / Chạm sàn để đi • Kéo xoay góc nhìn • Bấm nút xanh để tương tác
                </div>
            )}
        </div>
    );
};

export default Japan3DViewport;
