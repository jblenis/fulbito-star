import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowUp,
  ArrowDown,
  Calendar,
  ChevronRight,
  MapPin,
  Search,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  GroupSettings,
  Match,
  Player,
  PlayerStats,
  Position,
  Venue,
} from '../types';
import { calculatePlayerStats } from '../utils/statsCalculator';
import {
  ALL_POSITIONS,
  PositionBadge,
  RankMedal,
  RatingBadge,
  TeamJerseyBadge,
} from './ui/Badges';

type SortKey =
  | 'rank'
  | 'name'
  | 'pj'
  | 'pg'
  | 'pe'
  | 'pp'
  | 'winRate'
  | 'avgScore'
  | 'baseRating';

interface StandingsTableProps {
  players: Player[];
  matches: Match[];
  venues: Venue[];
  settings: GroupSettings;
  isAdminAuthenticated: boolean;
  onGoToHistory: () => void;
  onGoToTeamBuilder: () => void;
}

export const StandingsTable: React.FC<StandingsTableProps> = ({
  players,
  matches,
  venues,
  settings,
  isAdminAuthenticated,
  onGoToHistory,
  onGoToTeamBuilder,
}) => {
  const [search, setSearch] = useState('');
  const [positionFilter, setPositionFilter] = useState<Position | 'ALL'>('ALL');
  const [venueFilter, setVenueFilter] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('winRate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const finishedMatches = useMemo(
    () => matches.filter((m) => m.status === 'finished'),
    [matches]
  );
  const pendingMatches = useMemo(
    () => matches.filter((m) => m.status === 'pending'),
    [matches]
  );

  const rawStats = useMemo(
    () =>
      calculatePlayerStats(players, matches, settings, {
        venueId: venueFilter === 'ALL' ? undefined : venueFilter,
      }),
    [players, matches, settings, venueFilter]
  );

  const rankedStats = useMemo(() => {
    const sortedForRank = [...rawStats].sort((a, b) => {
      if (b.pj === 0 && a.pj > 0) return -1;
      if (a.pj === 0 && b.pj > 0) return 1;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      if (b.pg !== a.pg) return b.pg - a.pg;
      if (b.avgScore !== a.avgScore) return b.avgScore - a.avgScore;
      return b.player.baseRating - a.player.baseRating;
    });

    return sortedForRank.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  }, [rawStats]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = rankedStats.filter((row) => {
      const matchesQuery =
        !q ||
        row.player.name.toLowerCase().includes(q) ||
        (row.player.nickname?.toLowerCase().includes(q) ?? false);

      const matchesPos =
        positionFilter === 'ALL' || row.player.positions.includes(positionFilter);

      return matchesQuery && matchesPos;
    });

    filtered.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'rank':
          return (a.rank - b.rank) * dir;
        case 'name':
          return a.player.name.localeCompare(b.player.name) * dir;
        case 'pj':
          return (a.pj - b.pj) * dir;
        case 'pg':
          return (a.pg - b.pg) * dir;
        case 'pe':
          return (a.pe - b.pe) * dir;
        case 'pp':
          return (a.pp - b.pp) * dir;
        case 'winRate':
          if (a.winRate !== b.winRate) return (a.winRate - b.winRate) * dir;
          return (a.pg - b.pg) * dir;
        case 'avgScore':
          return (a.avgScore - b.avgScore) * dir;
        case 'baseRating':
          return (a.player.baseRating - b.player.baseRating) * dir;
        default:
          return 0;
      }
    });

    return filtered;
  }, [rankedStats, search, positionFilter, sortKey, sortDir]);

  const leader = rankedStats[0];

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'rank' ? 'asc' : 'desc');
    }
  };

  const selectedPlayerStats: (PlayerStats & { rank: number }) | undefined =
    useMemo(
      () => rankedStats.find((s) => s.player.id === selectedPlayerId),
      [rankedStats, selectedPlayerId]
    );

  const selectedPlayerMatches = useMemo(() => {
    if (!selectedPlayerId) return [];
    return finishedMatches
      .filter((m) => m.entries.some((e) => e.playerId === selectedPlayerId))
      .slice(0, 8);
  }, [finishedMatches, selectedPlayerId]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowDownUp className="h-3 w-3 opacity-35" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-emerald-400" />
    ) : (
      <ArrowDown className="h-3 w-3 text-emerald-400" />
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Partidos</span>
            <Calendar className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-white tabular-nums">
              {finishedMatches.length}
            </span>
            {pendingMatches.length > 0 && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 tabular-nums">
                +{pendingMatches.length} pend.
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Plantel Activo</span>
            <Users className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-white tabular-nums">
            {players.filter((p) => p.active).length}
          </div>
        </div>

        <div className="col-span-2 rounded-xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-zinc-900/80 to-zinc-900/90 p-3">
          <div className="flex items-center justify-between text-xs text-amber-300/90">
            <span className="font-medium">Líder de la Tabla</span>
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
          </div>
          {leader && leader.pj > 0 ? (
            <div className="mt-1 flex items-center justify-between gap-2">
              <div className="truncate">
                <span className="text-base font-bold text-white">
                  {leader.player.nickname || leader.player.name}
                </span>
                <span className="ml-2 text-xs text-zinc-400 tabular-nums">
                  {leader.winRate.toFixed(0)}% Vic · Prom {leader.avgScore.toFixed(1)}
                </span>
              </div>
              <RatingBadge value={leader.player.baseRating} variant="emerald" />
            </div>
          ) : (
            <div className="mt-1 text-sm text-zinc-400">Sin partidos jugados aún</div>
          )}
        </div>
      </div>

      {/* Quick Actions Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            Tocá cualquier jugador para ver sus últimas fechas y estadísticas detalladas.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoToHistory}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
          >
            Ver Historial
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          {isAdminAuthenticated && (
            <button
              type="button"
              onClick={onGoToTeamBuilder}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              Armar Equipos
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2.5 rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar jugador o apodo..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950/90 py-2 pl-9 pr-8 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative sm:w-56">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <select
              value={venueFilter}
              onChange={(e) => setVenueFilter(e.target.value)}
              className="w-full appearance-none rounded-lg border border-zinc-800 bg-zinc-950/90 py-2 pl-9 pr-8 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              aria-label="Filtrar por cancha"
            >
              <option value="ALL">Todas las canchas</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Posición:
          </span>
          <button
            type="button"
            onClick={() => setPositionFilter('ALL')}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
              positionFilter === 'ALL'
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                : 'bg-zinc-800/70 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Todas
          </button>
          {ALL_POSITIONS.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() =>
                setPositionFilter((prev) => (prev === pos ? 'ALL' : pos))
              }
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                positionFilter === pos
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'bg-zinc-800/70 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      {/* Standings Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900/70 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="sticky left-0 z-10 bg-zinc-950/95 px-2.5 py-3 text-center w-10">
                  <button
                    type="button"
                    onClick={() => handleSort('rank')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    # {renderSortIcon('rank')}
                  </button>
                </th>
                <th className="sticky left-10 z-10 bg-zinc-950/95 px-2.5 py-3 min-w-[145px]">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Jugador {renderSortIcon('name')}
                  </button>
                </th>
                <th className="px-2.5 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleSort('pj')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    PJ {renderSortIcon('pj')}
                  </button>
                </th>
                <th className="px-2.5 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleSort('pg')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    PG {renderSortIcon('pg')}
                  </button>
                </th>
                <th className="px-2.5 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleSort('pe')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    PE {renderSortIcon('pe')}
                  </button>
                </th>
                <th className="px-2.5 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleSort('pp')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    PP {renderSortIcon('pp')}
                  </button>
                </th>
                <th className="px-2.5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('winRate')}
                    className="inline-flex items-center justify-end gap-1 hover:text-white"
                  >
                    % Vic {renderSortIcon('winRate')}
                  </button>
                </th>
                <th className="px-2.5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('avgScore')}
                    className="inline-flex items-center justify-end gap-1 hover:text-white"
                  >
                    Prom. {renderSortIcon('avgScore')}
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('baseRating')}
                    className="inline-flex items-center justify-end gap-1 hover:text-white"
                  >
                    Nivel {renderSortIcon('baseRating')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-sm text-zinc-500"
                  >
                    {players.length === 0
                      ? 'Todavía no hay jugadores cargados en la base de datos.'
                      : 'No se encontraron jugadores con los filtros aplicados.'}
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((row) => {
                  const isTop3 = row.rank <= 3 && row.pj > 0;
                  const topBg =
                    row.rank === 1 && row.pj > 0
                      ? 'bg-amber-500/[0.04]'
                      : row.rank === 2 && row.pj > 0
                      ? 'bg-slate-400/[0.03]'
                      : row.rank === 3 && row.pj > 0
                      ? 'bg-orange-500/[0.03]'
                      : '';

                  return (
                    <tr
                      key={row.player.id}
                      onClick={() => setSelectedPlayerId(row.player.id)}
                      className={`cursor-pointer transition hover:bg-zinc-800/50 ${topBg}`}
                    >
                      <td className="sticky left-0 z-10 bg-zinc-900/95 px-2.5 py-2.5 text-center backdrop-blur-sm">
                        <RankMedal rank={row.rank} />
                      </td>
                      <td className="sticky left-10 z-10 bg-zinc-900/95 px-2.5 py-2.5 backdrop-blur-sm">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-semibold leading-tight ${
                                isTop3 ? 'text-white' : 'text-zinc-200'
                              }`}
                            >
                              {row.player.name}
                            </span>
                            {row.mvpCount > 0 && (
                              <span
                                className="inline-flex items-center text-amber-400"
                                title={`${row.mvpCount} MVP`}
                              >
                                <Star className="h-3 w-3 fill-amber-400" />
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {row.player.positions.map((pos) => (
                              <PositionBadge key={pos} position={pos} />
                            ))}
                            {row.player.nickname && (
                              <span className="text-[11px] text-zinc-500">
                                “{row.player.nickname}”
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-medium text-zinc-300 tabular-nums">
                        {row.pj}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-medium text-emerald-400 tabular-nums">
                        {row.pg}
                      </td>
                      <td className="px-2.5 py-2.5 text-center text-zinc-400 tabular-nums">
                        {row.pe}
                      </td>
                      <td className="px-2.5 py-2.5 text-center text-rose-400/90 tabular-nums">
                        {row.pp}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-semibold text-zinc-100 tabular-nums">
                        {row.pj > 0 ? `${row.winRate.toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-2.5 py-2.5 text-right tabular-nums">
                        {row.pj > 0 ? (
                          <span className="font-semibold text-emerald-300">
                            {row.avgScore.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        <RatingBadge
                          value={row.player.baseRating}
                          variant={isTop3 ? 'emerald' : 'default'}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Player Quick Detail Modal */}
      {selectedPlayerStats && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelectedPlayerId(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <RankMedal rank={selectedPlayerStats.rank} />
                  <h3 className="text-lg font-bold text-white">
                    {selectedPlayerStats.player.name}
                  </h3>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {selectedPlayerStats.player.positions.map((pos) => (
                    <PositionBadge key={pos} position={pos} size="sm" />
                  ))}
                  {selectedPlayerStats.player.nickname && (
                    <span className="text-xs text-zinc-400">
                      Apodo: {selectedPlayerStats.player.nickname}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayerId(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-zinc-950/80 p-2.5">
                <div className="text-[10px] uppercase text-zinc-500">PJ</div>
                <div className="text-base font-bold text-white tabular-nums">
                  {selectedPlayerStats.pj}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-950/80 p-2.5">
                <div className="text-[10px] uppercase text-zinc-500">% Vic</div>
                <div className="text-base font-bold text-emerald-400 tabular-nums">
                  {selectedPlayerStats.winRate.toFixed(0)}%
                </div>
              </div>
              <div className="rounded-lg bg-zinc-950/80 p-2.5">
                <div className="text-[10px] uppercase text-zinc-500">Prom.</div>
                <div className="text-base font-bold text-white tabular-nums">
                  {selectedPlayerStats.pj > 0
                    ? selectedPlayerStats.avgScore.toFixed(2)
                    : '—'}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-950/80 p-2.5">
                <div className="text-[10px] uppercase text-zinc-500">Nivel</div>
                <div className="text-base font-bold text-emerald-300 tabular-nums">
                  {selectedPlayerStats.player.baseRating.toFixed(1)}
                </div>
              </div>
            </div>

            {(selectedPlayerStats.goals > 0 ||
              selectedPlayerStats.assists > 0 ||
              selectedPlayerStats.mvpCount > 0) && (
              <div className="mt-3 flex items-center justify-around rounded-lg border border-zinc-800/80 bg-zinc-950/40 py-2 text-xs text-zinc-300 tabular-nums">
                <span>Goles: <strong>{selectedPlayerStats.goals}</strong></span>
                <span>Asistencias: <strong>{selectedPlayerStats.assists}</strong></span>
                <span>MVPs: <strong className="text-amber-300">{selectedPlayerStats.mvpCount}</strong></span>
              </div>
            )}

            <div className="mt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Últimas fechas jugadas
              </h4>
              {selectedPlayerMatches.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-500">
                  Sin partidos finalizados registrados.
                </p>
              ) : (
                <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {selectedPlayerMatches.map((m) => {
                    const entry = m.entries.find(
                      (e) => e.playerId === selectedPlayerStats.player.id
                    )!;
                    const venue = venues.find((v) => v.id === m.venueId);
                    const outcome =
                      m.result === 'DRAW'
                        ? 'Empate'
                        : m.result === entry.team
                        ? 'Victoria'
                        : 'Derrota';
                    const outcomeColor =
                      m.result === 'DRAW'
                        ? 'text-zinc-300'
                        : m.result === entry.team
                        ? 'text-emerald-400'
                        : 'text-rose-400';

                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-800/70 bg-zinc-950/60 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-zinc-400 tabular-nums">{m.date}</span>
                          <TeamJerseyBadge team={entry.team} compact />
                          <span className="truncate text-zinc-300">
                            {venue?.name ?? 'Cancha'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                          <span className={`font-semibold ${outcomeColor}`}>
                            {outcome}
                          </span>
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-bold text-white">
                            {entry.score.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
