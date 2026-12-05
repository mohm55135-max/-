export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface GridPoint {
  x: number;
  y: number;
}

export type OrbType = 'NORMAL' | 'GOLDEN' | 'FROST' | 'HAZARD';

export interface Orb {
  id: string;
  x: number;
  y: number;
  type: OrbType;
  points: number;
  progressValue: number;
  spawnedAt: number;
  expiresAt?: number;
}

export interface PortalPair {
  id: string;
  a: GridPoint;
  b: GridPoint;
  color: string;
  glow: string;
}

export interface StageTheme {
  floorBg: string;
  gridLine: string;
  wallColor: string;
  wallBorder: string;
  accentColor: string;
  snakeHead: string;
  snakeBodyStart: string;
  snakeBodyEnd: string;
}

export interface StageConfig {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  targetOrbs: number;
  tickMs: number;
  obstacles: GridPoint[];
  portals: PortalPair[];
  allowGolden: boolean;
  allowFrost: boolean;
  allowHazard: boolean;
  maxSimultaneousOrbs: number;
  theme: StageTheme;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type CrashReason = 'WALL' | 'OBSTACLE' | 'SELF' | 'HAZARD';

export interface StageProgress {
  bestScore: number;
  stars: number; // 0 to 3
  completed: boolean;
}

export interface SaveData {
  unlockedStage: number;
  totalBestScore: number;
  stages: Record<number, StageProgress>;
  soundEnabled: boolean;
}
