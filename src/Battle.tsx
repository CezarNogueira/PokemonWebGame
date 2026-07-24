import { useState } from "react";
import { OwnedPokemon, BattleContext, BattleResult, Move } from "./types";
import { getSpecies, getMove, ITEMS, getItem, typeEffectiveness, TYPE_COLORS, getGym, getElite } from "./data";
import { createPokemon, gainXp, catchChance } from "./engine";
import { motion, AnimatePresence } from "motion/react";
import { Swords, Sparkles, FlaskConical, Footprints, Heart, Zap, RefreshCw, ChevronLeft } from "lucide-react";

type Phase = "player" | "enemy" | "over";
type Menu = "root" | "move" | "item" | "switch";

const variance = () => 0.85 + Math.random() * 0.3;

// Golpe "Esforço" (Struggle): usado quando o Pokémon está sem PP em todos os golpes
const STRUGGLE: Move = {
  id: "struggle", name: "Esforço", type: "Normal", kind: "attack",
  power: 30, ppCost: 0, maxPp: 1, reqLevel: 1,
};

// Restaura o PP de todos os golpes ao máximo
function refillPpMap(movePp: Record<string, { current: number; max: number }>): Record<string, { current: number; max: number }> {
  const out: Record<string, { current: number; max: number }> = {};
  for (const [id, pp] of Object.entries(movePp)) out[id] = { current: pp.max, max: pp.max };
  return out;
}

type EnemyState = { speciesId: number; level: number; hp: number; maxHp: number; moves: string[]; movePp: Record<string, { current: number; max: number }>; stats: OwnedPokemon["stats"] };

export default function Battle({
  trainer,
  party,
  context,
  enemyTeam,
  onEnd,
}: {
  trainer: { name: string };
  party: OwnedPokemon[];
  context: BattleContext;
  enemyTeam: EnemyState[];
  onEnd: (r: BattleResult) => void;
}) {
  // party local mutável
  const [localParty, setLocalParty] = useState<OwnedPokemon[]>(party.map((p) => ({ ...p, stats: { ...p.stats } })));
  const [activeIdx, setActiveIdx] = useState<number>(() => party.findIndex((p) => p.currentHp > 0));
  const [enemies, setEnemies] = useState<EnemyState[]>(enemyTeam);
  const [enemyIdx, setEnemyIdx] = useState(0);
  const [usedItems, setUsedItems] = useState<Record<string, number>>({});
  const [inv, setInv] = useState<Record<string, number>>({ ...(context as any).inventory });
  const [boostTurns, setBoostTurns] = useState(0);
  const [boostAmt, setBoostAmt] = useState(0);
  const [phase, setPhase] = useState<Phase>("player");
  const [menu, setMenu] = useState<Menu>("root");
  const [shake, setShake] = useState<"" | "foe" | "you">("");
  const [result, setResult] = useState<BattleResult | null>(null);
  const [totalXp, setTotalXp] = useState(0);
  const [levelMsg, setLevelMsg] = useState<string | null>(null);
  // uids dos Pokémon que participaram (entraram em campo) — para dividir XP
  const [participants, setParticipants] = useState<Set<string>>(() => {
    const firstIdx = party.findIndex((p) => p.currentHp > 0);
    return new Set(firstIdx >= 0 ? [party[firstIdx].uid] : []);
  });

  const active = localParty[activeIdx];
  const enemy = enemies[enemyIdx];
  const enemySpecies = getSpecies(enemy.speciesId)!;
  const activeSpecies = getSpecies(active.speciesId)!;
  const isWild = context.kind === "wild";
  const gym = context.gymId ? getGym(context.gymId) : undefined;
  const elite = context.eliteId ? getElite(context.eliteId) : undefined;
  const trainerName = (context as any).trainerName as string | undefined;

  const [log, setLog] = useState<{ id: number; t: string; k: "you" | "foe" | "info" }[]>([
    { id: 0, t: isWild ? `Um ${enemySpecies.name} selvagem apareceu!` : `${gym ? gym.leader + " enviou" : elite ? elite.name + " enviou" : trainerName ? trainerName + " enviou" : "O oponente enviou"} ${enemySpecies.name}!`, k: "info" },
  ]);
  const addLog = (t: string, k: "you" | "foe" | "info") =>
    setLog((prev) => [{ id: Date.now() + Math.random(), t, k }, ...prev].slice(0, 8));

  const finish = (res: BattleResult) => {
    setPhase("over");
    setResult(res);
  };

  // --- dano ---
  const calcDamage = (
    attackerStats: OwnedPokemon["stats"],
    attackerLevel: number,
    move: Move,
    defenderStats: OwnedPokemon["stats"],
    defenderTypes: import("./types").PkType[],
    attackerTypes: import("./types").PkType[],
    boost = 0
  ) => {
    const atk = move.special ? attackerStats.spAttack : attackerStats.attack;
    const def = move.special ? defenderStats.spDefense : defenderStats.defense;
    let dmg = (((2 * attackerLevel) / 5 + 2) * move.power * (atk / Math.max(1, def))) / 50 + 2;
    dmg *= variance();
    if (boost > 0) dmg *= 1 + boost;
    // STAB (bônus de mesmo tipo)
    if (attackerTypes.includes(move.type)) dmg *= 1.5;
    // efetividade
    const eff = typeEffectiveness(move.type, defenderTypes);
    dmg *= eff;
    const critChance = Math.min(30, attackerStats.speed * 0.08 + (move.critBonus ?? 0));
    const crit = Math.random() * 100 < critChance;
    if (crit) dmg *= 1.8;
    return { dmg: Math.max(1, Math.round(dmg)), crit, eff };
  };

  const effLabel = (eff: number) =>
    eff === 0 ? " Não teve efeito!" : eff >= 2 ? " É super eficaz!" : eff <= 0.5 ? " Não é muito eficaz..." : "";

  // --- vitória: distribuir XP e recompensa ---
  const handleVictory = (updatedEnemies: EnemyState[]) => {
    const nextEnemy = updatedEnemies.findIndex((e) => e.hp > 0);
    if (nextEnemy !== -1 && !isWild) {
      // troca de pokémon do oponente (ginásio/treinador)
      setEnemies(updatedEnemies);
      setEnemyIdx(nextEnemy);
      const ns = getSpecies(updatedEnemies[nextEnemy].speciesId)!;
      addLog(`${gym ? gym.leader : "Oponente"} enviou ${ns.name}!`, "info");
      setPhase("player");
      setMenu("root");
      return;
    }
    // batalha vencida — distribuir XP
    const defeated = getSpecies(enemy.speciesId)!;
    const xpTotal = Math.round((defeated.xpYield * enemy.level) / 3);

    const hasExpShare = (inv["expshare"] ?? 0) > 0; // Repartir Exp.: metade para quem não lutou
    const hasExpAll = (inv["expall"] ?? 0) > 0;     // Exp. Total: equipe toda recebe XP cheio

    const newParty = [...localParty];
    const msgs: string[] = [];

    // define quanto cada Pokémon recebe
    const getShare = (p: OwnedPokemon): number => {
      if (p.currentHp <= 0) return 0; // desmaiado não ganha
      const participated = participants.has(p.uid);
      if (hasExpAll) return xpTotal;                    // todos recebem cheio
      if (participated) return xpTotal;                 // quem lutou recebe cheio
      if (hasExpShare) return Math.round(xpTotal / 2);  // quem não lutou, metade (com item)
      return 0;
    };

    let evolvedActive = false;
    for (let i = 0; i < newParty.length; i++) {
      const share = getShare(newParty[i]);
      if (share <= 0) continue;
      const info = gainXp(newParty[i], share);
      newParty[i] = info.pokemon;
      const nm = info.pokemon.nickname;
      let m = `+${share} XP para ${nm}`;
      if (info.evolvedInto) {
        m += ` — evoluiu para ${getSpecies(info.evolvedInto)!.name}!`;
        if (i === activeIdx) evolvedActive = true;
      } else if (info.leveledUp) {
        m += ` — subiu para o nível ${info.newLevel}!`;
      }
      if (info.newMoves.length) {
        m += ` (aprendeu ${info.newMoves.map((mv) => getMove(mv)?.name).join(", ")})`;
      }
      msgs.push(m);
    }

    setLocalParty(newParty);
    setTotalXp((x) => x + xpTotal);
    setLevelMsg(msgs.join("  •  "));

    // dinheiro: selvagens dão um valor pequeno escalado pelo nível;
    // ginásio/elite dão a recompensa fixa; treinadores de rota dão o próprio prêmio
    const money = isWild
      ? Math.round(enemy.level * (6 + Math.random() * 6))
      : gym ? gym.reward
      : elite ? elite.reward
      : (context as any).trainerReward ?? 800;
    finish({
      outcome: "win",
      party: newParty,
      usedItems,
      xpGained: xpTotal,
      moneyGained: money,
    });
  };

  // --- turno do inimigo ---
  const enemyTurn = (curParty: OwnedPokemon[], curActiveIdx: number) => {
    const act = curParty[curActiveIdx];
    if (act.currentHp <= 0) {
      setPhase("player");
      setMenu("root");
      return;
    }
    // escolhe um golpe do inimigo que ainda tenha PP
    const usableMoves = enemy.moves.filter((mid) => (enemy.movePp[mid]?.current ?? 0) > 0);
    let eMoveId: string;
    let outOfPp = false;
    if (usableMoves.length > 0) {
      eMoveId = usableMoves[Math.floor(Math.random() * usableMoves.length)];
    } else {
      // sem PP em nenhum golpe: usa "Esforço" (Struggle)
      eMoveId = "struggle";
      outOfPp = true;
    }
    const eMove = outOfPp ? STRUGGLE : (getMove(eMoveId) ?? getMove("tackle")!);

    // PP atualizado do inimigo (consome 1 do golpe usado, exceto Struggle)
    const updatedEnemyPp = outOfPp
      ? enemy.movePp
      : { ...enemy.movePp, [eMoveId]: { ...enemy.movePp[eMoveId], current: enemy.movePp[eMoveId].current - 1 } };

    if (eMove.kind === "heal") {
      const heal = Math.round(enemy.maxHp * (eMove.healPercent ?? 0.3));
      // usa o estado ATUAL do inimigo (não o snapshot do início do turno),
      // senão o dano que o jogador acabou de causar seria desfeito
      setEnemies((prev) => {
        const ne = [...prev];
        const cur = ne[enemyIdx];
        ne[enemyIdx] = { ...cur, hp: Math.min(cur.maxHp, cur.hp + heal), movePp: updatedEnemyPp };
        return ne;
      });
      addLog(`${enemySpecies.name} usou ${eMove.name} e recuperou ${heal} de HP!`, "foe");
      setPhase("player");
      setMenu("root");
      return;
    }
    // aplica consumo de PP no inimigo preservando o HP atual
    setEnemies((prev) => {
      const ne = [...prev];
      ne[enemyIdx] = { ...ne[enemyIdx], movePp: updatedEnemyPp };
      return ne;
    });
    const { dmg, crit, eff } = calcDamage(
      enemy.stats, enemy.level, eMove, act.stats, activeSpecies.types, enemySpecies.types
    );
    const newHp = act.currentHp - dmg;
    const np = [...curParty];
    np[curActiveIdx] = { ...act, currentHp: Math.max(0, newHp) };
    setLocalParty(np);
    setShake("you");
    setTimeout(() => setShake(""), 300);
    addLog(`${enemySpecies.name} usou ${eMove.name}${crit ? " (CRÍTICO!)" : ""} e causou ${dmg} de dano.${effLabel(eff)}`, "foe");

    if (newHp <= 0) {
      addLog(`${act.nickname} desmaiou!`, "info");
      const alive = np.findIndex((p) => p.currentHp > 0);
      if (alive === -1) {
        setTimeout(() => finish({ outcome: "lose", party: np, usedItems }), 600);
        return;
      }
      // força o jogador a trocar
      setTimeout(() => { setPhase("player"); setMenu("switch"); }, 400);
      return;
    }
    setPhase("player");
    setMenu("root");
  };

  // --- usar golpe ---
  const useMove = (moveId: string) => {
    if (phase !== "player") return;
    const move = getMove(moveId);
    if (!move) return;
    const pp = active.movePp[moveId];
    if (!pp || pp.current <= 0) { addLog(`${move.name} está sem PP!`, "info"); return; }
    // consome 1 PP do golpe e executa
    const np = [...localParty];
    np[activeIdx] = {
      ...active,
      movePp: { ...active.movePp, [moveId]: { ...pp, current: pp.current - move.ppCost } },
    };
    executeMove(move, np);
  };

  // usado quando todos os golpes estão sem PP
  const useMoveStruggle = () => {
    if (phase !== "player") return;
    executeMove(STRUGGLE, [...localParty]);
  };

  // executa o golpe do jogador (np já deve conter o PP consumido, se houver)
  const executeMove = (move: Move, np: OwnedPokemon[]) => {
    setPhase("enemy");
    setMenu("root");
    setLocalParty(np);

    if (move.kind === "heal") {
      const heal = Math.round(active.maxHp * (move.healPercent ?? 0.4));
      const newHp = Math.min(active.maxHp, active.currentHp + heal);
      np[activeIdx] = { ...np[activeIdx], currentHp: newHp };
      setLocalParty([...np]);
      addLog(`${active.nickname} usou ${move.name} e recuperou ${heal} de HP.`, "you");
      setTimeout(() => enemyTurn(np, activeIdx), 800);
      return;
    }
    if (move.kind === "buff") {
      setBoostTurns(move.buffTurns ?? 3);
      setBoostAmt(move.buffAmount ?? 0.35);
      addLog(`${active.nickname} usou ${move.name}! Dano aumentado por ${move.buffTurns} turnos.`, "you");
      setTimeout(() => enemyTurn(np, activeIdx), 800);
      return;
    }
    // attack
    const { dmg, crit, eff } = calcDamage(
      active.stats, active.level, move, enemy.stats, enemySpecies.types, activeSpecies.types,
      boostTurns > 0 ? boostAmt : 0
    );
    const newEHp = enemy.hp - dmg;
    setShake("foe");
    setTimeout(() => setShake(""), 300);
    addLog(`${active.nickname} usou ${move.name}${crit ? " (CRÍTICO!)" : ""} e causou ${dmg} de dano.${effLabel(eff)}`, "you");
    if (boostTurns > 0) setBoostTurns((t) => Math.max(0, t - 1));

    const ne = [...enemies];
    ne[enemyIdx] = { ...enemy, hp: Math.max(0, newEHp) };
    setEnemies(ne);

    if (newEHp <= 0) {
      addLog(`${enemySpecies.name} foi derrotado!`, "you");
      setTimeout(() => handleVictory(ne), 600);
      return;
    }
    setTimeout(() => enemyTurn(np, activeIdx), 800);
  };

  // --- trocar pokémon ---
  const switchTo = (idx: number) => {
    if (localParty[idx].currentHp <= 0 || idx === activeIdx) return;
    const wasForced = active.currentHp <= 0;
    setActiveIdx(idx);
    setParticipants((prev) => new Set(prev).add(localParty[idx].uid));
    setBoostTurns(0);
    addLog(`Vai, ${localParty[idx].nickname}!`, "you");
    setMenu("root");
    if (wasForced) {
      setPhase("player");
    } else {
      // trocar gasta o turno
      setPhase("enemy");
      setTimeout(() => enemyTurn(localParty, idx), 800);
    }
  };

  // --- usar item ---
  const useItem = (itemId: string) => {
    if (phase !== "player") return;
    const item = getItem(itemId);
    if (!item || (inv[itemId] ?? 0) <= 0) return;

    // Pokébola
    if (item.kind === "pokeball") {
      if (!isWild) {
        addLog("Não é possível capturar o Pokémon de outro treinador!", "info");
        return;
      }
      const newInv = { ...inv, [itemId]: inv[itemId] - 1 };
      setInv(newInv);
      setUsedItems((u) => ({ ...u, [itemId]: (u[itemId] ?? 0) + 1 }));
      setMenu("root");
      setPhase("enemy");
      const chance = catchChance(enemySpecies, enemy.hp, enemy.maxHp, item.catchBonus ?? 1);
      addLog(`Você arremessou uma ${item.name}...`, "you");
      setTimeout(() => {
        if (Math.random() < chance) {
          const caught = createPokemon(enemy.speciesId, enemy.level);
          caught.currentHp = Math.max(1, Math.round(enemy.hp));
          addLog(`Gotcha! ${enemySpecies.name} foi capturado!`, "you");
          setTimeout(() => finish({
            outcome: "caught",
            party: localParty,
            usedItems: { ...usedItems, [itemId]: (usedItems[itemId] ?? 0) + 1 },
            caughtSpeciesId: enemy.speciesId,
            caughtPokemon: caught,
          }), 700);
        } else {
          addLog(`Ah não! O ${enemySpecies.name} escapou da bola!`, "info");
          setTimeout(() => enemyTurn(localParty, activeIdx), 700);
        }
      }, 700);
      return;
    }

    // Poções / cura
    const newInv = { ...inv, [itemId]: inv[itemId] - 1 };
    const newUsed = { ...usedItems, [itemId]: (usedItems[itemId] ?? 0) + 1 };
    setInv(newInv);
    setUsedItems(newUsed);
    setMenu("root");

    const np = [...localParty];
    const target = { ...active, stats: { ...active.stats } };
    if (item.reviveAmount && target.currentHp > 0) {
      addLog("Esse Pokémon não está desmaiado.", "info");
      return;
    }
    if (item.fullRestore) {
      target.currentHp = target.maxHp;
      target.movePp = refillPpMap(target.movePp);
      addLog(`${target.nickname} recuperou HP e PP totalmente!`, "you");
    } else {
      if (item.healAmount) {
        target.currentHp = Math.min(target.maxHp, target.currentHp + item.healAmount);
        addLog(`${target.nickname} recuperou ${item.healAmount} de HP.`, "you");
      }
      if (item.ppAmount) {
        // Éter: restaura PP em todos os golpes (até o máximo de cada)
        const restored: Record<string, { current: number; max: number }> = {};
        for (const [id, pp] of Object.entries(target.movePp)) {
          restored[id] = { current: Math.min(pp.max, pp.current + item.ppAmount), max: pp.max };
        }
        target.movePp = restored;
        addLog(`${target.nickname} recuperou ${item.ppAmount} de PP em cada golpe.`, "you");
      }
      if (item.reviveAmount) {
        target.currentHp = Math.round(target.maxHp * item.reviveAmount);
        addLog(`${target.nickname} reviveu!`, "you");
      }
    }
    np[activeIdx] = target;
    setLocalParty(np);
    setPhase("enemy");
    setTimeout(() => enemyTurn(np, activeIdx), 800);
  };

  const flee = () => {
    if (phase !== "player") return;
    if (!isWild) { addLog("Você não pode fugir de uma batalha de ginásio!", "info"); return; }
    const chance = Math.min(90, 45 + (active.stats.speed - enemy.stats.speed) * 1.5);
    if (Math.random() * 100 < chance) {
      addLog("Você fugiu com segurança!", "info");
      setTimeout(() => finish({ outcome: "flee", party: localParty, usedItems }), 400);
    } else {
      addLog("Não conseguiu fugir!", "info");
      setPhase("enemy");
      setTimeout(() => enemyTurn(localParty, activeIdx), 700);
    }
  };

  const knownMoves = active.knownMoves.map((id) => getMove(id)).filter((m): m is Move => !!m);
  const allOutOfPp = knownMoves.every((m) => (active.movePp[m.id]?.current ?? 0) <= 0);
  const battleItems = ITEMS.filter((i) => i.usableInBattle && (inv[i.id] ?? 0) > 0);

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/95 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-neutral-900 border border-neutral-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Cabeçalho */}
        <div className="px-6 py-3 border-b border-neutral-800 flex items-center justify-between bg-gradient-to-r from-red-950/40 to-neutral-900">
          <span className="text-sm font-bold uppercase tracking-widest text-red-400 flex items-center gap-2">
            <Swords className="w-4 h-4" /> {isWild ? "Encontro Selvagem" : gym ? `Ginásio · ${gym.leader}` : elite ? `${elite.title} · ${elite.name}` : trainerName ? `Treinador · ${trainerName}` : "Batalha"}
          </span>
          <span className="text-xs text-neutral-400">{!isWild && !gym ? "Treinador" : ""}</span>
        </div>

        {/* Arena */}
        <div className="p-6 grid grid-cols-2 gap-6 items-end bg-[radial-gradient(ellipse_at_center,#1f2937_0%,#0a0a0a_100%)]">
          {/* Jogador */}
          <motion.div animate={shake === "you" ? { x: [0, -8, 8, -6, 0] } : {}} transition={{ duration: 0.3 }} className="flex flex-col items-center">
            <div className="w-[92px] h-[92px] rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-5xl drop-shadow-lg">
              {activeSpecies.emoji}
            </div>
            <div className="mt-3 w-full">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold">{active.nickname}</span>
                <span className="text-neutral-400">Nv {active.level}</span>
              </div>
              <Bar value={active.currentHp} max={active.maxHp} color="bg-green-500" icon={<Heart className="w-3 h-3 text-green-400" />} />
              <XpBar xp={active.xp} xpToNext={active.xpToNext} />
              <div className="flex gap-1 mt-1">
                {activeSpecies.types.map((t) => (
                  <span key={t} className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[t]}`}>{t}</span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Inimigo */}
          <motion.div animate={shake === "foe" ? { x: [0, 8, -8, 6, 0] } : {}} transition={{ duration: 0.3 }} className="flex flex-col items-center">
            <div className="w-[92px] h-[92px] rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-5xl drop-shadow-lg">
              {enemySpecies.emoji}
            </div>
            <div className="mt-3 w-full">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-red-300">{enemySpecies.name}{isWild ? " (selvagem)" : ""}</span>
                <span className="text-neutral-400">Nv {enemy.level}</span>
              </div>
              <Bar value={enemy.hp} max={enemy.maxHp} color="bg-red-500" icon={<Heart className="w-3 h-3 text-red-400" />} />
              <div className="flex gap-1 mt-1">
                {enemySpecies.types.map((t) => (
                  <span key={t} className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[t]}`}>{t}</span>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Log */}
        <div className="px-6 py-3 h-24 overflow-y-auto custom-scrollbar bg-neutral-950 border-y border-neutral-800 space-y-1">
          <AnimatePresence initial={false}>
            {log.map((l) => (
              <motion.p key={l.id} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className={`text-sm ${l.k === "you" ? "text-green-300" : l.k === "foe" ? "text-red-300" : "text-neutral-400 italic"}`}>
                {l.t}
              </motion.p>
            ))}
          </AnimatePresence>
        </div>

        {/* Menu de ações */}
        <div className="p-4 min-h-[132px]">
          {phase === "over" && result ? (
            <ResultPanel result={result} levelMsg={levelMsg} enemyName={enemySpecies.name} onContinue={() => onEnd(result)} />
          ) : menu === "root" ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <ActionBtn disabled={phase !== "player"} onClick={() => setMenu("move")} icon={<Swords className="w-5 h-5" />} label="Lutar" hint={`${knownMoves.length} golpes`} />
              <ActionBtn disabled={phase !== "player"} onClick={() => setMenu("item")} icon={<FlaskConical className="w-5 h-5" />} label="Mochila" hint={`${battleItems.length} itens`} />
              <ActionBtn disabled={phase !== "player"} onClick={() => setMenu("switch")} icon={<RefreshCw className="w-5 h-5" />} label="Pokémon" hint="Trocar" />
              <ActionBtn disabled={phase !== "player"} onClick={flee} icon={<Footprints className="w-5 h-5" />} label="Fugir" hint={isWild ? "Escapar" : "Bloqueado"} />
            </div>
          ) : menu === "move" ? (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {knownMoves.map((m) => {
                  const pp = active.movePp[m.id] ?? { current: 0, max: 0 };
                  const noPp = pp.current <= 0;
                  return (
                    <button key={m.id} disabled={phase !== "player" || noPp} onClick={() => useMove(m.id)}
                      className="text-left p-3 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-red-500 disabled:opacity-40 transition-colors">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm">{m.name}</span>
                        <span className={`text-[10px] font-bold ${noPp ? "text-red-400" : pp.current <= pp.max * 0.25 ? "text-yellow-400" : "text-blue-400"}`}>{pp.current}/{pp.max} PP</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-[9px] font-bold text-white px-1.5 py-0.5 rounded ${TYPE_COLORS[m.type]}`}>{m.type}</span>
                        <span className="text-[11px] text-neutral-400">{m.kind === "attack" ? `Poder ${m.power}` : m.kind === "heal" ? "Cura" : "Suporte"}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {allOutOfPp && (
                <button disabled={phase !== "player"} onClick={() => useMoveStruggle()}
                  className="mt-2 w-full text-left p-3 rounded-lg border border-red-800 bg-red-950/40 hover:border-red-500 disabled:opacity-40 transition-colors">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">Esforço</span>
                    <span className="text-[10px] text-red-400 font-bold">Sem PP!</span>
                  </div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">Todos os golpes estão sem PP. Ataque básico de emergência.</div>
                </button>
              )}
              <BackBtn onClick={() => setMenu("root")} />
            </div>
          ) : menu === "switch" ? (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {localParty.map((p, i) => {
                  const sp = getSpecies(p.speciesId)!;
                  const fainted = p.currentHp <= 0;
                  return (
                    <button key={p.uid} disabled={fainted || i === activeIdx} onClick={() => switchTo(i)}
                      className="text-left p-3 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-emerald-500 disabled:opacity-40 transition-colors flex items-center gap-3">
                      <span className="text-2xl">{sp.emoji}</span>
                      <div className="flex-1">
                        <div className="flex justify-between">
                          <span className="font-bold text-sm">{p.nickname}</span>
                          <span className="text-[10px] text-neutral-400">Nv {p.level}{i === activeIdx ? " · ativo" : ""}</span>
                        </div>
                        <div className="mt-1"><Bar value={p.currentHp} max={p.maxHp} color={fainted ? "bg-neutral-600" : "bg-green-500"} icon={<Heart className="w-3 h-3 text-green-400" />} /></div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {active.currentHp > 0 && <BackBtn onClick={() => setMenu("root")} />}
            </div>
          ) : (
            <div>
              {battleItems.length === 0 ? (
                <p className="text-sm text-neutral-500 italic py-4 text-center">Nenhum item de batalha na mochila.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                  {battleItems.map((i) => (
                    <button key={i.id} disabled={phase !== "player"} onClick={() => useItem(i.id)}
                      className="text-left p-3 rounded-lg border border-neutral-700 bg-neutral-800 hover:border-emerald-500 disabled:opacity-40 transition-colors flex justify-between items-center">
                      <div>
                        <div className="font-bold text-sm flex items-center gap-1">
                          {i.name} {i.kind === "pokeball" && <span className="text-[10px]">⚪</span>}
                        </div>
                        <div className="text-[11px] text-neutral-400">{i.description}</div>
                      </div>
                      <span className="text-xs font-bold text-emerald-400 shrink-0 ml-2">x{inv[i.id]}</span>
                    </button>
                  ))}
                </div>
              )}
              <BackBtn onClick={() => setMenu("root")} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Bar({ value, max, color, icon }: { value: number; max: number; color: string; icon: React.ReactNode }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-1.5 mb-1">
      {icon}
      <div className="flex-1 bg-neutral-800 h-2 rounded-full overflow-hidden">
        <div className={`${color} h-full transition-all duration-300`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-neutral-400 w-14 text-right tabular-nums">{Math.max(0, Math.round(value))}/{max}</span>
    </div>
  );
}

// Barra fina de XP exibida logo abaixo da vida do Pokémon do jogador
function XpBar({ xp, xpToNext }: { xp: number; xpToNext: number }) {
  const pct = Math.max(0, Math.min(100, (xp / xpToNext) * 100));
  return (
    <div className="flex items-center gap-1.5 mb-1">
      <span className="text-[9px] font-bold text-yellow-500/80 w-3 text-center">XP</span>
      <div className="flex-1 bg-neutral-800 h-1 rounded-full overflow-hidden">
        <div className="bg-yellow-400 h-full transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-neutral-400 w-14 text-right tabular-nums">{Math.round(xp)}/{xpToNext}</span>
    </div>
  );
}

function ActionBtn({ onClick, disabled, icon, label, hint }: { onClick: () => void; disabled: boolean; icon: React.ReactNode; label: string; hint: string }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className="flex flex-col items-center justify-center gap-1 py-3 rounded-xl border border-neutral-700 bg-neutral-800 hover:border-red-500 disabled:opacity-40 transition-all">
      <span className="text-red-400">{icon}</span>
      <span className="font-bold text-sm">{label}</span>
      <span className="text-[10px] text-neutral-500">{hint}</span>
    </button>
  );
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="mt-3 text-xs text-neutral-400 hover:text-white transition-colors flex items-center gap-1">
      <ChevronLeft className="w-3 h-3" /> Voltar
    </button>
  );
}

function ResultPanel({ result, levelMsg, enemyName, onContinue }: { result: BattleResult; levelMsg: string | null; enemyName: string; onContinue: () => void }) {
  const win = result.outcome === "win";
  const caught = result.outcome === "caught";
  const fled = result.outcome === "flee";
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-2">
      <h3 className={`text-2xl font-black mb-1 ${win ? "text-green-400" : caught ? "text-yellow-400" : fled ? "text-neutral-300" : "text-red-500"}`}>
        {win ? "VITÓRIA!" : caught ? "CAPTURADO!" : fled ? "Você fugiu" : "DERROTA"}
      </h3>
      {win && (
        <p className="text-sm text-neutral-300 mb-1">
          {result.moneyGained ? <>Recompensa: <span className="text-yellow-400 font-bold">+${result.moneyGained.toLocaleString()}</span> · </> : null}
          <span className="text-blue-400 font-bold">+{result.xpGained} XP</span>
        </p>
      )}
      {caught && <p className="text-sm text-neutral-300 mb-1">{enemyName} foi adicionado à sua equipe!</p>}
      {levelMsg && <p className="text-xs text-emerald-300 mb-2">{levelMsg}</p>}
      {result.outcome === "lose" && <p className="text-sm text-neutral-400 mb-3">Todos os seus Pokémon desmaiaram. Você correu de volta ao Centro Pokémon.</p>}
      {fled && <p className="text-sm text-neutral-400 mb-3">Você escapou sem recompensas.</p>}
      <button onClick={onContinue} className="mt-2 bg-white hover:bg-neutral-200 text-black font-bold py-2.5 px-10 rounded-xl transition-colors">
        Continuar
      </button>
    </motion.div>
  );
}
