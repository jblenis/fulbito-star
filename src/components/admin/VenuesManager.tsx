import React, { useMemo, useState } from 'react';
import { Edit3, Loader2, MapPin, Plus, Trash2, X } from 'lucide-react';
import { Match, Venue } from '../../types';
import { createId } from '../../services/storage';

interface VenuesManagerProps {
  venues: Venue[];
  matches: Match[];
  onSaveVenue: (venue: Venue) => Promise<void>;
  onDeleteVenue: (venueId: string) => Promise<void>;
}

export const VenuesManager: React.FC<VenuesManagerProps> = ({
  venues,
  matches,
  onSaveVenue,
  onDeleteVenue,
}) => {
  const [editing, setEditing] = useState<Venue | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const matchCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of matches) {
      map.set(m.venueId, (map.get(m.venueId) ?? 0) + 1);
    }
    return map;
  }, [matches]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAddress('');
    setNotes('');
    setIsCreating(true);
  };

  const openEdit = (venue: Venue) => {
    setEditing(venue);
    setName(venue.name);
    setAddress(venue.address ?? '');
    setNotes(venue.notes ?? '');
    setIsCreating(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;

    setSubmitting(true);
    try {
      await onSaveVenue({
        id: editing?.id ?? createId('v'),
        name: name.trim(),
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setIsCreating(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (venueId: string) => {
    setDeletingId(venueId);
    try {
      await onDeleteVenue(venueId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/75 p-3.5">
        <div>
          <h3 className="text-sm font-bold text-white">
            Canchas y Sedes ({venues.length})
          </h3>
          <p className="text-xs text-zinc-400">
            Administrá los complejos donde juega habitualmente el grupo.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          Nueva Cancha
        </button>
      </div>

      {isCreating && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !submitting && setIsCreating(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl sm:rounded-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-white">
                {editing ? 'Editar Cancha / Sede' : 'Agregar Cancha / Sede'}
              </h4>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsCreating(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Nombre de la cancha *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Complejo El Predio"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Dirección o referencia (opcional)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ej: Av. del Libertador 4820"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Notas (tipo de césped, techado, etc.)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej: Sintético nuevo · Techada · Estacionamiento"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsCreating(false)}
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
                Guardar Sede
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {venues.map((venue) => {
          const count = matchCounts.get(venue.id) ?? 0;
          const isDeleting = deletingId === venue.id;
          return (
            <div
              key={venue.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <h4 className="font-bold text-white">{venue.name}</h4>
                      <span className="text-[11px] text-zinc-400 tabular-nums">
                        {count} {count === 1 ? 'partido' : 'partidos'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => openEdit(venue)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                      title="Editar cancha"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete(venue.id)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-40"
                      title="Eliminar cancha"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {venue.address && (
                  <p className="mt-2.5 text-xs text-zinc-300">{venue.address}</p>
                )}
                {venue.notes && (
                  <p className="mt-1 text-xs text-zinc-500">{venue.notes}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
