import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MapPin,
  Minus,
  Plus,
  PlusCircle,
  Star,
  Trophy,
} from 'lucide-react';
import {
  Match,
  MatchFormat,
  MatchResult,
  Player,
  PlayerMatchEntry,
  Venue,
} from '../../types';
import { createId } from '../../services/storage';
import { PositionBadge, TeamJerseyBadge } from '../ui/Badges';

interface ResultLoaderProps {
  players: Player[];
  matches: Match[];
  venues: Venue[];
  initialMatchId?: string | null;
  onSaveFinishedMatch: (match: Match) => Promise<void>;
}

export const ResultLoader: React.FC<ResultLoaderProps> = ({
  players,
  matches,
  venues,
  initialMatchId,
  onSaveFinishedMatch,
}) => {
  const pendingMatches = useMemo(
    () => matches.filter((m) => m.status === 'pending'),
    [matches]
  );

  const playerMap = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players]
  );

  const [selectedMatchId, setSelectedMatchId] = useState<string | 'NEW'>(() => {
    if (initialMatchId) return initialMatchId;
    return pendingMatches[0]?.id ?? 'NEW';
  });

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [venueId, setVenueId] = useState(() => venues[0]?.id ?? '');
  const [format, setFormat] = useState<MatchFormat>(5);
  const [result, setResult] = useState<MatchResult>('A');
  const [notes, setNotes] = useState('');
  const [entries, setEntries] = useState<PlayerMatchEntry[]>([]);
  const [showExtras, setShowExtras] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialMatchId) {
      setSelectedMatchId(initialMatchId);
    }
  }, [initialMatchId]);

  useEffect(() => {
    if (selectedMatchId === 'NEW') {
      setDate(new Date().toISOString().slice(0, 10));
      setVenueId(venues[0]?.id ?? '');
      setFormat(5);
      setResult('A');
      setNotes('');
      setEntries([]);
      return;
    }

    const found = matches.find((m) => m.id === selectedMatchId);
    if (found) {
      setDate(found.date);
      setVenueId(found.venueId || venues[0]?.id || '');
      setFormat(found.format);
      setResult(found.result ?? 'A');
      setNotes(found.notes ?? '');
      setEntries(
        found.entries.map((e) => ({
          ...e,
          score: e.score || 7.0,
        }))
      );
    }
  }, [selectedMatchId, matches, venues]);

  const activePlayers = useMemo(
    () =>
      [...players]
        .filter((p) => p.active)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [players]
  );

  const entryMap = useMemo(
    () => new Map(entries.map((e) => [e.playerId, e])),
    [entries]
  );

  const assignPlayerToTeam = (playerId: string, team: 'A' | 'B' | null) => {
    setEntries((prev) => {
      const filtered = prev.filter((e) => e.playerId !== playerId);
      if (team === null) return filtered;
      const existing = prev.find((e) => e.playerId === playerId);
      return [
        ...filtered,
        {
          playerId,
          team,
          score: existing?.score ?? 7.0,
          goals: existing?.goals,
          assists: existing?.assists,
          isMvp: existing?.isMvp,
        },
      ];
    });
  };

  const updateEntry = (
    playerId: string,
    patch: Partial<PlayerMatchEntry>
  ) => {
    setEntries((prev) =>
      prev.map((e) => (e.playerId === playerId ? { ...e, ...patch } : e))
    );
  };

  const stepScore = (playerId: string, delta: number) => {
    const current = entryMap.get(playerId)?.score ?? 7.0;
    const next = Math.max(1, Math.min(10, Math.round((current + delta) * 2) / 2));
    updateEntry(playerId, { score: next });
  };

  const toggleMvp = (playerId: string) => {
    const current = entryMap.get(playerId)?.isMvp ?? false;
    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        isMvp: e.playerId === playerId ? !current : false,
      }))
    );
  };

  const teamAEntries = entries.filter((e) => e.team === 'A');
  const teamBEntries = entries.filter((e) => e.team === 'B');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (teamAEntries.length === 0 || teamBEntries.length === 0 || saving) return;

    const matchPayload: Match = {
      id: selectedMatchId === 'NEW' ? createId('m') : selectedMatchId,
      date,
      venueId: venueId || venues[0]?.id || '',
      format,
      status: 'finished',
      result,
      notes: notes.trim() || undefined,
      entries,
    };

    setSaving(true);
    try {
      await onSaveFinishedMatch(matchPayload);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-emerald-400" />
              Carga de Resultados y Puntajes
            </h3>
            <p className="text-xs text-zinc-400">
              Elegí un partido pendiente armado previamente o cargá uno nuevo desde cero.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedMatchId('NEW')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              selectedMatchId === 'NEW'
                ? 'bg-emerald-600 text-white'
                : 'border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Nuevo desde cero
          </button>
        </div>

        {pendingMatches.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Partidos pendientes ({pendingMatches.length}):
            </span>
            <div className="flex flex-wrap gap-2">
              {pendingMatches.map((m) => {
                const venueName =
                  venues.find((v) => v.id === m.venueId)?.name ?? 'Cancha';
                const active = selectedMatchId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMatchId(m.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition tabular-nums ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {m.date} · F{m.format} · {venueName} ({m.entries.length} jug.)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Fecha
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none tabular-nums"
              />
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
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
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
              Formato
            </label>
            <div className="grid grid-cols-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
              {([5, 7] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition ${
                    format === fmt
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Fútbol {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-1">
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Resultado Final
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'A', label: 'Ganó Equipo A' },
                { key: 'DRAW', label: 'Empate' },
                { key: 'B', label: 'Ganó Equipo B' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setResult(opt.key)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-bold transition ${
                  result === opt.key
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 shadow'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {opt.key !== 'DRAW' && <Trophy className="h-3.5 w-3.5" />}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Comentario opcional del partido (ej: 5-4 sobre la hora, lluvia...)"
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {selectedMatchId === 'NEW' && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Asignar jugadores a Equipo A o Equipo B
            </h4>
            <span className="text-xs text-zinc-400 tabular-nums">
              A: {teamAEntries.length} · B: {teamBEntries.length}
            </span>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {activePlayers.map((p) => {
              const assigned = entryMap.get(p.id)?.team ?? null;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-950/60 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-medium text-zinc-200">
                    {p.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        assignPlayerToTeam(p.id, assigned === 'A' ? null : 'A')
                      }
                      className={`rounded px-2 py-1 font-bold transition ${
                        assigned === 'A'
                          ? 'bg-zinc-100 text-zinc-900'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      A
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        assignPlayerToTeam(p.id, assigned === 'B' ? null : 'B')
                      }
                      className={`rounded px-2 py-1 font-bold transition ${
                        assigned === 'B'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      B
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Puntajes individuales (1 a 10 · pasos 0.5)
            </span>
            <button
              type="button"
              onClick={() => setShowExtras((v) => !v)}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              {showExtras ? 'Ocultar goles/MVP' : '+ Goles, asistencias y MVP'}
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {(['A', 'B'] as const).map((teamKey) => {
              const list = teamKey === 'A' ? teamAEntries : teamBEntries;
              return (
                <div
                  key={teamKey}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <TeamJerseyBadge team={teamKey} />
                    <span className="text-xs text-zinc-400 tabular-nums">
                      {list.length} jugadores
                    </span>
                  </div>

                  <div className="space-y-2">
                    {list.map((entry) => {
                      const p = playerMap.get(entry.playerId);
                      return (
                        <div
                          key={entry.playerId}
                          className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-white">
                                {p ? p.name : 'Jugador'}
                              </div>
                              <div className="mt-0.5 flex gap-1">
                                {p?.positions.map((pos) => (
                                  <PositionBadge key={pos} position={pos} />
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => stepScore(entry.playerId, -0.5)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-200 active:scale-95 hover:bg-zinc-700"
                                aria-label="Restar medio punto"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-11 text-center text-base font-bold text-emerald-300 tabular-nums">
                                {entry.score.toFixed(1)}
                              </span>
                              <button
                                type="button"
                                onClick={() => stepScore(entry.playerId, 0.5)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-200 active:scale-95 hover:bg-zinc-700"
                                aria-label="Sumar medio punto"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="range"
                            min={1}
                            max={10}
                            step={0.5}
                            value={entry.score}
                            onChange={(e) =>
                              updateEntry(entry.playerId, {
                                score: parseFloat(e.target.value),
                              })
                            }
                            className="w-full accent-emerald-500 h-1.5"
                          />

                          {showExtras && (
                            <div className="flex items-center justify-between gap-2 pt-1 text-xs border-t border-zinc-800/70 tabular-nums">
                              <label className="flex items-center gap-1.5 text-zinc-400">
                                ⚽ Goles
                                <input
                                  type="number"
                                  min={0}
                                  max={20}
                                  value={entry.goals ?? 0}
                                  onChange={(e) =>
                                    updateEntry(entry.playerId, {
                                      goals: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="w-12 rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-center text-white"
                                />
                              </label>
                              <label className="flex items-center gap-1.5 text-zinc-400">
                                🅰 Asist.
                                <input
                                  type="number"
                                  min={0}
                                  max={20}
                                  value={entry.assists ?? 0}
                                  onChange={(e) =>
                                    updateEntry(entry.playerId, {
                                      assists: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="w-12 rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-center text-white"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => toggleMvp(entry.playerId)}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold transition ${
                                  entry.isMvp
                                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                                    : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                <Star
                                  className={`h-3 w-3 ${
                                    entry.isMvp ? 'fill-amber-300' : ''
                                  }`}
                                />
                                MVP
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={teamAEntries.length === 0 || teamBEntries.length === 0 || saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Guardando en Supabase...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Guardar y Finalizar Partido
            </>
          )}
        </button>
      </div>
    </form>
  );
};
