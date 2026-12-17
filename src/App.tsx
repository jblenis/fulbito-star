import React, { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  CheckCircle2,
  History,
  Loader2,
  Lock,
  LockOpen,
  RefreshCw,
  Scale,
  Shield,
  Trophy,
} from 'lucide-react';
import { GroupSettings, Match, Player, Venue } from './types';
import { storageService } from './services/storage';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { StandingsTable } from './components/StandingsTable';
import { MatchHistory } from './components/MatchHistory';
import { TeamBalancerView } from './components/TeamBalancerView';
import { AdminPanel, AdminTab } from './components/admin/AdminPanel';
import { AdminAuthModal } from './components/admin/AdminAuthModal';

type MainTab = 'standings' | 'history' | 'balancer' | 'admin';

interface ToastState {
  message: string;
  variant: 'success' | 'error';
}

export function App() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [settings, setSettings] = useState<GroupSettings>({
    groupName: 'La Fecha FC',
    minMatchesForAutoRating: 10,
  });

  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('standings');
  const [adminTab, setAdminTab] = useState<AdminTab>('players');
  const [resultMatchId, setResultMatchId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const isAuthenticated = Boolean(session);

  const showToast = useCallback(
    (message: string, variant: 'success' | 'error' = 'success') => {
      setToast({ message, variant });
      setTimeout(() => {
        setToast((current) => (current?.message === message ? null : current));
      }, 3600);
    },
    []
  );

  const loadAllData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    setLoadError(null);
    try {
      const snap = await storageService.fetchAll();
      setPlayers(snap.players);
      setMatches(snap.matches);
      setVenues(snap.venues);
      setSettings(snap.settings);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al conectar con Supabase.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Suscripción a Supabase Auth (sesión persistida)
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Carga inicial de datos desde Supabase
  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  useEffect(() => {
    document.title = `${settings.groupName} — Fútbol Amateur`;
  }, [settings.groupName]);

  // Si cierra sesión mientras está en una vista solo-admin, volver a Tabla
  useEffect(() => {
    if (authReady && !isAuthenticated && activeTab === 'balancer') {
      setActiveTab('standings');
    }
  }, [authReady, isAuthenticated, activeTab]);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setActiveTab('standings');
    showToast('Sesión cerrada.');
  };

  const handleSavePlayer = async (player: Player) => {
    try {
      const next = await storageService.savePlayer(player);
      setPlayers(next);
      showToast(`Jugador "${player.nickname || player.name}" guardado.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al guardar jugador.',
        'error'
      );
      throw err;
    }
  };

  const handleDeletePlayer = async (playerId: string) => {
    try {
      const next = await storageService.deletePlayer(playerId);
      setPlayers(next);
      showToast('Jugador eliminado del plantel.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al eliminar jugador.',
        'error'
      );
      throw err;
    }
  };

  const handleSaveVenue = async (venue: Venue) => {
    try {
      const next = await storageService.saveVenue(venue);
      setVenues(next);
      showToast(`Sede "${venue.name}" guardada.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al guardar cancha.',
        'error'
      );
      throw err;
    }
  };

  const handleDeleteVenue = async (venueId: string) => {
    try {
      const next = await storageService.deleteVenue(venueId);
      setVenues(next);
      showToast('Cancha eliminada.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al eliminar cancha.',
        'error'
      );
      throw err;
    }
  };

  const handleSavePendingMatch = async (
    match: Match,
    openResultLoader: boolean
  ) => {
    try {
      const next = await storageService.saveMatch(match);
      setMatches(next);
      if (openResultLoader) {
        setResultMatchId(match.id);
        setAdminTab('results');
        setActiveTab('admin');
        showToast('Partido guardado como pendiente. Cargá el resultado y las notas.');
      } else {
        setActiveTab('history');
        showToast('Partido confirmado y guardado como pendiente en el historial.');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al guardar el partido.',
        'error'
      );
      throw err;
    }
  };

  const handleSaveFinishedMatch = async (match: Match) => {
    try {
      const next = await storageService.saveMatch(match);
      setMatches(next);
      setResultMatchId(null);
      setActiveTab('standings');
      showToast('¡Resultado guardado! Tabla de posiciones y sugerencias actualizadas.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al finalizar el partido.',
        'error'
      );
      throw err;
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    try {
      const next = await storageService.deleteMatch(matchId);
      setMatches(next);
      showToast('Partido eliminado del historial.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al eliminar partido.',
        'error'
      );
      throw err;
    }
  };

  const handleOpenMatchInLoader = (match: Match) => {
    setResultMatchId(match.id);
    setAdminTab('results');
    setActiveTab('admin');
  };

  const handleSaveSettings = async (nextSettings: GroupSettings) => {
    try {
      const saved = await storageService.saveSettings(nextSettings);
      setSettings(saved);
      showToast('Configuración del grupo guardada.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al guardar configuración.',
        'error'
      );
      throw err;
    }
  };

  const handleSeedIfEmpty = async () => {
    try {
      const res = await storageService.seedInitialDataIfEmpty();
      setPlayers(res.snapshot.players);
      setMatches(res.snapshot.matches);
      setVenues(res.snapshot.venues);
      setSettings(res.snapshot.settings);
      if (res.seeded) {
        showToast('Datos iniciales cargados correctamente en Supabase.');
      } else {
        showToast('Las tablas ya contienen datos.');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al cargar datos de ejemplo.',
        'error'
      );
      throw err;
    }
  };

  const pendingMatchesCount = matches.filter((m) => m.status === 'pending').length;

  const navItems: {
    id: MainTab;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'standings', label: 'Tabla', shortLabel: 'Tabla', icon: Trophy },
    {
      id: 'history',
      label: 'Historial',
      shortLabel: 'Historial',
      icon: History,
      badge: pendingMatchesCount || undefined,
    },
    ...(isAuthenticated
      ? [
          {
            id: 'balancer' as const,
            label: 'Armar Equipos',
            shortLabel: 'Equipos',
            icon: Scale,
          },
        ]
      : []),
    {
      id: 'admin',
      label: isAuthenticated ? 'Admin' : 'Ingresar',
      shortLabel: isAuthenticated ? 'Admin' : 'Ingresar',
      icon: isAuthenticated ? LockOpen : Lock,
    },
  ];

  const mobileColsClass = navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24 sm:pb-10">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-64 bg-gradient-to-b from-emerald-500/[0.07] via-emerald-900/[0.02] to-transparent" />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('standings')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 text-zinc-950 shadow-lg shadow-emerald-500/20">
              <Shield className="h-5 w-5 fill-zinc-950/20" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg leading-tight">
                {settings.groupName}
              </h1>
              <p className="text-[11px] font-medium text-emerald-400/90">
                Gestión de Fútbol Amateur
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900/90 p-1 sm:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-5xl px-3 py-4 sm:px-4 sm:py-6">
        {!isSupabaseConfigured ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-500/35 bg-zinc-900/90 p-6 space-y-3">
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-bold">Configuración de Supabase pendiente</h2>
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              Creá un archivo <code className="rounded bg-zinc-800 px-1.5 py-0.5">.env</code> en la raíz del proyecto (usando{' '}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5">.env.example</code> como guía) con tus claves{' '}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5">VITE_SUPABASE_URL</code> y{' '}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code>, o configuralas en Vercel.
            </p>
          </div>
        ) : loadingData && activeTab !== 'admin' ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            <p className="text-sm font-medium">Cargando estadísticas del grupo...</p>
          </div>
        ) : loadError && activeTab !== 'admin' ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-rose-500/35 bg-zinc-900/90 p-6 text-center space-y-3">
            <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
            <h2 className="text-base font-bold text-white">No se pudieron cargar los datos</h2>
            <p className="text-xs text-rose-300">{loadError}</p>
            <button
              type="button"
              onClick={loadAllData}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'standings' && (
              <StandingsTable
                players={players}
                matches={matches}
                venues={venues}
                settings={settings}
                isAdminAuthenticated={isAuthenticated}
                onGoToHistory={() => setActiveTab('history')}
                onGoToTeamBuilder={() => setActiveTab('balancer')}
              />
            )}

            {activeTab === 'history' && (
              <MatchHistory
                matches={matches}
                players={players}
                venues={venues}
                isAdminAuthenticated={isAuthenticated}
                onLoadResult={handleOpenMatchInLoader}
                onEditMatch={handleOpenMatchInLoader}
                onDeleteMatch={handleDeleteMatch}
              />
            )}

            {activeTab === 'balancer' && isAuthenticated && (
              <TeamBalancerView
                players={players}
                venues={venues}
                onSavePendingMatch={handleSavePendingMatch}
              />
            )}

            {activeTab === 'admin' &&
              (!isAuthenticated ? (
                <AdminAuthModal
                  onSuccess={() => {
                    loadAllData();
                    showToast('Sesión de administrador iniciada.');
                  }}
                />
              ) : (
                <AdminPanel
                  activeTab={adminTab}
                  onChangeTab={setAdminTab}
                  adminEmail={session?.user?.email ?? undefined}
                  players={players}
                  matches={matches}
                  venues={venues}
                  settings={settings}
                  resultMatchId={resultMatchId}
                  onSignOut={handleSignOut}
                  onSavePlayer={handleSavePlayer}
                  onDeletePlayer={handleDeletePlayer}
                  onSaveVenue={handleSaveVenue}
                  onDeleteVenue={handleDeleteVenue}
                  onSavePendingMatch={handleSavePendingMatch}
                  onSaveFinishedMatch={handleSaveFinishedMatch}
                  onSaveSettings={handleSaveSettings}
                  onSeedIfEmpty={handleSeedIfEmpty}
                />
              ))}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800 bg-zinc-950/95 px-2 py-1.5 backdrop-blur-md sm:hidden">
        <div className={`grid ${mobileColsClass} gap-1`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
                {item.badge !== undefined && (
                  <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-zinc-950 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl backdrop-blur-md sm:bottom-6 ${
            toast.variant === 'error'
              ? 'border-rose-500/40 bg-zinc-900/95 text-rose-200'
              : 'border-emerald-500/40 bg-zinc-900/95 text-emerald-200'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
