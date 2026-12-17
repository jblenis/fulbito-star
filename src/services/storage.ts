import { requireSupabase } from '../lib/supabase';
import {
  GroupSettings,
  Match,
  MatchFormat,
  MatchResult,
  MatchStatus,
  Player,
  PlayerMatchEntry,
  Position,
  Venue,
} from '../types';

export interface GroupDataSnapshot {
  players: Player[];
  matches: Match[];
  venues: Venue[];
  settings: GroupSettings;
}

export interface IStorageService {
  getSettings(): Promise<GroupSettings>;
  saveSettings(settings: GroupSettings): Promise<GroupSettings>;

  getPlayers(): Promise<Player[]>;
  savePlayer(player: Player): Promise<Player[]>;
  deletePlayer(playerId: string): Promise<Player[]>;

  getVenues(): Promise<Venue[]>;
  saveVenue(venue: Venue): Promise<Venue[]>;
  deleteVenue(venueId: string): Promise<Venue[]>;

  getMatches(): Promise<Match[]>;
  saveMatch(match: Match): Promise<Match[]>;
  deleteMatch(matchId: string): Promise<Match[]>;

  fetchAll(): Promise<GroupDataSnapshot>;
  seedInitialDataIfEmpty(): Promise<{ seeded: boolean; snapshot: GroupDataSnapshot }>;
}

const DEFAULT_SETTINGS: GroupSettings = {
  groupName: 'La Fecha FC',
  minMatchesForAutoRating: 10,
};

// ============================================================================
// Tipos crudos de filas en PostgreSQL (Supabase)
// ============================================================================

interface DbSettingsRow {
  id: string;
  group_name: string;
  min_matches_for_auto_rating: number;
}

interface DbVenueRow {
  id: string;
  name: string;
  address: string | null;
  notes: string | null;
}

interface DbPlayerRow {
  id: string;
  name: string;
  nickname: string | null;
  avatar_url: string | null;
  positions: string[];
  base_rating: number | string;
  active: boolean;
  created_at: string;
}

interface DbMatchEntryRow {
  match_id: string;
  player_id: string;
  team: string;
  score: number | string;
  goals: number | null;
  assists: number | null;
  is_mvp: boolean;
}

interface DbMatchRow {
  id: string;
  date: string;
  venue_id: string | null;
  format: number;
  status: string;
  result: string | null;
  notes: string | null;
  match_entries?: DbMatchEntryRow[];
}

function mapPlayerRow(row: DbPlayerRow): Player {
  return {
    id: row.id,
    name: row.name,
    nickname: row.nickname ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    positions: (row.positions ?? ['MED']) as Position[],
    baseRating: Number(row.base_rating),
    active: row.active,
    createdAt: row.created_at,
  };
}

function mapVenueRow(row: DbVenueRow): Venue {
  return {
    id: row.id,
    name: row.name,
    address: row.address ?? undefined,
    notes: row.notes ?? undefined,
  };
}

function mapMatchEntryRow(row: DbMatchEntryRow): PlayerMatchEntry {
  return {
    playerId: row.player_id,
    team: row.team === 'B' ? 'B' : 'A',
    score: Number(row.score),
    goals: row.goals ?? undefined,
    assists: row.assists ?? undefined,
    isMvp: row.is_mvp || undefined,
  };
}

function mapMatchRow(row: DbMatchRow): Match {
  return {
    id: row.id,
    date: row.date,
    venueId: row.venue_id ?? '',
    format: (row.format === 7 ? 7 : 5) as MatchFormat,
    status: (row.status === 'pending' ? 'pending' : 'finished') as MatchStatus,
    result: (row.result ?? undefined) as MatchResult | undefined,
    notes: row.notes ?? undefined,
    entries: (row.match_entries ?? []).map(mapMatchEntryRow),
  };
}

function formatSupabaseError(
  context: string,
  err: { message: string; code?: string },
  isRead = false
): Error {
  if (err.code === '42501' || err.message.toLowerCase().includes('row-level security')) {
    if (isRead) {
      return new Error(
        `${context}: faltan permisos de lectura pública en Supabase (${err.message}). Ejecutá los GRANT y políticas de supabase/schema.sql en el SQL Editor.`
      );
    }
    return new Error(
      `${context}: permisos insuficientes. Iniciá sesión como administrador.`
    );
  }
  return new Error(`${context}: ${err.message}`);
}

// ============================================================================
// Datos de ejemplo opcionales para inicializar tablas vacías desde Admin
// ============================================================================

const SEED_VENUES: Venue[] = [
  {
    id: 'v1',
    name: 'El Predio Fútbol',
    address: 'Av. del Libertador 4820',
    notes: 'Sintético caucho · Techada · Vestuario y parrilla',
  },
  {
    id: 'v2',
    name: 'La Catedral Indoor',
    address: 'Honduras 5410, Palermo',
    notes: 'F5 / F7 · Césped FIFA Quality · Estacionamiento',
  },
  {
    id: 'v3',
    name: 'Parque Norte Sintético',
    address: 'Av. Cantilo s/n, Cancha 4',
    notes: 'Aire libre · Iluminación LED · Bar post-partido',
  },
];

const SEED_PLAYERS: Player[] = [
  { id: 'p1', name: 'Tomás Echeverría', nickname: 'Tomi', positions: ['DEL', 'MED'], baseRating: 7.5, active: true, createdAt: '2026-01-10T10:00:00.000Z' },
  { id: 'p2', name: 'Lucas Fernández', nickname: 'Lucho', positions: ['MED'], baseRating: 8.5, active: true, createdAt: '2026-01-10T10:00:00.000Z' },
  { id: 'p3', name: 'Mateo Quiroga', nickname: 'Mati', positions: ['DEF', 'MED'], baseRating: 8.5, active: true, createdAt: '2026-01-12T10:00:00.000Z' },
  { id: 'p4', name: 'Santiago Morales', nickname: 'Santi', positions: ['ARQ'], baseRating: 7.5, active: true, createdAt: '2026-01-12T10:00:00.000Z' },
  { id: 'p5', name: 'Nicolás Roldán', nickname: 'Nico', positions: ['DEF'], baseRating: 7.0, active: true, createdAt: '2026-01-15T10:00:00.000Z' },
  { id: 'p6', name: 'Federico Gómez', nickname: 'Fede', positions: ['DEL'], baseRating: 8.0, active: true, createdAt: '2026-01-18T10:00:00.000Z' },
  { id: 'p7', name: 'Joaquín Pereyra', nickname: 'Joaco', positions: ['ARQ', 'DEF'], baseRating: 7.0, active: true, createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'p8', name: 'Agustín Cabrera', nickname: 'Agus', positions: ['MED', 'DEL'], baseRating: 7.5, active: true, createdAt: '2026-01-22T10:00:00.000Z' },
  { id: 'p9', name: 'Ignacio Méndez', nickname: 'Nacho', positions: ['DEF'], baseRating: 6.5, active: true, createdAt: '2026-02-01T10:00:00.000Z' },
  { id: 'p10', name: 'Bruno Acosta', nickname: 'Bruni', positions: ['MED'], baseRating: 7.0, active: true, createdAt: '2026-02-03T10:00:00.000Z' },
  { id: 'p11', name: 'Valentín Sosa', nickname: 'Valen', positions: ['DEL', 'MED'], baseRating: 6.5, active: true, createdAt: '2026-02-05T10:00:00.000Z' },
  { id: 'p12', name: 'Emiliano Duarte', nickname: 'Emi', positions: ['DEF', 'DEL'], baseRating: 7.5, active: true, createdAt: '2026-02-10T10:00:00.000Z' },
  { id: 'p13', name: 'Franco Herrera', nickname: 'Fran', positions: ['MED', 'DEF'], baseRating: 6.0, active: true, createdAt: '2026-02-14T10:00:00.000Z' },
  { id: 'p14', name: 'Martín Silva', nickname: 'Tincho', positions: ['ARQ', 'MED'], baseRating: 8.0, active: true, createdAt: '2026-02-18T10:00:00.000Z' },
];

const SEED_MATCHES: Match[] = [
  {
    id: 'm10', date: '2026-12-10', venueId: 'v1', format: 7, status: 'finished', result: 'A',
    notes: 'Partidazo bajo lluvia, 6-5 en el último minuto',
    entries: [
      { playerId: 'p1', team: 'A', score: 9.0, goals: 3, assists: 1, isMvp: true },
      { playerId: 'p4', team: 'A', score: 8.5 }, { playerId: 'p5', team: 'A', score: 7.5 },
      { playerId: 'p8', team: 'A', score: 8.0, goals: 2 }, { playerId: 'p9', team: 'A', score: 7.0 },
      { playerId: 'p10', team: 'A', score: 7.5, assists: 2 }, { playerId: 'p12', team: 'A', score: 7.5, goals: 1 },
      { playerId: 'p2', team: 'B', score: 8.5, goals: 2, assists: 1 }, { playerId: 'p3', team: 'B', score: 7.0 },
      { playerId: 'p6', team: 'B', score: 8.0, goals: 2 }, { playerId: 'p7', team: 'B', score: 7.0 },
      { playerId: 'p11', team: 'B', score: 6.5, goals: 1 }, { playerId: 'p13', team: 'B', score: 6.5 },
      { playerId: 'p14', team: 'B', score: 8.0 },
    ],
  },
  {
    id: 'm9', date: '2026-12-03', venueId: 'v2', format: 5, status: 'finished', result: 'DRAW',
    notes: 'Empate 4-4 muy trabado en el medio',
    entries: [
      { playerId: 'p1', team: 'A', score: 8.5, goals: 2 }, { playerId: 'p3', team: 'A', score: 7.5 },
      { playerId: 'p4', team: 'A', score: 8.0 }, { playerId: 'p6', team: 'A', score: 7.5, goals: 2 },
      { playerId: 'p13', team: 'A', score: 6.5 }, { playerId: 'p2', team: 'B', score: 9.0, goals: 2, assists: 1, isMvp: true },
      { playerId: 'p5', team: 'B', score: 7.5 }, { playerId: 'p7', team: 'B', score: 7.5 },
      { playerId: 'p8', team: 'B', score: 8.0, goals: 1 }, { playerId: 'p11', team: 'B', score: 7.0, goals: 1 },
    ],
  },
  {
    id: 'm8', date: '2026-11-26', venueId: 'v3', format: 7, status: 'finished', result: 'B',
    notes: 'Equipo B dominó de contraataque',
    entries: [
      { playerId: 'p2', team: 'A', score: 8.0, goals: 1 }, { playerId: 'p3', team: 'A', score: 7.0 },
      { playerId: 'p5', team: 'A', score: 6.5 }, { playerId: 'p7', team: 'A', score: 6.5 },
      { playerId: 'p9', team: 'A', score: 6.0 }, { playerId: 'p11', team: 'A', score: 6.5, goals: 1 },
      { playerId: 'p14', team: 'A', score: 7.5 }, { playerId: 'p1', team: 'B', score: 9.0, goals: 2, assists: 2, isMvp: true },
      { playerId: 'p4', team: 'B', score: 8.5 }, { playerId: 'p6', team: 'B', score: 8.5, goals: 2 },
      { playerId: 'p8', team: 'B', score: 8.0, goals: 1 }, { playerId: 'p10', team: 'B', score: 7.5 },
      { playerId: 'p12', team: 'B', score: 7.5 }, { playerId: 'p13', team: 'B', score: 7.0 },
    ],
  },
  {
    id: 'm7', date: '2026-11-19', venueId: 'v1', format: 5, status: 'finished', result: 'A',
    entries: [
      { playerId: 'p1', team: 'A', score: 8.5, goals: 3 }, { playerId: 'p4', team: 'A', score: 8.0 },
      { playerId: 'p5', team: 'A', score: 7.5 }, { playerId: 'p10', team: 'A', score: 8.0, goals: 1, assists: 2 },
      { playerId: 'p12', team: 'A', score: 8.0, goals: 1 }, { playerId: 'p2', team: 'B', score: 8.5, goals: 2 },
      { playerId: 'p3', team: 'B', score: 7.0 }, { playerId: 'p7', team: 'B', score: 7.0 },
      { playerId: 'p8', team: 'B', score: 7.5, goals: 1 }, { playerId: 'p9', team: 'B', score: 6.5 },
    ],
  },
  {
    id: 'm6', date: '2026-11-12', venueId: 'v2', format: 5, status: 'finished', result: 'B',
    entries: [
      { playerId: 'p3', team: 'A', score: 7.5 }, { playerId: 'p4', team: 'A', score: 8.0 },
      { playerId: 'p6', team: 'A', score: 7.5, goals: 2 }, { playerId: 'p9', team: 'A', score: 6.0 },
      { playerId: 'p13', team: 'A', score: 6.0 }, { playerId: 'p1', team: 'B', score: 8.5, goals: 2, assists: 1 },
      { playerId: 'p2', team: 'B', score: 9.0, goals: 2, isMvp: true }, { playerId: 'p5', team: 'B', score: 7.5 },
      { playerId: 'p11', team: 'B', score: 7.0, goals: 1 }, { playerId: 'p14', team: 'B', score: 8.0 },
    ],
  },
  {
    id: 'm5', date: '2026-11-05', venueId: 'v1', format: 5, status: 'finished', result: 'A',
    entries: [
      { playerId: 'p1', team: 'A', score: 8.5, goals: 2 }, { playerId: 'p2', team: 'A', score: 8.5, assists: 2 },
      { playerId: 'p4', team: 'A', score: 8.5 }, { playerId: 'p5', team: 'A', score: 7.0 },
      { playerId: 'p12', team: 'A', score: 7.5, goals: 1 }, { playerId: 'p3', team: 'B', score: 7.5 },
      { playerId: 'p6', team: 'B', score: 8.0, goals: 2 }, { playerId: 'p7', team: 'B', score: 6.5 },
      { playerId: 'p8', team: 'B', score: 7.5 }, { playerId: 'p10', team: 'B', score: 7.0 },
    ],
  },
  {
    id: 'm4', date: '2026-10-29', venueId: 'v3', format: 5, status: 'finished', result: 'B',
    entries: [
      { playerId: 'p3', team: 'A', score: 7.0 }, { playerId: 'p4', team: 'A', score: 8.0 },
      { playerId: 'p8', team: 'A', score: 7.5, goals: 1 }, { playerId: 'p9', team: 'A', score: 6.5 },
      { playerId: 'p11', team: 'A', score: 6.5 }, { playerId: 'p1', team: 'B', score: 8.5, goals: 3, isMvp: true },
      { playerId: 'p2', team: 'B', score: 8.5, goals: 1, assists: 2 }, { playerId: 'p5', team: 'B', score: 7.5 },
      { playerId: 'p7', team: 'B', score: 7.0 }, { playerId: 'p10', team: 'B', score: 7.5 },
    ],
  },
  {
    id: 'm3', date: '2026-10-22', venueId: 'v2', format: 5, status: 'finished', result: 'A',
    entries: [
      { playerId: 'p1', team: 'A', score: 8.5, goals: 2 }, { playerId: 'p2', team: 'A', score: 8.5, goals: 1 },
      { playerId: 'p4', team: 'A', score: 8.5 }, { playerId: 'p6', team: 'A', score: 8.0, goals: 2 },
      { playerId: 'p9', team: 'A', score: 7.0 }, { playerId: 'p3', team: 'B', score: 7.5 },
      { playerId: 'p5', team: 'B', score: 7.0 }, { playerId: 'p8', team: 'B', score: 7.5, goals: 1 },
      { playerId: 'p12', team: 'B', score: 7.5, goals: 1 }, { playerId: 'p14', team: 'B', score: 8.0 },
    ],
  },
  {
    id: 'm2', date: '2026-10-15', venueId: 'v1', format: 5, status: 'finished', result: 'DRAW',
    entries: [
      { playerId: 'p1', team: 'A', score: 8.5, goals: 2 }, { playerId: 'p3', team: 'A', score: 8.0 },
      { playerId: 'p4', team: 'A', score: 8.0 }, { playerId: 'p7', team: 'A', score: 7.0 },
      { playerId: 'p10', team: 'A', score: 7.5, goals: 1 }, { playerId: 'p2', team: 'B', score: 8.5, goals: 2 },
      { playerId: 'p5', team: 'B', score: 7.5 }, { playerId: 'p6', team: 'B', score: 8.0, goals: 1 },
      { playerId: 'p8', team: 'B', score: 7.5 }, { playerId: 'p11', team: 'B', score: 7.0 },
    ],
  },
  {
    id: 'm1', date: '2026-10-08', venueId: 'v3', format: 5, status: 'finished', result: 'A',
    entries: [
      { playerId: 'p1', team: 'A', score: 9.0, goals: 3, isMvp: true }, { playerId: 'p2', team: 'A', score: 8.5, assists: 2 },
      { playerId: 'p4', team: 'A', score: 8.0 }, { playerId: 'p5', team: 'A', score: 7.0 },
      { playerId: 'p8', team: 'A', score: 7.5, goals: 1 }, { playerId: 'p3', team: 'B', score: 7.5 },
      { playerId: 'p6', team: 'B', score: 7.5, goals: 1 }, { playerId: 'p7', team: 'B', score: 7.0 },
      { playerId: 'p10', team: 'B', score: 7.0 }, { playerId: 'p12', team: 'B', score: 7.5, goals: 1 },
    ],
  },
];

// ============================================================================
// Implementación Supabase
// ============================================================================

class SupabaseStorageService implements IStorageService {
  async getSettings(): Promise<GroupSettings> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('group_settings')
      .select('id, group_name, min_matches_for_auto_rating')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      throw formatSupabaseError('No se pudo cargar la configuración', error, true);
    }

    if (!data) return DEFAULT_SETTINGS;
    const row = data as DbSettingsRow;
    return {
      groupName: row.group_name,
      minMatchesForAutoRating: row.min_matches_for_auto_rating,
    };
  }

  async saveSettings(settings: GroupSettings): Promise<GroupSettings> {
    const client = requireSupabase();
    const { error } = await client.from('group_settings').upsert(
      {
        id: 'default',
        group_name: settings.groupName,
        min_matches_for_auto_rating: settings.minMatchesForAutoRating,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      throw formatSupabaseError('No se pudo guardar la configuración', error);
    }
    return settings;
  }

  async getPlayers(): Promise<Player[]> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('players')
      .select('id, name, nickname, avatar_url, positions, base_rating, active, created_at')
      .order('created_at', { ascending: true });

    if (error) {
      throw formatSupabaseError('No se pudieron cargar los jugadores', error, true);
    }

    return ((data ?? []) as DbPlayerRow[]).map(mapPlayerRow);
  }

  async savePlayer(player: Player): Promise<Player[]> {
    const client = requireSupabase();
    const { error } = await client.from('players').upsert(
      {
        id: player.id,
        name: player.name,
        nickname: player.nickname ?? null,
        avatar_url: player.avatarUrl ?? null,
        positions: player.positions,
        base_rating: player.baseRating,
        active: player.active,
        created_at: player.createdAt,
      },
      { onConflict: 'id' }
    );

    if (error) {
      throw formatSupabaseError('No se pudo guardar el jugador', error);
    }

    return this.getPlayers();
  }

  async deletePlayer(playerId: string): Promise<Player[]> {
    const client = requireSupabase();
    const { error } = await client.from('players').delete().eq('id', playerId);

    if (error) {
      throw formatSupabaseError('No se pudo eliminar el jugador', error);
    }

    return this.getPlayers();
  }

  async getVenues(): Promise<Venue[]> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('venues')
      .select('id, name, address, notes')
      .order('created_at', { ascending: true });

    if (error) {
      throw formatSupabaseError('No se pudieron cargar las canchas', error, true);
    }

    return ((data ?? []) as DbVenueRow[]).map(mapVenueRow);
  }

  async saveVenue(venue: Venue): Promise<Venue[]> {
    const client = requireSupabase();
    const { error } = await client.from('venues').upsert(
      {
        id: venue.id,
        name: venue.name,
        address: venue.address ?? null,
        notes: venue.notes ?? null,
      },
      { onConflict: 'id' }
    );

    if (error) {
      throw formatSupabaseError('No se pudo guardar la cancha', error);
    }

    return this.getVenues();
  }

  async deleteVenue(venueId: string): Promise<Venue[]> {
    const client = requireSupabase();
    const { error } = await client.from('venues').delete().eq('id', venueId);

    if (error) {
      throw formatSupabaseError('No se pudo eliminar la cancha', error);
    }

    return this.getVenues();
  }

  async getMatches(): Promise<Match[]> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('matches')
      .select(
        'id, date, venue_id, format, status, result, notes, match_entries(match_id, player_id, team, score, goals, assists, is_mvp)'
      )
      .order('date', { ascending: false });

    if (error) {
      throw formatSupabaseError('No se pudo cargar el historial de partidos', error, true);
    }

    return ((data ?? []) as DbMatchRow[]).map(mapMatchRow);
  }

  async saveMatch(match: Match): Promise<Match[]> {
    const client = requireSupabase();

    const { error: matchError } = await client.from('matches').upsert(
      {
        id: match.id,
        date: match.date,
        venue_id: match.venueId || null,
        format: match.format,
        status: match.status,
        result: match.result ?? null,
        notes: match.notes ?? null,
      },
      { onConflict: 'id' }
    );

    if (matchError) {
      throw formatSupabaseError('No se pudo guardar el partido', matchError);
    }

    // Reemplazamos las participaciones del partido para mantener consistencia
    const { error: deleteEntriesError } = await client
      .from('match_entries')
      .delete()
      .eq('match_id', match.id);

    if (deleteEntriesError) {
      throw formatSupabaseError(
        'No se pudieron actualizar los jugadores del partido',
        deleteEntriesError
      );
    }

    if (match.entries.length > 0) {
      const entryRows = match.entries.map((entry) => ({
        match_id: match.id,
        player_id: entry.playerId,
        team: entry.team,
        score: entry.score,
        goals: entry.goals ?? null,
        assists: entry.assists ?? null,
        is_mvp: Boolean(entry.isMvp),
      }));

      const { error: insertEntriesError } = await client
        .from('match_entries')
        .insert(entryRows);

      if (insertEntriesError) {
        throw formatSupabaseError(
          'No se pudieron guardar las notas de los jugadores',
          insertEntriesError
        );
      }
    }

    return this.getMatches();
  }

  async deleteMatch(matchId: string): Promise<Match[]> {
    const client = requireSupabase();
    const { error } = await client.from('matches').delete().eq('id', matchId);

    if (error) {
      throw formatSupabaseError('No se pudo eliminar el partido', error);
    }

    return this.getMatches();
  }

  async fetchAll(): Promise<GroupDataSnapshot> {
    const [settings, venues, players, matches] = await Promise.all([
      this.getSettings(),
      this.getVenues(),
      this.getPlayers(),
      this.getMatches(),
    ]);

    return { settings, venues, players, matches };
  }

  async seedInitialDataIfEmpty(): Promise<{
    seeded: boolean;
    snapshot: GroupDataSnapshot;
  }> {
    const client = requireSupabase();
    const current = await this.fetchAll();

    if (
      current.players.length > 0 ||
      current.venues.length > 0 ||
      current.matches.length > 0
    ) {
      return { seeded: false, snapshot: current };
    }

    const { error: vErr } = await client.from('venues').upsert(
      SEED_VENUES.map((v) => ({
        id: v.id,
        name: v.name,
        address: v.address ?? null,
        notes: v.notes ?? null,
      })),
      { onConflict: 'id' }
    );
    if (vErr) throw formatSupabaseError('Error al cargar canchas iniciales', vErr);

    const { error: pErr } = await client.from('players').upsert(
      SEED_PLAYERS.map((p) => ({
        id: p.id,
        name: p.name,
        nickname: p.nickname ?? null,
        positions: p.positions,
        base_rating: p.baseRating,
        active: p.active,
        created_at: p.createdAt,
      })),
      { onConflict: 'id' }
    );
    if (pErr) throw formatSupabaseError('Error al cargar jugadores iniciales', pErr);

    const { error: mErr } = await client.from('matches').upsert(
      SEED_MATCHES.map((m) => ({
        id: m.id,
        date: m.date,
        venue_id: m.venueId,
        format: m.format,
        status: m.status,
        result: m.result ?? null,
        notes: m.notes ?? null,
      })),
      { onConflict: 'id' }
    );
    if (mErr) throw formatSupabaseError('Error al cargar partidos iniciales', mErr);

    const allEntries = SEED_MATCHES.flatMap((m) =>
      m.entries.map((e) => ({
        match_id: m.id,
        player_id: e.playerId,
        team: e.team,
        score: e.score,
        goals: e.goals ?? null,
        assists: e.assists ?? null,
        is_mvp: Boolean(e.isMvp),
      }))
    );

    const { error: eErr } = await client
      .from('match_entries')
      .upsert(allEntries, { onConflict: 'match_id,player_id' });
    if (eErr) throw formatSupabaseError('Error al cargar participaciones iniciales', eErr);

    const snapshot = await this.fetchAll();
    return { seeded: true, snapshot };
  }
}

export const storageService: IStorageService = new SupabaseStorageService();

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
