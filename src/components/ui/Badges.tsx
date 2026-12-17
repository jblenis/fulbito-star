import React from 'react';
import { Award, Medal, Shield, Shirt, Trophy } from 'lucide-react';
import { Position } from '../../types';

const POSITION_STYLES: Record<Position, string> = {
  ARQ: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  DEF: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  MED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  DEL: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const POSITION_LABELS: Record<Position, string> = {
  ARQ: 'Arquero',
  DEF: 'Defensor',
  MED: 'Mediocampista',
  DEL: 'Delantero',
};

export const ALL_POSITIONS: Position[] = ['ARQ', 'DEF', 'MED', 'DEL'];

export const PositionBadge: React.FC<{
  position: Position;
  size?: 'xs' | 'sm';
}> = ({ position, size = 'xs' }) => {
  const sizeClass =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[10px] leading-none'
      : 'px-2 py-0.5 text-xs leading-tight';

  return (
    <span
      className={`inline-flex items-center rounded border font-semibold tracking-wider uppercase ${POSITION_STYLES[position]} ${sizeClass}`}
      title={POSITION_LABELS[position]}
    >
      {position}
    </span>
  );
};

export const TeamJerseyBadge: React.FC<{
  team: 'A' | 'B';
  compact?: boolean;
}> = ({ team, compact = false }) => {
  const isA = team === 'A';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        isA
          ? 'bg-zinc-100 text-zinc-900 border-zinc-300 shadow-sm'
          : 'bg-zinc-900 text-zinc-100 border-zinc-700 shadow-sm'
      }`}
    >
      <Shirt className={`h-3.5 w-3.5 ${isA ? 'fill-white text-zinc-800' : 'fill-zinc-800 text-zinc-300'}`} />
      {compact ? (isA ? 'Eq. A' : 'Eq. B') : isA ? 'Equipo A · Claro' : 'Equipo B · Oscuro'}
    </span>
  );
};

export const RankMedal: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40"
        title="1° Puesto"
      >
        <Trophy className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-300/20 text-slate-200 ring-1 ring-slate-300/40"
        title="2° Puesto"
      >
        <Medal className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/40"
        title="3° Puesto"
      >
        <Award className="h-3.5 w-3.5" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center text-xs font-medium text-zinc-500 tabular-nums">
      {rank}
    </span>
  );
};

export const RatingBadge: React.FC<{
  value: number;
  variant?: 'default' | 'emerald' | 'suggested';
}> = ({ value, variant = 'default' }) => {
  const styles =
    variant === 'emerald'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : variant === 'suggested'
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-zinc-800/80 text-zinc-200 border-zinc-700';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums ${styles}`}
    >
      <Shield className="h-3 w-3 opacity-75" />
      {value.toFixed(1)}
    </span>
  );
};
