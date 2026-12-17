import React from 'react';
import {
  ClipboardCheck,
  LogOut,
  MapPin,
  Scale,
  Settings,
  Users,
} from 'lucide-react';
import { GroupSettings, Match, Player, Venue } from '../../types';
import { PlayersManager } from './PlayersManager';
import { VenuesManager } from './VenuesManager';
import { ResultLoader } from './ResultLoader';
import { SettingsManager } from './SettingsManager';
import { TeamBalancerView } from '../TeamBalancerView';

export type AdminTab = 'players' | 'venues' | 'balancer' | 'results' | 'settings';

interface AdminPanelProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  adminEmail?: string;
  players: Player[];
  matches: Match[];
  venues: Venue[];
  settings: GroupSettings;
  resultMatchId: string | null;
  onSignOut: () => Promise<void>;
  onSavePlayer: (player: Player) => Promise<void>;
  onDeletePlayer: (playerId: string) => Promise<void>;
  onSaveVenue: (venue: Venue) => Promise<void>;
  onDeleteVenue: (venueId: string) => Promise<void>;
  onSavePendingMatch: (match: Match, openResultLoader: boolean) => Promise<void>;
  onSaveFinishedMatch: (match: Match) => Promise<void>;
  onSaveSettings: (settings: GroupSettings) => Promise<void>;
  onSeedIfEmpty: () => Promise<void>;
}

const ADMIN_TABS: {
  id: AdminTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'players', label: 'Jugadores', icon: Users },
  { id: 'venues', label: 'Canchas', icon: MapPin },
  { id: 'balancer', label: 'Armador', icon: Scale },
  { id: 'results', label: 'Cargar Notas', icon: ClipboardCheck },
  { id: 'settings', label: 'Configuración', icon: Settings },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  activeTab,
  onChangeTab,
  adminEmail,
  players,
  matches,
  venues,
  settings,
  resultMatchId,
  onSignOut,
  onSavePlayer,
  onDeletePlayer,
  onSaveVenue,
  onDeleteVenue,
  onSavePendingMatch,
  onSaveFinishedMatch,
  onSaveSettings,
  onSeedIfEmpty,
}) => {
  const pendingCount = matches.filter((m) => m.status === 'pending').length;
  const isTableEmpty =
    players.length === 0 && venues.length === 0 && matches.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-zinc-900/90 p-2">
        <div className="flex flex-1 items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.id === 'results' && pendingCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
          title={adminEmail ? `Sesión: ${adminEmail}` : 'Cerrar sesión'}
        >
          <LogOut className="h-3.5 w-3.5 text-rose-400" />
          Cerrar sesión
        </button>
      </div>

      {activeTab === 'players' && (
        <PlayersManager
          players={players}
          matches={matches}
          settings={settings}
          onSavePlayer={onSavePlayer}
          onDeletePlayer={onDeletePlayer}
        />
      )}

      {activeTab === 'venues' && (
        <VenuesManager
          venues={venues}
          matches={matches}
          onSaveVenue={onSaveVenue}
          onDeleteVenue={onDeleteVenue}
        />
      )}

      {activeTab === 'balancer' && (
        <TeamBalancerView
          players={players}
          venues={venues}
          onSavePendingMatch={onSavePendingMatch}
        />
      )}

      {activeTab === 'results' && (
        <ResultLoader
          players={players}
          matches={matches}
          venues={venues}
          initialMatchId={resultMatchId}
          onSaveFinishedMatch={onSaveFinishedMatch}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsManager
          settings={settings}
          adminEmail={adminEmail}
          isTableEmpty={isTableEmpty}
          onSaveSettings={onSaveSettings}
          onSeedIfEmpty={onSeedIfEmpty}
        />
      )}
    </div>
  );
};
