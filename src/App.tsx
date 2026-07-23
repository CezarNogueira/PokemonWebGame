import { useState, useEffect, ReactNode } from "react";
import { Trainer, StarterType, City, BattleContext, BattleResult, OwnedPokemon, GymBadge, SpecialArea, EliteMember } from "./types";
import { STARTERS, CITIES, ITEMS, GYMS, SPECIES, ELITE_FOUR, getSpecies, getCity, getGym, getItem, getMove as getMoveLocal, TYPE_COLORS, getNature, randomRouteTrainer } from "./data";
import { createPokemon, calcStats, randomLevel, evolveByStone, buildMovePp } from "./engine";
import { randomNature } from "./data";
import { AVATARS, TrainerAvatar } from "./avatars";
import Battle from "./Battle";
import {
  Map as MapIcon, Heart, ShoppingBag, Award, BookOpen, Users, Sparkles,
  RotateCcw, Trees, Swords, ChevronRight, Coins, Flame, Droplet, Leaf, Package
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type Screen = "MAP" | "PARTY" | "SHOP" | "POKEDEX" | "GYM";
type LogEntry = { id: number; message: string; type: "success" | "danger" | "info" };

const SAVE_KEY = "kanto-jornada-save-v1";

// Migra saves antigos (formato de PP único) para o formato de PP por golpe.
// Também garante campos novos que podem não existir em saves velhos.
function migrateTrainer(t: Trainer): Trainer {
  const fixPokemon = (p: OwnedPokemon): OwnedPokemon => {
    const q: any = { ...p };
    // remove o antigo pool de PP, se existir
    delete q.currentPp;
    delete q.maxPp;
    // reconstrói o PP por golpe se estiver faltando ou incompleto
    const knownMoves: string[] = Array.isArray(q.knownMoves) ? q.knownMoves : [];
    const hasAll = q.movePp && typeof q.movePp === "object" && knownMoves.every((m) => q.movePp[m]);
    if (!hasAll) q.movePp = buildMovePp(knownMoves, q.movePp);
    // saves antigos não têm natureza: sorteia uma e recalcula os stats
    if (!q.nature) {
      q.nature = randomNature();
      const sp = getSpecies(q.speciesId);
      if (sp) {
        const ratio = q.maxHp ? q.currentHp / q.maxHp : 1;
        q.stats = calcStats(sp.base, q.level, q.nature);
        q.maxHp = q.stats.hp;
        q.currentHp = Math.max(1, Math.round(q.maxHp * ratio));
      }
    }
    return q as OwnedPokemon;
  };
  return {
    ...t,
    party: (t.party ?? []).map(fixPokemon),
    box: (t.box ?? []).map(fixPokemon),
    inventory: t.inventory ?? {},
    badges: t.badges ?? [],
    pokedexSeen: t.pokedexSeen ?? [],
    pokedexCaught: t.pokedexCaught ?? [],
    eliteDefeated: t.eliteDefeated ?? [],
    isChampion: t.isChampion ?? false,
  };
}

function loadSave(): { trainer: Trainer | null; log: LogEntry[] } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.trainer) return { trainer: migrateTrainer(p.trainer as Trainer), log: (p.log as LogEntry[]) ?? [] };
    }
  } catch { /* ignore */ }
  return { trainer: null, log: [] };
}

const STARTER_ICON: Record<StarterType, ReactNode> = {
  Grama: <Leaf className="w-5 h-5" />, Fogo: <Flame className="w-5 h-5" />, Água: <Droplet className="w-5 h-5" />,
};

export default function App() {
  const initial = loadSave();
  const [screen, setScreen] = useState<Screen>("MAP");
  const [trainer, setTrainer] = useState<Trainer | null>(initial.trainer);
  const [eventLog, setEventLog] = useState<LogEntry[]>(initial.log);
  const [battle, setBattle] = useState<{ context: BattleContext; enemyTeam: any[] } | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string>(initial.trainer?.currentCityId ?? "pallet");
  const [stonePicker, setStonePicker] = useState<string | null>(null); // stoneId em uso
  const [shopTab, setShopTab] = useState<"buy" | "sell">("buy");

  // criação
  const [name, setName] = useState("");
  const [starter, setStarter] = useState<StarterType | "">("");
  const [avatarId, setAvatarId] = useState(AVATARS[0].id);

  useEffect(() => {
    if (trainer) localStorage.setItem(SAVE_KEY, JSON.stringify({ trainer, log: eventLog }));
  }, [trainer, eventLog]);

  const addLog = (message: string, type: LogEntry["type"] = "info") =>
    setEventLog((prev) => [{ id: Date.now() + Math.random(), message, type }, ...prev].slice(0, 12));

  // ---- criar treinador ----
  const handleCreate = () => {
    if (!name || !starter) return;
    const starterDef = STARTERS.find((s) => s.type === starter)!;
    const starterMon = createPokemon(starterDef.speciesId, 5);
    setTrainer({
      name,
      starterType: starter,
      avatarId,
      money: 3000,
      currentCityId: "pallet",
      badges: [],
      eliteDefeated: [],
      isChampion: false,
      party: [starterMon],
      box: [],
      pokedexSeen: [starterDef.speciesId],
      pokedexCaught: [starterDef.speciesId],
      inventory: { pokeball: 5, potion: 3 },
      playtimeDays: 1,
    });
    setSelectedCityId("pallet");
    setEventLog([]);
    addLog(`Bem-vindo à sua jornada, ${name}! O Prof. Carvalho lhe deu um ${getSpecies(starterDef.speciesId)!.name}.`, "success");
    setScreen("MAP");
  };

  const resetGame = () => {
    if (!confirm("Começar uma nova jornada? Todo o progresso será apagado.")) return;
    localStorage.removeItem(SAVE_KEY);
    setTrainer(null); setEventLog([]); setName(""); setStarter(""); setAvatarId(AVATARS[0].id); setScreen("MAP");
  };

  // ---- viajar para cidade ----
  const travelTo = (city: City) => {
    if (!trainer) return;
    const unlocked = isCityUnlocked(city, trainer);
    if (!unlocked) { addLog(`Você precisa de mais insígnias para chegar em ${city.name}.`, "danger"); return; }
    setTrainer({ ...trainer, currentCityId: city.id });
    setSelectedCityId(city.id);
    addLog(`Você viajou para ${city.name}.`, "info");
  };

  // ---- explorar grama / área especial (encontro selvagem) ----
  // Se `area` for informada, usa a tabela dela; senão usa a rota padrão da cidade.
  const exploreGrass = (city: City, area?: SpecialArea) => {
    if (!trainer) return;
    const alive = trainer.party.some((p) => p.currentHp > 0);
    if (!alive) { addLog("Seus Pokémon estão exaustos. Vá ao Centro Pokémon.", "danger"); return; }

    const encounters = area ? area.encounters : city.encounters;
    const legChance = area ? area.legendaryChance : city.legendaryChance;
    const legPool = area ? area.legendaryPool : city.legendaryPool;

    // 25% de chance de encontrar um treinador de rota em vez de um selvagem
    if (Math.random() < 0.25) {
      const tr = randomRouteTrainer();
      const pool = encounters;
      const team = Array.from({ length: tr.teamSize }, () => {
        const e = pool[Math.floor(Math.random() * pool.length)];
        // o time do treinador vem um pouco acima da média da área
        const lvl = randomLevel(e.minLevel, e.maxLevel) + 2;
        const sp = getSpecies(e.speciesId)!;
        const stats = calcStats(sp.base, lvl);
        const mvs = movesForEnemy(e.speciesId, lvl);
        return { speciesId: e.speciesId, level: lvl, hp: stats.hp, maxHp: stats.hp, moves: mvs, movePp: buildMovePp(mvs), stats };
      });
      const avgLevel = Math.round(team.reduce((s, t) => s + t.level, 0) / team.length);
      const reward = avgLevel * tr.rewardPerLevel;
      addLog(`${tr.emoji} ${tr.name} quer batalhar! "${tr.quote}"`, "info");
      setBattle({
        context: {
          kind: "trainer", cityId: city.id,
          ...({ inventory: trainer.inventory, trainerReward: reward, trainerName: tr.name } as any),
        },
        enemyTeam: team,
      });
      return;
    }

    let speciesId: number;
    let level: number;
    let isLegendary = false;

    // 1% (ou o valor da área) de chance de um lendário aparecer
    if (legChance && legPool && legPool.length > 0 && Math.random() < legChance) {
      speciesId = legPool[Math.floor(Math.random() * legPool.length)];
      level = randomLevel(50, 60);
      isLegendary = true;
    } else {
      const total = encounters.reduce((s, e) => s + e.weight, 0);
      let r = Math.random() * total;
      let chosen = encounters[0];
      for (const e of encounters) { r -= e.weight; if (r <= 0) { chosen = e; break; } }
      speciesId = chosen.speciesId;
      level = randomLevel(chosen.minLevel, chosen.maxLevel);
    }

    const species = getSpecies(speciesId)!;
    const stats = calcStats(species.base, level);
    const enemyMoves = movesForEnemy(speciesId, level);
    const enemyState = {
      speciesId, level, hp: stats.hp, maxHp: stats.hp,
      moves: enemyMoves, movePp: buildMovePp(enemyMoves), stats,
    };
    if (isLegendary) {
      addLog(`⭐ Um brilho estranho no ar... ${species.name} LENDÁRIO apareceu!`, "success");
    }
    // marcar como visto
    if (!trainer.pokedexSeen.includes(speciesId)) {
      setTrainer({ ...trainer, pokedexSeen: [...trainer.pokedexSeen, speciesId] });
    }
    setBattle({
      context: { kind: "wild", cityId: city.id, wildSpeciesId: speciesId, wildLevel: level, ...( { inventory: trainer.inventory } as any) },
      enemyTeam: [enemyState],
    });
  };

  const sellItem = (itemId: string, qty: number = 1) => {
    if (!trainer) return;
    const item = getItem(itemId)!;
    const owned = trainer.inventory[itemId] ?? 0;
    if (owned < qty) { addLog("Você não tem esse item.", "danger"); return; }
    // itens sem sellPrice valem metade do preço de compra
    const unit = item.sellPrice ?? Math.floor(item.price / 2);
    const total = unit * qty;
    setTrainer({
      ...trainer,
      money: trainer.money + total,
      inventory: { ...trainer.inventory, [itemId]: owned - qty },
    });
    addLog(`Você vendeu ${qty}x ${item.name} por $${total.toLocaleString()}.`, "success");
  };

  // ---- desafiar ginásio ----
  const challengeGym = (gym: GymBadge) => {
    if (!trainer) return;
    if (trainer.badges.includes(gym.id)) { addLog(`Você já tem a ${gym.name}.`, "info"); return; }
    if (trainer.badges.length < gym.reqBadges) { addLog(`Você precisa de ${gym.reqBadges} insígnias antes de desafiar ${gym.leader}.`, "danger"); return; }
    const alive = trainer.party.some((p) => p.currentHp > 0);
    if (!alive) { addLog("Cure seus Pokémon antes do desafio!", "danger"); return; }
    const enemyTeam = gym.team.map((t) => {
      const sp = getSpecies(t.speciesId)!;
      const stats = calcStats(sp.base, t.level);
      const mvs = movesForEnemy(t.speciesId, t.level);
      return { speciesId: t.speciesId, level: t.level, hp: stats.hp, maxHp: stats.hp, moves: mvs, movePp: buildMovePp(mvs), stats };
    });
    setBattle({
      context: { kind: "gym", cityId: gym.cityId, gymId: gym.id, ...({ inventory: trainer.inventory } as any) },
      enemyTeam,
    });
  };

  // ---- fim de batalha ----
  const handleBattleEnd = (res: BattleResult) => {
    if (!trainer || !battle) return;
    let t: Trainer = {
      ...trainer,
      party: res.party.map((p) => ({ ...p, stats: { ...p.stats } })),
      inventory: { ...trainer.inventory },
      pokedexSeen: [...trainer.pokedexSeen],
      pokedexCaught: [...trainer.pokedexCaught],
      badges: [...trainer.badges],
      box: [...trainer.box],
    };
    t.playtimeDays += 1;
    // consumir itens
    for (const [id, qty] of Object.entries(res.usedItems)) {
      t.inventory[id] = Math.max(0, (t.inventory[id] ?? 0) - qty);
    }

    if (res.outcome === "win") {
      if (res.moneyGained) t.money += res.moneyGained;

      // chance de encontrar um item vendável após a batalha
      const dropTable: { id: string; chance: number }[] = [
        { id: "nugget", chance: 0.02 },
        { id: "mushroom", chance: 0.04 },
        { id: "stardust", chance: 0.07 },
        { id: "pearl", chance: 0.10 },
      ];
      for (const d of dropTable) {
        if (Math.random() < d.chance) {
          t.inventory = { ...t.inventory, [d.id]: (t.inventory[d.id] ?? 0) + 1 };
          addLog(`Você encontrou ${getItem(d.id)!.name} no chão!`, "success");
          break; // no máximo um item por batalha
        }
      }
      // insígnia de ginásio
      if (battle.context.kind === "gym" && battle.context.gymId) {
        const gym = getGym(battle.context.gymId)!;
        if (!t.badges.includes(gym.id)) {
          t.badges.push(gym.id);
          addLog(`Você derrotou ${gym.leader} e ganhou a ${gym.name}! +$${gym.reward.toLocaleString()}`, "success");
        }
      } else if (battle.context.kind === "elite" && battle.context.eliteId) {
        const member = ELITE_FOUR.find((e) => e.id === battle.context.eliteId)!;
        const defeated = t.eliteDefeated ?? [];
        if (!defeated.includes(member.id)) {
          t.eliteDefeated = [...defeated, member.id];
          if (member.id === "champion") {
            t.isChampion = true;
            addLog(`🏆 VOCÊ DERROTOU O CAMPEÃO! ${t.name} é o novo Campeão de Kanto! +$${member.reward.toLocaleString()}`, "success");
          } else {
            addLog(`Você derrotou ${member.name} da Elite dos Quatro! +$${member.reward.toLocaleString()}`, "success");
          }
        }
      } else {
        addLog(`Batalha vencida! +${res.xpGained} XP.`, "success");
      }
    } else if (res.outcome === "caught" && res.caughtPokemon) {
      const sp = getSpecies(res.caughtSpeciesId!)!;
      if (!t.pokedexCaught.includes(sp.id)) t.pokedexCaught.push(sp.id);
      if (!t.pokedexSeen.includes(sp.id)) t.pokedexSeen.push(sp.id);
      if (t.party.length < 6) t.party.push(res.caughtPokemon);
      else t.box.push(res.caughtPokemon);
      addLog(`${sp.name} foi capturado e ${t.party.length <= 6 ? "adicionado à equipe" : "enviado para o PC"}!`, "success");
    } else if (res.outcome === "lose") {
      const lost = Math.floor(t.money * 0.15);
      t.money -= lost;
      // curar minimamente ao "acordar" no centro
      t.party = t.party.map((p) => ({ ...p, currentHp: Math.max(1, Math.round(p.maxHp * 0.5)), movePp: refillAllPp(p.movePp) }));
      addLog(`Você apagou e perdeu $${lost.toLocaleString()}. Seus Pokémon foram tratados às pressas.`, "danger");
    } else {
      addLog("Você escapou da batalha.", "info");
    }

    setTrainer(t);
    setBattle(null);
  };

  // ---- desafiar Elite dos Quatro / Campeão ----
  const challengeElite = (member: EliteMember) => {
    if (!trainer) return;
    const defeated = trainer.eliteDefeated ?? [];
    if (defeated.includes(member.id)) { addLog(`Você já venceu ${member.name}.`, "info"); return; }
    if (trainer.badges.length < 6) { addLog("Você precisa das 6 insígnias para entrar na Liga Pokémon.", "danger"); return; }
    // precisa vencer na ordem
    const prev = ELITE_FOUR.filter((e) => e.order < member.order);
    const missing = prev.find((e) => !defeated.includes(e.id));
    if (missing) { addLog(`Você precisa derrotar ${missing.name} antes.`, "danger"); return; }
    const alive = trainer.party.some((p) => p.currentHp > 0);
    if (!alive) { addLog("Cure seus Pokémon antes do desafio!", "danger"); return; }

    const enemyTeam = member.team.map((t) => {
      const sp = getSpecies(t.speciesId)!;
      const stats = calcStats(sp.base, t.level);
      const mvs = movesForEnemy(t.speciesId, t.level);
      return { speciesId: t.speciesId, level: t.level, hp: stats.hp, maxHp: stats.hp, moves: mvs, movePp: buildMovePp(mvs), stats };
    });
    addLog(`${member.name}: "${member.quote}"`, "info");
    setBattle({
      context: { kind: "elite", cityId: "indigo", eliteId: member.id, ...({ inventory: trainer.inventory } as any) },
      enemyTeam,
    });
  };

  // ---- centro pokémon (curar) ----
  const healParty = () => {
    if (!trainer) return;
    const full = trainer.party.every((p) => p.currentHp === p.maxHp && Object.values(p.movePp).every((pp) => pp.current === pp.max));
    if (full) { addLog("Seus Pokémon já estão em plena forma!", "info"); return; }
    setTrainer({ ...trainer, party: trainer.party.map((p) => ({ ...p, currentHp: p.maxHp, movePp: refillAllPp(p.movePp) })) });
    addLog("A Enfermeira Joy cuidou dos seus Pokémon. Todos recuperados!", "success");
  };

  // ---- loja ----
  const buyItem = (itemId: string) => {
    if (!trainer) return;
    const item = getItem(itemId)!;
    // itens passivos (Repartir Exp. / Exp. Total): só um por jogador
    if (item.kind === "gear" && (trainer.inventory[itemId] ?? 0) > 0) {
      addLog(`Você já possui ${item.name}.`, "info"); return;
    }
    if (trainer.money < item.price) { addLog("Dinheiro insuficiente.", "danger"); return; }
    setTrainer({ ...trainer, money: trainer.money - item.price, inventory: { ...trainer.inventory, [itemId]: (trainer.inventory[itemId] ?? 0) + 1 } });
    addLog(`Você comprou ${item.name}.`, "success");
  };

  // ---- pedras de evolução ----
  // um Pokémon é elegível se a pedra realmente o evolui (usa a mesma lógica do engine)
  const stoneEligible = (p: OwnedPokemon, stoneId: string): boolean => {
    return evolveByStone(p, stoneId) !== null;
  };
  const useStone = (stoneId: string, uid: string) => {
    if (!trainer) return;
    const owned = trainer.inventory[stoneId] ?? 0;
    if (owned <= 0) { addLog("Você não tem essa pedra.", "danger"); return; }
    const idx = trainer.party.findIndex((p) => p.uid === uid);
    if (idx === -1) return;
    const evolved = evolveByStone(trainer.party[idx], stoneId);
    if (!evolved) { addLog("Essa pedra não tem efeito nesse Pokémon.", "danger"); return; }
    const oldName = trainer.party[idx].nickname;
    const newParty = [...trainer.party];
    newParty[idx] = evolved;
    const newSeen = trainer.pokedexSeen.includes(evolved.speciesId) ? trainer.pokedexSeen : [...trainer.pokedexSeen, evolved.speciesId];
    const newCaught = trainer.pokedexCaught.includes(evolved.speciesId) ? trainer.pokedexCaught : [...trainer.pokedexCaught, evolved.speciesId];
    setTrainer({
      ...trainer,
      party: newParty,
      inventory: { ...trainer.inventory, [stoneId]: owned - 1 },
      pokedexSeen: newSeen,
      pokedexCaught: newCaught,
    });
    addLog(`${oldName} evoluiu para ${getSpecies(evolved.speciesId)!.name} com a ${getItem(stoneId)!.name}!`, "success");
    setStonePicker(null);
  };

  // ---- gerenciar party/box ----
  const sendToBox = (uid: string) => {
    if (!trainer) return;
    if (trainer.party.length <= 1) { addLog("Você precisa manter ao menos um Pokémon na equipe.", "danger"); return; }
    const mon = trainer.party.find((p) => p.uid === uid)!;
    setTrainer({ ...trainer, party: trainer.party.filter((p) => p.uid !== uid), box: [...trainer.box, mon] });
    addLog(`${mon.nickname} foi enviado ao PC.`, "info");
  };
  const withdrawFromBox = (uid: string) => {
    if (!trainer) return;
    if (trainer.party.length >= 6) { addLog("Sua equipe está cheia (6).", "danger"); return; }
    const mon = trainer.box.find((p) => p.uid === uid)!;
    setTrainer({ ...trainer, box: trainer.box.filter((p) => p.uid !== uid), party: [...trainer.party, mon] });
    addLog(`${mon.nickname} entrou na equipe.`, "success");
  };

  // ==================== TELA INICIAL ====================
  if (!trainer) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-6 font-sans">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="max-w-xl w-full bg-neutral-900 rounded-2xl shadow-2xl p-8 border border-neutral-800">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 text-red-500 mb-2">
              <Sparkles className="w-6 h-6" />
              <span className="text-xs uppercase tracking-[0.3em] font-bold">Jornada Kanto RPG</span>
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-4xl font-black tracking-tight text-white mb-2">Torne-se Mestre Pokémon</h1>
            <p className="text-neutral-400 text-sm">Escolha seu inicial, explore as cidades de Kanto e vença os 6 ginásios.</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-2">Qual o seu nome, treinador?</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-colors"
                placeholder="Ex: Ash, Vermelho, Verde..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-2">Escolha seu Avatar</label>
              <div className="grid grid-cols-6 gap-2">
                {AVATARS.map((a) => (
                  <button key={a.id} onClick={() => setAvatarId(a.id)}
                    className={`rounded-xl overflow-hidden border-2 transition-all ${avatarId === a.id ? "border-red-500 scale-105" : "border-transparent hover:border-neutral-600"}`}>
                    <TrainerAvatar id={a.id} size={56} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-2">Escolha seu Pokémon Inicial</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {STARTERS.map((s) => {
                  const sp = getSpecies(s.speciesId)!;
                  return (
                    <button key={s.type} onClick={() => setStarter(s.type)}
                      className={`p-4 rounded-lg border-2 text-center transition-all ${starter === s.type ? "border-white bg-neutral-800" : "border-neutral-800 bg-neutral-900 hover:border-neutral-600"}`}>
                      <div className="text-4xl mb-2">{sp.emoji}</div>
                      <div className="font-bold">{sp.name}</div>
                      <div className="flex justify-center gap-1 my-1">
                        {sp.types.map((t) => <span key={t} className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[t]}`}>{t}</span>)}
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-1">{s.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button onClick={handleCreate} disabled={!name || !starter}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl shadow-lg transition-colors mt-2">
              Começar Jornada
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentCity = getCity(trainer.currentCityId)!;
  const selectedCity = getCity(selectedCityId)!;
  const selectedGym = selectedCity.gymId ? getGym(selectedCity.gymId) : undefined;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans pb-20 md:pb-0">
      {battle && (
        <Battle
          trainer={{ name: trainer.name }}
          party={trainer.party}
          context={battle.context}
          enemyTeam={battle.enemyTeam}
          onEnd={handleBattleEnd}
        />
      )}

      {/* Navbar */}
      <nav className="bg-neutral-900 border-b border-neutral-800 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrainerAvatar id={trainer.avatarId} size={40} className="rounded-lg" />
            <div className="flex flex-col">
              <span className="font-bold text-lg leading-tight">{trainer.name}</span>
              <span className="text-xs text-red-400 font-semibold tracking-wide uppercase flex items-center gap-1">
                <Award className="w-3 h-3" /> {trainer.badges.length}/6 insígnias · {currentCity.name}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6 text-sm">
            <div className="flex items-center text-yellow-500 font-bold">
              <Coins className="w-4 h-4 mr-1" /> {trainer.money.toLocaleString()}
            </div>
            <button onClick={resetGame} title="Nova jornada" className="text-neutral-500 hover:text-red-400 transition-colors">
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Sidebar */}
        <div className="md:col-span-4 space-y-6">
          {/* Equipe rápida */}
          <div className="bg-neutral-900 rounded-2xl p-6 border border-neutral-800">
            <div className="flex items-center justify-between mb-4 border-b border-neutral-800 pb-2">
              <h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-red-400" /> Equipe</h2>
              <span className="text-xs text-neutral-500">{trainer.party.length}/6</span>
            </div>
            <div className="space-y-3">
              {trainer.party.map((p) => {
                const sp = getSpecies(p.speciesId)!;
                return (
                  <div key={p.uid} className="bg-neutral-950 p-3 rounded-lg border border-neutral-800">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl">{sp.emoji}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm">{p.nickname}</span>
                          <span className="text-[10px] text-neutral-400">Nv {p.level}</span>
                        </div>
                        <div className="bg-neutral-800 h-1.5 rounded-full overflow-hidden mt-1">
                          <div className={`h-full ${p.currentHp <= 0 ? "bg-neutral-600" : p.currentHp / p.maxHp < 0.3 ? "bg-red-500" : "bg-green-500"}`}
                            style={{ width: `${Math.max(0, (p.currentHp / p.maxHp) * 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Log */}
          <div className="bg-neutral-900 rounded-2xl p-6 border border-neutral-800">
            <h2 className="text-lg font-bold mb-4 border-b border-neutral-800 pb-2">Diário da Jornada</h2>
            <div className="space-y-3 max-h-48 overflow-y-auto custom-scrollbar pr-2">
              <AnimatePresence>
                {eventLog.map((log) => (
                  <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={log.id}
                    className={`text-sm p-3 rounded-lg border-l-4 ${
                      log.type === "success" ? "bg-green-900/20 border-green-500 text-green-200"
                      : log.type === "danger" ? "bg-red-900/20 border-red-500 text-red-200"
                      : "bg-neutral-800/40 border-neutral-500 text-neutral-300"}`}>
                    {log.message}
                  </motion.div>
                ))}
                {eventLog.length === 0 && <div className="text-neutral-500 text-sm italic">Nenhum evento ainda...</div>}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="md:col-span-8 space-y-6">
          <div className="flex space-x-2 bg-neutral-900 p-2 rounded-xl border border-neutral-800 overflow-x-auto">
            {([
              ["MAP", "Mapa", <MapIcon className="w-4 h-4" />],
              ["PARTY", "Pokémon", <Users className="w-4 h-4" />],
              ["SHOP", "Loja", <ShoppingBag className="w-4 h-4" />],
              ["POKEDEX", "Pokédex", <BookOpen className="w-4 h-4" />],
            ] as [Screen, string, ReactNode][]).map(([s, label, icon]) => (
              <button key={s} onClick={() => setScreen(s)}
                className={`flex-1 py-3 px-3 rounded-lg font-medium text-sm whitespace-nowrap transition-colors flex items-center justify-center gap-2 ${screen === s ? "bg-neutral-800 text-white shadow-sm" : "text-neutral-400 hover:bg-neutral-800/50 hover:text-white"}`}>
                {icon}{label}
              </button>
            ))}
          </div>

          <div className="bg-neutral-900 rounded-2xl p-6 border border-neutral-800 min-h-[520px]">
            {/* ---------------- MAPA ---------------- */}
            {screen === "MAP" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-1 flex items-center gap-2"><MapIcon className="w-6 h-6 text-red-400" /> Região de Kanto</h2>
                  <p className="text-neutral-400 text-sm">Viaje entre as cidades, explore a grama alta e desafie os ginásios.</p>
                </div>

                {/* lista de cidades */}
                <div className="grid gap-3">
                  {CITIES.map((city) => {
                    const unlocked = isCityUnlocked(city, trainer);
                    const here = city.id === trainer.currentCityId;
                    const gym = city.gymId ? getGym(city.gymId) : undefined;
                    const hasBadge = gym && trainer.badges.includes(gym.id);
                    return (
                      <button key={city.id} onClick={() => { if (unlocked) setSelectedCityId(city.id); }}
                        disabled={!unlocked}
                        className={`text-left p-4 rounded-xl border transition-colors ${
                          !unlocked ? "bg-neutral-950/50 border-neutral-800 opacity-50 cursor-not-allowed"
                          : selectedCityId === city.id ? "bg-neutral-800 border-red-500"
                          : "bg-neutral-950 border-neutral-800 hover:border-neutral-600"}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl">{city.emoji}</span>
                            <div>
                              <div className="font-bold flex items-center gap-2">
                                {city.name}
                                {here && <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold">VOCÊ</span>}
                                {hasBadge && <Award className="w-3.5 h-3.5 text-yellow-400" />}
                              </div>
                              <div className="text-[11px] text-neutral-400">
                                {unlocked ? city.routeLabel : `🔒 Requer ${city.order - 1} insígnia(s)`}
                                {gym && ` · Ginásio ${gym.type}`}
                              </div>
                            </div>
                          </div>
                          {unlocked && <ChevronRight className="w-5 h-5 text-neutral-600" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* painel da cidade selecionada */}
                <div className="bg-neutral-950 rounded-xl border border-neutral-800 p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-4xl">{selectedCity.emoji}</span>
                    <div>
                      <h3 className="text-xl font-bold">{selectedCity.name}</h3>
                      <p className="text-xs text-neutral-400">{selectedCity.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    {selectedCity.id !== trainer.currentCityId ? (
                      <button onClick={() => travelTo(selectedCity)}
                        className="col-span-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2">
                        <MapIcon className="w-5 h-5" /> Viajar para {selectedCity.name}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => exploreGrass(selectedCity)}
                          className="bg-green-700 hover:bg-green-600 text-white font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2">
                          <Trees className="w-5 h-5" /> Explorar {selectedCity.routeLabel}
                        </button>
                        {selectedCity.hasPokecenter && (
                          <button onClick={healParty}
                            className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2">
                            <Heart className="w-5 h-5" /> Centro Pokémon
                          </button>
                        )}
                        {selectedGym && (
                          <button onClick={() => challengeGym(selectedGym)}
                            disabled={trainer.badges.includes(selectedGym.id)}
                            className="col-span-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2">
                            <Swords className="w-5 h-5" />
                            {trainer.badges.includes(selectedGym.id) ? `${selectedGym.name} conquistada ✓` : `Desafiar ${selectedGym.leader} (Ginásio ${selectedGym.type})`}
                          </button>
                        )}
                        {/* áreas especiais (cavernas, usina, lago do safari...) */}
                        {(selectedCity.specialAreas ?? []).map((area) => {
                          const locked = trainer.badges.length < area.reqBadges;
                          return (
                            <button key={area.id} onClick={() => exploreGrass(selectedCity, area)} disabled={locked}
                              title={locked ? `Requer ${area.reqBadges} insígnias` : area.description}
                              className="col-span-full bg-purple-800 hover:bg-purple-700 disabled:opacity-40 text-white font-bold py-3 rounded-lg transition-colors flex justify-center items-center gap-2">
                              <span className="text-lg">{area.emoji}</span>
                              {locked ? `${area.name} (precisa de ${area.reqBadges} insígnias)` : `Explorar ${area.name}`}
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>

                  {/* pokémon da área */}
                  <div className="mt-4 pt-4 border-t border-neutral-800">
                    <div className="text-xs text-neutral-500 mb-2 uppercase tracking-wider font-bold">Pokémon em {selectedCity.routeLabel}</div>
                    <div className="flex flex-wrap gap-2">
                      {selectedCity.encounters.map((e) => {
                        const sp = getSpecies(e.speciesId)!;
                        const seen = trainer.pokedexSeen.includes(sp.id);
                        return (
                          <span key={e.speciesId} className="text-xs bg-neutral-800 border border-neutral-700 px-2 py-1 rounded-full flex items-center gap-1">
                            <span>{seen ? sp.emoji : "❔"}</span>
                            {seen ? sp.name : "???"}
                            <span className="text-neutral-500">Nv{e.minLevel}-{e.maxLevel}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* ---------------- LIGA POKÉMON / ELITE DOS QUATRO ---------------- */}
                <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-5 mt-4">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-lg font-bold flex items-center gap-2">🏆 Liga Pokémon de Índigo</h3>
                    {trainer.isChampion && <span className="text-xs font-bold text-yellow-400">CAMPEÃO ✓</span>}
                  </div>
                  {trainer.badges.length < 6 ? (
                    <p className="text-sm text-neutral-400">
                      A Liga só aceita treinadores com as 6 insígnias. Você tem {trainer.badges.length}/6.
                    </p>
                  ) : (
                    <>
                      <p className="text-sm text-neutral-400 mb-3">
                        Enfrente a Elite dos Quatro em ordem e depois o Campeão. Não dá para curar entre as batalhas — prepare-se!
                      </p>
                      <div className="space-y-2">
                        {ELITE_FOUR.map((m) => {
                          const defeated = (trainer.eliteDefeated ?? []).includes(m.id);
                          const prevDone = ELITE_FOUR.filter((e) => e.order < m.order).every((e) => (trainer.eliteDefeated ?? []).includes(e.id));
                          return (
                            <button key={m.id} onClick={() => challengeElite(m)} disabled={defeated || !prevDone}
                              className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors text-left ${
                                defeated ? "bg-neutral-950 border-neutral-800 opacity-60"
                                : prevDone ? "bg-neutral-950 border-neutral-700 hover:border-yellow-500"
                                : "bg-neutral-950 border-neutral-800 opacity-40"}`}>
                              <span className="flex items-center gap-2">
                                <span className="text-2xl">{m.emoji}</span>
                                <span>
                                  <span className="font-bold text-sm block">{m.name} <span className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[m.type]}`}>{m.type}</span></span>
                                  <span className="text-[11px] text-neutral-500">{m.title} · {m.team.length} Pokémon · Nv {Math.min(...m.team.map((t) => t.level))}-{Math.max(...m.team.map((t) => t.level))}</span>
                                </span>
                              </span>
                              <span className="text-xs font-bold shrink-0">
                                {defeated ? <span className="text-emerald-400">Vencido ✓</span>
                                  : prevDone ? <span className="text-yellow-400">Desafiar</span>
                                  : <span className="text-neutral-600">Bloqueado</span>}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            )}

            {/* ---------------- PARTY / BOX ---------------- */}
            {screen === "PARTY" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h2 className="text-2xl font-bold mb-4">Seus Pokémon</h2>
                <div className="text-xs text-neutral-500 mb-2 uppercase tracking-wider font-bold flex items-center gap-2"><Users className="w-4 h-4" /> Equipe ({trainer.party.length}/6)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  {trainer.party.map((p) => (
                    <PokemonCard key={p.uid} p={p} onSendToBox={() => sendToBox(p.uid)} canManage={trainer.party.length > 1} />
                  ))}
                </div>

                <div className="text-xs text-neutral-500 mb-2 uppercase tracking-wider font-bold flex items-center gap-2"><Package className="w-4 h-4" /> PC de Armazenamento ({trainer.box.length})</div>
                {trainer.box.length === 0 ? (
                  <p className="text-sm text-neutral-500 italic">Nenhum Pokémon guardado.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {trainer.box.map((p) => (
                      <PokemonCard key={p.uid} p={p} onWithdraw={() => withdrawFromBox(p.uid)} inBox />
                    ))}
                  </div>
                )}

                {/* -------- Pedras de Evolução -------- */}
                {ITEMS.some((it) => it.kind === "stone" && (trainer.inventory[it.id] ?? 0) > 0) && (
                  <div className="mt-6">
                    <div className="text-xs text-neutral-500 mb-2 uppercase tracking-wider font-bold flex items-center gap-2"><Sparkles className="w-4 h-4" /> Pedras de Evolução</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ITEMS.filter((it) => it.kind === "stone" && (trainer.inventory[it.id] ?? 0) > 0).map((it) => {
                        const count = trainer.inventory[it.id] ?? 0;
                        const anyEligible = trainer.party.some((p) => stoneEligible(p, it.id));
                        return (
                          <div key={it.id} className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 flex justify-between items-center gap-3">
                            <div>
                              <div className="font-bold text-sm">{it.name} <span className="text-[10px] text-emerald-400 font-bold">x{count}</span></div>
                              <div className="text-[11px] text-neutral-400 mt-0.5">{it.description}</div>
                            </div>
                            <button onClick={() => setStonePicker(it.id)} disabled={!anyEligible}
                              className="shrink-0 text-xs font-bold bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 border border-neutral-700 px-3 py-2 rounded-lg transition-colors">
                              {anyEligible ? "Usar" : "Sem alvo"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ---------------- LOJA ---------------- */}
            {screen === "SHOP" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <h2 className="text-2xl font-bold mb-1 flex items-center gap-2"><ShoppingBag className="w-6 h-6 text-red-400" /> PokéMart</h2>
                <p className="text-neutral-400 text-sm mb-4">Compre itens para a jornada — ou venda o que encontrar por aí.</p>

                {/* abas comprar / vender */}
                <div className="flex gap-2 mb-4">
                  <button onClick={() => setShopTab("buy")}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${shopTab === "buy" ? "bg-red-600 text-white" : "bg-neutral-800 text-neutral-400 hover:bg-neutral-700"}`}>
                    Comprar
                  </button>
                  <button onClick={() => setShopTab("sell")}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${shopTab === "sell" ? "bg-emerald-600 text-white" : "bg-neutral-800 text-neutral-400 hover:bg-neutral-700"}`}>
                    Vender
                  </button>
                </div>

                {shopTab === "buy" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ITEMS.filter((i) => i.kind !== "loot").map((item) => {
                    const owned = trainer.inventory[item.id] ?? 0;
                    return (
                      <div key={item.id} className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 flex justify-between items-center gap-3">
                        <div>
                          <div className="font-bold text-sm flex items-center gap-2">
                            {item.name}
                            {owned > 0 && <span className="text-[10px] text-emerald-400 font-bold">x{owned}</span>}
                            {item.kind === "pokeball" && <span className="text-[10px]">⚪</span>}
                          </div>
                          <div className="text-[11px] text-neutral-400 mt-0.5">{item.description}</div>
                        </div>
                        <button onClick={() => buyItem(item.id)} disabled={trainer.money < item.price || (item.kind === "gear" && owned > 0)}
                          className="shrink-0 text-xs font-bold bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 border border-neutral-700 px-3 py-2 rounded-lg transition-colors">
                          {item.kind === "gear" && owned > 0 ? "Adquirido ✓" : `$${item.price.toLocaleString()}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ITEMS.filter((i) => (trainer.inventory[i.id] ?? 0) > 0 && i.kind !== "gear").map((item) => {
                    const owned = trainer.inventory[item.id] ?? 0;
                    const unit = item.sellPrice ?? Math.floor(item.price / 2);
                    return (
                      <div key={item.id} className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 flex justify-between items-center gap-3">
                        <div>
                          <div className="font-bold text-sm flex items-center gap-2">
                            {item.name} <span className="text-[10px] text-emerald-400 font-bold">x{owned}</span>
                            {item.kind === "loot" && <span className="text-[10px]">💰</span>}
                          </div>
                          <div className="text-[11px] text-neutral-400 mt-0.5">Vale ${unit.toLocaleString()} cada</div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button onClick={() => sellItem(item.id, 1)}
                            className="text-xs font-bold bg-emerald-800 hover:bg-emerald-700 border border-emerald-700 px-3 py-2 rounded-lg transition-colors">
                            Vender 1
                          </button>
                          {owned > 1 && (
                            <button onClick={() => sellItem(item.id, owned)}
                              className="text-xs font-bold bg-emerald-900 hover:bg-emerald-800 border border-emerald-800 px-3 py-2 rounded-lg transition-colors">
                              Tudo (${(unit * owned).toLocaleString()})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {ITEMS.filter((i) => (trainer.inventory[i.id] ?? 0) > 0 && i.kind !== "gear").length === 0 && (
                    <p className="text-sm text-neutral-500 italic col-span-full text-center py-8">
                      Você não tem nada para vender. Explore rotas e vença batalhas para encontrar Pepitas, Pérolas e outros tesouros.
                    </p>
                  )}
                </div>
                )}
              </motion.div>
            )}

            {/* ---------------- POKÉDEX ---------------- */}
            {screen === "POKEDEX" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold flex items-center gap-2"><BookOpen className="w-6 h-6 text-red-400" /> Pokédex</h2>
                  <div className="text-sm text-neutral-400">
                    Capturados: <span className="text-green-400 font-bold">{trainer.pokedexCaught.length}</span> · Vistos: <span className="text-blue-400 font-bold">{trainer.pokedexSeen.length}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[...SPECIES].sort((a, b) => a.id - b.id).filter((s, i, arr) => arr.findIndex(x => x.id === s.id) === i).map((sp) => {
                    const caught = trainer.pokedexCaught.includes(sp.id);
                    const seen = trainer.pokedexSeen.includes(sp.id);
                    return (
                      <div key={sp.id} className={`p-3 rounded-lg border flex items-center gap-2 ${caught ? "bg-neutral-800 border-neutral-700" : seen ? "bg-neutral-950 border-neutral-800" : "bg-neutral-950/50 border-neutral-900"}`}>
                        <span className="text-2xl">{seen ? sp.emoji : "❔"}</span>
                        <div className="min-w-0">
                          <div className="text-[10px] text-neutral-500">Nº{String(sp.id).padStart(3, "0")}</div>
                          <div className="text-sm font-bold truncate">{seen ? sp.name : "???"}</div>
                          {caught && <div className="text-[9px] text-green-400 font-bold">✓ Capturado</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>

          {/* Progresso de insígnias */}
          <div className="bg-neutral-900 rounded-2xl p-5 border border-neutral-800">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2 text-neutral-300"><Award className="w-4 h-4 text-yellow-400" /> Insígnias de Kanto</h3>
            <div className="flex flex-wrap gap-2">
              {GYMS.map((g) => {
                const has = trainer.badges.includes(g.id);
                return (
                  <div key={g.id} title={`${g.name} · ${g.leader}`}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border ${has ? `${TYPE_COLORS[g.type]} text-white border-transparent` : "bg-neutral-950 text-neutral-600 border-neutral-800"}`}>
                    <Award className="w-3 h-3" /> {g.name.replace("Insígnia d", "").replace("a ", "").replace("o ", "")}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Modal: escolher Pokémon para a pedra ---------- */}
      <AnimatePresence>
        {stonePicker && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setStonePicker(null)}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-neutral-900 border border-neutral-700 rounded-2xl p-5 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400" /> {getItem(stonePicker)!.name}
              </h3>
              <p className="text-xs text-neutral-400 mb-4">Escolha em qual Pokémon usar a pedra.</p>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {trainer.party.filter((p) => stoneEligible(p, stonePicker!)).map((p) => {
                  const sp = getSpecies(p.speciesId)!;
                  const evo = evolveByStone(p, stonePicker!);
                  const evoName = evo ? getSpecies(evo.speciesId)!.name : "?";
                  return (
                    <button key={p.uid} onClick={() => useStone(stonePicker!, p.uid)}
                      className="w-full flex items-center justify-between gap-3 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 rounded-xl p-3 transition-colors text-left">
                      <span className="flex items-center gap-2 font-bold text-sm">
                        <span className="text-xl">{sp.emoji}</span> {p.nickname} <span className="text-neutral-500 font-normal">Nv {p.level}</span>
                      </span>
                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">→ {evoName}</span>
                    </button>
                  );
                })}
                {trainer.party.filter((p) => stoneEligible(p, stonePicker!)).length === 0 && (
                  <p className="text-sm text-neutral-500 italic text-center py-4">Nenhum Pokémon da equipe pode usar essa pedra.</p>
                )}
              </div>
              <button onClick={() => setStonePicker(null)}
                className="mt-4 w-full text-xs font-bold text-neutral-400 hover:text-white py-2">Cancelar</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================ HELPERS ============================
// Descrição legível do efeito da natureza (ex: "+Ataque / -Velocidade")
const STAT_PT: Record<string, string> = {
  attack: "Ataque", defense: "Defesa", spAttack: "At. Esp.", spDefense: "Def. Esp.", speed: "Velocidade",
};
function natureLabel(natureId: string): string {
  const n = getNature(natureId);
  if (!n.up || !n.down) return `${n.name} — sem efeito nos stats`;
  return `${n.name} — +10% ${STAT_PT[n.up]} / -10% ${STAT_PT[n.down]}`;
}
// Restaura o PP de todos os golpes ao máximo
function refillAllPp(movePp: Record<string, { current: number; max: number }>): Record<string, { current: number; max: number }> {
  const out: Record<string, { current: number; max: number }> = {};
  for (const [id, pp] of Object.entries(movePp)) out[id] = { current: pp.max, max: pp.max };
  return out;
}
function isCityUnlocked(city: City, trainer: Trainer): boolean {
  // Você sempre pode avançar até 2 cidades além do número de insígnias que já tem.
  // Assim, após cada ginásio vencido uma nova cidade abre, e nunca fica travado
  // numa cidade cujo ginásio depende de outra que você ainda não alcançou.
  // Pallet(0) e Viridian(1) começam livres.
  if (city.order <= 1) return true;
  return city.order <= trainer.badges.length + 2;
}

function movesForEnemy(speciesId: number, level: number): string[] {
  const sp = getSpecies(speciesId)!;
  const moves = sp.learnset.filter((id) => {
    const mv = getMoveLocal(id);
    return mv && mv.reqLevel <= level;
  });
  const chosen = moves.slice(-4);
  return chosen.length ? chosen : [sp.learnset[0]];
}

function PokemonCard({ p, onSendToBox, onWithdraw, canManage, inBox }: {
  p: OwnedPokemon; onSendToBox?: () => void; onWithdraw?: () => void; canManage?: boolean; inBox?: boolean;
}) {
  const sp = getSpecies(p.speciesId)!;
  const hpPct = (p.currentHp / p.maxHp) * 100;
  const xpPct = Math.max(0, Math.min(100, (p.xp / p.xpToNext) * 100));
  return (
    <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-3xl">{sp.emoji}</span>
        <div className="flex-1">
          <div className="flex justify-between items-center">
            <span className="font-bold">{p.nickname}</span>
            <span className="text-xs text-neutral-400">Nv {p.level}</span>
          </div>
          <div className="flex gap-1 mt-0.5">
            {sp.types.map((t) => <span key={t} className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[t]}`}>{t}</span>)}
            <span className="text-[9px] font-bold text-neutral-300 bg-neutral-800 border border-neutral-700 px-1.5 py-0.5 rounded" title={natureLabel(p.nature)}>
              {getNature(p.nature).name}
            </span>
          </div>
        </div>
      </div>
      <div className="space-y-1 text-[11px] mb-2">
        <div className="flex items-center gap-1"><Heart className="w-3 h-3 text-green-400" />
          <div className="flex-1 bg-neutral-800 h-1.5 rounded-full overflow-hidden">
            <div className={`h-full ${hpPct <= 0 ? "bg-neutral-600" : hpPct < 30 ? "bg-red-500" : "bg-green-500"}`} style={{ width: `${Math.max(0, hpPct)}%` }} />
          </div>
          <span className="text-neutral-400 tabular-nums">{p.currentHp}/{p.maxHp}</span>
        </div>
        <div className="flex items-center gap-1"><span className="text-[8px] font-bold text-yellow-500/80 w-3 text-center">XP</span>
          <div className="flex-1 bg-neutral-800 h-1 rounded-full overflow-hidden">
            <div className="h-full bg-yellow-400" style={{ width: `${xpPct}%` }} />
          </div>
          <span className="text-neutral-400 tabular-nums">{Math.round(p.xp)}/{p.xpToNext}</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1 text-[10px] text-neutral-400 mb-2">
        <span>ATK {p.stats.attack}</span>
        <span>DEF {p.stats.defense}</span>
        <span>VEL {p.stats.speed}</span>
      </div>
      <div className="flex flex-wrap gap-1 mb-2">
        {p.knownMoves.map((mid) => {
          const mv = getMoveLocal(mid);
          if (!mv) return null;
          return <span key={mid} className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[mv.type]}`}>{mv.name}</span>;
        })}
      </div>
      {onSendToBox && canManage && (
        <button onClick={onSendToBox} className="w-full text-[11px] font-bold bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 py-1.5 rounded-lg transition-colors">
          Enviar ao PC
        </button>
      )}
      {inBox && onWithdraw && (
        <button onClick={onWithdraw} className="w-full text-[11px] font-bold bg-emerald-700 hover:bg-emerald-600 py-1.5 rounded-lg transition-colors">
          Adicionar à equipe
        </button>
      )}
    </div>
  );
}
