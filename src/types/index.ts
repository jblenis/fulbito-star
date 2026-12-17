export type Position = 'ARQ' | 'DEF' | 'MED' | 'DEL';

export type MatchFormat = 5 | 7;

export interface Venue {
  id: string;
  name: string;
  address?: string;
  notes?: string;
}

export interface Player {
  id: string;
  name: string;
  nickname?: string;
  avatarUrl?: string;
  positions: Position[];
  baseRating: number; // 1 to 10
  active: boolean;
  createdAt: string;
}

export interface PlayerMatchEntry {
  playerId: string;
  team: 'A' | 'B';
  score: number; // 1 to 10 (0.5 steps)
  goals?: number;
  assists?: number;
  isMvp?: boolean;
}

export type MatchStatus = 'pending' | 'finished';
export type MatchResult = 'A' | 'B' | 'DRAW';

export interface Match {
  id: string;
  date: string; // ISO YYYY-MM-DD
  venueId: string;
  format: MatchFormat;
  status: MatchStatus;
  result?: MatchResult;
  entries: PlayerMatchEntry[];
  notes?: string;
}

export interface GroupSettings {
  groupName: string;
  minMatchesForAutoRating: number; // default: 10
}

export interface PlayerStats {
  player: Player;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  winRate: number; // 0 - 100
  avgScore: number; // 0 - 10
  totalScore: number;
  goals: number;
  assists: number;
  mvpCount: number;
  hasEnoughForSuggestion: boolean;
  suggestedRating: number | null;
  hasPendingSuggestion: boolean;
}

export interface TeamMetrics {
  teamA: Player[];
  teamB: Player[];
  sumA: number;
  sumB: number;
  avgA: number;
  avgB: number;
  avgDiff: number;
  balancePercent: number;
  positionsA: Record<Position, number>;
  positionsB: Record<Position, number>;
}
