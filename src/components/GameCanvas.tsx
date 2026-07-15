/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameStatus, Ball, Particle, Player } from '../types';
import { audio } from '../utils/audio';

interface GameCanvasProps {
  status: GameStatus;
  onStateChange: (state: {
    score: number;
    lives: number;
    time: number;
    level: number;
    speedBoostTime: number;
  }) => void;
  onGameOver: (finalScore: number) => void;
  onLevelUp: (newLevel: number) => void;
  controlType: 'keyboard' | 'joystick' | 'drag';
  joystickDelta: { x: number; y: number };
  touchDirections: { left: boolean; right: boolean; up: boolean; down: boolean };
}

export default function GameCanvas({
  status,
  onStateChange,
  onGameOver,
  onLevelUp,
  controlType,
  joystickDelta,
  touchDirections,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Logical Game Dimensions (fixed aspect ratio scaled via CSS)
  const logicalWidth = 600;
  const logicalHeight = 800;

  // Key states using refs to avoid React re-render lags in high speed loop
  const gameStateRef = useRef({
    score: 0,
    lives: 3,
    level: 1,
    timeElapsed: 0, // in seconds
    lastTimeUpdate: 0,
    speedBoostTimeLeft: 0, // in ms
    balls: [] as Ball[],
    particles: [] as Particle[],
    nextBallId: 1,
    lastSpawnTime: 0,
    spawnInterval: 900, // starting rate (ms)
    minSpawnInterval: 280,
    baseBallSpeedMin: 3.5,
    baseBallSpeedMax: 6.5,
    gridOffset: 0,
    screenShake: 0,
    levelTimer: 0, // time in current level (ms)
  });

  const playerRef = useRef<Player>({
    x: 300 - 15,
    y: 700,
    width: 30,
    height: 30,
    speed: 7,
    color: '#00f3ff', // neon cyan
    trail: [],
  });

  // Track keys pressed
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Direct dragging coordinates
  const isDragging = useRef(false);
  const dragTargetX = useRef<number | null>(null);
  const dragTargetY = useRef<number | null>(null);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        // Prevent scrolling with arrows or WASD
        e.preventDefault();
      }
      keysPressed.current[e.key.toLowerCase()] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Initialize/Reset game variables when status shifts to PLAYING
  useEffect(() => {
    if (status === 'PLAYING') {
      gameStateRef.current = {
        score: 0,
        lives: 3,
        level: 1,
        timeElapsed: 0,
        lastTimeUpdate: Date.now(),
        speedBoostTimeLeft: 0,
        balls: [],
        particles: [],
        nextBallId: 1,
        lastSpawnTime: Date.now(),
        spawnInterval: 900,
        minSpawnInterval: 280,
        baseBallSpeedMin: 3.5,
        baseBallSpeedMax: 6.5,
        gridOffset: 0,
        screenShake: 0,
        levelTimer: 0,
      };

      playerRef.current = {
        x: 300 - 15,
        y: 680,
        width: 30,
        height: 30,
        speed: 7,
        color: '#00f3ff',
        trail: [],
      };

      isDragging.current = false;
      dragTargetX.current = null;
      dragTargetY.current = null;

      // Trigger initial state callback
      onStateChange({
        score: 0,
        lives: 3,
        time: 0,
        level: 1,
        speedBoostTime: 0,
      });
    }
  }, [status]);

  // Main game loop (runs only when status is PLAYING)
  useEffect(() => {
    let animationFrameId: number;
    let lastFrameTime = Date.now();

    const loop = () => {
      if (status !== 'PLAYING') return;

      const now = Date.now();
      const deltaTime = now - lastFrameTime;
      lastFrameTime = now;

      update(deltaTime);
      render();

      animationFrameId = requestAnimationFrame(loop);
    };

    if (status === 'PLAYING') {
      animationFrameId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [status]);

  // Function to map screen/canvas event coordinates to game logical coordinates
  const getLogicalCoords = (clientX: number, clientY: number, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const xRatio = logicalWidth / rect.width;
    const yRatio = logicalHeight / rect.height;
    return {
      x: (clientX - rect.left) * xRatio,
      y: (clientY - rect.top) * yRatio,
    };
  };

  // Drag interaction handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING' || controlType !== 'drag') return;
    isDragging.current = true;
    const touch = e.touches[0];
    const coords = getLogicalCoords(touch.clientX, touch.clientY, canvasRef.current!);
    dragTargetX.current = coords.x;
    dragTargetY.current = coords.y;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING' || !isDragging.current || controlType !== 'drag') return;
    const touch = e.touches[0];
    const coords = getLogicalCoords(touch.clientX, touch.clientY, canvasRef.current!);
    dragTargetX.current = coords.x;
    dragTargetY.current = coords.y;
  };

  const handleTouchEnd = () => {
    isDragging.current = false;
    dragTargetX.current = null;
    dragTargetY.current = null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING' || controlType !== 'drag') return;
    isDragging.current = true;
    const coords = getLogicalCoords(e.clientX, e.clientY, canvasRef.current!);
    dragTargetX.current = coords.x;
    dragTargetY.current = coords.y;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (status !== 'PLAYING' || !isDragging.current || controlType !== 'drag') return;
    const coords = getLogicalCoords(e.clientX, e.clientY, canvasRef.current!);
    dragTargetX.current = coords.x;
    dragTargetY.current = coords.y;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    dragTargetX.current = null;
    dragTargetY.current = null;
  };

  // Generate explosive particles when event triggers
  const createExplosion = (x: number, y: number, color: string, count: number) => {
    const particles = gameStateRef.current.particles;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 4,
        color,
        alpha: 1,
        decay: 0.02 + Math.random() * 0.03,
      });
    }
  };

  // Core Game State Update function
  const update = (deltaTime: number) => {
    const state = gameStateRef.current;
    const player = playerRef.current;
    const now = Date.now();

    // 1. Update clocks and levels
    state.levelTimer += deltaTime;
    
    // Level Up / Difficulty Increment every 15 seconds
    if (state.levelTimer >= 15000) {
      state.levelTimer = 0;
      state.level += 1;
      // Make it faster & spawn balls more frequently
      state.spawnInterval = Math.max(state.minSpawnInterval, state.spawnInterval - 65);
      state.baseBallSpeedMin += 0.5;
      state.baseBallSpeedMax += 0.6;
      audio.playLevelUp();
      onLevelUp(state.level);
    }

    // Standard clock countdown for speed boosts
    if (state.speedBoostTimeLeft > 0) {
      state.speedBoostTimeLeft = Math.max(0, state.speedBoostTimeLeft - deltaTime);
    }

    // Time elapsed tracker
    if (now - state.lastTimeUpdate >= 1000) {
      state.timeElapsed += 1;
      state.lastTimeUpdate = now;
    }

    // Send state update to parent React components (throttled/batched via loop)
    onStateChange({
      score: state.score,
      lives: state.lives,
      time: state.timeElapsed,
      level: state.level,
      speedBoostTime: Math.ceil(state.speedBoostTimeLeft / 1000),
    });

    // 2. Player Controls & Bounds update
    let dx = 0;
    let dy = 0;
    const currentSpeed = state.speedBoostTimeLeft > 0 ? player.speed * 1.6 : player.speed;

    if (controlType === 'keyboard') {
      // Keyboard WASD / Arrows
      if (keysPressed.current['arrowleft'] || keysPressed.current['a']) dx = -1;
      if (keysPressed.current['arrowright'] || keysPressed.current['d']) dx = 1;
      if (keysPressed.current['arrowup'] || keysPressed.current['w']) dy = -1;
      if (keysPressed.current['arrowdown'] || keysPressed.current['s']) dy = 1;

      // Normalize diagonal speeds
      if (dx !== 0 && dy !== 0) {
        const length = Math.sqrt(dx * dx + dy * dy);
        dx /= length;
        dy /= length;
      }

      player.x += dx * currentSpeed;
      player.y += dy * currentSpeed;
    } else if (controlType === 'joystick') {
      // Joystick delta input (-1 to 1)
      player.x += joystickDelta.x * currentSpeed;
      player.y += joystickDelta.y * currentSpeed;
    } else if (controlType === 'drag') {
      // Direct drag controls
      if (dragTargetX.current !== null && dragTargetY.current !== null) {
        // Move towards target smoothly
        const tx = dragTargetX.current - player.width / 2;
        const ty = dragTargetY.current - player.height / 2;
        const pdx = tx - player.x;
        const pdy = ty - player.y;
        const dist = Math.sqrt(pdx * pdx + pdy * pdy);

        if (dist > 2) {
          const step = Math.min(dist, currentSpeed * 1.5);
          player.x += (pdx / dist) * step;
          player.y += (pdy / dist) * step;
        }
      }
    }

    // Keep player fully in bounds
    player.x = Math.max(0, Math.min(logicalWidth - player.width, player.x));
    player.y = Math.max(0, Math.min(logicalHeight - player.height, player.y));

    // Player Movement Trail update
    player.trail.push({ x: player.x + player.width / 2, y: player.y + player.height / 2 });
    if (player.trail.length > (state.speedBoostTimeLeft > 0 ? 12 : 6)) {
      player.trail.shift();
    }

    // 3. Falling Balls Spawner & Movement
    if (now - state.lastSpawnTime >= state.spawnInterval) {
      state.lastSpawnTime = now;
      
      // Determine ball type ratios:
      // Red: 55-65%, Green: 30%, Blue: 5-10%
      const r = Math.random();
      let type: 'RED' | 'GREEN' | 'BLUE' = 'RED';
      if (r < 0.32) {
        type = 'GREEN';
      } else if (r < 0.40) {
        type = 'BLUE';
      }

      const radius = type === 'RED' 
        ? 8 + Math.random() * 18 // Variable red sizes
        : 12; // Standard helper ball sizes

      const ballX = radius + Math.random() * (logicalWidth - radius * 2);
      const ballSpeed = state.baseBallSpeedMin + Math.random() * (state.baseBallSpeedMax - state.baseBallSpeedMin);

      state.balls.push({
        id: state.nextBallId++,
        x: ballX,
        y: -radius,
        radius,
        speed: ballSpeed,
        type,
        angle: Math.random() * Math.PI * 2,
        pulse: 0,
      });
    }

    // Update balls position & collisions
    for (let i = state.balls.length - 1; i >= 0; i--) {
      const b = state.balls[i];
      b.y += b.speed;
      b.angle += 0.02;
      b.pulse += 0.05;

      // Check boundary: off-screen
      if (b.y - b.radius > logicalHeight) {
        state.balls.splice(i, 1);
        continue;
      }

      // Check collision with Player (Square box vs Circle collider)
      const closestX = Math.max(player.x, Math.min(b.x, player.x + player.width));
      const closestY = Math.max(player.y, Math.min(b.y, player.y + player.height));
      const distX = b.x - closestX;
      const distY = b.y - closestY;
      const distance = Math.sqrt(distX * distX + distY * distY);

      if (distance < b.radius) {
        // Collision detected!
        if (b.type === 'RED') {
          // HIT RED (Damage)
          state.lives -= 1;
          state.screenShake = 18; // Trigger powerful shake
          createExplosion(b.x, b.y, '#ff0055', 22);
          audio.playDamage();

          if (state.lives <= 0) {
            onGameOver(state.score);
            audio.playGameOver();
          }
        } else if (b.type === 'GREEN') {
          // COLLECT GREEN (Score)
          state.score += 100;
          createExplosion(b.x, b.y, '#39ff14', 12);
          audio.playScore();
        } else if (b.type === 'BLUE') {
          // COLLECT BLUE (Speed Boost)
          state.speedBoostTimeLeft = 5000; // 5 seconds
          createExplosion(b.x, b.y, '#00f3ff', 16);
          audio.playSpeedBoost();
        }

        // Remove ball on collision
        state.balls.splice(i, 1);
      }
    }

    // 4. Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        state.particles.splice(i, 1);
      }
    }

    // Scroll vertical neon grid based on game speed
    state.gridOffset = (state.gridOffset + (state.speedBoostTimeLeft > 0 ? 3.5 : 1.8)) % 40;

    // Dampen screen shake
    if (state.screenShake > 0) {
      state.screenShake *= 0.9;
      if (state.screenShake < 0.5) state.screenShake = 0;
    }
  };

  // Canvas drawing / Rendering function
  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = gameStateRef.current;
    const player = playerRef.current;

    ctx.save();

    // Reset canvas transform & apply screen shake if active
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    if (state.screenShake > 0) {
      const dx = (Math.random() - 0.5) * state.screenShake;
      const dy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(dx, dy);
    }

    // 1. Draw Deep Cyberpunk Dark Background
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    // 2. Draw Scrolling Glowing Grid Lines (Neon Vibe)
    ctx.strokeStyle = 'rgba(26, 26, 46, 0.6)';
    ctx.lineWidth = 1;

    // Vertical grid lines
    const gridSpacing = 40;
    for (let x = 0; x < logicalWidth; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, logicalHeight);
      ctx.stroke();
    }

    // Scrolling Horizontal grid lines
    for (let y = state.gridOffset; y < logicalHeight; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(logicalWidth, y);
      ctx.stroke();
    }

    // Ambient top and bottom neon boundaries
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(logicalWidth, 4);
    ctx.moveTo(0, logicalHeight - 4);
    ctx.lineTo(logicalWidth, logicalHeight - 4);
    ctx.stroke();

    // 3. Draw Player Trail
    if (player.trail.length > 1) {
      const isBoosted = state.speedBoostTimeLeft > 0;
      ctx.save();
      for (let i = 0; i < player.trail.length - 1; i++) {
        const p1 = player.trail[i];
        const p2 = player.trail[i + 1];
        const ratio = i / player.trail.length;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineWidth = player.width * 0.7 * ratio;
        ctx.strokeStyle = isBoosted 
          ? `rgba(224, 80, 255, ${0.45 * ratio})` // Purple-pink speed trail
          : `rgba(0, 243, 255, ${0.35 * ratio})`; // Teal trail
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Draw Player Square (Neon Cyan)
    ctx.save();
    const isBoosted = state.speedBoostTimeLeft > 0;
    
    // Set neon bloom glow for active player
    ctx.shadowBlur = isBoosted ? 20 : 12;
    ctx.shadowColor = isBoosted ? '#e050ff' : '#00f3ff';
    ctx.fillStyle = isBoosted ? '#e050ff' : '#00f3ff';

    // Round corner square or standard square
    ctx.beginPath();
    const radius = 6; // Corner rounding radius
    const px = player.x;
    const py = player.y;
    const pw = player.width;
    const ph = player.height;
    
    ctx.moveTo(px + radius, py);
    ctx.lineTo(px + pw - radius, py);
    ctx.quadraticCurveTo(px + pw, py, px + pw, py + radius);
    ctx.lineTo(px + pw, py + ph - radius);
    ctx.quadraticCurveTo(px + pw, py + ph, px + pw - radius, py + ph);
    ctx.lineTo(px + radius, py + ph);
    ctx.quadraticCurveTo(px, py + ph, px, py + ph - radius);
    ctx.lineTo(px, py + radius);
    ctx.quadraticCurveTo(px, py, px + radius, py);
    ctx.closePath();
    ctx.fill();

    // Draw cyber-inner detailing core
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(player.x + 8, player.y + 8, player.width - 16, player.height - 16);
    ctx.restore();

    // 5. Draw Falling Balls (Neon Glowing)
    state.balls.forEach((b) => {
      ctx.save();
      
      // Determine neon color and style
      let ballColor = '';
      let glowColor = '';
      
      if (b.type === 'RED') {
        ballColor = '#ff0055';
        glowColor = 'rgba(255, 0, 85, 0.75)';
      } else if (b.type === 'GREEN') {
        ballColor = '#39ff14';
        glowColor = 'rgba(57, 255, 20, 0.75)';
      } else if (b.type === 'BLUE') {
        ballColor = '#00f3ff';
        glowColor = 'rgba(0, 243, 255, 0.75)';
      }

      ctx.shadowBlur = 15 + Math.sin(b.pulse) * 4;
      ctx.shadowColor = ballColor;

      // Outer pulsing neon ring
      ctx.strokeStyle = ballColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const currentRadius = b.radius + Math.sin(b.pulse) * 1.5;
      ctx.arc(b.x, b.y, currentRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner glowing core
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Draw specialized detailing per type
      if (b.type === 'GREEN') {
        // Crosshair or gem detail
        ctx.strokeStyle = ballColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x - b.radius * 0.8, b.y);
        ctx.lineTo(b.x + b.radius * 0.8, b.y);
        ctx.moveTo(b.x, b.y - b.radius * 0.8);
        ctx.lineTo(b.x, b.y + b.radius * 0.8);
        ctx.stroke();
      } else if (b.type === 'RED') {
        // Red spikes or threat lines
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          const sx = b.x + Math.cos(a + b.angle) * (b.radius * 0.5);
          const sy = b.y + Math.sin(a + b.angle) * (b.radius * 0.5);
          const ex = b.x + Math.cos(a + b.angle) * (b.radius * 1.1);
          const ey = b.y + Math.sin(a + b.angle) * (b.radius * 1.1);
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
        }
        ctx.stroke();
      } else if (b.type === 'BLUE') {
        // Speed ring lines around boost ball
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 1.6, b.angle, b.angle + Math.PI);
        ctx.stroke();
      }

      ctx.restore();
    });

    // 6. Draw Explosion Particles
    state.particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore(); // Restore from shake translation
  };

  return (
    <div className="relative w-full aspect-[3/4] flex justify-center items-center rounded-2xl overflow-hidden border border-slate-800 shadow-[0_0_40px_rgba(10,10,20,0.8)] bg-slate-950">
      <canvas
        ref={canvasRef}
        width={logicalWidth}
        height={logicalHeight}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full max-h-[75vh] md:max-h-[85vh] block cursor-crosshair select-none bg-slate-950"
        id="color-dodge-canvas"
      />
    </div>
  );
}
