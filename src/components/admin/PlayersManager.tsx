import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { GroupSettings, Match, Player, Position } from '../../types';
import { calculatePlayerStats } from '../../utils/statsCalculator';
import { createId } from '../../services/storage';
import {
  ALL_POSITIONS,
  POSITION_LABELS,
  PositionBadge,
  RatingBadge,
} from '../ui/Badges';

interface PlayersManagerProps {
  players: Player[];
  matches: Match[];
  settings: GroupSettings;
  onSavePlayer: (player: Player) => Promise<void>;
  onDeletePlayer: (playerId: string) => Promise<void>;
}

interface PlayerFormState {
  id?: string;
  name: string;
  nickname: string;
  positions: Position[];
  baseRating: number;
  active: boolean;
  createdAt?: string;
}

const EMPTY_FORM: PlayerFormState = {
  name: '',
  nickname: '',
  positions: ['MED'],
  baseRating: 7.0,
  active: true,
};

export const PlayersManager: React.FC<PlayersManagerProps> = ({
  players,
  matches,
  settings,
  onSavePlayer,
  onDeletePlayer,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<PlayerFormState>(EMPTY_FORM);
  const [showInactive, setShowInactive] = useState(true);
  const [appliedToastId, setAppliedToastId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const playerStats = useMemo(
    () =>
      calculatePlayerStats(players, matches, settings, {
        includeInactive: true,
      }),
    [players, matches, settings]
  );

  const sortedStats = useMemo(() => {
    return [...playerStats]
      .filter((s) => showInactive || s.player.active)
      .sort((a, b) => {
        if (a.player.active !== b.player.active) return a.player.active ? -1 : 1;
        if (a.hasPendingSuggestion !== b.hasPendingSuggestion) {
          return a.hasPendingSuggestion ? -1 : 1;
        }
        return b.player.baseRating - a.player.baseRating;
      });
  }, [playerStats, showInactive]);

  const pendingSuggestionsCount = useMemo(
    () => playerStats.filter((s) => s.hasPendingSuggestion).length,
    [playerStats]
  );

  const openNewForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditForm = (player: Player) => {
    setForm({
      id: player.id,
      name: player.name,
      nickname: player.nickname ?? '',
      positions: [...player.positions],
      baseRating: player.baseRating,
      active: player.active,
      createdAt: player.createdAt,
    });
    setShowForm(true);
  };

  const togglePosition = (pos: Position) => {
    setForm((prev) => {
      const exists = prev.positions.includes(pos);
      if (exists && prev.positions.length === 1) return prev;
      const next = exists
        ? prev.positions.filter((p) => p !== pos)
        : [...prev.positions, pos];
      return { ...prev, positions: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || submitting) return;

    setSubmitting(true);
    try {
      const payload: Player = {
        id: form.id ?? createId('p'),
        name: form.name.trim(),
        nickname: form.nickname.trim() || undefined,
        positions: form.positions,
        baseRating: Number(form.baseRating.toFixed(1)),
        active: form.active,
        createdAt: form.createdAt ?? new Date().toISOString(),
      };

      await onSavePlayer(payload);
      setShowForm(false);
      setForm(EMPTY_FORM);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplySuggestion = async (player: Player, suggested: number) => {
    setBusyId(player.id);
    try {
      await onSavePlayer({
        ...player,
        baseRating: suggested,
      });
      setAppliedToastId(player.id);
      setTimeout(() => setAppliedToastId(null), 1800);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (player: Player) => {
    setBusyId(player.id);
    try {
      await onSavePlayer({
        ...player,
        active: !player.active,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (playerId: string) => {
    setBusyId(playerId);
    try {
      await onDeletePlayer(playerId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/75 p-3.5">
        <div>
          <h3 className="text-sm font-bold text-white">
            Plantel y Niveles ({players.filter((p) => p.active).length} activos)
          </h3>
          <p className="text-xs text-zinc-400">
            Al superar {settings.minMatchesForAutoRating} partidos jugados se habilita la sugerencia automática de nivel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInactive((v) => !v)}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-700"
          >
            {showInactive ? 'Ocultar inactivos' : 'Mostrar inactivos'}
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            Nuevo Jugador
          </button>
        </div>
      </div>

      {pendingSuggestionsCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Hay <strong>{pendingSuggestionsCount}</strong>{' '}
            {pendingSuggestionsCount === 1
              ? 'jugador con sugerencia de actualización'
              : 'jugadores con sugerencias de actualización'}{' '}
            según su promedio real en {settings.minMatchesForAutoRating}+ partidos.
          </span>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !submitting && setShowForm(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl sm:rounded-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-white">
                {form.id ? 'Editar Jugador' : 'Alta de Jugador'}
              </h4>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ej: Lucas Fernández"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Apodo (opcional)
                </label>
                <input
                  type="text"
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                  placeholder="Ej: Lucho"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Posiciones (selección múltiple)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_POSITIONS.map((pos) => {
                    const active = form.positions.includes(pos);
                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => togglePosition(pos)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                        }`}
                      >
                        <span>{POSITION_LABELS[pos]}</span>
                        <span className="font-bold">{pos}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-300">
                    Nivel Base (1 a 10)
                  </label>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-sm font-bold text-emerald-300 tabular-nums">
                    {form.baseRating.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={form.baseRating}
                  onChange={(e) =>
                    setForm({ ...form, baseRating: parseFloat(e.target.value) })
                  }
                  className="w-full accent-emerald-500"
                />
                <div className="mt-1 flex justify-between text-[10px] text-zinc-500 tabular-nums">
                  <span>1.0</span>
                  <span>5.5</span>
                  <span>10.0</span>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-emerald-500"
                />
                Jugador activo para armar partidos
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {form.id ? 'Guardar cambios' : 'Crear jugador'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Player Cards / List */}
      <div className="grid gap-2.5 md:grid-cols-2">
        {sortedStats.map((row) => {
          const {
            player,
            pj,
            avgScore,
            hasEnoughForSuggestion,
            suggestedRating,
            hasPendingSuggestion,
          } = row;
          const justApplied = appliedToastId === player.id;
          const isBusy = busyId === player.id;

          return (
            <div
              key={player.id}
              className={`rounded-xl border p-3.5 transition ${
                !player.active
                  ? 'border-zinc-800/60 bg-zinc-950/50 opacity-65'
                  : hasPendingSuggestion
                  ? 'border-amber-500/40 bg-zinc-900/90'
                  : 'border-zinc-800/90 bg-zinc-900/75'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-bold text-white">
                      {player.name}
                    </span>
                    {player.nickname && (
                      <span className="text-xs text-zinc-400">
                        ({player.nickname})
                      </span>
                    )}
                    {!player.active && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400">
                        Inactivo
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    {player.positions.map((pos) => (
                      <PositionBadge key={pos} position={pos} />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditForm(player)}
                    title="Editar jugador"
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(player)}
                    title={player.active ? 'Desactivar' : 'Reactivar'}
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                  >
                    {player.active ? (
                      <UserX className="h-4 w-4" />
                    ) : (
                      <UserCheck className="h-4 w-4 text-emerald-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(player.id)}
                    title="Eliminar jugador"
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Rating & Suggestion Row */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2.5 text-xs tabular-nums">
                <div className="flex items-center gap-3">
                  <div>
                    <span className="text-zinc-500 mr-1">Nivel base:</span>
                    <RatingBadge value={player.baseRating} variant="emerald" />
                  </div>
                  <div className="text-zinc-400">
                    PJ: <strong className="text-zinc-200">{pj}</strong>
                    {' · '}
                    Prom:{' '}
                    <strong className="text-zinc-200">
                      {pj > 0 ? avgScore.toFixed(2) : '—'}
                    </strong>
                  </div>
                </div>

                {justApplied ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Actualizado
                  </span>
                ) : hasPendingSuggestion && suggestedRating !== null ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      Sugerido: {suggestedRating.toFixed(1)}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApplySuggestion(player, suggestedRating)}
                      className="rounded-md bg-amber-500 px-2 py-1 text-[11px] font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
                    >
                      {isBusy ? 'Aplicando...' : 'Aplicar sugerencia'}
                    </button>
                  </div>
                ) : hasEnoughForSuggestion ? (
                  <span className="text-[11px] text-emerald-400/80">
                    Nivel alineado al promedio
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-500">
                    {pj}/{settings.minMatchesForAutoRating} PJ para sugerencia
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
