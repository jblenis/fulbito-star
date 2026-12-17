import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Check,
  CheckSquare,
  ClipboardCheck,
  Copy,
  Loader2,
  MapPin,
  RefreshCw,
  Scale,
  Sparkles,
  Square,
  Users,
} from 'lucide-react';
import { Match, MatchFormat, Player, Position, TeamMetrics, Venue } from '../types';
import {
  computeTeamMetrics,
  generateBalancedTeams,
  getSplitKey,
} from '../utils/teamBalancer';
import { createId } from '../services/storage';
import { ALL_POSITIONS, PositionBadge, TeamJerseyBadge } from './ui/Badges';

type FormatMode = '5' | '7' | 'free';

interface TeamBalancerViewProps {
  players: Player[];
  venues: Venue[];
  onSavePendingMatch: (match: Match, openResultLoader: boolean) => Promise<void>;
}

export const TeamBalancerView: React.FC<TeamBalancerViewProps> = ({
  players,
  venues,
  onSavePendingMatch,
}) => {
  const activePlayers = useMemo(
    () =>
      [...players]
        .filter((p) => p.active)
        .sort((a, b) => b.baseRating - a.baseRating),
    [players]
  );

  const [formatMode, setFormatMode] = useState<FormatMode>('5');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [venueId, setVenueId] = useState(() => venues[0]?.id ?? '');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    return new Set(activePlayers.slice(0, 10).map((p) => p.id));
  });

  useEffect(() => {
    if (!venueId && venues.length > 0) {
      setVenueId(venues[0].id);
    }
  }, [venues, venueId]);

  const [metrics, setMetrics] = useState<TeamMetrics | null>(null);
  const [variationCount, setVariationCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [savingMode, setSavingMode] = useState<'pending' | 'results' | null>(null);

  const targetCount = formatMode === '5' ? 10 : formatMode === '7' ? 14 : null;
  const selectedPlayers = useMemo(
    () => activePlayers.filter((p) => selectedIds.has(p.id)),
    [activePlayers, selectedIds]
  );

  const handleFormatChange = (nextMode: FormatMode) => {
    setFormatMode(nextMode);
    setMetrics(null);
    if (nextMode === '5' && selectedIds.size > 10) {
      setSelectedIds(new Set(activePlayers.slice(0, 10).map((p) => p.id)));
    } else if (nextMode === '7' && selectedIds.size < 14 && activePlayers.length >= 14) {
      setSelectedIds(new Set(activePlayers.slice(0, 14).map((p) => p.id)));
    }
  };

  const togglePlayer = (playerId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(playerId)) next.delete(playerId);
      else next.add(playerId);
      return next;
    });
    setMetrics(null);
  };

  const selectPresetCount = (count: number) => {
    setSelectedIds(new Set(activePlayers.slice(0, count).map((p) => p.id)));
    setMetrics(null);
  };

  const handleGenerate = () => {
    if (selectedPlayers.length < 2) return;
    const result = generateBalancedTeams(selectedPlayers);
    setMetrics(result);
    setVariationCount(1);
  };

  const handleReshuffle = () => {
    if (!metrics || selectedPlayers.length < 2) return;
    const currentSignature = getSplitKey(metrics.teamA, metrics.teamB);
    const result = generateBalancedTeams(selectedPlayers, {
      avoidSignature: currentSignature,
      variationIndex: variationCount,
    });
    setMetrics(result);
    setVariationCount((c) => c + 1);
  };

  const movePlayer = (player: Player, fromTeam: 'A' | 'B') => {
    if (!metrics) return;
    const nextA =
      fromTeam === 'A'
        ? metrics.teamA.filter((p) => p.id !== player.id)
        : [...metrics.teamA, player];
    const nextB =
      fromTeam === 'B'
        ? metrics.teamB.filter((p) => p.id !== player.id)
        : [...metrics.teamB, player];
    setMetrics(computeTeamMetrics(nextA, nextB));
  };

  const buildMatchObject = (): Match | null => {
    if (!metrics) return null;
    const resolvedFormat: MatchFormat =
      formatMode === '7'
        ? 7
        : formatMode === '5'
        ? 5
        : selectedPlayers.length >= 12
        ? 7
        : 5;

    return {
      id: createId('m'),
      date,
      venueId: venueId || venues[0]?.id || '',
      format: resolvedFormat,
      status: 'pending',
      entries: [
        ...metrics.teamA.map((p) => ({
          playerId: p.id,
          team: 'A' as const,
          score: 7.0,
        })),
        ...metrics.teamB.map((p) => ({
          playerId: p.id,
          team: 'B' as const,
          score: 7.0,
        })),
      ],
    };
  };

  const handleSave = async (openResultLoader: boolean) => {
    const match = buildMatchObject();
    if (!match || savingMode) return;
    setSavingMode(openResultLoader ? 'results' : 'pending');
    try {
      await onSavePendingMatch(match, openResultLoader);
    } finally {
      setSavingMode(null);
    }
  };

  const handleCopyWhatsApp = async () => {
    if (!metrics) return;
    const venueName = venues.find((v) => v.id === venueId)?.name ?? 'Cancha a confirmar';
    const formatLabel =
      formatMode === 'free'
        ? `Fútbol (${selectedPlayers.length} jug.)`
        : `Fútbol ${formatMode}`;

    const lines = [
      `⚽ *${formatLabel}* — ${date}`,
      `📍 ${venueName}`,
      ``,
      `⚪ *Equipo A (Claro)* — Prom: ${metrics.avgA.toFixed(1)}`,
      ...metrics.teamA.map((p) => `• ${p.nickname || p.name} (${p.positions[0]})`),
      ``,
      `⚫ *Equipo B (Oscuro)* — Prom: ${metrics.avgB.toFixed(1)}`,
      ...metrics.teamB.map((p) => `• ${p.nickname || p.name} (${p.positions[0]})`),
      ``,
      `⚖️ Equilibrio: ${metrics.balancePercent}%`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const countStatusOk =
    targetCount === null
      ? selectedPlayers.length >= 2 && selectedPlayers.length % 2 === 0
      : selectedPlayers.length === targetCount;

  const balanceColor =
    !metrics
      ? 'text-zinc-400'
      : metrics.balancePercent >= 95
      ? 'text-emerald-400'
      : metrics.balancePercent >= 88
      ? 'text-amber-300'
      : 'text-rose-400';

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-4 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Scale className="h-4 w-4 text-emerald-400" />
            Armador de Equipos Balanceados
          </h2>
          <p className="text-xs text-zinc-400">
            Equilibra niveles y posiciones (ARQ/DEF/MED/DEL) antes de salir a la cancha.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Formato
            </label>
            <div className="grid grid-cols-3 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
              {(
                [
                  { key: '5', label: 'F5 (10)' },
                  { key: '7', label: 'F7 (14)' },
                  { key: 'free', label: 'Libre' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleFormatChange(opt.key)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    formatMode === opt.key
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Cancha / Sede
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <select
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                {venues.length === 0 && <option value="">Sin canchas</option>}
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Fecha del Partido
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              Confirmados para jugar
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                countStatusOk
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30'
              }`}
            >
              {targetCount
                ? `${selectedPlayers.length} / ${targetCount} seleccionados`
                : `${selectedPlayers.length} seleccionados`}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {targetCount && activePlayers.length >= targetCount && (
              <button
                type="button"
                onClick={() => selectPresetCount(targetCount)}
                className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 text-zinc-300 hover:bg-zinc-700"
              >
                Auto {targetCount}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedIds(new Set(activePlayers.map((p) => p.id)));
                setMetrics(null);
              }}
              className="text-zinc-400 hover:text-zinc-200"
            >
              Todos
            </button>
            <span className="text-zinc-700">|</span>
            <button
              type="button"
              onClick={() => {
                setSelectedIds(new Set());
                setMetrics(null);
              }}
              className="text-zinc-400 hover:text-zinc-200"
            >
              Limpiar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {activePlayers.map((player) => {
            const isChecked = selectedIds.has(player.id);
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => togglePlayer(player.id)}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                  isChecked
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isChecked ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-zinc-600" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-zinc-100">
                      {player.nickname ? `${player.name} (${player.nickname})` : player.name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {player.positions.map((pos) => (
                        <PositionBadge key={pos} position={pos} />
                      ))}
                    </div>
                  </div>
                </div>
                <span className="ml-2 shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 text-xs font-bold text-zinc-200 tabular-nums">
                  {player.baseRating.toFixed(1)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            disabled={selectedPlayers.length < 2}
            onClick={handleGenerate}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            <Sparkles className="h-4 w-4" />
            Generar equipos parejos
          </button>

          {metrics && (
            <button
              type="button"
              onClick={handleReshuffle}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700"
            >
              <RefreshCw className="h-4 w-4 text-emerald-400" />
              Re-sortear / Variar
            </button>
          )}
        </div>
      </div>

      {metrics && (
        <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-zinc-900/90 p-4 shadow-xl">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
              <div className="font-semibold text-zinc-200">
                Equipo A: <span className="text-white">{metrics.avgA.toFixed(1)}</span>{' '}
                <span className="text-xs text-zinc-500">(Σ {metrics.sumA.toFixed(1)})</span>
                <span className="mx-2 text-zinc-600">vs</span>
                Equipo B: <span className="text-white">{metrics.avgB.toFixed(1)}</span>{' '}
                <span className="text-xs text-zinc-500">(Σ {metrics.sumB.toFixed(1)})</span>
              </div>
              <div className={`font-bold ${balanceColor}`}>
                Equilibrio: {metrics.balancePercent}%
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-300"
                style={{ width: `${metrics.balancePercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-zinc-400 tabular-nums">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-zinc-300">Cobertura A:</span>
                {ALL_POSITIONS.map((pos: Position) => (
                  <span key={pos}>
                    {pos}: <strong className="text-zinc-200">{metrics.positionsA[pos]}</strong>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-zinc-300">Cobertura B:</span>
                {ALL_POSITIONS.map((pos: Position) => (
                  <span key={pos}>
                    {pos}: <strong className="text-zinc-200">{metrics.positionsB[pos]}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {(['A', 'B'] as const).map((teamKey) => {
              const list = teamKey === 'A' ? metrics.teamA : metrics.teamB;
              const isA = teamKey === 'A';
              const avg = isA ? metrics.avgA : metrics.avgB;

              return (
                <div
                  key={teamKey}
                  className={`rounded-xl border p-3.5 ${
                    isA
                      ? 'border-zinc-300/25 bg-zinc-100/[0.04]'
                      : 'border-zinc-700/80 bg-zinc-950/70'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <TeamJerseyBadge team={teamKey} />
                    <span className="text-xs font-semibold text-zinc-300 tabular-nums">
                      {list.length} jug. · Prom{' '}
                      <strong className="text-white">{avg.toFixed(2)}</strong>
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {list.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/90 px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-zinc-100">
                            {player.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1">
                            {player.positions.map((pos) => (
                              <PositionBadge key={pos} position={pos} />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-xs font-bold text-emerald-300 tabular-nums">
                            {player.baseRating.toFixed(1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => movePlayer(player, teamKey)}
                            title={isA ? 'Mover a Equipo B' : 'Mover a Equipo A'}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-emerald-500/50 hover:bg-zinc-700"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            {isA ? '→ B' : '← A'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  ¡Copiado para WhatsApp!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copiar equipos
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingMode !== null}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                {savingMode === 'pending' && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirmar y Guardar Partido
              </button>
              <button
                type="button"
                disabled={savingMode !== null}
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {savingMode === 'results' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ClipboardCheck className="h-4 w-4" />
                )}
                Guardar e ir a Cargar Notas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
