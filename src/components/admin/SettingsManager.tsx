import React, { useEffect, useState } from 'react';
import { Check, Database, Loader2, Save, Settings } from 'lucide-react';
import { GroupSettings } from '../../types';

interface SettingsManagerProps {
  settings: GroupSettings;
  adminEmail?: string;
  isTableEmpty: boolean;
  onSaveSettings: (settings: GroupSettings) => Promise<void>;
  onSeedIfEmpty: () => Promise<void>;
}

export const SettingsManager: React.FC<SettingsManagerProps> = ({
  settings,
  adminEmail,
  isTableEmpty,
  onSaveSettings,
  onSeedIfEmpty,
}) => {
  const [groupName, setGroupName] = useState(settings.groupName);
  const [minMatches, setMinMatches] = useState(settings.minMatchesForAutoRating);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setGroupName(settings.groupName);
    setMinMatches(settings.minMatchesForAutoRating);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || saving) return;

    setSaving(true);
    try {
      await onSaveSettings({
        groupName: groupName.trim(),
        minMatchesForAutoRating: Math.max(1, Math.min(50, Number(minMatches) || 10)),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      await onSeedIfEmpty();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              Configuración del Grupo
            </h3>
          </div>
          {adminEmail && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Admin: {adminEmail}
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Nombre del Grupo / Torneo
            </label>
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Ej: La Fecha FC"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">
              Partidos mínimos para sugerir rating automático
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                max={50}
                value={minMatches}
                onChange={(e) => setMinMatches(Number(e.target.value))}
                className="w-24 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none tabular-nums"
              />
              <span className="text-xs text-zinc-400">
                Por defecto 10 partidos.
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : saved ? (
              <>
                <Check className="h-4 w-4" />
                ¡Configuración guardada!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Guardar Configuración
              </>
            )}
          </button>
        </div>
      </form>

      {/* Seed Initial Data Card (solo si las tablas están vacías) */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-xs font-bold text-zinc-200">
            Datos iniciales de ejemplo (Seed)
          </h4>
          <p className="text-xs text-zinc-500">
            {isTableEmpty
              ? 'Tus tablas están vacías. Podés cargar 14 jugadores, 3 canchas y 10 partidos de prueba con un clic.'
              : 'La base de datos ya contiene registros. El seed automático solo se ejecuta cuando las tablas están vacías.'}
          </p>
        </div>

        <button
          type="button"
          disabled={!isTableEmpty || seeding}
          onClick={handleSeed}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {seeding ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Cargando seed...
            </>
          ) : (
            <>
              <Database className="h-3.5 w-3.5 text-emerald-400" />
              Cargar datos de ejemplo
            </>
          )}
        </button>
      </div>
    </div>
  );
};
