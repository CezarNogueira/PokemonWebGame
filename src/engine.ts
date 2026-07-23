import { OwnedPokemon, Species, BaseStats } from "./types";
import { getSpecies, getMove, EEVEE_STONE_EVOLUTIONS, getNature, randomNature } from "./data";

let uidCounter = 0;
export function makeUid(): string {
  uidCounter += 1;
  return `pk_${Date.now().toString(36)}_${uidCounter}`;
}

// XP necessário para atingir um determinado nível (curva mais suave)
export function xpForLevel(level: number): number {
  return Math.floor(12 + level * level * 1.6);
}

// Calcula stats de um Pokémon num dado nível a partir dos base stats.
// Se uma natureza for informada, aplica +10% no stat favorecido e -10% no prejudicado.
export function calcStats(base: BaseStats, level: number, natureId?: string): BaseStats {
  const f = (b: number) => Math.floor((b * 2 * level) / 100) + 5;
  const stats: BaseStats = {
    hp: Math.floor((base.hp * 2 * level) / 100) + level + 10,
    attack: f(base.attack),
    defense: f(base.defense),
    spAttack: f(base.spAttack),
    spDefense: f(base.spDefense),
    speed: f(base.speed),
  };
  if (natureId) {
    const nat = getNature(natureId);
    if (nat.up) stats[nat.up] = Math.floor(stats[nat.up] * 1.1);
    if (nat.down) stats[nat.down] = Math.max(1, Math.floor(stats[nat.down] * 0.9));
  }
  return stats;
}

// Golpes que uma espécie conhece até um dado nível (máx 4, os mais recentes)
export function movesUpToLevel(species: Species, level: number): string[] {
  const learnable = species.learnset
    .map((id) => getMove(id))
    .filter((m): m is NonNullable<typeof m> => !!m && m.reqLevel <= level)
    .sort((a, b) => a.reqLevel - b.reqLevel);
  // pega os 4 mais avançados que já pode usar
  return learnable.slice(-4).map((m) => m.id);
}

// Constrói o mapa de PP por golpe para uma lista de golpes,
// preservando o PP atual de golpes que já existiam (prev)
export function buildMovePp(
  moves: string[],
  prev?: Record<string, { current: number; max: number }>
): Record<string, { current: number; max: number }> {
  const out: Record<string, { current: number; max: number }> = {};
  for (const mid of moves) {
    const mv = getMove(mid);
    const max = mv?.maxPp ?? 20;
    if (prev && prev[mid]) {
      out[mid] = { current: Math.min(prev[mid].current, max), max };
    } else {
      out[mid] = { current: max, max };
    }
  }
  return out;
}

// Cria uma instância de Pokémon
export function createPokemon(speciesId: number, level: number, nickname?: string, natureId?: string): OwnedPokemon {
  const species = getSpecies(speciesId)!;
  const nature = natureId ?? randomNature();
  const stats = calcStats(species.base, level, nature);
  const knownMoves = movesUpToLevel(species, level);
  return {
    uid: makeUid(),
    speciesId,
    nickname: nickname ?? species.name,
    level,
    xp: 0,
    xpToNext: xpForLevel(level + 1),
    currentHp: stats.hp,
    maxHp: stats.hp,
    movePp: buildMovePp(knownMoves),
    nature,
    stats,
    knownMoves,
  };
}

export type LevelUpInfo = {
  pokemon: OwnedPokemon;
  leveledUp: boolean;
  newLevel: number;
  newMoves: string[];   // golpes recém aprendidos
  evolvedInto?: number; // id da nova espécie, se evoluiu
};

// Aplica XP a um Pokémon, tratando level up, novos golpes e evolução
export function gainXp(pk: OwnedPokemon, amount: number): LevelUpInfo {
  const p: OwnedPokemon = { ...pk, stats: { ...pk.stats }, knownMoves: [...pk.knownMoves] };
  p.xp += amount;
  let leveledUp = false;
  const newMoves: string[] = [];
  let evolvedInto: number | undefined;
  let species = getSpecies(p.speciesId)!;

  while (p.xp >= p.xpToNext && p.level < 100) {
    p.xp -= p.xpToNext;
    p.level += 1;
    p.xpToNext = xpForLevel(p.level + 1);
    leveledUp = true;

    // recalcula stats mantendo proporção de HP
    const hpRatio = p.currentHp / p.maxHp;
    p.stats = calcStats(species.base, p.level, p.nature);
    p.maxHp = p.stats.hp;
    p.currentHp = Math.max(1, Math.round(p.maxHp * hpRatio));

    // aprender novos golpes deste nível
    for (const mid of species.learnset) {
      const move = getMove(mid);
      if (move && move.reqLevel === p.level && !p.knownMoves.includes(mid)) {
        if (p.knownMoves.length < 4) {
          p.knownMoves.push(mid);
        } else {
          // substitui o golpe mais fraco pelo novo
          p.knownMoves.sort((a, b) => (getMove(a)?.power ?? 0) - (getMove(b)?.power ?? 0));
          p.knownMoves[0] = mid;
        }
        newMoves.push(mid);
      }
    }

    // evolução
    if (species.evolvesTo && species.evolvesAtLevel && p.level >= species.evolvesAtLevel) {
      const evo = getSpecies(species.evolvesTo);
      if (evo) {
        evolvedInto = evo.id;
        p.speciesId = evo.id;
        if (p.nickname === species.name) p.nickname = evo.name;
        species = evo;
        const ratio = p.currentHp / p.maxHp;
        p.stats = calcStats(species.base, p.level, p.nature);
        p.maxHp = p.stats.hp;
        p.currentHp = Math.max(1, Math.round(p.maxHp * ratio));
        // aprende golpes disponíveis da nova espécie
        const evoMoves = movesUpToLevel(species, p.level);
        for (const mid of evoMoves) {
          if (!p.knownMoves.includes(mid) && p.knownMoves.length < 4) {
            p.knownMoves.push(mid);
            newMoves.push(mid);
          }
        }
      }
    }
  }

  // reconstrói o PP por golpe: mantém o PP atual dos golpes antigos e
  // dá PP cheio aos golpes recém aprendidos
  p.movePp = buildMovePp(p.knownMoves, pk.movePp);

  return { pokemon: p, leveledUp, newLevel: p.level, newMoves, evolvedInto };
}

// Evolui um Pokémon usando uma pedra. Retorna o novo OwnedPokemon evoluído,
// ou null se aquela pedra não serve para esse Pokémon.
export function evolveByStone(pk: OwnedPokemon, stoneId: string): OwnedPokemon | null {
  const species = getSpecies(pk.speciesId);
  if (!species) return null;

  // Caso especial: Eevee (id 133) evolui conforme a pedra
  let targetId: number | undefined;
  if (pk.speciesId === 133) {
    targetId = EEVEE_STONE_EVOLUTIONS[stoneId];
  } else if (species.evolvesByStone === stoneId && species.evolvesTo) {
    targetId = species.evolvesTo;
  }
  if (!targetId) return null;

  const evo = getSpecies(targetId);
  if (!evo) return null;

  const p: OwnedPokemon = { ...pk, stats: { ...pk.stats }, knownMoves: [...pk.knownMoves] };
  const ratio = p.currentHp / p.maxHp;
  p.speciesId = evo.id;
  if (p.nickname === species.name) p.nickname = evo.name;
  p.stats = calcStats(evo.base, p.level, p.nature);
  p.maxHp = p.stats.hp;
  p.currentHp = Math.max(1, Math.round(p.maxHp * ratio));
  // aprende novos golpes disponíveis da evolução (sem estourar 4)
  for (const mid of movesUpToLevel(evo, p.level)) {
    if (!p.knownMoves.includes(mid) && p.knownMoves.length < 4) p.knownMoves.push(mid);
  }
  p.movePp = buildMovePp(p.knownMoves, pk.movePp);
  return p;
}

// Fórmula de chance de captura (0 a 1)
export function catchChance(
  species: Species,
  currentHp: number,
  maxHp: number,
  ballBonus: number
): number {
  const hpFactor = (3 * maxHp - 2 * currentHp) / (3 * maxHp);
  const raw = ((species.catchRate * ballBonus) / 255) * hpFactor;
  return Math.min(0.95, Math.max(0.03, raw));
}

// Sorteia um nível dentro do range de encontro
export function randomLevel(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}
