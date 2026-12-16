export interface GameLog {
  message: string;
  type: GameLogType;
  timestamp?: string;
}

export type ParsedGameLog = Pick<GameLog, 'timestamp' | 'type'> & {
  message: string | string[];
};

export const GameLogTypes = {
  INFO: 'info',
  ERROR: 'error',
  WARNING: 'warning',
  SUCCESS: 'success',
} as const;

export type GameLogType = (typeof GameLogTypes)[keyof typeof GameLogTypes];
