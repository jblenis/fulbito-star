import { Player, Position, TeamMetrics } from '../types';

const ALL_POSITIONS: Position[] = ['ARQ', 'DEF', 'MED', 'DEL'];

function createEmptyPositionMap(): Record<Position, number> {
  return { ARQ: 0, DEF: 0, MED: 0, DEL: 0 };
}

function getSplitSignature(teamA: Player[], teamB: Player[]): string {
  const idsA = teamA.map((p) => p.id).sort().join(',');
  const idsB = teamB.map((p) => p.id).sort().join(',');
  return idsA < idsB ? `${idsA}|${idsB}` : `${idsB}|${idsA}`;
}

/**
 * Calcula métricas de fuerza y cobertura posicional para dos equipos dados.
 * Se reutiliza tanto al generar equipos como al mover jugadores manualmente.
 */
export function computeTeamMetrics(teamA: Player[], teamB: Player[]): TeamMetrics {
  const sumA = Number(teamA.reduce((acc, p) => acc + p.baseRating, 0).toFixed(2));
  const sumB = Number(teamB.reduce((acc, p) => acc + p.baseRating, 0).toFixed(2));
  const avgA = teamA.length > 0 ? Number((sumA / teamA.length).toFixed(2)) : 0;
  const avgB = teamB.length > 0 ? Number((sumB / teamB.length).toFixed(2)) : 0;
  const avgDiff = Number(Math.abs(avgA - avgB).toFixed(2));

  const maxAvg = Math.max(avgA, avgB);
  const balancePercent =
    teamA.length === 0 || teamB.length === 0
      ? 0
      : maxAvg > 0
      ? Math.max(0, Math.min(100, Math.round((1 - avgDiff / maxAvg) * 100)))
      : 100;

  const positionsA = createEmptyPositionMap();
  const positionsB = createEmptyPositionMap();

  for (const p of teamA) {
    for (const pos of p.positions) {
      positionsA[pos] += 1;
    }
  }
  for (const p of teamB) {
    for (const pos of p.positions) {
      positionsB[pos] += 1;
    }
  }

  return {
    teamA,
    teamB,
    sumA,
    sumB,
    avgA,
    avgB,
    avgDiff,
    balancePercent,
    positionsA,
    positionsB,
  };
}

function getPositionalStats(team: Player[]): {
  weighted: Record<Position, number>;
  raw: Record<Position, number>;
} {
  const weighted = createEmptyPositionMap();
  const raw = createEmptyPositionMap();

  for (const player of team) {
    const count = player.positions.length || 1;
    const share = 1 / count;
    for (const pos of player.positions) {
      weighted[pos] += share;
      raw[pos] += 1;
    }
  }

  return { weighted, raw };
}

function evaluateSplitCost(
  teamA: Player[],
  teamB: Player[],
  poolRawCounts: Record<Position, number>
): { cost: number; avgDiff: number } {
  const sumA = teamA.reduce((acc, p) => acc + p.baseRating, 0);
  const sumB = teamB.reduce((acc, p) => acc + p.baseRating, 0);
  const avgA = teamA.length > 0 ? sumA / teamA.length : 0;
  const avgB = teamB.length > 0 ? sumB / teamB.length : 0;
  const avgDiff = Math.abs(avgA - avgB);
  const sumDiff = Math.abs(sumA - sumB);

  const statsA = getPositionalStats(teamA);
  const statsB = getPositionalStats(teamB);

  let positionPenalty = 0;
  let missingRolePenalty = 0;

  for (const pos of ALL_POSITIONS) {
    const diffWeighted = Math.abs(statsA.weighted[pos] - statsB.weighted[pos]);
    const diffRaw = Math.abs(statsA.raw[pos] - statsB.raw[pos]);
    const weightMultiplier = pos === 'ARQ' ? 2.4 : 1.0;

    positionPenalty += (diffWeighted * 1.4 + diffRaw * 0.6) * weightMultiplier;

    // Si en el grupo hay al menos 2 jugadores que cubren esta posición,
    // penalizar fuerte si un equipo queda con 0 cobertura.
    if (poolRawCounts[pos] >= 2) {
      if (statsA.raw[pos] === 0 || statsB.raw[pos] === 0) {
        missingRolePenalty += pos === 'ARQ' ? 5.0 : 2.5;
      }
    }
  }

  const cost =
    avgDiff * 12.0 +
    sumDiff * 1.5 +
    positionPenalty * 1.6 +
    missingRolePenalty;

  return { cost, avgDiff };
}

export interface BalanceOptions {
  /** Firma del armado actual para garantizar una variante distinta al re-sortear */
  avoidSignature?: string;
  /** Índice de variación para recorrer alternativas bien balanceadas */
  variationIndex?: number;
}

/**
 * Genera dos equipos equilibrados por nivel base y cobertura de posiciones
 * (soportando múltiples posiciones por jugador).
 */
export function generateBalancedTeams(
  selectedPlayers: Player[],
  options: BalanceOptions = {}
): TeamMetrics {
  const n = selectedPlayers.length;
  if (n < 2) {
    return computeTeamMetrics(selectedPlayers, []);
  }

  const targetSizeA = Math.floor(n / 2);
  const poolRawCounts = createEmptyPositionMap();
  for (const p of selectedPlayers) {
    for (const pos of p.positions) {
      poolRawCounts[pos] += 1;
    }
  }

  interface Candidate {
    teamA: Player[];
    teamB: Player[];
    cost: number;
    avgDiff: number;
    signature: string;
  }

  const candidates: Candidate[] = [];
  const seenSignatures = new Set<string>();

  if (n <= 16) {
    // Búsqueda combinatoria exacta para F5 (10), F7 (14) o hasta 16 jugadores.
    // Fijamos el primer jugador en Team A si n es par para evitar duplicar espejos A<->B.
    const fixFirst = n % 2 === 0;
    const currentA: number[] = fixFirst ? [0] : [];

    const backtrack = (startIdx: number) => {
      if (currentA.length === targetSizeA) {
        const inA = new Set(currentA);
        const teamA: Player[] = [];
        const teamB: Player[] = [];
        for (let i = 0; i < n; i++) {
          if (inA.has(i)) teamA.push(selectedPlayers[i]);
          else teamB.push(selectedPlayers[i]);
        }

        const signature = getSplitSignature(teamA, teamB);
        if (!seenSignatures.has(signature)) {
          seenSignatures.add(signature);
          const { cost, avgDiff } = evaluateSplitCost(teamA, teamB, poolRawCounts);
          candidates.push({ teamA, teamB, cost, avgDiff, signature });
        }
        return;
      }

      const needed = targetSizeA - currentA.length;
      for (let i = startIdx; i <= n - needed; i++) {
        currentA.push(i);
        backtrack(i + 1);
        currentA.pop();
      }
    };

    backtrack(fixFirst ? 1 : 0);
  } else {
    // Para listas más grandes en modo libre, muestreo aleatorio + ordenamiento por rating
    const indices = selectedPlayers.map((_, idx) => idx);
    for (let iter = 0; iter < 3000; iter++) {
      // Fisher-Yates parcial
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = indices[i];
        indices[i] = indices[j];
        indices[j] = tmp;
      }

      const teamA = indices.slice(0, targetSizeA).map((i) => selectedPlayers[i]);
      const teamB = indices.slice(targetSizeA).map((i) => selectedPlayers[i]);
      const signature = getSplitSignature(teamA, teamB);
      if (!seenSignatures.has(signature)) {
        seenSignatures.add(signature);
        const { cost, avgDiff } = evaluateSplitCost(teamA, teamB, poolRawCounts);
        candidates.push({ teamA, teamB, cost, avgDiff, signature });
      }
    }
  }

  candidates.sort((a, b) => a.cost - b.cost);

  if (candidates.length === 0) {
    return computeTeamMetrics(selectedPlayers.slice(0, targetSizeA), selectedPlayers.slice(targetSizeA));
  }

  const best = candidates[0];
  const { avoidSignature, variationIndex = 0 } = options;

  if (!avoidSignature && variationIndex === 0) {
    return computeTeamMetrics(best.teamA, best.teamB);
  }

  // Filtrar alternativas dentro de un umbral muy parejo respecto al mejor split
  const maxAllowedDiff = best.avgDiff + 0.35;
  const maxAllowedCost = best.cost + 4.5;
  const topPool = candidates.filter(
    (c) =>
      c.signature !== avoidSignature &&
      c.avgDiff <= maxAllowedDiff &&
      c.cost <= maxAllowedCost
  );

  const fallbackPool =
    topPool.length > 0
      ? topPool
      : candidates.filter((c) => c.signature !== avoidSignature).slice(0, 6);

  const pool = fallbackPool.length > 0 ? fallbackPool : [best];
  const picked = pool[variationIndex % pool.length];

  return computeTeamMetrics(picked.teamA, picked.teamB);
}

export function getSplitKey(teamA: Player[], teamB: Player[]): string {
  return getSplitSignature(teamA, teamB);
}
