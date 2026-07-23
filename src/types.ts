export type PkType =
  | "Normal" | "Fogo" | "Água" | "Grama" | "Elétrico" | "Gelo"
  | "Lutador" | "Venenoso" | "Terrestre" | "Voador" | "Psíquico"
  | "Inseto" | "Pedra" | "Fantasma" | "Dragão";

export type StarterType = "Grama" | "Fogo" | "Água";

export type Region = "Kanto";

// Estatísticas base de uma espécie de Pokémon
export type BaseStats = {
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
};

export type MoveKind = "attack" | "heal" | "buff" | "status";

export type Move = {
  id: string;
  name: string;
  type: PkType;
  kind: MoveKind;
  power: number;      // 0 para status/cura/buff
  ppCost: number;     // custo de PP por uso (quase sempre 1)
  maxPp: number;      // PP máximo desse golpe (cada golpe tem seu próprio PP)
  critBonus?: number;
  buffTurns?: number;
  buffAmount?: number; // fração de dano extra, ex 0.5 = +50%
  healPercent?: number; // fração da vida máxima
  special?: boolean;   // usa spAttack/spDefense
  reqLevel: number;    // nível que a espécie aprende esse golpe
};

// Definição de uma espécie de Pokémon (1ª geração)
export type Species = {
  id: number;          // Número da Pokédex
  name: string;
  types: PkType[];
  emoji: string;
  base: BaseStats;
  catchRate: number;   // 0-255, maior = mais fácil capturar
  xpYield: number;     // XP dado ao ser derrotado
  learnset: string[];  // ids de golpes (Move.id)
  evolvesTo?: number;  // id da espécie de evolução
  evolvesAtLevel?: number;
  evolvesByStone?: string; // id do item-pedra que causa a evolução (ex: "firestone")
  starter?: StarterType;
  rarity?: "comum" | "incomum" | "raro" | "lendario";
};

// Um Pokémon que pertence ao jogador (instância)
export type OwnedPokemon = {
  uid: string;         // id único da instância
  speciesId: number;
  nickname: string;
  level: number;
  xp: number;
  xpToNext: number;
  currentHp: number;
  maxHp: number;
  movePp: Record<string, { current: number; max: number }>; // PP separado por golpe
  nature: string;      // id da natureza (afeta os stats)
  stats: BaseStats;    // stats calculados no nível atual
  knownMoves: string[];// ids de golpes conhecidos (máx 4)
};

export type Item = {
  id: string;
  name: string;
  description: string;
  price: number;
  kind: "pokeball" | "potion" | "gear" | "stone" | "loot";
  catchBonus?: number;   // multiplicador de captura para pokébolas
  healAmount?: number;
  ppAmount?: number;
  fullRestore?: boolean;
  usableInBattle?: boolean;
  reviveAmount?: number; // fração de HP para reviver
  stoneId?: string;      // identificador da pedra (para casar com Species.evolvesByStone)
  sellPrice?: number;    // valor de venda (itens de loot)
};

export type WildEncounter = {
  speciesId: number;
  minLevel: number;
  maxLevel: number;
  weight: number; // peso de aparição (chance relativa)
};

export type GymBadge = {
  id: string;
  name: string;        // Ex: "Insígnia da Rocha"
  leader: string;      // Nome do líder
  type: PkType;
  cityId: string;
  reqBadges: number;   // insígnias necessárias antes de desafiar
  team: { speciesId: number; level: number }[];
  reward: number;      // dinheiro
};

export type City = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  hasPokecenter: boolean;
  hasShop: boolean;
  gymId?: string;      // id da insígnia/ginásio, se houver
  encounters: WildEncounter[]; // pokémon selvagens da rota/área
  routeLabel: string;  // rótulo da área de grama ("Rota 1", etc)
  order: number;       // ordem de progressão
  legendaryChance?: number;      // chance (0-1) de aparecer um lendário nessa área
  legendaryPool?: number[];      // ids de lendários possíveis
  specialAreas?: SpecialArea[];  // locais extras para caçar pokémon específicos
};

// Local especial dentro de uma cidade (ex: Caverna Celeste, Cassino) com
// sua própria tabela de encontros e requisito de insígnias
export type SpecialArea = {
  id: string;
  name: string;
  emoji: string;
  description: string;
  reqBadges: number;
  encounters: WildEncounter[];
  legendaryChance?: number;
  legendaryPool?: number[];
};

export type Trainer = {
  name: string;
  starterType: StarterType;
  avatarId: string;
  money: number;
  currentCityId: string;
  badges: string[];        // ids de insígnias conquistadas
  party: OwnedPokemon[];   // até 6 pokémon
  box: OwnedPokemon[];     // pokémon extras (armazenamento)
  pokedexSeen: number[];   // ids de espécies vistas
  pokedexCaught: number[]; // ids de espécies capturadas
  inventory: Record<string, number>; // itemId -> quantidade
  playtimeDays: number;
  eliteDefeated?: string[];  // ids dos membros da Elite dos Quatro já vencidos
  isChampion?: boolean;      // venceu o Campeão
};

export type BattleContext = {
  kind: "wild" | "gym" | "trainer" | "elite";
  cityId: string;
  wildSpeciesId?: number;
  wildLevel?: number;
  gymId?: string;
  eliteId?: string;
};

export type BattleResult = {
  outcome: "win" | "lose" | "flee" | "caught";
  party: OwnedPokemon[];      // estado atualizado da party
  usedItems: Record<string, number>;
  caughtSpeciesId?: number;
  caughtPokemon?: OwnedPokemon;
  xpGained?: number;
  moneyGained?: number;
};

// Natureza: aumenta 10% de um stat e reduz 10% de outro (como nos jogos)
export type StatKey = "attack" | "defense" | "spAttack" | "spDefense" | "speed";
export type Nature = {
  id: string;
  name: string;
  up?: StatKey;   // stat aumentado (+10%)
  down?: StatKey; // stat reduzido (-10%)
};

// Membro da Elite dos Quatro (e o Campeão)
export type EliteMember = {
  id: string;
  name: string;
  title: string;
  type: PkType;
  emoji: string;
  order: number; // ordem do desafio (0..4)
  team: { speciesId: number; level: number }[];
  reward: number;
  quote: string;
};
