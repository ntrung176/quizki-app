import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
    buildHumanoid3D,
    animateHumanoidWalk,
    buildHotspotBeacon3D,
    resolveCollisionXZ,
    disposeThreeHierarchy,
} from './three/threeHelpers';
import { loadSceneBuilder3D } from './three/sceneLoader3D';
import JapanTouchJoystick from './JapanTouchJoystick';
import { updateNpcHeadLook } from './three/atmosphereFX3D';
import {
    VEHICLE_RADIUS,
    buildDrivableSuperCub3D,
    poseRiderOnSuperCub,
    poseCharacterSeated,
    poseCharacterCarrying,
    buildCarriedNewspaperProp3D,
    resetRiderPosture,
    stepSuperCubPhysics,
    buildRouteCompassArrow3D,
    createNewspaperThrowSystem,
} from './three/asahiVehicle3D';
import { buildSuperCubScooter3D } from './three/asahiStarbucksProps3D';
import {
    playFootstepSfx,
    playScooterDrivePulse,
    playScooterHornSfx,
} from '../../services/japanLifeAudioEngine';
import { getGraphicsPreset } from '../../services/japanLifeGraphicsConfig';

const PLAYER_RADIUS = 0.36;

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
    timeOfDay = 'auto', // 'auto' | 'morning' | 'sunset' | 'night'
    graphicsPresetId = 'medium', // 'low' | 'medium' | 'high'
    showFps = false,
    soundEnabled = true,
    activeHotspot = null,
    completedHotspots = {},
    autoWalkRequest = null, // { hotspotId?, stopId?, seq }
    onReachHotspot,
    // Optional Drivable Asahi Delivery Mode props (active in asahi_route)
    deliveryStops = [],
    deliveredMap = {},
    isRiding = false,
    onToggleRide,
    onToggleJunro,
    onReachDeliveryStop,
    onNearDeliveryStopChange,
    onPlayerTelemetry,
    newspaperThrowEvent = null,
    // Live Online Multiplayer, Weather, Carrying Papers, Room Decor & Chair Sitting Props
    isRainyDay = false,
    carryingPapers = false,
    ownedDecor = [],
    remotePlayers = [],
    localEmote = null, // { text, at }
    onClickRemotePlayer,
    seatedSpot = null, // { x, y, z, yaw, label, standPos }
    onStandUp,
    isMicSpeaking = false,
}) => {
    const mountRef = useRef(null);
    const keysRef = useRef({});
    const padVecRef = useRef({ x: 0, z: 0 });
    const [sceneLoading, setSceneLoading] = useState(false);
    const carryingPapersRef = useRef(carryingPapers);
    const decorKey = (ownedDecor || []).join(',');
    const charKey = JSON.stringify({
        s: character?.skinColor,
        h: character?.hairColor,
        hs: character?.hairStyle,
        o: character?.outfitStyle,
        t: character?.topColor,
        p: character?.pantsColor,
        g: character?.gender,
        gl: character?.glasses,
        bp: character?.withBackpack,
    });
    const cameraModeRef = useRef(cameraMode);
    const showFpsRef = useRef(showFps);
    const soundEnabledRef = useRef(soundEnabled);
    const activeHotspotRef = useRef(activeHotspot);
    const onReachHotspotRef = useRef(onReachHotspot);
    const deliveryStopsRef = useRef(deliveryStops);
    const deliveredMapRef = useRef(deliveredMap);
    const isRidingRef = useRef(isRiding);
    const onToggleRideRef = useRef(onToggleRide);
    const onToggleJunroRef = useRef(onToggleJunro);
    const onReachDeliveryStopRef = useRef(onReachDeliveryStop);
    const onNearDeliveryStopChangeRef = useRef(onNearDeliveryStopChange);
    const onPlayerTelemetryRef = useRef(onPlayerTelemetry);
    const remotePlayersRef = useRef(remotePlayers);
    const localEmoteRef = useRef(localEmote);
    const seatedSpotRef = useRef(seatedSpot);
    const onStandUpRef = useRef(onStandUp);
    const throwSystemRef = useRef(null);
    const activePosRef = useRef([0, 0, 0]);
    const walkTargetRef = useRef(null); // { x, z, pendingHotspot, pendingStop }

    const [projectedHotspots, setProjectedHotspots] = useState([]);
    const [projectedStops, setProjectedStops] = useState([]);
    const [projectedRemotes, setProjectedRemotes] = useState([]);
    const [localBubble, setLocalBubble] = useState(null);
    const [nearbyHotspot, setNearbyHotspot] = useState(null);
    const [liveFps, setLiveFps] = useState(60);

    useEffect(() => { cameraModeRef.current = cameraMode; }, [cameraMode]);
    useEffect(() => { showFpsRef.current = showFps; }, [showFps]);
    useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);
    useEffect(() => { activeHotspotRef.current = activeHotspot; }, [activeHotspot]);
    useEffect(() => { onReachHotspotRef.current = onReachHotspot; }, [onReachHotspot]);
    useEffect(() => { deliveryStopsRef.current = deliveryStops; }, [deliveryStops]);
    useEffect(() => { deliveredMapRef.current = deliveredMap; }, [deliveredMap]);
    useEffect(() => { isRidingRef.current = isRiding; }, [isRiding]);
    useEffect(() => { onToggleRideRef.current = onToggleRide; }, [onToggleRide]);
    useEffect(() => { onToggleJunroRef.current = onToggleJunro; }, [onToggleJunro]);
    useEffect(() => { onReachDeliveryStopRef.current = onReachDeliveryStop; }, [onReachDeliveryStop]);
    useEffect(() => { onNearDeliveryStopChangeRef.current = onNearDeliveryStopChange; }, [onNearDeliveryStopChange]);
    useEffect(() => { onPlayerTelemetryRef.current = onPlayerTelemetry; }, [onPlayerTelemetry]);
    useEffect(() => { remotePlayersRef.current = remotePlayers; }, [remotePlayers]);
    useEffect(() => { localEmoteRef.current = localEmote; }, [localEmote]);
    useEffect(() => { seatedSpotRef.current = seatedSpot; }, [seatedSpot]);
    useEffect(() => { onStandUpRef.current = onStandUp; }, [onStandUp]);
    useEffect(() => { carryingPapersRef.current = Boolean(carryingPapers); }, [carryingPapers]);

    // Trigger 3D flying newspaper insertion VFX whenever a paper is delivered to a mailbox!
    useEffect(() => {
        if (!newspaperThrowEvent?.seq || !throwSystemRef.current) return;
        const fromPos = newspaperThrowEvent.fromPos || activePosRef.current;
        throwSystemRef.current.spawnInsert(fromPos, newspaperThrowEvent.toPos, {
            wrappedRain: newspaperThrowEvent.wrappedRain,
            withFlyers: newspaperThrowEvent.withFlyers,
            count: newspaperThrowEvent.count || 1,
        });
    }, [newspaperThrowEvent]);

    // Handle external "🚶 Đi" / "🧭 Hộ kế tiếp" auto-walk or auto-drive requests
    useEffect(() => {
        if (!autoWalkRequest || !zone) return;
        if (autoWalkRequest.stopId) {
            const targetStop = (deliveryStopsRef.current || []).find((s) => s.id === autoWalkRequest.stopId);
            if (!targetStop) return;
            const [sx, , sz] = targetStop.approachPos || targetStop.mailboxPos;
            walkTargetRef.current = { x: sx, z: sz, pendingHotspot: null, pendingStop: targetStop, stuckTime: 0, steerSign: 1 };
            return;
        }
        if (autoWalkRequest.hotspotId) {
            const targetHs = zone.hotspots.find((h) => h.id === autoWalkRequest.hotspotId);
            if (!targetHs) return;
            const [sx, , sz] = targetHs.standPos || targetHs.pos;
            walkTargetRef.current = { x: sx, z: sz, pendingHotspot: targetHs, pendingStop: null, stuckTime: 0, steerSign: 1 };
        }
    }, [autoWalkRequest, zone]);

    const triggerHotspotWalk = useCallback((hs) => {
        if (!hs) return;
        const [sx, , sz] = hs.standPos || hs.pos;
        walkTargetRef.current = { x: sx, z: sz, pendingHotspot: hs, pendingStop: null, stuckTime: 0, steerSign: 1 };
    }, []);

    const triggerStopWalk = useCallback((st) => {
        if (!st) return;
        const [sx, , sz] = st.approachPos || st.mailboxPos;
        walkTargetRef.current = { x: sx, z: sz, pendingHotspot: null, pendingStop: st, stuckTime: 0, steerSign: 1 };
    }, []);

    useEffect(() => {
        const container = mountRef.current;
        if (!container || !zone) return undefined;

        let cancelled = false;
        let teardownScene = null;
        setSceneLoading(true);

        loadSceneBuilder3D(zone.id).then((builder) => {
            if (cancelled || !mountRef.current) return;
            setSceneLoading(false);

            const width = container.clientWidth || 800;
            const height = container.clientHeight || 520;
            const gfx = getGraphicsPreset(graphicsPresetId);

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, gfx.farClip || 80);

            const renderer = new THREE.WebGLRenderer({
                antialias: gfx.antialias,
                powerPreference: gfx.id === 'low' ? 'low-power' : 'high-performance',
            });
            renderer.setSize(width, height);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, gfx.pixelRatioMax));
            renderer.shadowMap.enabled = gfx.shadows;
            renderer.shadowMap.type = gfx.shadowType === 'pcfsoft' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.06;
            container.innerHTML = '';
            container.appendChild(renderer.domElement);

            // Optional studio ambient PBR reflections (skipped on 'low' preset for massive GPU FPS boost!)
            let pmrem = null;
            let envTex = null;
            if (gfx.envReflections) {
                pmrem = new THREE.PMREMGenerator(renderer);
                envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
                scene.environment = envTex;
                scene.environmentIntensity = gfx.envIntensity;
            }

            // Build current 3D Zone Environment dynamically on-demand
            const {
                animatables = [],
                colliders = [],
                npcs = [],
                camBounds = null,
                hasDrivableVehicle = false,
                vehicleSpawn = null,
            } = builder(scene, gfx, { isRainy: Boolean(isRainyDay), ownedDecor });

        // Optional Dynamic Time-of-Day Lighting Tint (Golden Ghibli Sunset / Cozy Night)
        if (timeOfDay === 'sunset' && zone.id !== 'street' && zone.id !== 'matsuri' && zone.id !== 'asahi_route') {
            const sunsetTint = new THREE.DirectionalLight('#fb923c', 0.85);
            sunsetTint.position.set(-8, 6, 4);
            scene.add(sunsetTint);
            if (scene.fog) scene.fog.color.set('#fed7aa');
            if (scene.background) scene.background.set('#fed7aa');
            renderer.toneMappingExposure = 1.0;
        } else if (timeOfDay === 'night' && zone.id !== 'street' && zone.id !== 'matsuri' && zone.id !== 'asahi_route') {
            const nightLamp = new THREE.PointLight('#fde68a', 1.4, 22);
            nightLamp.position.set(0, 3.6, 0);
            scene.add(nightLamp);
            if (scene.fog) scene.fog.color.set('#0f172a');
            if (scene.background) scene.background.set('#0f172a');
            renderer.toneMappingExposure = 0.78;
        }

        // Build Soft Seamless 3D Player Character with Hikari Academy Polo / Jacket uniform
        const playerRig = buildHumanoid3D({
            skinColor: character?.skinColor || '#f5cba7',
            hairColor: character?.hairColor || '#1e1b18',
            hairStyle: character?.hairStyle || (character?.gender === 'female' ? 'bob' : 'short'),
            outfitStyle: character?.outfitStyle || 'hikari_polo',
            topColor: character?.topColor || '#33b5f5',
            pantsColor: character?.pantsColor || '#1e293b',
            gender: character?.gender || 'male',
            glasses: Boolean(character?.glasses),
            withBackpack: Boolean(character?.withBackpack),
        });
        const [rawSpawnX, spawnY, rawSpawnZ] = zone.spawn || [0, 0, 4];
        const safeSpawn = resolveCollisionXZ(rawSpawnX, rawSpawnZ, PLAYER_RADIUS, zone.bounds, colliders);
        const spawnX = safeSpawn.x;
        const spawnZ = safeSpawn.z;
        playerRig.group.position.set(spawnX, spawnY, spawnZ);
        playerRig.group.rotation.y = Math.PI; // face forward (-Z)
        // Attach 3D newspaper bundle to character hands (visible when physically carrying papers between stations!)
        const carriedStackProp = buildCarriedNewspaperProp3D();
        playerRig.group.add(carriedStackProp);
        scene.add(playerRig.group);

        // Optional Drivable Honda Super Cub Scooter, Next-Mailbox Compass Arrow & 3D Throw FX
        let vehicleRig = null;
        let compassArrow = null;
        let currentlyMounted = false;
        let mountAnim = null; // { mode: 'mount' | 'dismount', elapsed, duration, startLocal: Vector3, startYaw }
        const throwSystem = createNewspaperThrowSystem(scene);
        throwSystemRef.current = throwSystem;

        if (hasDrivableVehicle) {
            vehicleRig = buildDrivableSuperCub3D();
            if (gfx.id === 'low' && vehicleRig.headLight) {
                vehicleRig.headLight.visible = false;
            }
            const [vx, vy, vz] = vehicleSpawn || [spawnX + 1.3, 0, spawnZ];
            const safeV = resolveCollisionXZ(vx, vz, VEHICLE_RADIUS, zone.bounds, colliders);
            vehicleRig.root.position.set(safeV.x, vy, safeV.z);
            vehicleRig.root.rotation.y = Math.PI; // facing North up the central avenue
            scene.add(vehicleRig.root);
            if (playerRig.head) {
                playerRig.head.add(vehicleRig.helmet);
            }
            compassArrow = buildRouteCompassArrow3D();
            scene.add(compassArrow);

            // If entering zone already in riding mode, immediately seat player cleanly on the Super Cub!
            if (isRidingRef.current) {
                currentlyMounted = true;
                vehicleRig.riderMount.add(playerRig.group);
                playerRig.group.position.set(0, 0, 0);
                playerRig.group.rotation.set(0, 0, 0);
                vehicleRig.helmet.visible = true;
                vehicleRig.parkRing.visible = false;
                poseRiderOnSuperCub(playerRig, 0, 0, 0, 1);
            }
        }

        // Floor click-to-walk indicator ring
        const walkRing = new THREE.Mesh(
            new THREE.RingGeometry(0.22, 0.34, 24),
            new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        walkRing.rotation.x = -Math.PI / 2;
        walkRing.position.y = 0.025;
        walkRing.visible = false;
        scene.add(walkRing);

        // Build lightweight flat floor rings for each Hotspot (no laggy floating spheres!)
        const beaconEntries = zone.hotspots.map((hs) => {
            const beacon = buildHotspotBeacon3D(hs.type);
            beacon.group.position.set(hs.pos[0], 0, hs.pos[2]);
            beacon.group.userData = { hotspotId: hs.id };
            scene.add(beacon.group);
            return { hs, beacon };
        });

        // Orbit state (tracks active pointerId so multi-touch Joystick + Camera Orbit NEVER conflict!)
        let camYaw = 0; // behind player looking toward -Z
        let camPitch = 0.34;
        let isDragging = false;
        let dragPointerId = null;
        let dragMoved = false;
        let lastPointerX = 0;
        let lastPointerY = 0;

        const raycaster = new THREE.Raycaster();
        const pointerNdc = new THREE.Vector2();

        const onPointerDown = (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            if (dragPointerId !== null) return;
            isDragging = true;
            dragPointerId = e.pointerId;
            dragMoved = false;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
        };

        const onPointerMove = (e) => {
            if (!isDragging || e.pointerId !== dragPointerId) return;
            const dx = e.clientX - lastPointerX;
            const dy = e.clientY - lastPointerY;
            if (Math.hypot(dx, dy) > 4) dragMoved = true;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            camYaw -= dx * 0.0065;
            camPitch = Math.max(0.12, Math.min(0.85, camPitch + dy * 0.0045));
        };

        const onPointerUp = (e) => {
            if (!isDragging || e.pointerId !== dragPointerId) return;
            isDragging = false;
            dragPointerId = null;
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
                    const safePt = resolveCollisionXZ(pt.x, pt.z, PLAYER_RADIUS, zone.bounds, colliders);
                    walkTargetRef.current = { x: safePt.x, z: safePt.z, pendingHotspot: null, stuckTime: 0, steerSign: 1 };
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
            if (e.repeat) return;
            if (e.code === 'KeyF' && hasDrivableVehicle && !activeHotspotRef.current) {
                onToggleRideRef.current?.();
                return;
            }
            if (e.code === 'KeyJ' && hasDrivableVehicle && !activeHotspotRef.current) {
                onToggleJunroRef.current?.();
                return;
            }
            if (e.code === 'KeyH' && hasDrivableVehicle && isRidingRef.current && soundEnabledRef.current) {
                playScooterHornSfx();
                return;
            }
            if (e.code === 'KeyE' && !activeHotspotRef.current) {
                const [px, , pz] = activePosRef.current;
                const dStops = deliveryStopsRef.current || [];
                const dMap = deliveredMapRef.current || {};
                const activeJunroStop = dStops.find((s) => !dMap[s.id]) || null;
                if (activeJunroStop && onReachDeliveryStopRef.current) {
                    const [mx, , mz] = activeJunroStop.approachPos || activeJunroStop.mailboxPos;
                    const reachR = activeJunroStop.stopKind === 'house' ? 3.6 : 4.5;
                    if (Math.hypot(px - mx, pz - mz) < reachR) {
                        onReachDeliveryStopRef.current(activeJunroStop);
                        return;
                    }
                }
                const closest = zone.hotspots.find((h) => {
                    const [hx, , hz] = h.standPos || h.pos;
                    return Math.hypot(px - hx, pz - hz) < 2.5;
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

        // Smooth camera vectors (clamped inside room bounds from very first frame)
        const initCamX = camBounds ? Math.max(camBounds.minX, Math.min(camBounds.maxX, spawnX)) : spawnX;
        const initCamZ = camBounds ? Math.max(camBounds.minZ, Math.min(camBounds.maxZ, spawnZ + 3.6)) : spawnZ + 3.6;
        const initCamY = camBounds ? Math.min(camBounds.maxY || 4.5, 2.35) : 2.35;
        const desiredCamPos = new THREE.Vector3(initCamX, initCamY, initCamZ);
        const currentLookAt = new THREE.Vector3(spawnX, 1.3, spawnZ - 1);
        const desiredLookAt = new THREE.Vector3();
        camera.position.copy(desiredCamPos);

        const clock = new THREE.Clock();
        let rafId = 0;
        let lastUiSync = 0;
        let fpsFrames = 0;
        let fpsLastStamp = performance.now();
        let lastReportedNearStopId = null;
        // Live Online Remote Player 3D Avatar Pool (uid -> { wrapper, rig, scooter })
        const remoteAvatarMap = new Map();

        const animate = () => {
            rafId = requestAnimationFrame(animate);
            const dt = Math.min(0.05, clock.getDelta());
            const elapsed = clock.elapsedTime;

            // Live FPS counter sampling ONLY when user enables FPS overlay (zero extra renders otherwise!)
            if (showFpsRef.current) {
                fpsFrames++;
                const nowPerf = performance.now();
                if (nowPerf - fpsLastStamp >= 550) {
                    setLiveFps(Math.round((fpsFrames * 1000) / (nowPerf - fpsLastStamp)));
                    fpsFrames = 0;
                    fpsLastStamp = nowPerf;
                }
            }

            // Animate scene props (trains, lanterns, rain, steam, fireworks, breathing NPCs...)
            animatables.forEach((fn) => fn(elapsed, dt));
            throwSystem.update(dt);

            // Reconcile & Smoothly Interpolate Live Online Remote Players in this 3D Zone!
            const activeRemoteList = remotePlayersRef.current || [];
            const activeRemoteIds = new Set();
            for (const rp of activeRemoteList) {
                if (!rp?.uid) continue;
                activeRemoteIds.add(rp.uid);
                let entry = remoteAvatarMap.get(rp.uid);
                if (!entry) {
                    const wrapper = new THREE.Group();
                    const rig = buildHumanoid3D({
                        skinColor: rp.character?.skinColor || '#f5cba7',
                        hairColor: rp.character?.hairColor || '#1e1b18',
                        hairStyle: rp.character?.hairStyle || 'short',
                        outfitStyle: rp.character?.outfitStyle || 'hikari_polo',
                        topColor: rp.character?.topColor || '#33b5f5',
                        pantsColor: rp.character?.pantsColor || '#1e293b',
                        gender: rp.character?.gender || 'male',
                        glasses: Boolean(rp.character?.glasses),
                    });
                    wrapper.add(rig.group);
                    let scooter = null;
                    if (hasDrivableVehicle) {
                        scooter = buildSuperCubScooter3D();
                        scooter.visible = Boolean(rp.isRiding);
                        wrapper.add(scooter);
                    }
                    wrapper.position.set(rp.x || 0, 0, rp.z || 2);
                    wrapper.rotation.y = rp.yaw ?? Math.PI;
                    scene.add(wrapper);
                    entry = { wrapper, rig, scooter };
                    remoteAvatarMap.set(rp.uid, entry);
                }
                const tx = Number(rp.x) || 0;
                const tz = Number(rp.z) || 0;
                const moveDist = Math.hypot(tx - entry.wrapper.position.x, tz - entry.wrapper.position.z);
                const alpha = Math.min(1, dt * 8.5);
                entry.wrapper.position.x += (tx - entry.wrapper.position.x) * alpha;
                entry.wrapper.position.z += (tz - entry.wrapper.position.z) * alpha;
                let yawDiff = (rp.yaw ?? Math.PI) - entry.wrapper.rotation.y;
                while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
                while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
                entry.wrapper.rotation.y += yawDiff * alpha;
                if (entry.scooter) {
                    entry.scooter.visible = Boolean(rp.isRiding);
                    entry.rig.group.position.y = rp.isRiding ? 0.24 : 0;
                }
                if (rp.isSeated && !rp.isRiding) {
                    poseCharacterSeated(entry.rig, elapsed);
                } else {
                    animateHumanoidWalk(entry.rig, elapsed, rp.isRiding ? 0 : Math.min(4, moveDist * 5 + (rp.speed || 0) * 0.4));
                }
            }
            remoteAvatarMap.forEach((entry, uid) => {
                if (!activeRemoteIds.has(uid)) {
                    scene.remove(entry.wrapper);
                    disposeThreeHierarchy(entry.wrapper);
                    remoteAvatarMap.delete(uid);
                }
            });

            // Sync Mounting / Dismounting Honda Super Cub with Visible Smooth Hop-On / Step-Off Animation!
            if (vehicleRig) {
                const wantRide = Boolean(isRidingRef.current);
                if (wantRide && !currentlyMounted) {
                    currentlyMounted = true;
                    // Convert player's standing world pos into riderMount local coordinates for smooth hop arc!
                    vehicleRig.root.updateMatrixWorld(true);
                    const startWorld = playerRig.group.position.clone();
                    const distToBike = Math.hypot(
                        startWorld.x - vehicleRig.root.position.x,
                        startWorld.z - vehicleRig.root.position.z
                    );
                    const startLocal = distToBike < 3.6
                        ? vehicleRig.riderMount.worldToLocal(startWorld.clone())
                        : new THREE.Vector3(-0.9, 0, 0);
                    vehicleRig.riderMount.add(playerRig.group);
                    playerRig.group.position.copy(startLocal);
                    playerRig.group.rotation.set(0, 0, 0);
                    vehicleRig.parkRing.visible = false;
                    mountAnim = { mode: 'mount', elapsed: 0, duration: 0.34, startLocal };
                } else if (!wantRide && currentlyMounted) {
                    currentlyMounted = false;
                    const vy = vehicleRig.root.rotation.y;
                    const dismount = resolveCollisionXZ(
                        vehicleRig.root.position.x - Math.cos(vy) * 0.92,
                        vehicleRig.root.position.z + Math.sin(vy) * 0.92,
                        PLAYER_RADIUS,
                        zone.bounds,
                        colliders
                    );
                    const seatWorld = new THREE.Vector3();
                    vehicleRig.riderMount.getWorldPosition(seatWorld);
                    scene.add(playerRig.group);
                    playerRig.group.position.copy(seatWorld);
                    playerRig.group.rotation.set(0, vy, 0);
                    vehicleRig.helmet.visible = false;
                    vehicleRig.parkRing.visible = true;
                    vehicleRig.speed = 0;
                    vehicleRig.tiltPivot.rotation.z = 0;
                    mountAnim = {
                        mode: 'dismount',
                        elapsed: 0,
                        duration: 0.28,
                        fromWorld: seatWorld,
                        toWorld: new THREE.Vector3(dismount.x, 0, dismount.z),
                    };
                }
            }

            // Advance active Hop-On / Step-Off Animation cleanly
            let isAnimatingMount = false;
            if (mountAnim && vehicleRig) {
                isAnimatingMount = true;
                mountAnim.elapsed += dt;
                const rawT = Math.min(1, mountAnim.elapsed / mountAnim.duration);
                const ease = 1 - Math.pow(1 - rawT, 3);
                if (mountAnim.mode === 'mount') {
                    playerRig.group.position.lerpVectors(mountAnim.startLocal, new THREE.Vector3(0, 0, 0), ease);
                    playerRig.group.position.y += Math.sin(rawT * Math.PI) * 0.36;
                    poseRiderOnSuperCub(playerRig, 0, 0, elapsed, ease);
                    vehicleRig.helmet.visible = rawT >= 0.42;
                } else {
                    playerRig.group.position.lerpVectors(mountAnim.fromWorld, mountAnim.toWorld, ease);
                    playerRig.group.position.y += Math.sin(rawT * Math.PI) * 0.28;
                    poseRiderOnSuperCub(playerRig, 0, 0, elapsed, 1 - ease);
                }
                if (rawT >= 1) {
                    if (mountAnim.mode === 'mount') {
                        playerRig.group.position.set(0, 0, 0);
                        vehicleRig.helmet.visible = true;
                    } else {
                        playerRig.group.position.copy(mountAnim.toWorld);
                        resetRiderPosture(playerRig);
                    }
                    mountAnim = null;
                    isAnimatingMount = false;
                }
            }

            const activeEntity = currentlyMounted && vehicleRig ? vehicleRig.root : playerRig.group;
            activePosRef.current = [activeEntity.position.x, activeEntity.position.y, activeEntity.position.z];

            // Natural NPC head-tracking toward player/rider when approaching
            npcs.forEach((npcRig) => updateNpcHeadLook(npcRig, activeEntity.position));

            // Subtle flat floor ring pulse (zero 3D floating orb draw overhead!)
            beaconEntries.forEach(({ beacon }, i) => {
                const s = 1 + Math.sin(elapsed * 2.6 + i) * 0.07;
                beacon.ring.scale.set(s, s, 1);
            });

            // Player OR Super Cub Movement (paused during dialogue/mailbox overlay or hop transition)
            let speed = 0;
            if (!activeHotspotRef.current && !isAnimatingMount) {
                const k = keysRef.current;
                let inputX = padVecRef.current.x;
                let inputZ = padVecRef.current.z;
                if (k.KeyW || k.ArrowUp) inputZ -= 1;
                if (k.KeyS || k.ArrowDown) inputZ += 1;
                if (k.KeyA || k.ArrowLeft) inputX -= 1;
                if (k.KeyD || k.ArrowRight) inputX += 1;

                if (currentlyMounted && vehicleRig) {
                    // === DRIVING HONDA SUPER CUB MODE ===
                    if (Math.hypot(inputX, inputZ) > 0.05) {
                        walkTargetRef.current = null;
                        const phys = stepSuperCubPhysics({
                            vehicle: vehicleRig,
                            throttle: -inputZ,
                            steer: inputX,
                            dt,
                            bounds: zone.bounds,
                            colliders,
                        });
                        speed = phys.speed;
                    } else if (walkTargetRef.current) {
                        // Smooth Auto-Drive along neighborhood roads to target mailbox/hotspot!
                        const wt = walkTargetRef.current;
                        const dx = wt.x - vehicleRig.root.position.x;
                        const dz = wt.z - vehicleRig.root.position.z;
                        const dist = Math.hypot(dx, dz);
                        const arriveDist = (wt.pendingStop || wt.pendingHotspot) ? 1.35 : 0.6;
                        if (dist < arriveDist) {
                            vehicleRig.speed = 0;
                            vehicleRig.tiltPivot.rotation.z *= 0.5;
                            const hs = wt.pendingHotspot;
                            const st = wt.pendingStop;
                            walkTargetRef.current = null;
                            if (st && onReachDeliveryStopRef.current) onReachDeliveryStopRef.current(st);
                            else if (hs && onReachHotspotRef.current) onReachHotspotRef.current(hs);
                        } else {
                            const driveSpeed = Math.min(7.4, Math.max(3.6, dist * 1.4));
                            const step = Math.min(dist, driveSpeed * dt);
                            const dirX = dx / dist;
                            const dirZ = dz / dist;
                            const prevX = vehicleRig.root.position.x;
                            const prevZ = vehicleRig.root.position.z;

                            let resolved = resolveCollisionXZ(prevX + dirX * step, prevZ + dirZ * step, VEHICLE_RADIUS, zone.bounds, colliders);
                            let moved = Math.hypot(resolved.x - prevX, resolved.z - prevZ);
                            if (moved < step * 0.45) {
                                const sign = wt.steerSign || (prevX >= 0 ? -1 : 1);
                                const perpX = -dirZ * sign;
                                const perpZ = dirX * sign;
                                const detA = resolveCollisionXZ(prevX + (dirX * 0.25 + perpX * 0.96) * step, prevZ + (dirZ * 0.25 + perpZ * 0.96) * step, VEHICLE_RADIUS, zone.bounds, colliders);
                                const mA = Math.hypot(detA.x - prevX, detA.z - prevZ);
                                if (mA > moved + 0.005) {
                                    resolved = detA;
                                    moved = mA;
                                    wt.steerSign = sign;
                                } else {
                                    const detB = resolveCollisionXZ(prevX + (dirX * 0.25 - perpX * 0.96) * step, prevZ + (dirZ * 0.25 - perpZ * 0.96) * step, VEHICLE_RADIUS, zone.bounds, colliders);
                                    resolved = detB;
                                    moved = Math.hypot(detB.x - prevX, detB.z - prevZ);
                                    wt.steerSign = -sign;
                                }
                                wt.stuckTime = (wt.stuckTime || 0) + dt;
                            } else {
                                wt.stuckTime = Math.max(0, (wt.stuckTime || 0) - dt * 0.5);
                            }

                            vehicleRig.root.position.x = resolved.x;
                            vehicleRig.root.position.z = resolved.z;
                            const mDx = resolved.x - prevX;
                            const mDz = resolved.z - prevZ;
                            if (Math.hypot(mDx, mDz) > 0.002) {
                                const targetYaw = Math.atan2(mDx, mDz);
                                let diff = targetYaw - vehicleRig.root.rotation.y;
                                while (diff > Math.PI) diff -= Math.PI * 2;
                                while (diff < -Math.PI) diff += Math.PI * 2;
                                vehicleRig.root.rotation.y += diff * Math.min(1, dt * 8);
                                vehicleRig.tiltPivot.rotation.z += (-Math.max(-0.22, Math.min(0.22, diff * 0.5)) - vehicleRig.tiltPivot.rotation.z) * Math.min(1, dt * 7);
                            }
                            vehicleRig.speed = moved / Math.max(0.001, dt);
                            speed = vehicleRig.speed;
                            if ((wt.stuckTime || 0) > 2.6) {
                                const st = wt.pendingStop;
                                const hs = wt.pendingHotspot;
                                walkTargetRef.current = null;
                                if (st && dist < 3.6 && onReachDeliveryStopRef.current) onReachDeliveryStopRef.current(st);
                                else if (hs && dist < 3.0 && onReachHotspotRef.current) onReachHotspotRef.current(hs);
                            }
                        }
                    } else {
                        // Coast smoothly to halt
                        const phys = stepSuperCubPhysics({ vehicle: vehicleRig, throttle: 0, steer: 0, dt, bounds: zone.bounds, colliders });
                        speed = phys.speed;
                    }

                    poseRiderOnSuperCub(playerRig, speed, vehicleRig.steerAngle, elapsed);
                    if (Math.abs(speed) > 0.45 && soundEnabledRef.current) {
                        playScooterDrivePulse(speed);
                    }
                    // Smooth chase-camera sweep gently behind scooter while driving!
                    if (!isDragging && Math.abs(speed) > 0.35) {
                        const chaseYaw = vehicleRig.root.rotation.y + Math.PI;
                        let cDiff = chaseYaw - camYaw;
                        while (cDiff > Math.PI) cDiff -= Math.PI * 2;
                        while (cDiff < -Math.PI) cDiff += Math.PI * 2;
                        camYaw += cDiff * Math.min(1, dt * 3.8);
                    }
                } else {
                    // === SEATED ON CHAIR MODE OR WALKING ON FOOT MODE ===
                    const seat = seatedSpotRef.current;
                    if (seat) {
                        if (Math.hypot(inputX, inputZ) > 0.15) {
                            // Player pressed WASD -> Stand up cleanly beside the chair!
                            const [sx, , sz] = seat.standPos || [seat.x, 0, seat.z + 0.75];
                            playerRig.group.position.set(sx, 0, sz);
                            resetRiderPosture(playerRig);
                            onStandUpRef.current?.();
                        } else {
                            walkTargetRef.current = null;
                            playerRig.group.position.lerp(new THREE.Vector3(seat.x, seat.y || 0, seat.z), Math.min(1, dt * 10));
                            playerRig.group.rotation.y = seat.yaw ?? Math.PI;
                            poseCharacterSeated(playerRig, elapsed);
                        }
                    } else {
                    const moveSpeed = 3.8;
                    if (Math.hypot(inputX, inputZ) > 0.05) {
                        walkTargetRef.current = null;
                        const len = Math.hypot(inputX, inputZ);
                        const nx = inputX / len;
                        const nz = inputZ / len;
                        const cos = Math.cos(camYaw);
                        const sin = Math.sin(camYaw);
                        const worldDx = nx * cos + nz * sin;
                        const worldDz = -nx * sin + nz * cos;

                        const nextPos = resolveCollisionXZ(
                            playerRig.group.position.x + worldDx * moveSpeed * dt,
                            playerRig.group.position.z + worldDz * moveSpeed * dt,
                            PLAYER_RADIUS,
                            zone.bounds,
                            colliders
                        );
                        const actualMoved = Math.hypot(nextPos.x - playerRig.group.position.x, nextPos.z - playerRig.group.position.z);
                        playerRig.group.position.x = nextPos.x;
                        playerRig.group.position.z = nextPos.z;

                        const targetYaw = Math.atan2(worldDx, worldDz);
                        let diff = targetYaw - playerRig.group.rotation.y;
                        while (diff > Math.PI) diff -= Math.PI * 2;
                        while (diff < -Math.PI) diff += Math.PI * 2;
                        playerRig.group.rotation.y += diff * Math.min(1, dt * 12);
                        speed = actualMoved / Math.max(0.001, dt);
                    } else if (walkTargetRef.current) {
                        const wt = walkTargetRef.current;
                        const dx = wt.x - playerRig.group.position.x;
                        const dz = wt.z - playerRig.group.position.z;
                        const dist = Math.hypot(dx, dz);
                        if (dist < (wt.pendingStop ? 0.9 : 0.28)) {
                            const finalPos = resolveCollisionXZ(wt.x, wt.z, PLAYER_RADIUS, zone.bounds, colliders);
                            playerRig.group.position.x = finalPos.x;
                            playerRig.group.position.z = finalPos.z;
                            const hs = wt.pendingHotspot;
                            const st = wt.pendingStop;
                            walkTargetRef.current = null;
                            if (st) {
                                const lx = st.mailboxPos[0] - playerRig.group.position.x;
                                const lz = st.mailboxPos[2] - playerRig.group.position.z;
                                playerRig.group.rotation.y = Math.atan2(lx, lz);
                                if (onReachDeliveryStopRef.current) onReachDeliveryStopRef.current(st);
                            } else if (hs) {
                                const lx = hs.lookAt[0] - playerRig.group.position.x;
                                const lz = hs.lookAt[2] - playerRig.group.position.z;
                                playerRig.group.rotation.y = Math.atan2(lx, lz);
                                if (onReachHotspotRef.current) onReachHotspotRef.current(hs);
                            }
                        } else {
                            const step = Math.min(dist, moveSpeed * dt);
                            const dirX = dx / dist;
                            const dirZ = dz / dist;
                            const prevX = playerRig.group.position.x;
                            const prevZ = playerRig.group.position.z;

                            let resolved = resolveCollisionXZ(prevX + dirX * step, prevZ + dirZ * step, PLAYER_RADIUS, zone.bounds, colliders);
                            let moved = Math.hypot(resolved.x - prevX, resolved.z - prevZ);

                            if (moved < step * 0.45) {
                                const sign = wt.steerSign || (prevX >= 0 ? -1 : 1);
                                const perpX = -dirZ * sign;
                                const perpZ = dirX * sign;
                                const detourA = resolveCollisionXZ(prevX + (dirX * 0.3 + perpX * 0.95) * step, prevZ + (dirZ * 0.3 + perpZ * 0.95) * step, PLAYER_RADIUS, zone.bounds, colliders);
                                const movedA = Math.hypot(detourA.x - prevX, detourA.z - prevZ);
                                if (movedA > moved + 0.005) {
                                    resolved = detourA;
                                    moved = movedA;
                                    wt.steerSign = sign;
                                } else {
                                    const detourB = resolveCollisionXZ(prevX + (dirX * 0.3 - perpX * 0.95) * step, prevZ + (dirZ * 0.3 - perpZ * 0.95) * step, PLAYER_RADIUS, zone.bounds, colliders);
                                    resolved = detourB;
                                    moved = Math.hypot(detourB.x - prevX, detourB.z - prevZ);
                                    wt.steerSign = -sign;
                                }
                                wt.stuckTime = (wt.stuckTime || 0) + dt;
                            } else {
                                wt.stuckTime = Math.max(0, (wt.stuckTime || 0) - dt * 0.5);
                            }

                            playerRig.group.position.x = resolved.x;
                            playerRig.group.position.z = resolved.z;

                            if ((wt.stuckTime || 0) > 2.2) {
                                const hs = wt.pendingHotspot;
                                const st = wt.pendingStop;
                                walkTargetRef.current = null;
                                if (st && dist < 2.2 && onReachDeliveryStopRef.current) onReachDeliveryStopRef.current(st);
                                else if (hs && dist < 1.8 && onReachHotspotRef.current) onReachHotspotRef.current(hs);
                            }

                            const moveDx = resolved.x - prevX;
                            const moveDz = resolved.z - prevZ;
                            if (Math.hypot(moveDx, moveDz) > 0.002) {
                                const targetYaw = Math.atan2(moveDx, moveDz);
                                let diff = targetYaw - playerRig.group.rotation.y;
                                while (diff > Math.PI) diff -= Math.PI * 2;
                                while (diff < -Math.PI) diff += Math.PI * 2;
                                playerRig.group.rotation.y += diff * Math.min(1, dt * 12);
                            }
                            speed = moved / Math.max(0.001, dt);
                        }
                    }

                    animateHumanoidWalk(playerRig, elapsed, speed);
                    const isCarrying = carryingPapersRef.current && !currentlyMounted && !seatedSpotRef.current;
                    carriedStackProp.visible = isCarrying;
                    if (isCarrying) {
                        poseCharacterCarrying(playerRig, elapsed, speed);
                    }
                    if (speed > 0.2 && soundEnabledRef.current) {
                        playFootstepSfx(zone.id);
                    }
                    }
                }
            } else if (currentlyMounted && vehicleRig && !isAnimatingMount) {
                carriedStackProp.visible = false;
                vehicleRig.speed = 0;
                poseRiderOnSuperCub(playerRig, 0, 0, elapsed, 1);
            } else {
                const isCarryingIdle = carryingPapersRef.current && !currentlyMounted && !seatedSpotRef.current;
                carriedStackProp.visible = isCarryingIdle;
                if (isCarryingIdle) poseCharacterCarrying(playerRig, elapsed, 0);
            }

            // Update hovering Golden Compass Arrow pointing straight at the next undelivered mailbox!
            if (compassArrow) {
                const dStops = deliveryStopsRef.current || [];
                const dMap = deliveredMapRef.current || {};
                const nextUndelivered = dStops.find((s) => !dMap[s.id]);
                if (nextUndelivered && !activeHotspotRef.current) {
                    compassArrow.visible = true;
                    compassArrow.position.set(activeEntity.position.x, 0.1 + Math.sin(elapsed * 5) * 0.05, activeEntity.position.z);
                    const adx = nextUndelivered.mailboxPos[0] - activeEntity.position.x;
                    const adz = nextUndelivered.mailboxPos[2] - activeEntity.position.z;
                    compassArrow.rotation.y = Math.atan2(adx, adz);
                } else {
                    compassArrow.visible = false;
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

            // Camera Positioning: Cinematic Dialogue Cam vs Driving Chase Cam vs Third-Person vs First-Person
            const hsActive = activeHotspotRef.current;
            const px = activeEntity.position.x;
            const pz = activeEntity.position.z;
            if (hsActive && hsActive.camPos && hsActive.lookAt) {
                playerRig.group.visible = true;
                desiredCamPos.set(hsActive.camPos[0], hsActive.camPos[1], hsActive.camPos[2]);
                desiredLookAt.set(hsActive.lookAt[0], hsActive.lookAt[1], hsActive.lookAt[2]);
            } else if (cameraModeRef.current === 'first') {
                playerRig.group.visible = false;
                desiredCamPos.set(px, currentlyMounted ? 1.72 : 1.58, pz);
                desiredLookAt.set(
                    px - Math.sin(camYaw) * 4,
                    (currentlyMounted ? 1.72 : 1.58) - Math.sin(camPitch - 0.25) * 2.5,
                    pz - Math.cos(camYaw) * 4
                );
            } else {
                playerRig.group.visible = true;
                const dist = currentlyMounted ? 4.85 : 3.7;
                const pitchUsed = currentlyMounted ? Math.max(0.28, camPitch) : camPitch;
                desiredCamPos.set(
                    px + Math.sin(camYaw) * Math.cos(pitchUsed) * dist,
                    (currentlyMounted ? 1.75 : 1.45) + Math.sin(pitchUsed) * dist,
                    pz + Math.cos(camYaw) * Math.cos(pitchUsed) * dist
                );
                if (camBounds) {
                    desiredCamPos.x = Math.max(camBounds.minX, Math.min(camBounds.maxX, desiredCamPos.x));
                    desiredCamPos.z = Math.max(camBounds.minZ, Math.min(camBounds.maxZ, desiredCamPos.z));
                    desiredCamPos.y = Math.max(0.85, Math.min(camBounds.maxY || 4.5, desiredCamPos.y));
                }
                desiredLookAt.set(px, currentlyMounted ? 1.38 : 1.32, pz);
            }

            const lerpAlpha = Math.min(1, dt * 6.5);
            camera.position.lerp(desiredCamPos, lerpAlpha);
            currentLookAt.lerp(desiredLookAt, lerpAlpha);
            camera.lookAt(currentLookAt);

            renderer.render(scene, camera);

            // Project 3D Hotspots & 8 Delivery Mailboxes to 2D Screen Coordinates (interval scaled by graphics preset)
            if (elapsed - lastUiSync > (gfx.uiSyncInterval || 0.06)) {
                lastUiSync = elapsed;
                const w = container.clientWidth || 800;
                const h = container.clientHeight || 520;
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
                    if (d < 2.25 && !near) near = hs;

                    return { id: hs.id, hs, x: sx, y: sy, visible };
                });

                setProjectedHotspots(nextProjected);
                setNearbyHotspot(near);

                // Project ONLY progressive Junro-cho (順路帳) stops:
                // Completed stops (subtle ✓) + the SINGLE currently active Junro-cho target stop (no spoiling future stops!)
                const dStops = deliveryStopsRef.current || [];
                if (dStops.length > 0) {
                    const dMap = deliveredMapRef.current || {};
                    const activeJunroStop = dStops.find((s) => !dMap[s.id]) || null;
                    let closestStop = null;

                    if (activeJunroStop) {
                        const [ax, , az] = activeJunroStop.approachPos || activeJunroStop.mailboxPos;
                        const reachRadius = activeJunroStop.stopKind === 'house'
                            ? (currentlyMounted ? 3.7 : 2.9)
                            : (currentlyMounted ? 4.6 : 3.8);
                        if (Math.hypot(px - ax, pz - az) < reachRadius) {
                            closestStop = activeJunroStop;
                        }
                    }

                    const visibleStops = dStops.filter((st) => Boolean(dMap[st.id]) || (activeJunroStop && st.id === activeJunroStop.id));
                    const nextStops = visibleStops.map((st) => {
                        const markerY = st.stopKind === 'house' ? 1.75 : 2.9;
                        const worldPt = new THREE.Vector3(st.mailboxPos[0], markerY, st.mailboxPos[2]);
                        worldPt.project(camera);
                        const visible = worldPt.z < 1 && worldPt.x >= -0.95 && worldPt.x <= 0.95 && worldPt.y >= -0.92 && worldPt.y <= 0.92;
                        const sx = (worldPt.x * 0.5 + 0.5) * w;
                        const sy = (-worldPt.y * 0.5 + 0.5) * h;
                        return { id: st.id, st, x: sx, y: sy, visible, isCurrent: activeJunroStop?.id === st.id };
                    });
                    setProjectedStops(nextStops);

                    const nextId = closestStop?.id || null;
                    if (nextId !== lastReportedNearStopId) {
                        lastReportedNearStopId = nextId;
                        onNearDeliveryStopChangeRef.current?.(closestStop);
                    }
                } else {
                    setProjectedStops([]);
                }

                // Always emit local player telemetry across ALL 12 zones (for Online Multiplayer & Mini-radar)
                onPlayerTelemetryRef.current?.({
                    x: px,
                    z: pz,
                    yaw: activeEntity.rotation.y,
                    speed: currentlyMounted ? (vehicleRig?.speed || 0) : speed,
                    isRiding: currentlyMounted,
                    isSeated: Boolean(seatedSpotRef.current),
                });

                // Project live remote online player nameplates + speech/emote bubbles
                const nowTs = Date.now();
                if (activeRemoteList.length > 0) {
                    const projRem = [];
                    activeRemoteList.forEach((rp) => {
                        const entry = remoteAvatarMap.get(rp.uid);
                        if (!entry) return;
                        const pt = new THREE.Vector3(entry.wrapper.position.x, rp.isRiding ? 2.25 : 2.02, entry.wrapper.position.z);
                        pt.project(camera);
                        if (pt.z < 1 && pt.x >= -0.96 && pt.x <= 0.96 && pt.y >= -0.92 && pt.y <= 0.92) {
                            projRem.push({
                                rp,
                                x: (pt.x * 0.5 + 0.5) * w,
                                y: (-pt.y * 0.5 + 0.5) * h,
                                bubble: rp.emote && (nowTs - (rp.emoteAt || 0) < 6500) ? rp.emote : '',
                            });
                        }
                    });
                    setProjectedRemotes(projRem);
                } else {
                    setProjectedRemotes((prev) => (prev.length ? [] : prev));
                }

                // Project local player floating emote/chat bubble when fresh (<6.5s)
                const le = localEmoteRef.current;
                if (le?.text && (nowTs - (le.at || 0) < 6500)) {
                    const lpt = new THREE.Vector3(px, currentlyMounted ? 2.28 : 2.05, pz);
                    lpt.project(camera);
                    if (lpt.z < 1) {
                        setLocalBubble({
                            text: le.text,
                            x: (lpt.x * 0.5 + 0.5) * w,
                            y: (-lpt.y * 0.5 + 0.5) * h,
                        });
                    } else {
                        setLocalBubble(null);
                    }
                } else {
                    setLocalBubble((prev) => (prev ? null : prev));
                }
            }
        };

        animate();

        teardownScene = () => {
            cancelAnimationFrame(rafId);
            domEl.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('resize', onResize);
            if (envTex) envTex.dispose();
            if (pmrem) pmrem.dispose();
            disposeThreeHierarchy(scene);
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
            container.innerHTML = '';
        };
        }).catch(() => {
            if (!cancelled) setSceneLoading(false);
        });

        return () => {
            cancelled = true;
            if (teardownScene) teardownScene();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [zone, charKey, timeOfDay, graphicsPresetId, isRainyDay, decorKey]);

    const handleJoystickVector = useCallback((v) => {
        padVecRef.current = v;
    }, []);

    return (
        <div className="relative w-full h-full overflow-hidden select-none touch-none">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {sceneLoading && (
                <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center pointer-events-none">
                    <div className="px-4 py-2.5 rounded-2xl bg-slate-900 border border-emerald-400/60 text-white text-xs font-black shadow-2xl flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
                        Đang dựng cảnh 3D {zone?.name || 'Osaka'}...
                    </div>
                </div>
            )}

            {/* Optional Live FPS Counter Badge (Positioned cleanly above Joystick — zero overlap!) */}
            {showFps && (
                <div className={`absolute bottom-36 left-3 z-20 px-2 py-0.5 rounded-lg bg-slate-950/80 border text-[10px] font-mono font-black pointer-events-none ${
                    liveFps >= 48
                        ? 'border-emerald-400/60 text-emerald-300'
                        : liveFps >= 28
                            ? 'border-amber-400/60 text-amber-300'
                            : 'border-rose-400/60 text-rose-300'
                }`}>
                    {liveFps} FPS • {graphicsPresetId.toUpperCase()}
                </div>
            )}

            {/* Local Player Live Floating Emote / Chat Bubble */}
            {localBubble && !activeHotspot && (
                <div
                    style={{ left: `${localBubble.x}px`, top: `${localBubble.y}px` }}
                    className="absolute -translate-x-1/2 -translate-y-full z-20 px-2.5 py-1 rounded-2xl bg-emerald-500 text-white border-2 border-white text-[11px] font-black shadow-xl whitespace-nowrap max-w-[200px] truncate pointer-events-none animate-fade-in"
                >
                    {localBubble.text}
                </div>
            )}

            {/* Live Remote Online Players Nameplates & Speech Bubbles */}
            {!activeHotspot && projectedRemotes.map(({ rp, x, y, bubble }) => (
                <button
                    key={rp.uid}
                    type="button"
                    onClick={() => onClickRemotePlayer?.(rp)}
                    style={{ left: `${x}px`, top: `${y}px` }}
                    className="absolute -translate-x-1/2 -translate-y-full z-15 flex flex-col items-center gap-0.5 cursor-pointer group"
                    title={`Bấm để chào ${rp.name} (Ngày ${rp.day || 1})`}
                >
                    {bubble && (
                        <span className="px-2.5 py-0.5 rounded-2xl bg-white text-slate-900 border-2 border-sky-400 text-[10px] font-black shadow-lg whitespace-nowrap max-w-[190px] truncate animate-fade-in">
                            {bubble}
                        </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-950/85 group-hover:bg-sky-600 text-white border border-sky-400/80 text-[10px] font-black shadow whitespace-nowrap inline-flex items-center gap-1 transition-colors">
                        <span className={`w-1.5 h-1.5 rounded-full ${rp.micActive ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
                        {rp.micActive && <span title="Đang bật Mic Voice Chat">🎙️</span>}
                        {rp.isSeated && <span>🪑</span>}
                        <span>{rp.name}</span>
                        <span className="text-[9px] text-amber-300 font-mono">N{rp.day || 1}</span>
                    </span>
                </button>
            ))}

            {/* Clean Circular Minimalist 3D Hotspot Markers (Zero Clutter / Zero Overlap!) */}
            {!activeHotspot && projectedHotspots.map(({ id, hs, x, y, visible }) => {
                if (!visible) return null;
                const isDone = Boolean(completedHotspots?.[id]);
                const circleStyle = hs.type === 'srs'
                    ? 'bg-sky-500 hover:bg-sky-400 border-white text-white shadow-sky-500/40'
                    : hs.type === 'vending'
                        ? 'bg-cyan-500 hover:bg-cyan-400 border-white text-white shadow-cyan-500/50'
                        : hs.type === 'timecard'
                            ? 'bg-sky-600 hover:bg-sky-500 border-amber-300 text-white shadow-sky-500/50'
                            : hs.type === 'sleep'
                                ? 'bg-teal-600 hover:bg-teal-500 border-amber-200 text-white shadow-teal-500/40'
                                : hs.type === 'cook'
                                    ? 'bg-orange-500 hover:bg-orange-400 border-amber-200 text-white shadow-orange-500/40'
                                    : hs.type === 'school_class'
                                        ? 'bg-emerald-600 hover:bg-emerald-500 border-amber-300 text-white shadow-emerald-500/50'
                                        : hs.type === 'seat'
                                            ? 'bg-amber-600 hover:bg-amber-500 border-amber-200 text-white shadow-amber-500/40'
                                            : hs.type === 'bills'
                                                ? 'bg-emerald-600 hover:bg-emerald-500 border-sky-200 text-white shadow-emerald-500/50'
                                                : hs.type === 'trash_drop'
                                                    ? 'bg-teal-600 hover:bg-teal-500 border-emerald-200 text-white shadow-teal-500/50'
                                                    : hs.type === 'room_shop'
                                                        ? 'bg-emerald-500 hover:bg-emerald-400 border-amber-200 text-white shadow-emerald-500/40'
                                                        : hs.type === 'shukin'
                                                            ? 'bg-emerald-600 hover:bg-emerald-500 border-amber-300 text-white shadow-emerald-500/50'
                                                    : hs.type === 'asahi_prep' || hs.type === 'asahi_busu'
                                                        ? 'bg-amber-500 hover:bg-amber-400 border-white text-slate-950 shadow-amber-500/50'
                                                        : hs.type === 'travel'
                                                            ? 'bg-orange-500 hover:bg-orange-400 border-white text-white shadow-orange-500/40'
                                                            : isDone
                                                                ? 'bg-emerald-600/90 hover:bg-emerald-500 border-white/90 text-white'
                                                                : 'bg-emerald-500 hover:bg-emerald-400 border-white text-white shadow-emerald-500/40';

                const iconText = hs.type === 'srs'
                    ? '⚡'
                    : hs.type === 'vending'
                        ? '🥤'
                        : hs.type === 'timecard'
                            ? '🕒'
                            : hs.type === 'sleep'
                                ? '🌙'
                                : hs.type === 'cook'
                                    ? '🍳'
                                    : hs.type === 'school_class'
                                        ? '🏫'
                                        : hs.type === 'seat'
                                            ? '🪑'
                                            : hs.type === 'bills'
                                                ? '💳'
                                                : hs.type === 'trash_drop'
                                                    ? '♻️'
                                                    : hs.type === 'room_shop'
                                                        ? '🛋️'
                                                        : hs.type === 'shukin'
                                                            ? '🧾'
                                                    : hs.type === 'asahi_busu'
                                                        ? '📋'
                                                        : hs.type === 'asahi_prep'
                                                            ? '📰'
                                                        : hs.type === 'travel'
                                                            ? '→'
                                                            : isDone
                                                                ? '✓'
                                                                : '!';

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
                            {iconText}
                        </span>
                        <span className="mt-1 px-2 py-0.5 rounded-lg bg-slate-950/80 text-white text-[10px] font-black whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                            {hs.title}
                        </span>
                    </button>
                );
            })}

            {/* Progressive 3D Junro-cho Delivery Beacon (Shows ONLY active Junro-cho target + completed ✓) */}
            {!activeHotspot && projectedStops.map(({ id, st, x, y, visible }) => {
                if (!visible) return null;
                const isDelivered = Boolean(deliveredMap?.[id]);
                const icon = isDelivered
                    ? '✓'
                    : st.stopKind === 'mansion_elevator'
                        ? '🏢'
                        : st.stopKind === 'mansion_stairs'
                            ? '🏬'
                            : '📮';
                return (
                    <button
                        key={id}
                        type="button"
                        onClick={() => triggerStopWalk(st)}
                        style={{ left: `${x}px`, top: `${y}px` }}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center cursor-pointer transition-transform hover:scale-110 active:scale-95"
                        title={`順路帳 #${st.orderNum} • ${st.houseName} (${st.plateJa})`}
                    >
                        <span className={`px-2.5 rounded-full border-2 shadow-lg flex items-center justify-center gap-1 font-black ${
                            isDelivered
                                ? 'h-6 bg-emerald-600/80 border-white/80 text-white text-[10px]'
                                : 'h-9 bg-amber-400 hover:bg-amber-300 border-white text-slate-950 text-xs shadow-amber-500/60 animate-pulse'
                        }`}>
                            <span>{icon}</span>
                            <span className="font-mono text-[10px]">#{st.orderNum}</span>
                            {!isDelivered && <span className="hidden sm:inline text-[10px] font-japanese">{st.plateJa.split(' ')[0]}</span>}
                        </span>
                        <span className="mt-0.5 px-2 py-0.5 rounded-lg bg-slate-950/88 text-white text-[10px] font-black whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                            {st.houseName} • Mở 順路帳 (J) xem loại báo
                        </span>
                    </button>
                );
            })}

            {/* Seated Quick Stand-Up Bar + Mic Speaking Indicator */}
            {!activeHotspot && (seatedSpot || isMicSpeaking) && (
                <div className="absolute bottom-36 sm:bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 max-w-[92vw] animate-fade-in">
                    {seatedSpot && (
                        <button
                            type="button"
                            onClick={() => onStandUp?.()}
                            className="px-3.5 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 border-2 border-b-4 border-amber-700 text-slate-950 text-[11px] sm:text-xs font-black shadow-xl cursor-pointer active:translate-y-0.5 truncate max-w-[85vw]"
                        >
                            🪑 Đang ngồi ({seatedSpot.label}) • Đứng dậy
                        </button>
                    )}
                    {isMicSpeaking && (
                        <span className="px-3 py-1.5 rounded-2xl bg-emerald-500/95 border border-white text-white text-xs font-black shadow-lg animate-pulse shrink-0">
                            🎙️ Đang nói...
                        </span>
                    )}
                </div>
            )}

            {/* Nearby Quick Interact Prompt (Positioned safely above Mobile Joystick!) */}
            {!activeHotspot && nearbyHotspot && (
                <div className={`absolute ${deliveryStops.length > 0 ? 'bottom-36 sm:bottom-24' : 'bottom-36 sm:bottom-6'} left-1/2 -translate-x-1/2 z-20 max-w-[92vw] animate-fade-in`}>
                    <button
                        type="button"
                        onClick={() => onReachHotspot && onReachHotspot(nearbyHotspot)}
                        className="px-3.5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-b-4 border-emerald-700 text-white text-xs sm:text-sm font-black shadow-xl cursor-pointer active:translate-y-0.5 flex items-center gap-2 max-w-[90vw]"
                    >
                        <span className="px-1.5 py-0.5 rounded bg-white/25 font-mono text-[11px] shrink-0">E</span>
                        <span className="truncate">{nearbyHotspot.title}</span>
                    </button>
                </div>
            )}

            {/* BIG SMOOTH TOUCH VIRTUAL ANALOG JOYSTICK (Bottom-Left — Modular Component!) */}
            {!activeHotspot && (
                <JapanTouchJoystick onVectorChange={handleJoystickVector} />
            )}
        </div>
    );
};

export default Japan3DViewport;
