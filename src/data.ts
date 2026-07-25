import { Species, Move, Item, City, GymBadge, PkType, Nature, EliteMember } from "./types";

// ==================================================================
// TABELA DE EFETIVIDADE DE TIPOS (simplificada, 1ª geração)
// multiplicador de dano do atacante -> defensor
// ==================================================================
export const TYPE_CHART: Partial<Record<PkType, Partial<Record<PkType, number>>>> = {
  Fogo:     { Grama: 2, Gelo: 2, Inseto: 2, Água: 0.5, Fogo: 0.5, Pedra: 0.5, Dragão: 0.5 },
  Água:     { Fogo: 2, Pedra: 2, Terrestre: 2, Água: 0.5, Grama: 0.5, Dragão: 0.5 },
  Grama:    { Água: 2, Pedra: 2, Terrestre: 2, Fogo: 0.5, Grama: 0.5, Venenoso: 0.5, Voador: 0.5, Inseto: 0.5, Dragão: 0.5 },
  Elétrico: { Água: 2, Voador: 2, Grama: 0.5, Elétrico: 0.5, Dragão: 0.5, Terrestre: 0 },
  Gelo:     { Grama: 2, Terrestre: 2, Voador: 2, Dragão: 2, Fogo: 0.5, Água: 0.5, Gelo: 0.5 },
  Lutador:  { Normal: 2, Pedra: 2, Gelo: 2, Voador: 0.5, Venenoso: 0.5, Psíquico: 0.5, Inseto: 0.5, Fantasma: 0 },
  Venenoso: { Grama: 2, Venenoso: 0.5, Terrestre: 0.5, Pedra: 0.5, Fantasma: 0.5 },
  Terrestre:{ Fogo: 2, Elétrico: 2, Venenoso: 2, Pedra: 2, Grama: 0.5, Inseto: 0.5, Voador: 0 },
  Voador:   { Grama: 2, Lutador: 2, Inseto: 2, Elétrico: 0.5, Pedra: 0.5 },
  Psíquico: { Lutador: 2, Venenoso: 2, Psíquico: 0.5 },
  Inseto:   { Grama: 2, Psíquico: 2, Venenoso: 2, Fogo: 0.5, Lutador: 0.5, Voador: 0.5 },
  Pedra:    { Fogo: 2, Gelo: 2, Voador: 2, Inseto: 2, Lutador: 0.5, Terrestre: 0.5 },
  Fantasma: { Psíquico: 2, Fantasma: 2, Normal: 0 },
  Dragão:   { Dragão: 2 },
  Normal:   { Pedra: 0.5, Fantasma: 0 },
};

export function typeEffectiveness(atk: PkType, defenders: PkType[]): number {
  let mult = 1;
  for (const d of defenders) {
    const m = TYPE_CHART[atk]?.[d];
    if (m !== undefined) mult *= m;
  }
  return mult;
}

export const TYPE_COLORS: Record<PkType, string> = {
  Normal: "bg-neutral-400", Fogo: "bg-orange-500", Água: "bg-blue-500",
  Grama: "bg-green-500", Elétrico: "bg-yellow-400", Gelo: "bg-cyan-300",
  Lutador: "bg-red-700", Venenoso: "bg-purple-500", Terrestre: "bg-amber-700",
  Voador: "bg-indigo-300", Psíquico: "bg-pink-500", Inseto: "bg-lime-500",
  Pedra: "bg-stone-500", Fantasma: "bg-violet-800", Dragão: "bg-indigo-700",
};

// ==================================================================
// GOLPES (movimentos)
// ==================================================================
export const MOVES: Move[] = [
  // Normais básicos
  { id: "tackle", name: "Investida", type: "Normal", kind: "attack", power: 40, ppCost: 1, maxPp: 35, reqLevel: 1 },
  { id: "scratch", name: "Arranhão", type: "Normal", kind: "attack", power: 40, ppCost: 1, maxPp: 35, reqLevel: 1 },
  { id: "quickattack", name: "Ataque Rápido", type: "Normal", kind: "attack", power: 42, ppCost: 1, maxPp: 30, critBonus: 6, reqLevel: 8 },
  { id: "bodyslam", name: "Corpo Pesado", type: "Normal", kind: "attack", power: 68, ppCost: 1, maxPp: 15, reqLevel: 22 },
  { id: "hyperbeam", name: "Hiper Raio", type: "Normal", kind: "attack", power: 95, ppCost: 1, maxPp: 5, special: true, reqLevel: 40 },
  { id: "growl", name: "Rugido Fraco", type: "Normal", kind: "buff", power: 0, ppCost: 1, maxPp: 40, buffTurns: 3, buffAmount: 0.35, reqLevel: 4 },

  // Grama
  { id: "vinewhip", name: "Chicote de Vinha", type: "Grama", kind: "attack", power: 48, ppCost: 1, maxPp: 25, special: true, reqLevel: 5 },
  { id: "razorleaf", name: "Folha Navalha", type: "Grama", kind: "attack", power: 60, ppCost: 1, maxPp: 25, critBonus: 12, special: true, reqLevel: 16 },
  { id: "solarbeam", name: "Raio Solar", type: "Grama", kind: "attack", power: 90, ppCost: 1, maxPp: 10, special: true, reqLevel: 34 },
  { id: "synthesis", name: "Síntese", type: "Grama", kind: "heal", power: 0, ppCost: 1, maxPp: 5, healPercent: 0.4, reqLevel: 20 },

  // Fogo
  { id: "ember", name: "Brasa", type: "Fogo", kind: "attack", power: 48, ppCost: 1, maxPp: 25, special: true, reqLevel: 5 },
  { id: "flamethrower", name: "Lança-Chamas", type: "Fogo", kind: "attack", power: 78, ppCost: 1, maxPp: 15, special: true, reqLevel: 24 },
  { id: "fireblast", name: "Explosão de Fogo", type: "Fogo", kind: "attack", power: 92, ppCost: 1, maxPp: 5, special: true, reqLevel: 38 },

  // Água
  { id: "watergun", name: "Jato d'Água", type: "Água", kind: "attack", power: 48, ppCost: 1, maxPp: 25, special: true, reqLevel: 5 },
  { id: "bubblebeam", name: "Raio de Bolhas", type: "Água", kind: "attack", power: 62, ppCost: 1, maxPp: 20, special: true, reqLevel: 16 },
  { id: "hydropump", name: "Hidro Bomba", type: "Água", kind: "attack", power: 92, ppCost: 1, maxPp: 5, special: true, reqLevel: 36 },
  { id: "surf", name: "Surfe", type: "Água", kind: "attack", power: 80, ppCost: 1, maxPp: 15, special: true, reqLevel: 28 },

  // Elétrico
  { id: "thundershock", name: "Choque do Trovão", type: "Elétrico", kind: "attack", power: 48, ppCost: 1, maxPp: 30, special: true, reqLevel: 5 },
  { id: "thunderbolt", name: "Raio", type: "Elétrico", kind: "attack", power: 78, ppCost: 1, maxPp: 15, special: true, reqLevel: 26 },
  { id: "thunder", name: "Trovão", type: "Elétrico", kind: "attack", power: 92, ppCost: 1, maxPp: 10, special: true, reqLevel: 40 },

  // Voador
  { id: "gust", name: "Rajada", type: "Voador", kind: "attack", power: 44, ppCost: 1, maxPp: 35, special: true, reqLevel: 5 },
  { id: "wingattack", name: "Ataque de Asa", type: "Voador", kind: "attack", power: 60, ppCost: 1, maxPp: 35, reqLevel: 18 },
  { id: "drillpeck", name: "Bicada Furadeira", type: "Voador", kind: "attack", power: 72, ppCost: 1, maxPp: 20, reqLevel: 30 },

  // Inseto
  { id: "stringshot", name: "Teia", type: "Inseto", kind: "buff", power: 0, ppCost: 1, maxPp: 40, buffTurns: 3, buffAmount: 0.3, reqLevel: 3 },
  { id: "bugbite", name: "Mordida de Inseto", type: "Inseto", kind: "attack", power: 52, ppCost: 1, maxPp: 20, reqLevel: 10 },

  // Venenoso
  { id: "poisonsting", name: "Ferrão Venenoso", type: "Venenoso", kind: "attack", power: 46, ppCost: 1, maxPp: 35, reqLevel: 7 },
  { id: "sludge", name: "Lodo", type: "Venenoso", kind: "attack", power: 65, ppCost: 1, maxPp: 20, special: true, reqLevel: 22 },

  // Terrestre / Pedra
  { id: "rockthrow", name: "Arremesso de Pedra", type: "Pedra", kind: "attack", power: 50, ppCost: 1, maxPp: 15, reqLevel: 8 },
  { id: "rockslide", name: "Deslizamento", type: "Pedra", kind: "attack", power: 75, ppCost: 1, maxPp: 10, reqLevel: 28 },
  { id: "earthquake", name: "Terremoto", type: "Terrestre", kind: "attack", power: 90, ppCost: 1, maxPp: 10, reqLevel: 36 },
  { id: "dig", name: "Escavar", type: "Terrestre", kind: "attack", power: 68, ppCost: 1, maxPp: 10, reqLevel: 20 },

  // Lutador
  { id: "karatechop", name: "Golpe de Karatê", type: "Lutador", kind: "attack", power: 55, ppCost: 1, maxPp: 25, critBonus: 12, reqLevel: 12 },
  { id: "seismictoss", name: "Arremesso Sísmico", type: "Lutador", kind: "attack", power: 72, ppCost: 1, maxPp: 20, reqLevel: 26 },

  // Psíquico
  { id: "confusion", name: "Confusão", type: "Psíquico", kind: "attack", power: 50, ppCost: 1, maxPp: 25, special: true, reqLevel: 10 },
  { id: "psychic", name: "Psíquico", type: "Psíquico", kind: "attack", power: 88, ppCost: 1, maxPp: 10, special: true, reqLevel: 34 },
  { id: "recover", name: "Recuperar", type: "Psíquico", kind: "heal", power: 0, ppCost: 1, maxPp: 10, healPercent: 0.5, reqLevel: 22 },

  // Gelo
  { id: "icebeam", name: "Raio de Gelo", type: "Gelo", kind: "attack", power: 80, ppCost: 1, maxPp: 10, special: true, reqLevel: 30 },

  // Fantasma
  { id: "lick", name: "Lambida", type: "Fantasma", kind: "attack", power: 45, ppCost: 1, maxPp: 30, reqLevel: 8 },
  { id: "shadowball", name: "Bola Sombria", type: "Fantasma", kind: "attack", power: 78, ppCost: 1, maxPp: 15, special: true, reqLevel: 30 },

  // Dragão
  { id: "dragonrage", name: "Fúria do Dragão", type: "Dragão", kind: "attack", power: 70, ppCost: 1, maxPp: 10, special: true, reqLevel: 25 },
];

export function getMove(id: string): Move | undefined {
  return MOVES.find((m) => m.id === id);
}

// ==================================================================
// ESPÉCIES (Pokémon da 1ª geração — seleção jogável)
// ==================================================================
export const SPECIES: Species[] = [
  {
    id: 1, name: "Bulbassauro", types: ["Grama", "Venenoso"], emoji: "🌱", starter: "Grama",
    base: { hp: 45, attack: 49, defense: 49, spAttack: 65, spDefense: 65, speed: 45 },
    catchRate: 45, xpYield: 64, evolvesTo: 2, evolvesAtLevel: 16,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 2, name: "Ivyssauro", types: ["Grama", "Venenoso"], emoji: "🌿",
    base: { hp: 60, attack: 62, defense: 63, spAttack: 80, spDefense: 80, speed: 60 },
    catchRate: 45, xpYield: 142, evolvesTo: 3, evolvesAtLevel: 32,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 3, name: "Venussauro", types: ["Grama", "Venenoso"], emoji: "🌳",
    base: { hp: 80, attack: 82, defense: 83, spAttack: 100, spDefense: 100, speed: 80 },
    catchRate: 45, xpYield: 236,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 4, name: "Charmander", types: ["Fogo"], emoji: "🦎", starter: "Fogo",
    base: { hp: 39, attack: 52, defense: 43, spAttack: 60, spDefense: 50, speed: 65 },
    catchRate: 45, xpYield: 62, evolvesTo: 5, evolvesAtLevel: 16,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 5, name: "Charmeleon", types: ["Fogo"], emoji: "🔥",
    base: { hp: 58, attack: 64, defense: 58, spAttack: 80, spDefense: 65, speed: 80 },
    catchRate: 45, xpYield: 142, evolvesTo: 6, evolvesAtLevel: 36,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 6, name: "Charizard", types: ["Fogo", "Voador"], emoji: "🐉",
    base: { hp: 78, attack: 84, defense: 78, spAttack: 109, spDefense: 85, speed: 100 },
    catchRate: 45, xpYield: 240,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast", "wingattack"],
  },
  {
    id: 7, name: "Squirtle", types: ["Água"], emoji: "🐢", starter: "Água",
    base: { hp: 44, attack: 48, defense: 65, spAttack: 50, spDefense: 64, speed: 43 },
    catchRate: 45, xpYield: 63, evolvesTo: 8, evolvesAtLevel: 16,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 8, name: "Wartortle", types: ["Água"], emoji: "🌊",
    base: { hp: 59, attack: 63, defense: 80, spAttack: 65, spDefense: 80, speed: 58 },
    catchRate: 45, xpYield: 142, evolvesTo: 9, evolvesAtLevel: 36,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 9, name: "Blastoise", types: ["Água"], emoji: "🐢",
    base: { hp: 79, attack: 83, defense: 100, spAttack: 85, spDefense: 105, speed: 78 },
    catchRate: 45, xpYield: 239,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 10, name: "Caterpie", types: ["Inseto"], emoji: "🐛",
    base: { hp: 45, attack: 30, defense: 35, spAttack: 20, spDefense: 20, speed: 45 },
    catchRate: 255, xpYield: 39, evolvesTo: 11, evolvesAtLevel: 7,
    learnset: ["tackle", "growl", "quickattack", "bugbite"],
  },
  {
    id: 11, name: "Metapod", types: ["Inseto"], emoji: "🟢",
    base: { hp: 50, attack: 20, defense: 55, spAttack: 25, spDefense: 25, speed: 30 },
    catchRate: 120, xpYield: 72, evolvesTo: 12, evolvesAtLevel: 10,
    learnset: ["tackle", "growl", "quickattack", "bugbite"],
  },
  {
    id: 12, name: "Butterfree", types: ["Inseto", "Voador"], emoji: "🦋",
    base: { hp: 60, attack: 45, defense: 50, spAttack: 90, spDefense: 80, speed: 70 },
    catchRate: 45, xpYield: 178,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "wingattack"],
  },
  {
    id: 13, name: "Weedle", types: ["Inseto", "Venenoso"], emoji: "🐛",
    base: { hp: 40, attack: 35, defense: 30, spAttack: 20, spDefense: 20, speed: 50 },
    catchRate: 255, xpYield: 39, evolvesTo: 14, evolvesAtLevel: 7,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "sludge"],
  },
  {
    id: 14, name: "Kakuna", types: ["Inseto", "Venenoso"], emoji: "🟡",
    base: { hp: 45, attack: 25, defense: 50, spAttack: 25, spDefense: 25, speed: 35 },
    catchRate: 120, xpYield: 72, evolvesTo: 15, evolvesAtLevel: 10,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "sludge"],
  },
  {
    id: 15, name: "Beedrill", types: ["Inseto", "Venenoso"], emoji: "🐝",
    base: { hp: 65, attack: 90, defense: 40, spAttack: 45, spDefense: 80, speed: 75 },
    catchRate: 45, xpYield: 178,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "sludge"],
  },
  {
    id: 16, name: "Pidgey", types: ["Normal", "Voador"], emoji: "🐦",
    base: { hp: 40, attack: 45, defense: 40, spAttack: 35, spDefense: 35, speed: 56 },
    catchRate: 255, xpYield: 50, evolvesTo: 17, evolvesAtLevel: 18,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 17, name: "Pidgeotto", types: ["Normal", "Voador"], emoji: "🦅",
    base: { hp: 63, attack: 60, defense: 55, spAttack: 50, spDefense: 50, speed: 71 },
    catchRate: 120, xpYield: 122, evolvesTo: 18, evolvesAtLevel: 36,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 18, name: "Pidgeot", types: ["Normal", "Voador"], emoji: "🦅",
    base: { hp: 83, attack: 80, defense: 75, spAttack: 70, spDefense: 70, speed: 101 },
    catchRate: 45, xpYield: 216,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 19, name: "Rattata", types: ["Normal"], emoji: "🐭",
    base: { hp: 30, attack: 56, defense: 35, spAttack: 25, spDefense: 35, speed: 72 },
    catchRate: 255, xpYield: 51, evolvesTo: 20, evolvesAtLevel: 20,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 20, name: "Raticate", types: ["Normal"], emoji: "🐀",
    base: { hp: 55, attack: 81, defense: 60, spAttack: 50, spDefense: 70, speed: 97 },
    catchRate: 127, xpYield: 145,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 21, name: "Spearow", types: ["Normal", "Voador"], emoji: "🐦",
    base: { hp: 40, attack: 60, defense: 30, spAttack: 31, spDefense: 31, speed: 70 },
    catchRate: 255, xpYield: 52, evolvesTo: 22, evolvesAtLevel: 20,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 22, name: "Fearow", types: ["Normal", "Voador"], emoji: "🦅",
    base: { hp: 65, attack: 90, defense: 65, spAttack: 61, spDefense: 61, speed: 100 },
    catchRate: 90, xpYield: 155,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 23, name: "Ekans", types: ["Venenoso"], emoji: "🐍",
    base: { hp: 35, attack: 60, defense: 44, spAttack: 40, spDefense: 54, speed: 55 },
    catchRate: 255, xpYield: 58, evolvesTo: 24, evolvesAtLevel: 22,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 24, name: "Arbok", types: ["Venenoso"], emoji: "🐍",
    base: { hp: 60, attack: 85, defense: 69, spAttack: 65, spDefense: 79, speed: 80 },
    catchRate: 90, xpYield: 157,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 25, name: "Pikachu", types: ["Elétrico"], emoji: "⚡",
    base: { hp: 35, attack: 55, defense: 40, spAttack: 50, spDefense: 50, speed: 90 },
    catchRate: 190, xpYield: 112, evolvesTo: 26, evolvesByStone: "thunderstone",
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 26, name: "Raichu", types: ["Elétrico"], emoji: "⚡",
    base: { hp: 60, attack: 90, defense: 55, spAttack: 90, spDefense: 80, speed: 110 },
    catchRate: 75, xpYield: 218,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 27, name: "Sandshrew", types: ["Terrestre"], emoji: "🦫",
    base: { hp: 50, attack: 75, defense: 85, spAttack: 20, spDefense: 30, speed: 40 },
    catchRate: 255, xpYield: 60, evolvesTo: 28, evolvesAtLevel: 22,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake"],
  },
  {
    id: 28, name: "Sandslash", types: ["Terrestre"], emoji: "🦔",
    base: { hp: 75, attack: 100, defense: 110, spAttack: 45, spDefense: 55, speed: 65 },
    catchRate: 90, xpYield: 158,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake"],
  },
  {
    id: 29, name: "Nidoran♀", types: ["Venenoso"], emoji: "🐁",
    base: { hp: 55, attack: 47, defense: 52, spAttack: 40, spDefense: 40, speed: 41 },
    catchRate: 235, xpYield: 59, evolvesTo: 30, evolvesAtLevel: 16,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 30, name: "Nidorina", types: ["Venenoso"], emoji: "🐀",
    base: { hp: 70, attack: 62, defense: 67, spAttack: 55, spDefense: 55, speed: 56 },
    catchRate: 120, xpYield: 117, evolvesTo: 31, evolvesByStone: "moonstone",
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 31, name: "Nidoqueen", types: ["Venenoso", "Terrestre"], emoji: "👑",
    base: { hp: 90, attack: 92, defense: 87, spAttack: 75, spDefense: 85, speed: 76 },
    catchRate: 45, xpYield: 227,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge", "dig"],
  },
  {
    id: 32, name: "Nidoran♂", types: ["Venenoso"], emoji: "🐁",
    base: { hp: 46, attack: 57, defense: 40, spAttack: 40, spDefense: 40, speed: 50 },
    catchRate: 235, xpYield: 60, evolvesTo: 33, evolvesAtLevel: 16,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 33, name: "Nidorino", types: ["Venenoso"], emoji: "🐀",
    base: { hp: 61, attack: 72, defense: 57, spAttack: 55, spDefense: 55, speed: 65 },
    catchRate: 120, xpYield: 118, evolvesTo: 34, evolvesByStone: "moonstone",
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 34, name: "Nidoking", types: ["Venenoso", "Terrestre"], emoji: "👑",
    base: { hp: 81, attack: 102, defense: 77, spAttack: 85, spDefense: 75, speed: 85 },
    catchRate: 45, xpYield: 227,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge", "dig"],
  },
  {
    id: 35, name: "Clefairy", types: ["Normal"], emoji: "🧚",
    base: { hp: 70, attack: 45, defense: 48, spAttack: 60, spDefense: 65, speed: 35 },
    catchRate: 150, xpYield: 68, evolvesTo: 36, evolvesByStone: "moonstone",
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 36, name: "Clefable", types: ["Normal"], emoji: "🧚",
    base: { hp: 95, attack: 70, defense: 73, spAttack: 95, spDefense: 90, speed: 60 },
    catchRate: 25, xpYield: 129,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 37, name: "Vulpix", types: ["Fogo"], emoji: "🦊",
    base: { hp: 38, attack: 41, defense: 40, spAttack: 50, spDefense: 65, speed: 65 },
    catchRate: 190, xpYield: 63, evolvesTo: 38, evolvesByStone: "firestone",
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 38, name: "Ninetales", types: ["Fogo"], emoji: "🦊",
    base: { hp: 73, attack: 76, defense: 75, spAttack: 81, spDefense: 100, speed: 100 },
    catchRate: 75, xpYield: 178,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 39, name: "Jigglypuff", types: ["Normal"], emoji: "🎈",
    base: { hp: 115, attack: 45, defense: 20, spAttack: 45, spDefense: 25, speed: 20 },
    catchRate: 170, xpYield: 76, evolvesTo: 40, evolvesByStone: "moonstone",
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 40, name: "Wigglytuff", types: ["Normal"], emoji: "🎈",
    base: { hp: 140, attack: 70, defense: 45, spAttack: 85, spDefense: 50, speed: 45 },
    catchRate: 50, xpYield: 109,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 41, name: "Zubat", types: ["Venenoso", "Voador"], emoji: "🦇",
    base: { hp: 40, attack: 45, defense: 35, spAttack: 30, spDefense: 40, speed: 55 },
    catchRate: 255, xpYield: 49, evolvesTo: 42, evolvesAtLevel: 22,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge", "wingattack"],
  },
  {
    id: 42, name: "Golbat", types: ["Venenoso", "Voador"], emoji: "🦇",
    base: { hp: 75, attack: 80, defense: 70, spAttack: 65, spDefense: 75, speed: 90 },
    catchRate: 90, xpYield: 159,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge", "wingattack"],
  },
  {
    id: 43, name: "Oddish", types: ["Grama", "Venenoso"], emoji: "🌿",
    base: { hp: 45, attack: 50, defense: 55, spAttack: 75, spDefense: 65, speed: 30 },
    catchRate: 255, xpYield: 64, evolvesTo: 44, evolvesAtLevel: 21,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 44, name: "Gloom", types: ["Grama", "Venenoso"], emoji: "🌸",
    base: { hp: 60, attack: 65, defense: 70, spAttack: 85, spDefense: 75, speed: 40 },
    catchRate: 120, xpYield: 138, evolvesTo: 45, evolvesByStone: "leafstone",
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 45, name: "Vileplume", types: ["Grama", "Venenoso"], emoji: "🌺",
    base: { hp: 75, attack: 80, defense: 85, spAttack: 110, spDefense: 90, speed: 50 },
    catchRate: 45, xpYield: 221,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 46, name: "Paras", types: ["Inseto", "Grama"], emoji: "🍄",
    base: { hp: 35, attack: 70, defense: 55, spAttack: 45, spDefense: 55, speed: 25 },
    catchRate: 190, xpYield: 57, evolvesTo: 47, evolvesAtLevel: 24,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "razorleaf"],
  },
  {
    id: 47, name: "Parasect", types: ["Inseto", "Grama"], emoji: "🍄",
    base: { hp: 60, attack: 95, defense: 80, spAttack: 60, spDefense: 80, speed: 30 },
    catchRate: 75, xpYield: 142,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "razorleaf"],
  },
  {
    id: 48, name: "Venonat", types: ["Inseto", "Venenoso"], emoji: "🐛",
    base: { hp: 60, attack: 55, defense: 50, spAttack: 40, spDefense: 55, speed: 45 },
    catchRate: 190, xpYield: 61, evolvesTo: 49, evolvesAtLevel: 31,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "sludge"],
  },
  {
    id: 49, name: "Venomoth", types: ["Inseto", "Venenoso"], emoji: "🦋",
    base: { hp: 70, attack: 65, defense: 60, spAttack: 90, spDefense: 75, speed: 90 },
    catchRate: 75, xpYield: 158,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "sludge"],
  },
  {
    id: 50, name: "Diglett", types: ["Terrestre"], emoji: "⛏️",
    base: { hp: 10, attack: 55, defense: 25, spAttack: 35, spDefense: 45, speed: 95 },
    catchRate: 255, xpYield: 53, evolvesTo: 51, evolvesAtLevel: 26,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake"],
  },
  {
    id: 51, name: "Dugtrio", types: ["Terrestre"], emoji: "⛏️",
    base: { hp: 35, attack: 100, defense: 50, spAttack: 50, spDefense: 70, speed: 120 },
    catchRate: 50, xpYield: 149,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake"],
  },
  {
    id: 52, name: "Meowth", types: ["Normal"], emoji: "🐱",
    base: { hp: 40, attack: 45, defense: 35, spAttack: 40, spDefense: 40, speed: 90 },
    catchRate: 255, xpYield: 58, evolvesTo: 53, evolvesAtLevel: 28,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 53, name: "Persian", types: ["Normal"], emoji: "🐈",
    base: { hp: 65, attack: 70, defense: 60, spAttack: 65, spDefense: 65, speed: 115 },
    catchRate: 90, xpYield: 154,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 54, name: "Psyduck", types: ["Água"], emoji: "🦆",
    base: { hp: 50, attack: 52, defense: 48, spAttack: 65, spDefense: 50, speed: 55 },
    catchRate: 190, xpYield: 64, evolvesTo: 55, evolvesAtLevel: 33,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 55, name: "Golduck", types: ["Água"], emoji: "🦆",
    base: { hp: 80, attack: 82, defense: 78, spAttack: 95, spDefense: 80, speed: 85 },
    catchRate: 75, xpYield: 175,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 56, name: "Mankey", types: ["Lutador"], emoji: "🐵",
    base: { hp: 40, attack: 80, defense: 35, spAttack: 35, spDefense: 45, speed: 70 },
    catchRate: 190, xpYield: 61, evolvesTo: 57, evolvesAtLevel: 28,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 57, name: "Primeape", types: ["Lutador"], emoji: "🦍",
    base: { hp: 65, attack: 105, defense: 60, spAttack: 60, spDefense: 70, speed: 95 },
    catchRate: 75, xpYield: 159,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 58, name: "Growlithe", types: ["Fogo"], emoji: "🐕",
    base: { hp: 55, attack: 70, defense: 45, spAttack: 70, spDefense: 50, speed: 60 },
    catchRate: 190, xpYield: 70, evolvesTo: 59, evolvesByStone: "firestone",
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 59, name: "Arcanine", types: ["Fogo"], emoji: "🐺",
    base: { hp: 90, attack: 110, defense: 80, spAttack: 100, spDefense: 80, speed: 95 },
    catchRate: 75, xpYield: 213,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 60, name: "Poliwag", types: ["Água"], emoji: "💧",
    base: { hp: 40, attack: 50, defense: 40, spAttack: 40, spDefense: 40, speed: 90 },
    catchRate: 255, xpYield: 60, evolvesTo: 61, evolvesAtLevel: 25,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 61, name: "Poliwhirl", types: ["Água"], emoji: "💦",
    base: { hp: 65, attack: 65, defense: 65, spAttack: 50, spDefense: 50, speed: 90 },
    catchRate: 120, xpYield: 135, evolvesTo: 62, evolvesByStone: "waterstone",
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 62, name: "Poliwrath", types: ["Água", "Lutador"], emoji: "🐸",
    base: { hp: 90, attack: 95, defense: 95, spAttack: 70, spDefense: 90, speed: 70 },
    catchRate: 45, xpYield: 230,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "seismictoss"],
  },
  {
    id: 63, name: "Abra", types: ["Psíquico"], emoji: "🔮",
    base: { hp: 25, attack: 20, defense: 15, spAttack: 105, spDefense: 55, speed: 90 },
    catchRate: 200, xpYield: 73, evolvesTo: 64, evolvesAtLevel: 16,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 64, name: "Kadabra", types: ["Psíquico"], emoji: "🥄",
    base: { hp: 40, attack: 35, defense: 30, spAttack: 120, spDefense: 70, speed: 105 },
    catchRate: 100, xpYield: 145,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 65, name: "Alakazam", types: ["Psíquico"], emoji: "🧠",
    base: { hp: 55, attack: 50, defense: 45, spAttack: 135, spDefense: 95, speed: 120 },
    catchRate: 50, xpYield: 221,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 66, name: "Machop", types: ["Lutador"], emoji: "💪",
    base: { hp: 70, attack: 80, defense: 50, spAttack: 35, spDefense: 35, speed: 35 },
    catchRate: 180, xpYield: 61, evolvesTo: 67, evolvesAtLevel: 28,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 67, name: "Machoke", types: ["Lutador"], emoji: "💪",
    base: { hp: 80, attack: 100, defense: 70, spAttack: 50, spDefense: 60, speed: 45 },
    catchRate: 90, xpYield: 142,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 68, name: "Machamp", types: ["Lutador"], emoji: "💪",
    base: { hp: 90, attack: 130, defense: 80, spAttack: 65, spDefense: 85, speed: 55 },
    catchRate: 45, xpYield: 227,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 69, name: "Bellsprout", types: ["Grama", "Venenoso"], emoji: "🌱",
    base: { hp: 50, attack: 75, defense: 35, spAttack: 70, spDefense: 30, speed: 40 },
    catchRate: 255, xpYield: 60, evolvesTo: 70, evolvesAtLevel: 21,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 70, name: "Weepinbell", types: ["Grama", "Venenoso"], emoji: "🪻",
    base: { hp: 65, attack: 90, defense: 50, spAttack: 85, spDefense: 45, speed: 55 },
    catchRate: 120, xpYield: 137, evolvesTo: 71, evolvesByStone: "leafstone",
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 71, name: "Victreebel", types: ["Grama", "Venenoso"], emoji: "🪴",
    base: { hp: 80, attack: 105, defense: 65, spAttack: 100, spDefense: 70, speed: 70 },
    catchRate: 45, xpYield: 221,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "sludge"],
  },
  {
    id: 72, name: "Tentacool", types: ["Água", "Venenoso"], emoji: "🪼",
    base: { hp: 40, attack: 40, defense: 35, spAttack: 50, spDefense: 100, speed: 70 },
    catchRate: 190, xpYield: 67, evolvesTo: 73, evolvesAtLevel: 30,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "sludge"],
  },
  {
    id: 73, name: "Tentacruel", types: ["Água", "Venenoso"], emoji: "🪼",
    base: { hp: 80, attack: 70, defense: 65, spAttack: 80, spDefense: 120, speed: 100 },
    catchRate: 60, xpYield: 180,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "sludge"],
  },
  {
    id: 74, name: "Geodude", types: ["Pedra", "Terrestre"], emoji: "🪨",
    base: { hp: 40, attack: 80, defense: 100, spAttack: 30, spDefense: 30, speed: 20 },
    catchRate: 255, xpYield: 60, evolvesTo: 75, evolvesAtLevel: 25,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "dig"],
  },
  {
    id: 75, name: "Graveler", types: ["Pedra", "Terrestre"], emoji: "🪨",
    base: { hp: 55, attack: 95, defense: 115, spAttack: 45, spDefense: 45, speed: 35 },
    catchRate: 120, xpYield: 137,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "dig"],
  },
  {
    id: 76, name: "Golem", types: ["Pedra", "Terrestre"], emoji: "🗿",
    base: { hp: 80, attack: 120, defense: 130, spAttack: 55, spDefense: 65, speed: 45 },
    catchRate: 45, xpYield: 223,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "dig"],
  },
  {
    id: 77, name: "Ponyta", types: ["Fogo"], emoji: "🐴",
    base: { hp: 50, attack: 85, defense: 55, spAttack: 65, spDefense: 65, speed: 90 },
    catchRate: 190, xpYield: 82, evolvesTo: 78, evolvesAtLevel: 40,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 78, name: "Rapidash", types: ["Fogo"], emoji: "🐎",
    base: { hp: 65, attack: 100, defense: 70, spAttack: 80, spDefense: 80, speed: 105 },
    catchRate: 60, xpYield: 175,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 79, name: "Slowpoke", types: ["Água", "Psíquico"], emoji: "🦭",
    base: { hp: 90, attack: 65, defense: 65, spAttack: 40, spDefense: 40, speed: 15 },
    catchRate: 190, xpYield: 63, evolvesTo: 80, evolvesAtLevel: 37,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "psychic"],
  },
  {
    id: 80, name: "Slowbro", types: ["Água", "Psíquico"], emoji: "🦥",
    base: { hp: 95, attack: 75, defense: 110, spAttack: 100, spDefense: 80, speed: 30 },
    catchRate: 75, xpYield: 172,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "psychic"],
  },
  {
    id: 81, name: "Magnemite", types: ["Elétrico"], emoji: "🧲",
    base: { hp: 25, attack: 35, defense: 70, spAttack: 95, spDefense: 55, speed: 45 },
    catchRate: 190, xpYield: 65, evolvesTo: 82, evolvesAtLevel: 30,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 82, name: "Magneton", types: ["Elétrico"], emoji: "🧲",
    base: { hp: 50, attack: 60, defense: 95, spAttack: 120, spDefense: 70, speed: 70 },
    catchRate: 60, xpYield: 163,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 83, name: "Farfetchd", types: ["Normal", "Voador"], emoji: "🦢",
    base: { hp: 52, attack: 90, defense: 55, spAttack: 58, spDefense: 62, speed: 60 },
    catchRate: 45, xpYield: 132,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 84, name: "Doduo", types: ["Normal", "Voador"], emoji: "🐓",
    base: { hp: 35, attack: 85, defense: 45, spAttack: 35, spDefense: 35, speed: 75 },
    catchRate: 190, xpYield: 62, evolvesTo: 85, evolvesAtLevel: 31,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 85, name: "Dodrio", types: ["Normal", "Voador"], emoji: "🐔",
    base: { hp: 60, attack: 110, defense: 70, spAttack: 60, spDefense: 60, speed: 110 },
    catchRate: 45, xpYield: 165,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam", "wingattack"],
  },
  {
    id: 86, name: "Seel", types: ["Água"], emoji: "🦭",
    base: { hp: 65, attack: 45, defense: 55, spAttack: 45, spDefense: 70, speed: 45 },
    catchRate: 190, xpYield: 65, evolvesTo: 87, evolvesAtLevel: 34,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 87, name: "Dewgong", types: ["Água", "Gelo"], emoji: "🦭",
    base: { hp: 90, attack: 70, defense: 80, spAttack: 70, spDefense: 95, speed: 70 },
    catchRate: 75, xpYield: 166,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "icebeam"],
  },
  {
    id: 88, name: "Grimer", types: ["Venenoso"], emoji: "🟣",
    base: { hp: 80, attack: 80, defense: 50, spAttack: 40, spDefense: 50, speed: 25 },
    catchRate: 190, xpYield: 65, evolvesTo: 89, evolvesAtLevel: 38,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 89, name: "Muk", types: ["Venenoso"], emoji: "🟪",
    base: { hp: 105, attack: 105, defense: 75, spAttack: 65, spDefense: 100, speed: 50 },
    catchRate: 75, xpYield: 175,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 90, name: "Shellder", types: ["Água"], emoji: "🐚",
    base: { hp: 30, attack: 65, defense: 100, spAttack: 45, spDefense: 25, speed: 40 },
    catchRate: 190, xpYield: 61, evolvesTo: 91, evolvesByStone: "waterstone",
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 91, name: "Cloyster", types: ["Água", "Gelo"], emoji: "🐚",
    base: { hp: 50, attack: 95, defense: 180, spAttack: 85, spDefense: 45, speed: 70 },
    catchRate: 60, xpYield: 184,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "icebeam"],
  },
  {
    id: 92, name: "Gastly", types: ["Fantasma", "Venenoso"], emoji: "👻",
    base: { hp: 30, attack: 35, defense: 30, spAttack: 100, spDefense: 35, speed: 80 },
    catchRate: 190, xpYield: 62, evolvesTo: 93, evolvesAtLevel: 25,
    learnset: ["tackle", "growl", "quickattack", "lick", "shadowball", "sludge"],
  },
  {
    id: 93, name: "Haunter", types: ["Fantasma", "Venenoso"], emoji: "👻",
    base: { hp: 45, attack: 50, defense: 45, spAttack: 115, spDefense: 55, speed: 95 },
    catchRate: 90, xpYield: 142,
    learnset: ["tackle", "growl", "quickattack", "lick", "shadowball", "sludge"],
  },
  {
    id: 94, name: "Gengar", types: ["Fantasma", "Venenoso"], emoji: "👾",
    base: { hp: 60, attack: 65, defense: 60, spAttack: 130, spDefense: 75, speed: 110 },
    catchRate: 45, xpYield: 225,
    learnset: ["tackle", "growl", "quickattack", "lick", "shadowball", "sludge"],
  },
  {
    id: 95, name: "Onix", types: ["Pedra", "Terrestre"], emoji: "🐍",
    base: { hp: 35, attack: 45, defense: 160, spAttack: 30, spDefense: 45, speed: 70 },
    catchRate: 45, xpYield: 77,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "dig"],
  },
  {
    id: 96, name: "Drowzee", types: ["Psíquico"], emoji: "😴",
    base: { hp: 60, attack: 48, defense: 45, spAttack: 43, spDefense: 90, speed: 42 },
    catchRate: 190, xpYield: 66, evolvesTo: 97, evolvesAtLevel: 26,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 97, name: "Hypno", types: ["Psíquico"], emoji: "🌀",
    base: { hp: 85, attack: 73, defense: 70, spAttack: 73, spDefense: 115, speed: 67 },
    catchRate: 75, xpYield: 169,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 98, name: "Krabby", types: ["Água"], emoji: "🦀",
    base: { hp: 30, attack: 105, defense: 90, spAttack: 25, spDefense: 25, speed: 50 },
    catchRate: 225, xpYield: 65, evolvesTo: 99, evolvesAtLevel: 28,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 99, name: "Kingler", types: ["Água"], emoji: "🦀",
    base: { hp: 55, attack: 130, defense: 115, spAttack: 50, spDefense: 50, speed: 75 },
    catchRate: 60, xpYield: 166,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 100, name: "Voltorb", types: ["Elétrico"], emoji: "🔴",
    base: { hp: 40, attack: 30, defense: 50, spAttack: 55, spDefense: 55, speed: 100 },
    catchRate: 190, xpYield: 66, evolvesTo: 101, evolvesAtLevel: 30,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 101, name: "Electrode", types: ["Elétrico"], emoji: "⚪",
    base: { hp: 60, attack: 50, defense: 70, spAttack: 80, spDefense: 80, speed: 150 },
    catchRate: 60, xpYield: 168,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 102, name: "Exeggcute", types: ["Grama", "Psíquico"], emoji: "🥚",
    base: { hp: 60, attack: 40, defense: 80, spAttack: 60, spDefense: 45, speed: 40 },
    catchRate: 90, xpYield: 65, evolvesTo: 103, evolvesByStone: "leafstone",
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "psychic"],
  },
  {
    id: 103, name: "Exeggutor", types: ["Grama", "Psíquico"], emoji: "🌴",
    base: { hp: 95, attack: 95, defense: 85, spAttack: 125, spDefense: 65, speed: 55 },
    catchRate: 45, xpYield: 212,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam", "psychic"],
  },
  {
    id: 104, name: "Cubone", types: ["Terrestre"], emoji: "💀",
    base: { hp: 50, attack: 50, defense: 95, spAttack: 40, spDefense: 50, speed: 35 },
    catchRate: 190, xpYield: 64, evolvesTo: 105, evolvesAtLevel: 28,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake"],
  },
  {
    id: 105, name: "Marowak", types: ["Terrestre"], emoji: "🦴",
    base: { hp: 60, attack: 80, defense: 110, spAttack: 50, spDefense: 80, speed: 45 },
    catchRate: 75, xpYield: 149,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake"],
  },
  {
    id: 106, name: "Hitmonlee", types: ["Lutador"], emoji: "🦵",
    base: { hp: 50, attack: 120, defense: 53, spAttack: 35, spDefense: 110, speed: 87 },
    catchRate: 45, xpYield: 159,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 107, name: "Hitmonchan", types: ["Lutador"], emoji: "🥊",
    base: { hp: 50, attack: 105, defense: 79, spAttack: 35, spDefense: 110, speed: 76 },
    catchRate: 45, xpYield: 159,
    learnset: ["tackle", "growl", "quickattack", "karatechop", "seismictoss"],
  },
  {
    id: 108, name: "Lickitung", types: ["Normal"], emoji: "👅",
    base: { hp: 90, attack: 55, defense: 75, spAttack: 60, spDefense: 75, speed: 30 },
    catchRate: 45, xpYield: 127,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 109, name: "Koffing", types: ["Venenoso"], emoji: "💨",
    base: { hp: 40, attack: 65, defense: 95, spAttack: 60, spDefense: 45, speed: 35 },
    catchRate: 190, xpYield: 68, evolvesTo: 110, evolvesAtLevel: 35,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 110, name: "Weezing", types: ["Venenoso"], emoji: "☁️",
    base: { hp: 65, attack: 90, defense: 120, spAttack: 85, spDefense: 70, speed: 60 },
    catchRate: 60, xpYield: 172,
    learnset: ["tackle", "growl", "quickattack", "poisonsting", "sludge"],
  },
  {
    id: 111, name: "Rhyhorn", types: ["Terrestre", "Pedra"], emoji: "🦏",
    base: { hp: 80, attack: 85, defense: 95, spAttack: 30, spDefense: 30, speed: 25 },
    catchRate: 120, xpYield: 69, evolvesTo: 112, evolvesAtLevel: 42,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake", "rockslide"],
  },
  {
    id: 112, name: "Rhydon", types: ["Terrestre", "Pedra"], emoji: "🦏",
    base: { hp: 105, attack: 130, defense: 120, spAttack: 45, spDefense: 45, speed: 40 },
    catchRate: 60, xpYield: 170,
    learnset: ["tackle", "growl", "quickattack", "dig", "earthquake", "rockslide"],
  },
  {
    id: 113, name: "Chansey", types: ["Normal"], emoji: "🥚",
    base: { hp: 250, attack: 5, defense: 5, spAttack: 35, spDefense: 105, speed: 50 },
    catchRate: 30, xpYield: 395,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 114, name: "Tangela", types: ["Grama"], emoji: "🌿",
    base: { hp: 65, attack: 55, defense: 115, spAttack: 100, spDefense: 40, speed: 60 },
    catchRate: 45, xpYield: 87,
    learnset: ["tackle", "growl", "quickattack", "vinewhip", "razorleaf", "solarbeam"],
  },
  {
    id: 115, name: "Kangaskhan", types: ["Normal"], emoji: "🦘",
    base: { hp: 105, attack: 95, defense: 80, spAttack: 40, spDefense: 80, speed: 90 },
    catchRate: 45, xpYield: 175,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 116, name: "Horsea", types: ["Água"], emoji: "🌊",
    base: { hp: 30, attack: 40, defense: 70, spAttack: 70, spDefense: 25, speed: 60 },
    catchRate: 225, xpYield: 59, evolvesTo: 117, evolvesAtLevel: 32,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 117, name: "Seadra", types: ["Água"], emoji: "🐉",
    base: { hp: 55, attack: 65, defense: 95, spAttack: 95, spDefense: 45, speed: 85 },
    catchRate: 75, xpYield: 154,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 118, name: "Goldeen", types: ["Água"], emoji: "🐠",
    base: { hp: 45, attack: 67, defense: 60, spAttack: 35, spDefense: 50, speed: 63 },
    catchRate: 225, xpYield: 64, evolvesTo: 119, evolvesAtLevel: 33,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 119, name: "Seaking", types: ["Água"], emoji: "🐟",
    base: { hp: 80, attack: 92, defense: 65, spAttack: 65, spDefense: 80, speed: 68 },
    catchRate: 60, xpYield: 158,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 120, name: "Staryu", types: ["Água"], emoji: "⭐",
    base: { hp: 30, attack: 45, defense: 55, spAttack: 70, spDefense: 55, speed: 85 },
    catchRate: 225, xpYield: 68, evolvesTo: 121, evolvesByStone: "waterstone",
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 121, name: "Starmie", types: ["Água", "Psíquico"], emoji: "🌟",
    base: { hp: 60, attack: 75, defense: 85, spAttack: 100, spDefense: 85, speed: 115 },
    catchRate: 60, xpYield: 182,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "psychic"],
  },
  {
    id: 122, name: "MrMime", types: ["Psíquico"], emoji: "🃏",
    base: { hp: 40, attack: 45, defense: 65, spAttack: 100, spDefense: 120, speed: 90 },
    catchRate: 45, xpYield: 161,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 123, name: "Scyther", types: ["Inseto", "Voador"], emoji: "🦗",
    base: { hp: 70, attack: 110, defense: 80, spAttack: 55, spDefense: 80, speed: 105 },
    catchRate: 45, xpYield: 187,
    learnset: ["tackle", "growl", "quickattack", "bugbite", "wingattack"],
  },
  {
    id: 124, name: "Jynx", types: ["Gelo", "Psíquico"], emoji: "💋",
    base: { hp: 65, attack: 50, defense: 35, spAttack: 115, spDefense: 95, speed: 95 },
    catchRate: 45, xpYield: 159,
    learnset: ["tackle", "growl", "quickattack", "icebeam", "psychic"],
  },
  {
    id: 125, name: "Electabuzz", types: ["Elétrico"], emoji: "⚡",
    base: { hp: 65, attack: 83, defense: 57, spAttack: 95, spDefense: 85, speed: 105 },
    catchRate: 45, xpYield: 172,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 126, name: "Magmar", types: ["Fogo"], emoji: "🔥",
    base: { hp: 65, attack: 95, defense: 57, spAttack: 100, spDefense: 85, speed: 93 },
    catchRate: 45, xpYield: 173,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 127, name: "Pinsir", types: ["Inseto"], emoji: "🪲",
    base: { hp: 65, attack: 125, defense: 100, spAttack: 55, spDefense: 70, speed: 85 },
    catchRate: 45, xpYield: 175,
    learnset: ["tackle", "growl", "quickattack", "bugbite"],
  },
  {
    id: 128, name: "Tauros", types: ["Normal"], emoji: "🐂",
    base: { hp: 75, attack: 100, defense: 95, spAttack: 40, spDefense: 70, speed: 110 },
    catchRate: 45, xpYield: 172,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 129, name: "Magikarp", types: ["Água"], emoji: "🐟",
    base: { hp: 20, attack: 10, defense: 55, spAttack: 15, spDefense: 20, speed: 80 },
    catchRate: 255, xpYield: 40, evolvesTo: 130, evolvesAtLevel: 20,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 130, name: "Gyarados", types: ["Água", "Voador"], emoji: "🐉",
    base: { hp: 95, attack: 125, defense: 79, spAttack: 60, spDefense: 100, speed: 81 },
    catchRate: 45, xpYield: 214,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "wingattack"],
  },
  {
    id: 131, name: "Lapras", types: ["Água", "Gelo"], emoji: "🐋",
    base: { hp: 130, attack: 85, defense: 80, spAttack: 85, spDefense: 95, speed: 60 },
    catchRate: 45, xpYield: 219,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump", "icebeam"],
  },
  {
    id: 132, name: "Ditto", types: ["Normal"], emoji: "🟪",
    base: { hp: 48, attack: 48, defense: 48, spAttack: 48, spDefense: 48, speed: 48 },
    catchRate: 35, xpYield: 101,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 133, name: "Eevee", types: ["Normal"], emoji: "🦊",
    base: { hp: 55, attack: 55, defense: 50, spAttack: 45, spDefense: 65, speed: 55 },
    catchRate: 45, xpYield: 65,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 134, name: "Vaporeon", types: ["Água"], emoji: "🐬",
    base: { hp: 130, attack: 65, defense: 60, spAttack: 110, spDefense: 95, speed: 65 },
    catchRate: 45, xpYield: 196,
    learnset: ["tackle", "growl", "quickattack", "watergun", "bubblebeam", "hydropump"],
  },
  {
    id: 135, name: "Jolteon", types: ["Elétrico"], emoji: "⚡",
    base: { hp: 65, attack: 65, defense: 60, spAttack: 110, spDefense: 95, speed: 130 },
    catchRate: 45, xpYield: 197,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder"],
  },
  {
    id: 136, name: "Flareon", types: ["Fogo"], emoji: "🔥",
    base: { hp: 65, attack: 130, defense: 60, spAttack: 95, spDefense: 110, speed: 65 },
    catchRate: 45, xpYield: 198,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast"],
  },
  {
    id: 137, name: "Porygon", types: ["Normal"], emoji: "🔷",
    base: { hp: 65, attack: 60, defense: 70, spAttack: 85, spDefense: 75, speed: 40 },
    catchRate: 45, xpYield: 130,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 138, name: "Omanyte", types: ["Pedra", "Água"], emoji: "🐚",
    base: { hp: 35, attack: 40, defense: 100, spAttack: 90, spDefense: 55, speed: 35 },
    catchRate: 45, xpYield: 71, evolvesTo: 139, evolvesAtLevel: 40,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "bubblebeam"],
  },
  {
    id: 139, name: "Omastar", types: ["Pedra", "Água"], emoji: "🐚",
    base: { hp: 70, attack: 60, defense: 125, spAttack: 115, spDefense: 70, speed: 55 },
    catchRate: 45, xpYield: 173,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "bubblebeam"],
  },
  {
    id: 140, name: "Kabuto", types: ["Pedra", "Água"], emoji: "🦂",
    base: { hp: 30, attack: 80, defense: 90, spAttack: 55, spDefense: 45, speed: 55 },
    catchRate: 45, xpYield: 71, evolvesTo: 141, evolvesAtLevel: 40,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "bubblebeam"],
  },
  {
    id: 141, name: "Kabutops", types: ["Pedra", "Água"], emoji: "🦂",
    base: { hp: 60, attack: 115, defense: 105, spAttack: 65, spDefense: 70, speed: 80 },
    catchRate: 45, xpYield: 173,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "bubblebeam"],
  },
  {
    id: 142, name: "Aerodactyl", types: ["Pedra", "Voador"], emoji: "🦅",
    base: { hp: 80, attack: 105, defense: 65, spAttack: 60, spDefense: 75, speed: 130 },
    catchRate: 45, xpYield: 180,
    learnset: ["tackle", "growl", "quickattack", "rockthrow", "rockslide", "wingattack"],
  },
  {
    id: 143, name: "Snorlax", types: ["Normal"], emoji: "🐻",
    base: { hp: 160, attack: 110, defense: 65, spAttack: 65, spDefense: 110, speed: 30 },
    catchRate: 25, xpYield: 154,
    learnset: ["tackle", "growl", "quickattack", "bodyslam", "hyperbeam"],
  },
  {
    id: 144, name: "Articuno", types: ["Gelo", "Voador"], emoji: "🧊",
    base: { hp: 90, attack: 85, defense: 100, spAttack: 95, spDefense: 125, speed: 85 },
    catchRate: 3, xpYield: 215,
    learnset: ["tackle", "growl", "quickattack", "icebeam", "wingattack"],
  },
  {
    id: 145, name: "Zapdos", types: ["Elétrico", "Voador"], emoji: "⚡",
    base: { hp: 90, attack: 90, defense: 85, spAttack: 125, spDefense: 90, speed: 100 },
    catchRate: 3, xpYield: 216,
    learnset: ["tackle", "growl", "quickattack", "thundershock", "thunderbolt", "thunder", "wingattack"],
  },
  {
    id: 146, name: "Moltres", types: ["Fogo", "Voador"], emoji: "🔥",
    base: { hp: 90, attack: 100, defense: 90, spAttack: 125, spDefense: 85, speed: 90 },
    catchRate: 3, xpYield: 217,
    learnset: ["tackle", "growl", "quickattack", "ember", "flamethrower", "fireblast", "wingattack"],
  },
  {
    id: 147, name: "Dratini", types: ["Dragão"], emoji: "🐉",
    base: { hp: 41, attack: 64, defense: 45, spAttack: 50, spDefense: 50, speed: 50 },
    catchRate: 45, xpYield: 60, evolvesTo: 148, evolvesAtLevel: 30,
    learnset: ["tackle", "growl", "quickattack", "dragonrage"],
  },
  {
    id: 148, name: "Dragonair", types: ["Dragão"], emoji: "🐲",
    base: { hp: 61, attack: 84, defense: 65, spAttack: 70, spDefense: 70, speed: 70 },
    catchRate: 45, xpYield: 147, evolvesTo: 149, evolvesAtLevel: 55,
    learnset: ["tackle", "growl", "quickattack", "dragonrage"],
  },
  {
    id: 149, name: "Dragonite", types: ["Dragão", "Voador"], emoji: "🐲",
    base: { hp: 91, attack: 134, defense: 95, spAttack: 100, spDefense: 100, speed: 80 },
    catchRate: 45, xpYield: 270,
    learnset: ["tackle", "growl", "quickattack", "dragonrage", "wingattack"],
  },
  {
    id: 150, name: "Mewtwo", types: ["Psíquico"], emoji: "🧬",
    base: { hp: 106, attack: 110, defense: 90, spAttack: 154, spDefense: 90, speed: 130 },
    catchRate: 3, xpYield: 220,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
  {
    id: 151, name: "Mew", types: ["Psíquico"], emoji: "🐈",
    base: { hp: 100, attack: 100, defense: 100, spAttack: 100, spDefense: 100, speed: 100 },
    catchRate: 45, xpYield: 270,
    learnset: ["tackle", "growl", "quickattack", "confusion", "psychic"],
  },
];

export function getSpecies(id: number): Species | undefined {
  return SPECIES.find((s) => s.id === id);
}

export const STARTERS: { type: import("./types").StarterType; speciesId: number; description: string }[] = [
  { type: "Grama", speciesId: 1, description: "Bulbassauro — equilibrado e resistente. Ótimo para iniciantes." },
  { type: "Fogo", speciesId: 4, description: "Charmander — ofensivo e veloz, evolui para o poderoso Charizard." },
  { type: "Água", speciesId: 7, description: "Squirtle — defensivo e confiável em batalhas longas." },
];

// ==================================================================
// ITENS
// ==================================================================
export const ITEMS: Item[] = [
  { id: "pokeball", name: "Pokébola", description: "Bola padrão para capturar Pokémon selvagens.", price: 200, kind: "pokeball", catchBonus: 1, usableInBattle: true },
  { id: "greatball", name: "Grande Bola", description: "Melhor taxa de captura que a Pokébola.", price: 600, kind: "pokeball", catchBonus: 1.5, usableInBattle: true },
  { id: "ultraball", name: "Ultra Bola", description: "Alta taxa de captura para Pokémon difíceis.", price: 1200, kind: "pokeball", catchBonus: 2, usableInBattle: true },

  { id: "potion", name: "Poção", description: "Restaura 40 de HP de um Pokémon.", price: 300, kind: "potion", healAmount: 40, usableInBattle: true },
  { id: "superpotion", name: "Super Poção", description: "Restaura 100 de HP.", price: 700, kind: "potion", healAmount: 100, usableInBattle: true },
  { id: "hyperpotion", name: "Hiper Poção", description: "Restaura 200 de HP.", price: 1500, kind: "potion", healAmount: 200, usableInBattle: true },
  { id: "fullrestore", name: "Restauração Total", description: "Restaura HP e PP totalmente.", price: 3000, kind: "potion", fullRestore: true, usableInBattle: true },
  { id: "ether", name: "Éter", description: "Restaura 40 de PP (energia de golpes).", price: 500, kind: "potion", ppAmount: 40, usableInBattle: true },
  { id: "revive", name: "Reviver", description: "Revive um Pokémon desmaiado com metade do HP.", price: 2000, kind: "potion", reviveAmount: 0.5, usableInBattle: true },


  // --- itens de venda (achados em batalha, servem só para vender) ---
  { id: "nugget", name: "Pepita", description: "Uma pepita de ouro puro. Não tem uso — venda por um bom preço.", price: 10000, kind: "loot", sellPrice: 5000 },
  { id: "pearl", name: "Pérola", description: "Uma pérola brilhante encontrada por Pokémon aquáticos. Boa para vender.", price: 2400, kind: "loot", sellPrice: 1200 },
  { id: "stardust", name: "Poeira Estelar", description: "Areia fina que brilha. Colecionadores pagam bem.", price: 4000, kind: "loot", sellPrice: 2000 },
  { id: "mushroom", name: "Cogumelo Raro", description: "Cogumelo cobiçado por chefs. Vale bastante.", price: 5000, kind: "loot", sellPrice: 2500 },
  { id: "expshare", name: "Repartir Exp.", description: "Enquanto você tiver este item, Pokémon que NÃO lutaram na batalha também ganham metade do XP.", price: 5000, kind: "gear" },
  { id: "expall", name: "Exp. Total", description: "Enquanto você tiver este item, TODA a equipe ganha o XP cheio a cada batalha vencida.", price: 12000, kind: "gear" },

  { id: "firestone", name: "Pedra do Fogo", description: "Evolui certos Pokémon do tipo Fogo (Vulpix, Growlithe, Eevee→Flareon).", price: 3000, kind: "stone", stoneId: "firestone" },
  { id: "waterstone", name: "Pedra da Água", description: "Evolui certos Pokémon do tipo Água (Poliwhirl, Shellder, Staryu, Eevee→Vaporeon).", price: 3000, kind: "stone", stoneId: "waterstone" },
  { id: "thunderstone", name: "Pedra do Trovão", description: "Evolui Pikachu, Eevee→Jolteon e outros elétricos.", price: 3000, kind: "stone", stoneId: "thunderstone" },
  { id: "leafstone", name: "Pedra da Folha", description: "Evolui Gloom, Weepinbell, Exeggcute e outros do tipo Grama.", price: 3000, kind: "stone", stoneId: "leafstone" },
  { id: "moonstone", name: "Pedra da Lua", description: "Evolui Nidorina, Nidorino, Clefairy e Jigglypuff.", price: 3000, kind: "stone", stoneId: "moonstone" },
];

// Evolução do Eevee por pedra (caso especial de múltiplas evoluções)
export const EEVEE_STONE_EVOLUTIONS: Record<string, number> = {
  waterstone: 134,  // Vaporeon
  thunderstone: 135, // Jolteon
  firestone: 136,   // Flareon
};

export function getItem(id: string): Item | undefined {
  return ITEMS.find((i) => i.id === id);
}

// ==================================================================
// GINÁSIOS / INSÍGNIAS (líderes de Kanto)
// ==================================================================
export const GYMS: GymBadge[] = [
  {
    id: "boulder", name: "Insígnia da Rocha", leader: "Brock", type: "Pedra", cityId: "pewter", reqBadges: 0,
    team: [{ speciesId: 74, level: 10 }, { speciesId: 95, level: 12 }], reward: 1500,
  },
  {
    id: "cascade", name: "Insígnia da Cascata", leader: "Misty", type: "Água", cityId: "cerulean", reqBadges: 1,
    team: [{ speciesId: 54, level: 16 }, { speciesId: 120, level: 18 }], reward: 2500,
  },
  {
    id: "thunder", name: "Insígnia do Trovão", leader: "Tenente Surge", type: "Elétrico", cityId: "vermilion", reqBadges: 2,
    team: [{ speciesId: 25, level: 20 }, { speciesId: 26, level: 24 }], reward: 4000,
  },
  {
    id: "rainbow", name: "Insígnia do Arco-Íris", leader: "Erika", type: "Grama", cityId: "celadon", reqBadges: 3,
    team: [{ speciesId: 1, level: 26 }, { speciesId: 2, level: 29 }], reward: 6000,
  },
  {
    id: "marsh", name: "Insígnia do Pântano", leader: "Sabrina", type: "Psíquico", cityId: "saffron", reqBadges: 4,
    team: [{ speciesId: 63, level: 32 }, { speciesId: 64, level: 36 }], reward: 9000,
  },
  {
    id: "earth", name: "Insígnia da Terra", leader: "Giovanni", type: "Terrestre", cityId: "viridian", reqBadges: 5,
    team: [{ speciesId: 74, level: 40 }, { speciesId: 75, level: 42 }, { speciesId: 95, level: 45 }], reward: 15000,
  },
];

export function getGym(id: string): GymBadge | undefined {
  return GYMS.find((g) => g.id === id);
}

// ==================================================================
// CIDADES / REGIÃO DE KANTO (para explorar)
// ==================================================================
export const CITIES: City[] = [
  {
    id: "pallet", name: "Cidade de Pallet", emoji: "🏡", order: 0,
    description: "Sua cidade natal, pacata e cercada de campos verdes. Onde tudo começou.",
    hasPokecenter: true, hasShop: false, routeLabel: "Arredores de Pallet",
    encounters: [
      { speciesId: 16, minLevel: 2, maxLevel: 4, weight: 40 },
      { speciesId: 19, minLevel: 2, maxLevel: 4, weight: 40 },
      { speciesId: 10, minLevel: 2, maxLevel: 3, weight: 20 },
      { speciesId: 129, minLevel: 2, maxLevel: 4, weight: 15 },
    ],
  },
  {
    id: "viridian", name: "Cidade de Viridian", emoji: "🌲", order: 1, gymId: "earth",
    description: "A 'Cidade Eternamente Verde'. Seu ginásio misterioso só abre para treinadores experientes.",
    hasPokecenter: true, hasShop: true, routeLabel: "Rota 1",
    encounters: [
      { speciesId: 16, minLevel: 3, maxLevel: 6, weight: 35 },
      { speciesId: 19, minLevel: 3, maxLevel: 6, weight: 35 },
      { speciesId: 13, minLevel: 3, maxLevel: 5, weight: 20 },
      { speciesId: 25, minLevel: 4, maxLevel: 6, weight: 10 },
      { speciesId: 21, minLevel: 3, maxLevel: 6, weight: 15 },
      { speciesId: 23, minLevel: 3, maxLevel: 6, weight: 10 },
    ],
  },
  {
    id: "pewter", name: "Cidade de Pewter", emoji: "🪨", order: 2, gymId: "boulder",
    description: "Cidade cinzenta de pedra, lar do primeiro ginásio. O líder Brock domina Pokémon do tipo Pedra.",
    hasPokecenter: true, hasShop: true, routeLabel: "Floresta de Viridian",
    encounters: [
      { speciesId: 10, minLevel: 4, maxLevel: 7, weight: 25 },
      { speciesId: 13, minLevel: 4, maxLevel: 7, weight: 25 },
      { speciesId: 12, minLevel: 6, maxLevel: 8, weight: 10 },
      { speciesId: 41, minLevel: 5, maxLevel: 8, weight: 25 },
      { speciesId: 74, minLevel: 5, maxLevel: 8, weight: 15 },
      { speciesId: 27, minLevel: 5, maxLevel: 8, weight: 15 },
      { speciesId: 50, minLevel: 5, maxLevel: 8, weight: 10 },
      { speciesId: 100, minLevel: 5, maxLevel: 8, weight: 10 },
    ],
    specialAreas: [
      {
        id: "mt-moon", name: "Monte Lua", emoji: "🌙", reqBadges: 1,
        description: "Caverna escura famosa pelas pedras lunares e fósseis antigos.",
        encounters: [
          { speciesId: 74, minLevel: 8, maxLevel: 14, weight: 25 },
          { speciesId: 41, minLevel: 8, maxLevel: 14, weight: 25 },
          { speciesId: 35, minLevel: 10, maxLevel: 16, weight: 15 },
          { speciesId: 27, minLevel: 8, maxLevel: 14, weight: 15 },
          { speciesId: 138, minLevel: 12, maxLevel: 18, weight: 8 },
          { speciesId: 140, minLevel: 12, maxLevel: 18, weight: 8 },
          { speciesId: 95, minLevel: 12, maxLevel: 18, weight: 4 },
        ],
      },
    ],
  },
  {
    id: "cerulean", name: "Cidade de Cerulean", emoji: "💧", order: 3, gymId: "cascade",
    description: "Cidade à beira d'água de tom azul-celeste. A líder Misty é especialista em Pokémon do tipo Água.",
    hasPokecenter: true, hasShop: true, routeLabel: "Rota 4",
    encounters: [
      { speciesId: 19, minLevel: 8, maxLevel: 12, weight: 25 },
      { speciesId: 17, minLevel: 10, maxLevel: 14, weight: 15 },
      { speciesId: 54, minLevel: 10, maxLevel: 14, weight: 20 },
      { speciesId: 129, minLevel: 8, maxLevel: 12, weight: 20 },
      { speciesId: 63, minLevel: 10, maxLevel: 13, weight: 10 },
      { speciesId: 58, minLevel: 10, maxLevel: 14, weight: 10 },
      { speciesId: 60, minLevel: 8, maxLevel: 12, weight: 15 },
      { speciesId: 72, minLevel: 10, maxLevel: 14, weight: 10 },
      { speciesId: 118, minLevel: 8, maxLevel: 12, weight: 10 },
      { speciesId: 35, minLevel: 10, maxLevel: 13, weight: 8 },
    ],
    specialAreas: [
      {
        id: "cerulean-cave", name: "Caverna Celeste", emoji: "🕳️", reqBadges: 6,
        description: "A caverna mais perigosa de Kanto. Só treinadores com todas as insígnias ousam entrar.",
        encounters: [
          { speciesId: 47, minLevel: 46, maxLevel: 54, weight: 18 },
          { speciesId: 64, minLevel: 46, maxLevel: 54, weight: 15 },
          { speciesId: 67, minLevel: 46, maxLevel: 54, weight: 15 },
          { speciesId: 55, minLevel: 46, maxLevel: 54, weight: 15 },
          { speciesId: 132, minLevel: 46, maxLevel: 54, weight: 12 },
          { speciesId: 112, minLevel: 48, maxLevel: 56, weight: 12 },
          { speciesId: 148, minLevel: 48, maxLevel: 56, weight: 8 },
          { speciesId: 143, minLevel: 50, maxLevel: 58, weight: 5 },
        ],
        legendaryChance: 0.20,
        legendaryPool: [150, 151],
      },
      {
        id: "seafoam", name: "Ilhas Espuma", emoji: "🧊", reqBadges: 5,
        description: "Cavernas geladas no meio do mar, lar de Pokémon de gelo e água.",
        encounters: [
          { speciesId: 86, minLevel: 30, maxLevel: 36, weight: 25 },
          { speciesId: 87, minLevel: 36, maxLevel: 42, weight: 12 },
          { speciesId: 90, minLevel: 30, maxLevel: 36, weight: 20 },
          { speciesId: 91, minLevel: 36, maxLevel: 42, weight: 10 },
          { speciesId: 131, minLevel: 34, maxLevel: 40, weight: 15 },
          { speciesId: 72, minLevel: 30, maxLevel: 36, weight: 18 },
        ],
        legendaryChance: 0.20,
        legendaryPool: [144],
      },
    ],
  },
  {
    id: "vermilion", name: "Cidade de Vermilion", emoji: "⚓", order: 4, gymId: "thunder",
    description: "Movimentado porto do sul. O Tenente Surge comanda o ginásio elétrico com punho de ferro.",
    hasPokecenter: true, hasShop: true, routeLabel: "Rota 6",
    encounters: [
      { speciesId: 25, minLevel: 12, maxLevel: 16, weight: 15 },
      { speciesId: 66, minLevel: 14, maxLevel: 18, weight: 20 },
      { speciesId: 54, minLevel: 14, maxLevel: 18, weight: 20 },
      { speciesId: 120, minLevel: 14, maxLevel: 18, weight: 20 },
      { speciesId: 20, minLevel: 15, maxLevel: 19, weight: 25 },
      { speciesId: 81, minLevel: 12, maxLevel: 16, weight: 12 },
      { speciesId: 96, minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 98, minLevel: 14, maxLevel: 18, weight: 12 },
      { speciesId: 116, minLevel: 14, maxLevel: 18, weight: 10 },
    ],
    specialAreas: [
      {
        id: "power-plant", name: "Usina Abandonada", emoji: "⚡", reqBadges: 3,
        description: "Usina desativada tomada por Pokémon elétricos. Dizem que uma ave lendária dorme aqui.",
        encounters: [
          { speciesId: 81, minLevel: 20, maxLevel: 26, weight: 30 },
          { speciesId: 82, minLevel: 28, maxLevel: 34, weight: 12 },
          { speciesId: 100, minLevel: 20, maxLevel: 26, weight: 25 },
          { speciesId: 101, minLevel: 28, maxLevel: 34, weight: 12 },
          { speciesId: 125, minLevel: 26, maxLevel: 32, weight: 12 },
          { speciesId: 25, minLevel: 20, maxLevel: 26, weight: 9 },
        ],
        legendaryChance: 0.20,
        legendaryPool: [145],
      },
    ],
  },
  {
    id: "celadon", name: "Cidade de Celadon", emoji: "🌸", order: 5, gymId: "rainbow",
    description: "A maior e mais colorida cidade de Kanto, cheia de lojas. A líder Erika cultiva Pokémon de Grama.",
    hasPokecenter: true, hasShop: true, routeLabel: "Rota 7",
    encounters: [
      { speciesId: 16, minLevel: 18, maxLevel: 22, weight: 20 },
      { speciesId: 37, minLevel: 20, maxLevel: 24, weight: 15 },
      { speciesId: 58, minLevel: 20, maxLevel: 24, weight: 15 },
      { speciesId: 92, minLevel: 20, maxLevel: 24, weight: 15 },
      { speciesId: 133, minLevel: 20, maxLevel: 24, weight: 10 },
      { speciesId: 15, minLevel: 20, maxLevel: 24, weight: 25 },
      { speciesId: 43, minLevel: 18, maxLevel: 22, weight: 15 },
      { speciesId: 48, minLevel: 18, maxLevel: 22, weight: 12 },
      { speciesId: 69, minLevel: 18, maxLevel: 22, weight: 12 },
      { speciesId: 102, minLevel: 20, maxLevel: 24, weight: 10 },
      { speciesId: 52, minLevel: 18, maxLevel: 22, weight: 12 },
    ],
    specialAreas: [
      {
        id: "burned-tower", name: "Ilha Vulcânica", emoji: "🌋", reqBadges: 4,
        description: "Ilha vulcânica de acesso restrito. O calor atrai Pokémon de fogo poderosos.",
        encounters: [
          { speciesId: 58, minLevel: 26, maxLevel: 32, weight: 25 },
          { speciesId: 77, minLevel: 26, maxLevel: 32, weight: 22 },
          { speciesId: 126, minLevel: 28, maxLevel: 34, weight: 15 },
          { speciesId: 37, minLevel: 26, maxLevel: 32, weight: 20 },
          { speciesId: 78, minLevel: 34, maxLevel: 40, weight: 10 },
          { speciesId: 59, minLevel: 34, maxLevel: 40, weight: 8 },
        ],
        legendaryChance: 0.20,
        legendaryPool: [146],
      },
    ],
  },
  {
    id: "saffron", name: "Cidade de Saffron", emoji: "🏙️", order: 6, gymId: "marsh",
    description: "O centro urbano de Kanto, dominado por arranha-céus. A líder Sabrina lê mentes com poderes Psíquicos.",
    hasPokecenter: true, hasShop: true, routeLabel: "Rota 8",
    encounters: [
      { speciesId: 63, minLevel: 24, maxLevel: 28, weight: 15 },
      { speciesId: 92, minLevel: 24, maxLevel: 28, weight: 20 },
      { speciesId: 66, minLevel: 26, maxLevel: 30, weight: 20 },
      { speciesId: 93, minLevel: 26, maxLevel: 30, weight: 10 },
      { speciesId: 64, minLevel: 28, maxLevel: 32, weight: 10 },
      { speciesId: 143, minLevel: 30, maxLevel: 30, weight: 5 },
      { speciesId: 67, minLevel: 28, maxLevel: 32, weight: 20 },
      { speciesId: 122, minLevel: 26, maxLevel: 30, weight: 8 },
      { speciesId: 96, minLevel: 24, maxLevel: 28, weight: 12 },
      { speciesId: 63, minLevel: 24, maxLevel: 28, weight: 12 },
      { speciesId: 104, minLevel: 26, maxLevel: 30, weight: 10 },
    ],
    specialAreas: [
      {
        id: "pokemon-tower", name: "Torre Pokémon", emoji: "👻", reqBadges: 4,
        description: "Torre assombrada cheia de Pokémon fantasmas e almas inquietas.",
        encounters: [
          { speciesId: 92, minLevel: 24, maxLevel: 30, weight: 30 },
          { speciesId: 93, minLevel: 30, maxLevel: 36, weight: 15 },
          { speciesId: 104, minLevel: 24, maxLevel: 30, weight: 20 },
          { speciesId: 105, minLevel: 30, maxLevel: 36, weight: 12 },
          { speciesId: 41, minLevel: 24, maxLevel: 30, weight: 13 },
          { speciesId: 122, minLevel: 28, maxLevel: 34, weight: 10 },
        ],
      },
    ],
  },
  {
    id: "fuchsia", name: "Cidade de Fuchsia", emoji: "🌿", order: 7,
    description: "Cidade tranquila cercada por uma reserva natural (Safari). Pokémon raros habitam a região.",
    hasPokecenter: true, hasShop: true, routeLabel: "Zona Safari",
    encounters: [
      { speciesId: 133, minLevel: 28, maxLevel: 32, weight: 15 },
      { speciesId: 129, minLevel: 28, maxLevel: 32, weight: 15 },
      { speciesId: 130, minLevel: 30, maxLevel: 34, weight: 8 },
      { speciesId: 131, minLevel: 30, maxLevel: 34, weight: 5 },
      { speciesId: 66, minLevel: 30, maxLevel: 34, weight: 20 },
      { speciesId: 92, minLevel: 30, maxLevel: 34, weight: 17 },
      { speciesId: 37, minLevel: 30, maxLevel: 34, weight: 20 },
      { speciesId: 23, minLevel: 28, maxLevel: 32, weight: 12 },
      { speciesId: 88, minLevel: 28, maxLevel: 32, weight: 10 },
      { speciesId: 109, minLevel: 28, maxLevel: 32, weight: 10 },
      { speciesId: 114, minLevel: 30, maxLevel: 34, weight: 10 },
      { speciesId: 128, minLevel: 30, maxLevel: 34, weight: 8 },
      { speciesId: 147, minLevel: 30, maxLevel: 34, weight: 4 },
    ],
    // 20% de chance de encontrar um lendário da 1ª geração na Zona Safari
    legendaryChance: 0.20,
    legendaryPool: [144, 145, 146, 151],
    specialAreas: [
      {
        id: "safari-lake", name: "Lago do Safari", emoji: "🏞️", reqBadges: 4,
        description: "Um lago escondido dentro da reserva. Dratini e Pokémon aquáticos raros vivem aqui.",
        encounters: [
          { speciesId: 147, minLevel: 28, maxLevel: 34, weight: 30 },
          { speciesId: 148, minLevel: 36, maxLevel: 42, weight: 8 },
          { speciesId: 118, minLevel: 26, maxLevel: 32, weight: 20 },
          { speciesId: 119, minLevel: 32, maxLevel: 38, weight: 12 },
          { speciesId: 129, minLevel: 24, maxLevel: 30, weight: 18 },
          { speciesId: 131, minLevel: 32, maxLevel: 38, weight: 12 },
        ],
        legendaryChance: 0.20,
        legendaryPool: [144, 145, 146, 151],
      },
    ],
  },
];

export function getCity(id: string): City | undefined {
  return CITIES.find((c) => c.id === id);
}

// ==================================================================
// NATUREZAS (afetam os stats em ±10%)
// ==================================================================
export const NATURES: Nature[] = [
  { id: "hardy", name: "Destemida", },
  { id: "lonely", name: "Solitária", up: "attack", down: "defense", },
  { id: "brave", name: "Corajosa", up: "attack", down: "speed", },
  { id: "adamant", name: "Rígida", up: "attack", down: "spAttack", },
  { id: "naughty", name: "Travessa", up: "attack", down: "spDefense", },
  { id: "bold", name: "Audaz", up: "defense", down: "attack", },
  { id: "docile", name: "Dócil", },
  { id: "relaxed", name: "Relaxada", up: "defense", down: "speed", },
  { id: "impish", name: "Malvada", up: "defense", down: "spAttack", },
  { id: "lax", name: "Frouxa", up: "defense", down: "spDefense", },
  { id: "timid", name: "Tímida", up: "speed", down: "attack", },
  { id: "hasty", name: "Apressada", up: "speed", down: "defense", },
  { id: "serious", name: "Séria", },
  { id: "jolly", name: "Alegre", up: "speed", down: "spAttack", },
  { id: "naive", name: "Ingênua", up: "speed", down: "spDefense", },
  { id: "modest", name: "Modesta", up: "spAttack", down: "attack", },
  { id: "mild", name: "Suave", up: "spAttack", down: "defense", },
  { id: "quiet", name: "Quieta", up: "spAttack", down: "speed", },
  { id: "bashful", name: "Envergonhada", },
  { id: "rash", name: "Impulsiva", up: "spAttack", down: "spDefense", },
  { id: "calm", name: "Calma", up: "spDefense", down: "attack", },
  { id: "gentle", name: "Gentil", up: "spDefense", down: "defense", },
  { id: "sassy", name: "Atrevida", up: "spDefense", down: "speed", },
  { id: "careful", name: "Cuidadosa", up: "spDefense", down: "spAttack", },
  { id: "quirky", name: "Peculiar", },
];

export const getNature = (id: string): Nature => NATURES.find((n) => n.id === id) ?? NATURES[0];
export const randomNature = (): string => NATURES[Math.floor(Math.random() * NATURES.length)].id;

// ==================================================================
// ELITE DOS QUATRO + CAMPEÃO (Liga Pokémon de Índigo)
// Só liberada após conquistar as 6 insígnias
// ==================================================================
export const ELITE_FOUR: EliteMember[] = [
  {
    id: "lorelei", name: "Lorelei", title: "Elite dos Quatro", type: "Gelo", emoji: "❄️", order: 0,
    quote: "Nenhum golpe seu vai derreter meu gelo!",
    team: [
      { speciesId: 87, level: 52 },   // Dewgong
      { speciesId: 91, level: 51 },   // Cloyster
      { speciesId: 80, level: 52 },   // Slowbro
      { speciesId: 124, level: 54 },  // Jynx
      { speciesId: 131, level: 56 },  // Lapras
    ],
    reward: 20000,
  },
  {
    id: "bruno", name: "Bruno", title: "Elite dos Quatro", type: "Lutador", emoji: "💪", order: 1,
    quote: "Treinei com meus Pokémon até o limite. Nós não perdemos!",
    team: [
      { speciesId: 95, level: 53 },   // Onix
      { speciesId: 107, level: 55 },  // Hitmonchan
      { speciesId: 106, level: 55 },  // Hitmonlee
      { speciesId: 95, level: 56 },   // Onix
      { speciesId: 68, level: 58 },   // Machamp
    ],
    reward: 24000,
  },
  {
    id: "agatha", name: "Agatha", title: "Elite dos Quatro", type: "Fantasma", emoji: "👻", order: 2,
    quote: "Vou te mostrar o que fantasmas de verdade fazem!",
    team: [
      { speciesId: 94, level: 56 },   // Gengar
      { speciesId: 42, level: 56 },   // Golbat
      { speciesId: 93, level: 55 },   // Haunter
      { speciesId: 24, level: 58 },   // Arbok
      { speciesId: 94, level: 60 },   // Gengar
    ],
    reward: 28000,
  },
  {
    id: "lance", name: "Lance", title: "Elite dos Quatro", type: "Dragão", emoji: "🐲", order: 3,
    quote: "Eu sou o mestre dos dragões! Prepare-se para o fim.",
    team: [
      { speciesId: 130, level: 58 },  // Gyarados
      { speciesId: 148, level: 56 },  // Dragonair
      { speciesId: 148, level: 56 },  // Dragonair
      { speciesId: 142, level: 60 },  // Aerodactyl
      { speciesId: 149, level: 62 },  // Dragonite
    ],
    reward: 32000,
  },
  {
    id: "champion", name: "Blue", title: "Campeão de Kanto", type: "Normal", emoji: "👑", order: 4,
    quote: "Eu sou o Campeão! Você não passa daqui.",
    team: [
      { speciesId: 18, level: 61 },   // Pidgeot
      { speciesId: 65, level: 59 },   // Alakazam
      { speciesId: 112, level: 61 },  // Rhydon
      { speciesId: 59, level: 63 },   // Arcanine
      { speciesId: 103, level: 61 },  // Exeggutor
      { speciesId: 9, level: 65 },    // Blastoise
    ],
    reward: 60000,
  },
];

export const getElite = (id: string): EliteMember | undefined => ELITE_FOUR.find((e) => e.id === id);

// ==================================================================
// TREINADORES DE ROTA (batalhas aleatórias ao explorar — fonte de dinheiro)
// O time é montado na hora, a partir dos Pokémon da própria área.
// ==================================================================
export const ROUTE_TRAINERS: { id: string; name: string; emoji: string; teamSize: number; rewardPerLevel: number; quote: string }[] = [
  { id: "jovem", name: "Jovem Casal", emoji: "🧒", teamSize: 1, rewardPerLevel: 22, quote: "Ei! Vamos batalhar!" },
  { id: "pescador", name: "Pescador", emoji: "🎣", teamSize: 2, rewardPerLevel: 26, quote: "Peguei esses aqui hoje de manhã!" },
  { id: "campista", name: "Campista", emoji: "🏕️", teamSize: 2, rewardPerLevel: 28, quote: "Meu time treinou a semana toda!" },
  { id: "motoqueiro", name: "Motoqueiro", emoji: "🏍️", teamSize: 2, rewardPerLevel: 32, quote: "Você não tem chance contra mim!" },
  { id: "cientista", name: "Cientista", emoji: "🔬", teamSize: 2, rewardPerLevel: 34, quote: "Meus cálculos preveem minha vitória." },
  { id: "dominadora", name: "Dominadora", emoji: "🥋", teamSize: 3, rewardPerLevel: 38, quote: "Prepare-se para perder!" },
  { id: "veterano", name: "Veterano", emoji: "🎖️", teamSize: 3, rewardPerLevel: 45, quote: "Já enfrentei centenas de treinadores." },
];

export const randomRouteTrainer = () => ROUTE_TRAINERS[Math.floor(Math.random() * ROUTE_TRAINERS.length)];
