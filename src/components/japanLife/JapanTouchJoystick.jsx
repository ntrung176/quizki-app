import React, { useRef, useState } from 'react';

/**
 * Large, Smooth Multi-Touch Virtual Analog Joystick for Mobile & Mouse 3D Navigation
 * Isolated pointerId capture ensures simultaneous Joystick steering + 3D Camera orbiting never conflict!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanTouchJoystick = ({ onVectorChange }) => {
    const joyBaseRef = useRef(null);
    const joyPointerIdRef = useRef(null);
    const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });

    const updateFromEvent = (e) => {
        const base = joyBaseRef.current;
        if (!base) return;
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxR);
        const angle = Math.atan2(dy, dx);
        const kx = Math.cos(angle) * clamped;
        const ky = Math.sin(angle) * clamped;
        const normX = maxR > 0 ? kx / maxR : 0;
        const normY = maxR > 0 ? ky / maxR : 0;
        const mag = Math.hypot(normX, normY);
        onVectorChange?.(mag < 0.14 ? { x: 0, z: 0 } : { x: normX, z: normY });
        setJoyKnob({ x: kx, y: ky, active: true });
    };

    const handleDown = (e) => {
        e.stopPropagation();
        joyPointerIdRef.current = e.pointerId;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        updateFromEvent(e);
    };

    const handleMove = (e) => {
        if (joyPointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromEvent(e);
    };

    const handleEnd = (e) => {
        if (joyPointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        joyPointerIdRef.current = null;
        onVectorChange?.({ x: 0, z: 0 });
        setJoyKnob({ x: 0, y: 0, active: false });
    };

    return (
        <div
            ref={joyBaseRef}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={handleEnd}
            onPointerCancel={handleEnd}
            className={`absolute bottom-4 left-3 sm:bottom-5 sm:left-4 z-20 w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 backdrop-blur-xs shadow-2xl flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing transition-colors ${
                joyKnob.active
                    ? 'bg-slate-950/65 border-emerald-400/85'
                    : 'bg-slate-950/45 border-white/30'
            }`}
            title="Kéo cần Joystick để di chuyển hoặc lái xe Super Cub (hỗ trợ WASD)"
        >
            <span className="absolute top-1.5 text-[10px] font-black text-white/45 pointer-events-none">▲</span>
            <span className="absolute bottom-1.5 text-[10px] font-black text-white/45 pointer-events-none">▼</span>
            <span className="absolute left-2 text-[10px] font-black text-white/45 pointer-events-none">◀</span>
            <span className="absolute right-2 text-[10px] font-black text-white/45 pointer-events-none">▶</span>
            <div className="w-14 h-14 rounded-full border border-white/15 pointer-events-none" />
            <div
                style={{ transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)` }}
                className={`absolute w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-white shadow-xl pointer-events-none flex items-center justify-center transition-colors ${
                    joyKnob.active
                        ? 'bg-emerald-400 shadow-emerald-500/60'
                        : 'bg-emerald-500/90 shadow-slate-950/50'
                }`}
            >
                <span className="w-4 h-4 rounded-full bg-white/40" />
            </div>
        </div>
    );
};

export default JapanTouchJoystick;
