/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';

interface VirtualJoystickProps {
  onChange: (delta: { x: number; y: number }) => void;
}

export default function VirtualJoystick({ onChange }: VirtualJoystickProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const isHolding = useRef(false);

  const maxRadius = 45; // Max distance the stick can move from center (px)

  const handleMove = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    let finalX = dx;
    let finalY = dy;

    if (distance > maxRadius) {
      finalX = (dx / distance) * maxRadius;
      finalY = (dy / distance) * maxRadius;
    }

    setPosition({ x: finalX, y: finalY });

    // Send normalized values (-1 to 1) to game loop
    onChange({
      x: finalX / maxRadius,
      y: finalY / maxRadius,
    });
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isHolding.current) return;
    const touch = e.touches[0];
    handleMove(touch.clientX, touch.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    isHolding.current = true;
    const touch = e.touches[0];
    handleMove(touch.clientX, touch.clientY);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isHolding.current) return;
    handleMove(e.clientX, e.clientY);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    isHolding.current = true;
    handleMove(e.clientX, e.clientY);
  };

  const handleRelease = () => {
    isHolding.current = false;
    setPosition({ x: 0, y: 0 });
    onChange({ x: 0, y: 0 });
  };

  useEffect(() => {
    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (isHolding.current) {
        e.preventDefault(); // Prevents browser scroll on touch device while steering
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleRelease);
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: false });
    window.addEventListener('touchend', handleRelease);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleRelease);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('touchend', handleRelease);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center select-none" id="joystick-wrapper">
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        className="w-28 h-28 rounded-full bg-slate-900/65 border border-cyan-500/30 flex items-center justify-center relative touch-none shadow-[inset_0_0_15px_rgba(0,243,255,0.08)]"
        id="joystick-container"
      >
        {/* Joystick Base Ring Decor */}
        <div className="absolute w-20 h-20 rounded-full border border-slate-800 pointer-events-none" />
        <div className="absolute w-10 h-10 rounded-full border border-slate-800/40 pointer-events-none" />

        {/* Joystick Handle Stick */}
        <div
          className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 shadow-[0_0_18px_#00f3ff,inset_0_2px_4px_rgba(255,255,255,0.4)] cursor-grab active:cursor-grabbing flex items-center justify-center transition-shadow duration-150"
          style={{
            transform: `translate(${position.x}px, ${position.y}px)`,
          }}
          id="joystick-knob"
        >
          {/* Inner ring core */}
          <div className="w-5 h-5 rounded-full bg-cyan-300/30 border border-white/20 pointer-events-none" />
        </div>
      </div>
      <span className="text-[10px] uppercase font-mono tracking-wider text-cyan-400/60 mt-1 pointer-events-none">
        Drag to Move
      </span>
    </div>
  );
}
