import * as THREE from 'three';
import { buildSuperCubScooter3D, buildNewspaperBundle3D } from './asahiStarbucksProps3D';
import { resolveCollisionXZ } from './threeHelpers';

/**
 * Drivable Honda Super Cub 3D Vehicle Rig + Smooth Arcade Driving Physics
 * + 3D Newspaper-Into-Mailbox Throw/Insert VFX + Live Next-Stop Compass Arrow
 * Strictly zero purple/violet/indigo palette.
 */

export const VEHICLE_RADIUS = 0.52;

/**
 * Creates a drivable Honda Super Cub aligned with +Z forward (matching buildHumanoid3D).
 * Includes headlight beam cone, live lean pivot, rider mount, and safety helmet.
 */
export const buildDrivableSuperCub3D = () => {
    const root = new THREE.Group();
    const tiltPivot = new THREE.Group();
    root.add(tiltPivot);

    // Rotate Super Cub mesh 180 deg so headlight & front basket face +Z (matching humanoid forward)
    const bikeMesh = buildSuperCubScooter3D();
    bikeMesh.rotation.y = Math.PI;
    tiltPivot.add(bikeMesh);

    // Working Warm Headlight Beam Cone cutting through the 03:30 AM Tokyo rain!
    const beamMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.8, 16, 1, true), beamMat);
    beamCone.rotation.x = -Math.PI / 2 - 0.12;
    beamCone.position.set(0, 0.72, 2.45);
    tiltPivot.add(beamCone);

    const headLight = new THREE.PointLight('#fef08a', 1.9, 10.5);
    headLight.position.set(0, 1.05, 1.35);
    tiltPivot.add(headLight);

    // Glowing Red Tail Light on rear delivery box
    const tailLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.08, 0.05),
        new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    tailLight.position.set(0, 0.68, -0.84);
    tiltPivot.add(tailLight);

    // Mount anchor for player character when seated cleanly on Super Cub saddle
    const riderMount = new THREE.Group();
    riderMount.position.set(0, -0.05, -0.10);
    tiltPivot.add(riderMount);

    // Classic White & Sky-Blue Asahi Delivery Safety Helmet fitted snugly to head radius (~0.15)
    const helmet = new THREE.Group();
    const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.158, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22, metalness: 0.1 })
    );
    dome.position.set(0, 0.025, 0);
    const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.156, 0.012, 8, 22),
        new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.015, 0);
    const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.162, 0.162, 0.068, 16, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
        new THREE.MeshPhysicalMaterial({ color: '#0f172a', transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    visor.position.set(0, -0.008, 0.015);
    helmet.add(dome, band, visor);
    helmet.position.set(0, 0, 0);
    helmet.visible = false;

    // Grounded subtle ring when bike is parked so player easily sees where they parked it
    const parkRing = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.8, 28),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    parkRing.rotation.x = -Math.PI / 2;
    parkRing.position.y = 0.025;
    root.add(parkRing);

    return {
        root,
        tiltPivot,
        riderMount,
        helmet,
        beamCone,
        headLight,
        parkRing,
        speed: 0,
        steerAngle: 0,
    };
};

/**
 * Applies realistic seated motorcycle riding posture matching characterBuilder3D rig:
 * ({ group, leftArm, rightArm, leftLeg, rightLeg, head, torso, tailPivot }).
 * Supports blend factor t (0 = standing -> 1 = fully seated on Super Cub) for smooth hop-on animation!
 */
export const poseRiderOnSuperCub = (playerRig, speed = 0, steer = 0, elapsed = 0, blend = 1) => {
    if (!playerRig) return;
    const t = Math.max(0, Math.min(1, blend));
    const bounce = Math.sin(elapsed * 18) * Math.min(0.014, Math.abs(speed) * 0.002) * t;

    if (playerRig.torso) {
        playerRig.torso.position.y = 0.82 - 0.08 * t + bounce;
        playerRig.torso.rotation.x = 0.18 * t;
        playerRig.torso.rotation.z = 0;
    }
    // Arms reach forward cleanly onto the Super Cub handlebars
    if (playerRig.leftArm) {
        playerRig.leftArm.rotation.x = (-1.14 + steer * 0.16) * t;
        playerRig.leftArm.rotation.z = -0.075 * (1 - t) - 0.14 * t;
    }
    if (playerRig.rightArm) {
        playerRig.rightArm.rotation.x = (-1.14 - steer * 0.16) * t;
        playerRig.rightArm.rotation.z = 0.075 * (1 - t) + 0.14 * t;
    }
    // Legs straddle the Super Cub seat cleanly onto left/right footrests
    if (playerRig.leftLeg) {
        playerRig.leftLeg.rotation.x = -0.76 * t;
        playerRig.leftLeg.rotation.z = -0.22 * t;
    }
    if (playerRig.rightLeg) {
        playerRig.rightLeg.rotation.x = -0.76 * t;
        playerRig.rightLeg.rotation.z = 0.22 * t;
    }
    if (playerRig.head) {
        playerRig.head.rotation.y = steer * 0.32 * t;
    }
};

/**
 * Resets rider limb rotations cleanly when dismounting back to walking mode.
 */
export const resetRiderPosture = (playerRig) => {
    if (!playerRig) return;
    if (playerRig.torso) {
        playerRig.torso.position.y = 0.82;
        playerRig.torso.rotation.set(0, 0, 0);
    }
    if (playerRig.leftArm) {
        playerRig.leftArm.rotation.set(0, 0, -0.075);
    }
    if (playerRig.rightArm) {
        playerRig.rightArm.rotation.set(0, 0, 0.075);
    }
    if (playerRig.leftLeg) {
        playerRig.leftLeg.rotation.set(0, 0, 0);
    }
    if (playerRig.rightLeg) {
        playerRig.rightLeg.rotation.set(0, 0, 0);
    }
    if (playerRig.head) {
        playerRig.head.rotation.set(0, 0, 0);
    }
};

/**
 * Carrying-newspaper 3D posture (character physically holds a real 3D newspaper stack in both hands while walking!)
 */
export const poseCharacterCarrying = (playerRig, elapsed = 0, speed = 0) => {
    if (!playerRig) return;
    const bob = speed > 0.1 ? Math.sin(elapsed * 9.5) * 0.035 : Math.sin(elapsed * 2.2) * 0.01;
    if (playerRig.leftArm) {
        playerRig.leftArm.rotation.set(-0.92 + bob, 0.24, -0.18);
    }
    if (playerRig.rightArm) {
        playerRig.rightArm.rotation.set(-0.92 + bob, -0.24, 0.18);
    }
};

/**
 * Attaches a toggleable 3D newspaper bundle directly in front of the character's hands
 */
export const buildCarriedNewspaperProp3D = () => {
    const holder = new THREE.Group();
    const stack = buildNewspaperBundle3D({ wrappedRain: false, withFlyers: true, stackCount: 4 });
    stack.scale.setScalar(0.88);
    holder.add(stack);
    holder.position.set(0, 0.86, 0.34);
    holder.visible = false;
    return holder;
};

/**
 * Natural relaxed 3D seated pose for chairs at Starbucks Namba, Trường Nhật Ngữ, & Apartment!
 */
export const poseCharacterSeated = (playerRig, elapsed = 0) => {
    if (!playerRig) return;
    const breath = Math.sin(elapsed * 2.1) * 0.012;
    if (playerRig.torso) {
        playerRig.torso.position.y = 0.62 + breath;
        playerRig.torso.rotation.set(0.05, 0, 0);
    }
    if (playerRig.leftLeg) {
        playerRig.leftLeg.rotation.set(-1.38, 0, 0.05);
    }
    if (playerRig.rightLeg) {
        playerRig.rightLeg.rotation.set(-1.38, 0, -0.05);
    }
    if (playerRig.leftArm) {
        playerRig.leftArm.rotation.set(-0.55, 0.12, -0.14);
    }
    if (playerRig.rightArm) {
        playerRig.rightArm.rotation.set(-0.55, -0.12, 0.14);
    }
    if (playerRig.head) {
        playerRig.head.rotation.set(0.04, Math.sin(elapsed * 0.7) * 0.06, 0);
    }
};

/**
 * Smooth arcade Honda Super Cub driving physics with solid obstacle sliding & banking tilt.
 * Works intuitively with W/S (Throttle/Brake) + A/D (Steer) AND mobile D-Pad!
 */
export const stepSuperCubPhysics = ({
    vehicle,
    throttle, // -1..1 (+1 forward, -1 reverse/brake)
    steer, // -1..1 (-1 left, +1 right)
    dt,
    bounds,
    colliders,
}) => {
    const maxForward = 9.2;
    const maxReverse = -3.4;
    const accel = 13.5;
    const brakeDecel = 18.0;
    const coastDrag = 5.4;

    if (throttle > 0.05) {
        vehicle.speed = Math.min(maxForward, vehicle.speed + throttle * accel * dt);
    } else if (throttle < -0.05) {
        const rate = vehicle.speed > 0.2 ? brakeDecel : accel * 0.65;
        vehicle.speed = Math.max(maxReverse, vehicle.speed + throttle * rate * dt);
    } else {
        if (Math.abs(vehicle.speed) < 0.12) {
            vehicle.speed = 0;
        } else {
            vehicle.speed -= Math.sign(vehicle.speed) * coastDrag * dt;
        }
    }

    // Smooth steering responsiveness (turns even at gentle crawl speed for tight alley parking!)
    const steerSmooth = Math.min(1, dt * 10);
    vehicle.steerAngle += (steer - vehicle.steerAngle) * steerSmooth;
    const speedFactor = Math.abs(vehicle.speed) > 0.15
        ? Math.min(1, Math.abs(vehicle.speed) / 2.2) * (vehicle.speed >= 0 ? 1 : -0.75)
        : 0.45;
    const turnRate = 2.65;
    if (Math.abs(vehicle.steerAngle) > 0.02 && (Math.abs(vehicle.speed) > 0.08 || Math.abs(throttle) > 0.05)) {
        vehicle.root.rotation.y -= vehicle.steerAngle * turnRate * speedFactor * dt;
    }

    // Subtle realistic cornering lean!
    const targetLean = -vehicle.steerAngle * Math.min(0.24, Math.abs(vehicle.speed) * 0.03);
    vehicle.tiltPivot.rotation.z += (targetLean - vehicle.tiltPivot.rotation.z) * Math.min(1, dt * 8);

    // Move along facing vector (+Z local) with solid building collision sliding
    const fwdX = Math.sin(vehicle.root.rotation.y);
    const fwdZ = Math.cos(vehicle.root.rotation.y);
    const prevX = vehicle.root.position.x;
    const prevZ = vehicle.root.position.z;

    const resolved = resolveCollisionXZ(
        prevX + fwdX * vehicle.speed * dt,
        prevZ + fwdZ * vehicle.speed * dt,
        VEHICLE_RADIUS,
        bounds,
        colliders
    );

    const moved = Math.hypot(resolved.x - prevX, resolved.z - prevZ);
    const expected = Math.abs(vehicle.speed * dt);
    if (expected > 0.01 && moved < expected * 0.35) {
        // Softly damp speed on wall bump instead of sticking
        vehicle.speed *= 0.45;
    }

    vehicle.root.position.x = resolved.x;
    vehicle.root.position.z = resolved.z;

    return {
        speed: vehicle.speed,
        movedPerSec: moved / Math.max(0.001, dt),
    };
};

/**
 * Floating Ground Compass Arrow pointing directly toward the nearest undelivered mailbox on the Junro route!
 */
export const buildRouteCompassArrow3D = () => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 4), mat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.36, 1.35);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.36), mat);
    stem.position.set(0, 0.36, 0.96);
    g.add(tip, stem);
    g.visible = false;
    return g;
};

/**
 * Manages live 3D Newspaper-Into-Mailbox Flight & Sparkle Insertion VFX!
 */
export const createNewspaperThrowSystem = (scene) => {
    const activeFlights = [];

    const spawnInsert = (fromPos, toPos, { wrappedRain = true, withFlyers = true, count = 1 } = {}) => {
        const copies = Math.min(2, Math.max(1, count));
        for (let i = 0; i < copies; i++) {
            const mesh = buildNewspaperBundle3D({ wrappedRain, withFlyers, stackCount: 1 });
            mesh.scale.setScalar(0.95);
            scene.add(mesh);
            activeFlights.push({
                mesh,
                from: new THREE.Vector3(fromPos[0], fromPos[1] + 1.05, fromPos[2]),
                to: new THREE.Vector3(toPos[0], toPos[1] + 1.15, toPos[2]),
                age: -i * 0.14,
                duration: 0.46,
            });
        }
    };

    const update = (dt) => {
        for (let i = activeFlights.length - 1; i >= 0; i--) {
            const f = activeFlights[i];
            f.age += dt;
            if (f.age < 0) {
                f.mesh.visible = false;
                continue;
            }
            f.mesh.visible = true;
            const t = Math.min(1, f.age / f.duration);
            const ease = 1 - Math.pow(1 - t, 3);
            f.mesh.position.lerpVectors(f.from, f.to, ease);
            f.mesh.position.y += Math.sin(t * Math.PI) * 0.72;
            f.mesh.rotation.y += dt * 11;
            f.mesh.rotation.x = Math.sin(t * Math.PI) * 0.45;
            // Shrink cleanly as paper slides into the mailbox slot!
            if (t > 0.78) {
                const shrink = 1 - ((t - 0.78) / 0.22) * 0.72;
                f.mesh.scale.setScalar(0.95 * shrink);
            }
            if (t >= 1) {
                scene.remove(f.mesh);
                activeFlights.splice(i, 1);
            }
        }
    };

    return { spawnInsert, update };
};
