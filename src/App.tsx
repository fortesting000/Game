/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GameStatus } from './types';
import GameCanvas from './components/GameCanvas';
import VirtualJoystick from './components/VirtualJoystick';
import { audio } from './utils/audio';
import {
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Trophy,
  Clock,
  Heart,
  Zap,
  Sparkles,
  Gamepad2,
  Keyboard,
  Move,
  Pause,
  HelpCircle,
} from 'lucide-react';

export default function App() {
  const [status, setStatus] = useState<GameStatus>('START');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [time, setTime] = useState(0);
  const [level, setLevel] = useState(1);
  const [speedBoostTime, setSpeedBoostTime] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [soundMuted, setSoundMuted] = useState(false);
  const [controlType, setControlType] = useState<'keyboard' | 'joystick' | 'drag'>('keyboard');
  const [joystickDelta, setJoystickDelta] = useState({ x: 0, y: 0 });
  const [levelUpBanner, setLevelUpBanner] = useState<{ active: boolean; level: number }>({
    active: false,
    level: 1,
  });

  // Detect mobile and automatically switch control type to drag/joystick
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
      if (isMobile) {
        setControlType('drag'); // Drag is default and super intuitive for touch
      }

      // Load high score
      const storedHighScore = localStorage.getItem('color_dodge_highscore');
      if (storedHighScore) {
        setHighScore(parseInt(storedHighScore, 10));
      }

      // Load sound preference
      setSoundMuted(audio.isMuted());
    }
  }, []);

  // Sync high score when score updates
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('color_dodge_highscore', String(score));
    }
  }, [score, highScore]);

  // Handle Level Up Banner animation
  const handleLevelUp = (newLevel: number) => {
    setLevelUpBanner({ active: true, level: newLevel });
    setTimeout(() => {
      setLevelUpBanner((prev) => (prev.level === newLevel ? { ...prev, active: false } : prev));
    }, 2200);
  };

  const toggleMute = () => {
    const nextMute = !soundMuted;
    setSoundMuted(nextMute);
    audio.setMuted(nextMute);
    audio.playClick();
  };

  const handleStartGame = () => {
    audio.playClick();
    setStatus('PLAYING');
  };

  const handlePauseToggle = () => {
    audio.playClick();
    setStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
  };

  const handleGameOver = (finalScore: number) => {
    setStatus('GAMEOVER');
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans flex flex-col items-center justify-between p-4 selection:bg-cyan-500 selection:text-black">
      
      {/* Background Decor Lights */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-900/10 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-900/10 blur-[120px] pointer-events-none" />

      {/* TOP HEADER STATUS ROW */}
      <header className="w-full max-w-5xl flex items-center justify-between mb-2 z-10 border-b border-slate-900 pb-3" id="app-header">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(0,243,255,0.4)]">
            <Sparkles className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-400">
              COLOR DODGE
            </h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-widest uppercase">Cyber Neon Edition</p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-3">
          {/* High Score Capsule */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-amber-500/30 text-amber-400 text-xs font-mono">
            <Trophy className="w-3.5 h-3.5" />
            <span className="text-slate-500 uppercase tracking-wider text-[9px]">Best:</span>
            <span className="font-bold">{highScore}</span>
          </div>

          {/* Sound Mute Button */}
          <button
            onClick={toggleMute}
            className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-all duration-200 ${
              soundMuted
                ? 'bg-slate-900/40 border-slate-800 text-slate-500 hover:text-slate-400 hover:border-slate-700'
                : 'bg-cyan-950/20 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10'
            }`}
            title={soundMuted ? 'Unmute SFX' : 'Mute SFX'}
            id="sound-toggle"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="w-full max-w-5xl flex-1 flex flex-col lg:flex-row items-center justify-center gap-6 my-auto z-10" id="game-main-layout">
        
        {/* LEFT COLUMN: THE ACTIVE CANVAS VIEWER WITH HUDS */}
        <div className="relative w-full max-w-[450px] flex-shrink-0 flex flex-col items-center">
          
          {/* IN-GAME HUD LAYOUT (Floating absolute overlays on canvas) */}
          {status === 'PLAYING' || status === 'PAUSED' ? (
            <div className="absolute top-3 left-3 right-3 flex justify-between items-center z-20 pointer-events-none" id="ingame-hud">
              
              {/* Score / Level Info */}
              <div className="flex flex-col gap-1 px-3 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-slate-800/80 shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <span className="text-[9px] uppercase tracking-wider font-mono text-slate-500">Score</span>
                <span className="text-lg font-bold font-mono text-cyan-400 leading-none">{score}</span>
                <div className="h-[1px] bg-slate-800/80 my-0.5" />
                <span className="text-[10px] font-mono text-slate-400">Lv.{level}</span>
              </div>

              {/* Center speed boost status bar */}
              {speedBoostTime > 0 && (
                <div className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-950/90 backdrop-blur-md border border-purple-500/40 animate-pulse shadow-[0_0_15px_rgba(224,80,255,0.2)]">
                  <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-mono text-purple-300 font-bold">
                    <Zap className="w-3 h-3 text-purple-400" />
                    <span>HYPER SPEED</span>
                  </div>
                  <div className="w-20 h-1.5 bg-purple-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-400 to-pink-500 transition-all duration-100 ease-linear"
                      style={{ width: `${(speedBoostTime / 5) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Status and Action Controls */}
              <div className="flex items-center gap-2 pointer-events-auto">
                {/* Timer display */}
                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-slate-800/80 font-mono text-xs">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formatTime(time)}</span>
                </div>

                {/* Pause toggle button */}
                <button
                  onClick={handlePauseToggle}
                  className="w-8 h-8 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                  id="pause-button"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Floating Lives Hearts (absolute top left nested to avoid grid overlap) */}
              <div className="absolute top-14 right-0 flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-950/85 backdrop-blur-md border border-slate-800/80 mt-1">
                {[1, 2, 3].map((heartIndex) => (
                  <Heart
                    key={heartIndex}
                    className={`w-3.5 h-3.5 transition-all duration-300 ${
                      heartIndex <= lives
                        ? 'text-rose-500 fill-rose-500 filter drop-shadow-[0_0_3px_rgba(244,63,94,0.6)] animate-pulse'
                        : 'text-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* LEVEL UP FLASH BANNER */}
          {levelUpBanner.active && (
            <div className="absolute inset-x-0 top-[28%] flex flex-col items-center justify-center z-30 pointer-events-none" id="level-up-banner">
              <div className="px-6 py-3 bg-cyan-950/90 backdrop-blur-lg border-y-2 border-cyan-400 text-center shadow-[0_0_30px_rgba(0,243,255,0.3)] animate-bounce">
                <span className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase">DIFFICULTY UP</span>
                <h3 className="text-2xl font-black text-white tracking-tight">LEVEL {levelUpBanner.level}</h3>
                <p className="text-[10px] text-cyan-300/80 font-mono mt-0.5">SPEED AND SPAWN INCREASED</p>
              </div>
            </div>
          )}

          {/* MAIN GAME OVERLAY SCREENS */}
          {status === 'START' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 rounded-2xl border border-slate-800" id="start-overlay">
              <div className="text-center max-w-sm mb-6 animate-fade-in">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/20 text-cyan-400 text-[10px] font-mono tracking-widest uppercase mb-3 shadow-[0_0_10px_rgba(0,243,255,0.05)]">
                  <Gamepad2 className="w-3 h-3" /> Classic Arcade Mode
                </div>
                <h2 className="text-3xl font-black tracking-tight text-white mb-2 leading-none">
                  COLOR <span className="text-cyan-400 shadow-cyan-500/50">DODGE</span>
                </h2>
                <p className="text-slate-400 text-xs">
                  Steer the glowing cyber core. Dodge threats, gather energy modules, and beat the progression system.
                </p>
              </div>

              {/* Target Guides Grid */}
              <div className="w-full max-w-sm grid grid-cols-1 gap-2.5 mb-6 text-xs bg-slate-900/40 p-3 rounded-xl border border-slate-800/50">
                <div className="flex items-center gap-3 bg-slate-950/40 p-2 rounded-lg border border-red-500/10">
                  <div className="w-5 h-5 rounded-full bg-red-500/20 border border-red-500 flex items-center justify-center shadow-[0_0_8px_rgba(239,68,68,0.4)]">
                    <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-red-400">RED THREATS</p>
                    <p className="text-[10px] text-slate-500">DODGE! Lowers cyber core energy (Lose 1 Life).</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-slate-950/40 p-2 rounded-lg border border-green-500/10">
                  <div className="w-5 h-5 rounded-full bg-green-500/20 border border-green-500 flex items-center justify-center shadow-[0_0_8px_rgba(34,197,94,0.4)]">
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-green-400">GREEN CRYSTALS</p>
                    <p className="text-[10px] text-slate-500">COLLECT! Boosts high score (+100 Points).</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-slate-950/40 p-2 rounded-lg border border-blue-500/10">
                  <div className="w-5 h-5 rounded-full bg-blue-500/20 border border-blue-500 flex items-center justify-center shadow-[0_0_8px_rgba(59,130,246,0.4)]">
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-blue-400">BLUE PULSERS</p>
                    <p className="text-[10px] text-slate-500">HYPER CHARGE! Accelerates move speed for 5 seconds.</p>
                  </div>
                </div>
              </div>

              {/* Start Button */}
              <button
                onClick={handleStartGame}
                className="w-full max-w-xs py-3.5 rounded-xl font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-blue-600 text-black hover:from-cyan-400 hover:to-blue-500 shadow-[0_0_25px_rgba(0,243,255,0.45)] hover:shadow-[0_0_35px_rgba(0,243,255,0.6)] active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer"
                id="start-button-overlay"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>INITIATE SYSTEM</span>
              </button>
            </div>
          )}

          {status === 'PAUSED' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-md p-6 rounded-2xl border border-slate-800" id="pause-overlay">
              <div className="text-center mb-6">
                <span className="inline-block px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-mono uppercase tracking-widest mb-3">
                  SYSTEM HOLD
                </span>
                <h3 className="text-3xl font-black tracking-tight text-cyan-400 mb-1">GAME PAUSED</h3>
                <p className="text-slate-500 text-xs font-mono">Cyber core state frozen</p>
              </div>

              <button
                onClick={handlePauseToggle}
                className="w-full max-w-xs py-3 rounded-xl bg-cyan-500 text-black font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:bg-cyan-400 active:scale-95 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
                id="resume-button"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>RESUME SESSION</span>
              </button>
            </div>
          )}

          {status === 'GAMEOVER' && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 animate-fade-in" id="game-over-overlay">
              <div className="text-center mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/30 border border-red-500/30 text-red-500 text-[10px] font-mono tracking-widest uppercase mb-3 shadow-[0_0_10px_rgba(239,68,68,0.1)]">
                  CRITICAL ERASURE
                </div>
                <h2 className="text-3xl font-black tracking-tight text-red-500 mb-1 leading-none filter drop-shadow-[0_0_8px_rgba(239,68,68,0.3)]">
                  GAME OVER
                </h2>
                <p className="text-slate-400 text-xs">All core defenses depleted.</p>
              </div>

              {/* Scoring Dashboard */}
              <div className="w-full max-w-xs bg-slate-900/50 border border-slate-800/80 p-4 rounded-xl flex flex-col gap-3 mb-6">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 uppercase font-mono">Final Score</span>
                  <span className="text-xl font-bold font-mono text-cyan-400">{score}</span>
                </div>
                <div className="w-full h-[1px] bg-slate-800" />
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 uppercase font-mono">Survival Time</span>
                  <span className="font-bold font-mono text-slate-300">{formatTime(time)}</span>
                </div>
                <div className="w-full h-[1px] bg-slate-800" />
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 uppercase font-mono">Max Difficulty</span>
                  <span className="font-bold font-mono text-purple-400">Level {level}</span>
                </div>
                <div className="w-full h-[1px] bg-slate-800" />
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 uppercase font-mono">Personal Best</span>
                  <span className="font-bold font-mono text-amber-400 flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    {highScore}
                  </span>
                </div>
              </div>

              {/* Retry Button */}
              <button
                onClick={handleStartGame}
                className="w-full max-w-xs py-3 rounded-xl font-bold uppercase tracking-wider bg-gradient-to-r from-red-500 to-pink-600 text-white hover:from-red-400 hover:to-pink-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] active:scale-95 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
                id="restart-button"
              >
                <RotateCcw className="w-4 h-4" />
                <span>REBOOT SESSION</span>
              </button>
            </div>
          )}

          {/* Core Game Canvas */}
          <GameCanvas
            status={status}
            onStateChange={(state) => {
              setScore(state.score);
              setLives(state.lives);
              setTime(state.time);
              setLevel(state.level);
              setSpeedBoostTime(state.speedBoostTime);
            }}
            onGameOver={handleGameOver}
            onLevelUp={handleLevelUp}
            controlType={controlType}
            joystickDelta={joystickDelta}
            touchDirections={{ left: false, right: false, up: false, down: false }}
          />
        </div>

        {/* RIGHT COLUMN: DYNAMIC DESKTOP DASHBOARD PANEL */}
        <div className="w-full lg:max-w-[400px] flex flex-col gap-4 self-stretch justify-between" id="right-dashboard-panel">
          
          {/* Cybernetic Information Terminal */}
          <div className="flex-1 rounded-2xl bg-slate-900/30 border border-slate-800/80 p-5 flex flex-col justify-between shadow-[inset_0_0_25px_rgba(255,255,255,0.02)]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <HelpCircle className="w-4 h-4 text-cyan-400" />
                <span className="text-xs uppercase tracking-widest font-mono text-cyan-400 font-bold">Terminal Stats & Manual</span>
              </div>

              {/* Speed Boost Banner helper */}
              {status === 'PLAYING' && speedBoostTime > 0 ? (
                <div className="p-3 bg-purple-950/20 border border-purple-500/20 rounded-xl flex items-center gap-3 animate-pulse">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400 shadow-[0_0_8px_rgba(224,80,255,0.3)]">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-purple-300">CORE OVERDRIVE ACTIVE</h4>
                    <p className="text-[10px] text-purple-400/80">Speed boosted by +60%! Clear path fast.</p>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl flex items-center gap-3 text-slate-400">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold">COSMIC SECTOR {level}</h4>
                    <p className="text-[10px] text-slate-500">Dodge falling asteroids. Grab solar power.</p>
                  </div>
                </div>
              )}

              {/* Responsive instructions */}
              <div className="space-y-2 text-xs text-slate-400">
                <p className="font-semibold text-white">How to Play:</p>
                <p>1. Move the cyber core block to dodge dangerous red items.</p>
                <p>2. Keep alive by grabbing green items to earn points and level up.</p>
                <p>3. Capture blue items for a rapid move boost.</p>
                <p>4. Progression speeds up every 15 seconds. Try to survive as long as possible!</p>
              </div>
            </div>

            {/* CONTROLLER SWITCHER CONTAINER */}
            <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 block">Select Steering System</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    audio.playClick();
                    setControlType('keyboard');
                  }}
                  className={`py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                    controlType === 'keyboard'
                      ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(0,243,255,0.1)]'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-300'
                  }`}
                  id="ctrl-keyboard"
                >
                  <Keyboard className="w-4 h-4" />
                  <span className="text-[9px] font-semibold tracking-wider uppercase font-mono">WASD</span>
                </button>

                <button
                  onClick={() => {
                    audio.playClick();
                    setControlType('joystick');
                  }}
                  className={`py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                    controlType === 'joystick'
                      ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(0,243,255,0.1)]'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-300'
                  }`}
                  id="ctrl-joystick"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span className="text-[9px] font-semibold tracking-wider uppercase font-mono">Joystick</span>
                </button>

                <button
                  onClick={() => {
                    audio.playClick();
                    setControlType('drag');
                  }}
                  className={`py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer ${
                    controlType === 'drag'
                      ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(0,243,255,0.1)]'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-300'
                  }`}
                  id="ctrl-drag"
                >
                  <Move className="w-4 h-4" />
                  <span className="text-[9px] font-semibold tracking-wider uppercase font-mono">Drag</span>
                </button>
              </div>
            </div>
          </div>

          {/* BOTTOM INTERACTIVE INTERFACE (Shown on Mobile or when selected) */}
          <div className="flex justify-center items-center py-4 bg-slate-900/10 border border-slate-800/40 rounded-2xl h-40">
            {controlType === 'joystick' ? (
              <VirtualJoystick onChange={(delta) => setJoystickDelta(delta)} />
            ) : controlType === 'drag' ? (
              <div className="text-center text-xs text-slate-500 font-mono px-6 py-4 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
                <Move className="w-6 h-6 mx-auto mb-2 text-cyan-400/40 animate-pulse" />
                <p>Drag or Slide your finger directly on the game screen to steer the core instantly.</p>
              </div>
            ) : (
              <div className="text-center text-xs text-slate-500 font-mono px-6 py-4 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
                <Keyboard className="w-6 h-6 mx-auto mb-2 text-cyan-400/40 animate-pulse" />
                <p>Use Arrow Keys or WASD keys on your keyboard to navigate the cyber space.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="w-full text-center text-[10px] font-mono text-slate-600 mt-6 pt-3 border-t border-slate-900 z-10" id="app-footer">
        COLOR DODGE • DESIGNED WITH HIGHCONTRAST GLOW EFFECTS • AUTONOMOUS WEB AUDIO SYNTH • 60 FPS CANVAS
      </footer>
    </div>
  );
}
