/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GameStatus = 'START' | 'PLAYING' | 'GAMEOVER' | 'PAUSED';

export interface Ball {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  type: 'RED' | 'GREEN' | 'BLUE';
  angle: number; // For rotating shapes/glowing effects
  pulse: number; // For pulsing size
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  color: string;
  trail: { x: number; y: number }[];
}
