import { GroupSettings, Match, Player, PlayerStats } from '../types';

export interface CalculateStatsOptions {
  venueId?: string;
  includeInactive?: boolean;
}

/**
 * Calcula estadísticas en tiempo real a partir de los partidos finalizados.
 * Pure function: no muta inputs y no depende de almacenamiento externo.
 */
export function calculatePlayerStats(
  players: Player[],
  matches: Match[],
  settings: GroupSettings,
  options: CalculateStatsOptions = {}
): PlayerStats[] {
  const { venueId, includeInactive = false } = options;

  const finishedMatches = matches.filter((m) => m.status === 'finished');
  const filteredMatches = venueId
    ? finishedMatches.filter((m) => m.venueId === venueId)
    : finishedMatches;

  // Para la sugerencia de rating siempre usamos el historial total de partidos finalizados
  const overallTotals = new Map<string, { pj: number; scoreSum: number }>();
  for (const match of finishedMatches) {
    for (const entry of match.entries) {
      const prev = overallTotals.get(entry.playerId) ?? { pj: 0, scoreSum: 0 };
      prev.pj += 1;
      prev.scoreSum += entry.score;
      overallTotals.set(entry.playerId, prev);
    }
  }

  const targetPlayers = includeInactive ? players : players.filter((p) => p.active);

  return targetPlayers.map((player) => {
    let pj = 0;
    let pg = 0;
    let pe = 0;
    let pp = 0;
    let totalScore = 0;
    let goals = 0;
    let assists = 0;
    let mvpCount = 0;

    for (const match of filteredMatches) {
      const entry = match.entries.find((e) => e.playerId === player.id);
      if (!entry) continue;

      pj += 1;
      totalScore += entry.score;
      goals += entry.goals ?? 0;
      assists += entry.assists ?? 0;
      if (entry.isMvp) mvpCount += 1;

      if (match.result === 'DRAW') {
        pe += 1;
      } else if (match.result === entry.team) {
        pg += 1;
      } else if (match.result) {
        pp += 1;
      }
    }

    const avgScore = pj > 0 ? Number((totalScore / pj).toFixed(2)) : 0;
    const winRate = pj > 0 ? Number(((pg / pj) * 100).toFixed(1)) : 0;

    const overall = overallTotals.get(player.id) ?? { pj: 0, scoreSum: 0 };
    const minMatches = settings.minMatchesForAutoRating || 10;
    const hasEnoughForSuggestion = overall.pj >= minMatches;
    const overallAvg = overall.pj > 0 ? overall.scoreSum / overall.pj : 0;
    // Redondeo a pasos de 0.1 (ej. 8.2) para que la sugerencia sea clara y accionable
    const suggestedRating = hasEnoughForSuggestion
      ? Number(overallAvg.toFixed(1))
      : null;

    const hasPendingSuggestion =
      suggestedRating !== null &&
      Math.abs(suggestedRating - player.baseRating) >= 0.1;

    return {
      player,
      pj,
      pg,
      pe,
      pp,
      winRate,
      avgScore,
      totalScore: Number(totalScore.toFixed(1)),
      goals,
      assists,
      mvpCount,
      hasEnoughForSuggestion,
      suggestedRating,
      hasPendingSuggestion,
    };
  });
}
