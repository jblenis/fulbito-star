import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Edit3,
  Loader2,
  MapPin,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { Match, MatchFormat, Player, Venue } from '../types';
import { PositionBadge, TeamJerseyBadge } from './ui/Badges';

interface MatchHistoryProps {
  matches: Match[];
  players: Player[];
  venues: Venue[];
  isAdminAuthenticated: boolean;
  onLoadResult: (match: Match) => void;
  onEditMatch: (match: Match) => void;
  onDeleteMatch: (matchId: string) => Promise<void>;
}

export const MatchHistory: React.FC<MatchHistoryProps> = ({
  matches,
  players,
  venues,
  isAdminAuthenticated,
  onLoadResult,
  onEditMatch,
  onDeleteMatch,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'finished' | 'pending'>('ALL');
  const [formatFilter, setFormatFilter] = useState<'ALL' | MatchFormat>('ALL');
  const [venueFilter, setVenueFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(
    matches[0]?.id ?? null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const playerMap = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players]
  );
  const venueMap = useMemo(
    () => new Map(venues.map((v) => [v.id, v])),
    [venues]
  );

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (formatFilter !== 'ALL' && m.format !== formatFilter) return false;
      if (venueFilter !== 'ALL' && m.venueId !== venueFilter) return false;
      return true;
    });
  }, [matches, statusFilter, formatFilter, venueFilter]);

  const handleDelete = async (matchId: string) => {
    setDeletingId(matchId);
    try {
      await onDeleteMatch(matchId);
    } finally {
      setDeletingId(null);
    }
  };

  const formatResultBadge = (match: Match) => {
    if (match.status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
          Próximo / Pendiente
        </span>
      );
    }
    if (match.result === 'DRAW') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-zinc-600 bg-zinc-800 px-2.5 py-0.5 text-xs font-semibold text-zinc-200">
          Empate
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
        <Trophy className="h-3 w-3" />
        Ganó Equipo {match.result}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'finished', 'pending'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                statusFilter === st
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {st === 'ALL' ? 'Todos' : st === 'finished' ? 'Finalizados' : 'Pendientes'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-zinc-950 p-0.5 border border-zinc-800">
            {(['ALL', 5, 7] as const).map((fmt) => (
              <button
                key={String(fmt)}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                  formatFilter === fmt
                    ? 'bg-zinc-800 text-emerald-300'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {fmt === 'ALL' ? 'F5/F7' : `F${fmt}`}
              </button>
            ))}
          </div>

          <select
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
            aria-label="Filtrar historial por cancha"
          >
            <option value="ALL">Todas las sedes</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Match List */}
      {filteredMatches.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-500">
          No hay partidos registrados que coincidan con el filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMatches.map((match) => {
            const venue = venueMap.get(match.venueId);
            const isExpanded = expandedId === match.id;
            const teamA = match.entries.filter((e) => e.team === 'A');
            const teamB = match.entries.filter((e) => e.team === 'B');
            const isDeleting = deletingId === match.id;

            const avgA =
              teamA.length > 0
                ? teamA.reduce((s, e) => s + e.score, 0) / teamA.length
                : 0;
            const avgB =
              teamB.length > 0
                ? teamB.reduce((s, e) => s + e.score, 0) / teamB.length
                : 0;

            return (
              <div
                key={match.id}
                className={`overflow-hidden rounded-xl border transition ${
                  match.status === 'pending'
                    ? 'border-amber-500/35 bg-zinc-900/90'
                    : 'border-zinc-800/90 bg-zinc-900/75'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId((prev) => (prev === match.id ? null : match.id))
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-zinc-800/30"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-white tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                        {match.date}
                      </span>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] font-bold text-zinc-300 tabular-nums">
                        F{match.format}
                      </span>
                      {formatResultBadge(match)}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span className="truncate font-medium text-zinc-300">
                        {venue?.name ?? 'Cancha sin asignar'}
                      </span>
                      {venue?.address && (
                        <span className="hidden truncate text-zinc-500 sm:inline">
                          · {venue.address}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {match.status === 'finished' && (
                      <div className="hidden text-right text-xs tabular-nums sm:block">
                        <div className="text-zinc-400">Prom. Equipo</div>
                        <div className="font-semibold text-zinc-200">
                          A {avgA.toFixed(1)} · B {avgB.toFixed(1)}
                        </div>
                      </div>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-zinc-400" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-zinc-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-zinc-800/80 bg-zinc-950/40 p-4 space-y-4">
                    {match.notes && (
                      <p className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-300 italic">
                        “{match.notes}”
                      </p>
                    )}

                    <div className="grid gap-3 md:grid-cols-2">
                      {(['A', 'B'] as const).map((teamKey) => {
                        const list = teamKey === 'A' ? teamA : teamB;
                        const isWinner =
                          match.status === 'finished' && match.result === teamKey;
                        const teamAvg = teamKey === 'A' ? avgA : avgB;

                        return (
                          <div
                            key={teamKey}
                            className={`rounded-xl border p-3 ${
                              isWinner
                                ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
                                : 'border-zinc-800/80 bg-zinc-900/50'
                            }`}
                          >
                            <div className="mb-2.5 flex items-center justify-between">
                              <TeamJerseyBadge team={teamKey} />
                              {match.status === 'finished' && (
                                <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                                  Prom: <strong className="text-white">{teamAvg.toFixed(2)}</strong>
                                </span>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              {list.map((entry) => {
                                const p = playerMap.get(entry.playerId);
                                return (
                                  <div
                                    key={entry.playerId}
                                    className="flex items-center justify-between gap-2 rounded-lg bg-zinc-950/60 px-2.5 py-1.5 text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="truncate font-medium text-zinc-200">
                                        {p ? p.nickname || p.name : 'Jugador eliminado'}
                                      </span>
                                      {p?.positions[0] && (
                                        <PositionBadge position={p.positions[0]} />
                                      )}
                                      {entry.isMvp && (
                                        <span
                                          className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1 py-0.5 text-[10px] font-bold text-amber-300"
                                          title="MVP del partido"
                                        >
                                          <Star className="h-2.5 w-2.5 fill-amber-300" />
                                          MVP
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                      {(entry.goals ?? 0) > 0 && (
                                        <span className="text-[11px] text-emerald-400">
                                          ⚽ {entry.goals}
                                        </span>
                                      )}
                                      {(entry.assists ?? 0) > 0 && (
                                        <span className="text-[11px] text-sky-400">
                                          🅰 {entry.assists}
                                        </span>
                                      )}
                                      {match.status === 'finished' ? (
                                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-bold text-white">
                                          {entry.score.toFixed(1)}
                                        </span>
                                      ) : (
                                        <span className="text-[11px] text-zinc-500">
                                          Niv {p?.baseRating.toFixed(1) ?? '—'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Acciones visibles únicamente cuando el Admin está autenticado */}
                    {isAdminAuthenticated && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {match.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onLoadResult(match)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            Cargar resultado y notas
                          </button>
                        )}
                        {match.status === 'finished' && (
                          <button
                            type="button"
                            onClick={() => onEditMatch(match)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Editar partido
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDelete(match.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
