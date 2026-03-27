/* =====================================================
   BrasFoot Pro - engine.js
   Match simulation with official card rules
   ===================================================== */

'use strict';

// ─── REGRAS OFICIAIS DE CARTÕES ───
// Brasileirão: 3 amarelos = suspensão 1 jogo
// Copa do Brasil: 2 amarelos = suspensão 1 jogo
// Vermelho: suspensão automática de 1 jogo
// 2 amarelos no mesmo jogo = vermelho (expulsão)
const CARD_RULES = {
  brasileirao: { yellowsForSuspension: 3 },
  copa:        { yellowsForSuspension: 2 },
  libertadores:{ yellowsForSuspension: 3 },
};

const Engine = (() => {

  // ────────── TEAM STRENGTH ──────────
  function teamOvr(squad) {
    if (!squad || squad.length === 0) return 50;
    const starters = getStartingXI(squad);
    const total = starters.reduce((s, p) => s + p.ovr, 0);
    return Math.round(total / starters.length);
  }

  function getStartingXI(squad) {
    // Exclude suspended players
    const eligible = squad.filter(p => !p.suspended);
    const src = eligible.length >= 11 ? eligible : squad; // fallback if too many suspended
    const byPos = { GOL: [], ZAG: [], LAT: [], MEI: [], ATA: [] };
    src.forEach(p => { if (byPos[p.pos]) byPos[p.pos].push(p); });
    Object.keys(byPos).forEach(pos => byPos[pos].sort((a, b) => b.ovr - a.ovr));
    const xi = [];
    xi.push(...byPos.GOL.slice(0, 1));
    xi.push(...byPos.ZAG.slice(0, 2));
    xi.push(...byPos.LAT.slice(0, 2));
    xi.push(...byPos.MEI.slice(0, 4));
    xi.push(...byPos.ATA.slice(0, 2));
    return xi;
  }
  window.getStartingXI = getStartingXI;

  // ────────── CARD MANAGEMENT ──────────

  // Apply yellow card to a player in a specific competition
  function giveYellow(player, competition) {
    if (!player.cards) player.cards = {};
    if (!player.cards[competition]) player.cards[competition] = { yellows: 0, reds: 0 };
    player.cards[competition].yellows++;
    player.yellowsThisMatch = (player.yellowsThisMatch || 0) + 1;

    const rule = CARD_RULES[competition] || CARD_RULES.brasileirao;
    let suspended = false;
    let message = `🟨 ${player.name} recebeu cartão amarelo (${player.cards[competition].yellows} no total).`;

    // 2 yellows in same match = red
    if (player.yellowsThisMatch >= 2) {
      player.cards[competition].reds++;
      player.suspended = true;
      suspended = true;
      message = `🟥 ${player.name} recebeu 2º amarelo e foi EXPULSO! Cumprirá suspensão no próximo jogo.`;
    }
    // Suspension threshold
    else if (player.cards[competition].yellows % rule.yellowsForSuspension === 0) {
      player.suspended = true;
      suspended = true;
      message = `⚠️ ${player.name} atingiu ${rule.yellowsForSuspension} cartões amarelos e está SUSPENSO para a próxima partida!`;
    }

    return { suspended, message };
  }

  // Give direct red card
  function giveRed(player) {
    if (!player.cards) player.cards = {};
    player.suspended = true;
    return { suspended: true, message: `🟥 ${player.name} recebeu CARTÃO VERMELHO e está suspenso para o próximo jogo!` };
  }

  // Clear suspension after serving it (call after match)
  function serveSuspension(squad) {
    squad.forEach(p => {
      if (p.suspended) {
        p.suspended = false; // served 1 match
      }
      // Reset per-match yellow counter
      p.yellowsThisMatch = 0;
    });
  }

  // Get suspended players list for a team
  function getSuspended(squad) {
    return squad.filter(p => p.suspended);
  }

  // Get players on yellow card warning (one away from suspension)
  function getYellowWarning(squad, competition) {
    const rule = CARD_RULES[competition] || CARD_RULES.brasileirao;
    return squad.filter(p => {
      if (!p.cards || !p.cards[competition]) return false;
      const y = p.cards[competition].yellows;
      return y > 0 && (y % rule.yellowsForSuspension === rule.yellowsForSuspension - 1);
    });
  }

  // ────────── MATCH SIMULATION ──────────
  function simulateMatch(homeTeam, awayTeam, competition) {
    const comp = competition || 'brasileirao';
    const homeOvr = teamOvr(homeTeam.squad);
    const awayOvr = teamOvr(awayTeam.squad);

    const homePower = homeOvr + 3 + GameData.rnd(-5, 5);
    const awayPower = awayOvr + GameData.rnd(-5, 5);

    const total = homePower + awayPower;
    const homeShare = homePower / total;

    const avgGoals = 2.5;
    const homeExpected = avgGoals * homeShare * 1.15;
    const awayExpected = avgGoals * (1 - homeShare) * 0.9;

    const homeGoals = poissonRnd(homeExpected);
    const awayGoals = poissonRnd(awayExpected);

    const events = generateEvents(homeTeam, awayTeam, homeGoals, awayGoals, comp);

    return { homeGoals, awayGoals, events, competition: comp };
  }

  function poissonRnd(lambda) {
    let L = Math.exp(-lambda);
    let k = 0; let p = 1;
    do { k++; p *= Math.random(); } while (p > L);
    return Math.max(0, k - 1);
  }

  function generateEvents(homeTeam, awayTeam, homeGoals, awayGoals, competition) {
    const events = [];
    const minutes = [];

    for (let i = 0; i < homeGoals; i++) minutes.push({ side: 'home', type: 'goal', min: GameData.rnd(1, 90) });
    for (let i = 0; i < awayGoals; i++) minutes.push({ side: 'away', type: 'goal', min: GameData.rnd(1, 90) });

    // Yellow cards: 2-5 per match (real average ≈ 3)
    const totalYellows = GameData.rnd(2, 5);
    for (let i = 0; i < totalYellows; i++) {
      minutes.push({ side: Math.random() > 0.5 ? 'home' : 'away', type: 'yellow', min: GameData.rnd(10, 88) });
    }

    // Red card: ~8% chance per match
    if (Math.random() < 0.08) {
      minutes.push({ side: Math.random() > 0.5 ? 'home' : 'away', type: 'red', min: GameData.rnd(20, 85) });
    }

    // Chances
    const chances = GameData.rnd(2, 4);
    for (let i = 0; i < chances; i++) {
      minutes.push({ side: Math.random() > 0.5 ? 'home' : 'away', type: 'chance', min: GameData.rnd(5, 88) });
    }

    minutes.sort((a, b) => a.min - b.min);

    // Track in-match yellows per player to detect double yellow → red
    const inMatchYellows = {};

    minutes.forEach(e => {
      const team = e.side === 'home' ? homeTeam : awayTeam;
      const squad = team.squad || [];
      const eligiblePlayers = squad.filter(p => !inMatchYellows[p.id] || inMatchYellows[p.id] < 2);
      const player = eligiblePlayers.length > 0 ? GameData.pick(eligiblePlayers) : (squad.length > 0 ? GameData.pick(squad) : null);
      if (!player) return;

      let text = '', icon = '', cardEvent = null;

      if (e.type === 'goal') {
        icon = '⚽';
        text = `${player.name} (${team.name}) marca o gol!`;
        const assistCandidates = squad.filter(p => p.name !== player.name);
        const assistant = assistCandidates.length > 0 ? GameData.pick(assistCandidates).name : '';
        if (assistant) text += ` ✋ Assist: ${assistant}`;
        // Update stats
        player.goals = (player.goals || 0) + 1;
        if (assistant) {
          const asPlayer = squad.find(p => p.name === assistant);
          if (asPlayer) asPlayer.assists = (asPlayer.assists || 0) + 1;
        }
      } else if (e.type === 'yellow') {
        icon = '🟨';
        if (!inMatchYellows[player.id]) inMatchYellows[player.id] = 0;
        inMatchYellows[player.id]++;
        if (inMatchYellows[player.id] >= 2) {
          // Second yellow = red
          icon = '🟥🟨';
          text = `${player.name} (${team.name}) recebeu 2º cartão amarelo → EXPULSO!`;
          cardEvent = { type: 'double_yellow', player, team };
        } else {
          text = `${player.name} (${team.name}) recebeu cartão amarelo.`;
          cardEvent = { type: 'yellow', player, team };
        }
      } else if (e.type === 'red') {
        icon = '🟥';
        text = `${player.name} (${team.name}) recebeu CARTÃO VERMELHO e foi expulso!`;
        cardEvent = { type: 'red', player, team };
      } else {
        icon = '🎯';
        text = `Grande chance de ${team.name} — ${player.name}!`;
      }

      events.push({ min: e.min, icon, text, side: e.side, cardEvent });
    });

    return events;
  }

  // Process card events from a match result (update player card state)
  function processCardEvents(homeTeam, awayTeam, events, competition) {
    const comp = competition || 'brasileirao';
    const suspensions = [];

    events.forEach(ev => {
      if (!ev.cardEvent) return;
      const { type, player } = ev.cardEvent;

      if (type === 'yellow') {
        const result = giveYellow(player, comp);
        if (result.suspended) {
          suspensions.push({ player, team: ev.cardEvent.team, reason: `3 amarelos` });
        }
      } else if (type === 'double_yellow' || type === 'red') {
        giveRed(player);
        suspensions.push({ player, team: ev.cardEvent.team, reason: 'expulsão' });
      }
    });

    // Clear in-match yellow counter after match
    const allSquads = [...(homeTeam.squad || []), ...(awayTeam.squad || [])];
    allSquads.forEach(p => { p.yellowsThisMatch = 0; });

    return suspensions;
  }

  // ────────── LEAGUE MANAGER ──────────
  function updateStandings(team, homeGoals, awayGoals, isHome) {
    const gf = isHome ? homeGoals : awayGoals;
    const ga = isHome ? awayGoals : homeGoals;
    team.goalsFor = (team.goalsFor || 0) + gf;
    team.goalsAgainst = (team.goalsAgainst || 0) + ga;
    if (gf > ga) { team.wins = (team.wins || 0) + 1; team.points = (team.points || 0) + 3; }
    else if (gf === ga) { team.draws = (team.draws || 0) + 1; team.points = (team.points || 0) + 1; }
    else { team.losses = (team.losses || 0) + 1; }
  }

  function sortTable(teams) {
    return [...teams].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const gdA = (a.goalsFor || 0) - (a.goalsAgainst || 0);
      const gdB = (b.goalsFor || 0) - (b.goalsAgainst || 0);
      if (gdB !== gdA) return gdB - gdA;
      return (b.goalsFor || 0) - (a.goalsFor || 0);
    });
  }

  function simulateRound(round, teamsMap, competition) {
    const results = [];
    round.forEach(match => {
      if (match.played) return;
      const homeT = teamsMap[match.home];
      const awayT = teamsMap[match.away];
      if (!homeT || !awayT) return;

      const result = simulateMatch(homeT, awayT, competition);
      match.played = true;
      match.homeGoals = result.homeGoals;
      match.awayGoals = result.awayGoals;
      match.events = result.events;

      processCardEvents(homeT, awayT, result.events, competition);
      // Serve previous suspensions
      serveSuspension(homeT.squad || []);
      serveSuspension(awayT.squad || []);

      updateStandings(homeT, result.homeGoals, result.awayGoals, true);
      updateStandings(awayT, result.homeGoals, result.awayGoals, false);

      const prize = GameData.rnd(100000, 500000);
      homeT.money = (homeT.money || 0) + prize;
      awayT.money = (awayT.money || 0) + prize * 0.8;

      results.push({
        homeId: match.home, awayId: match.away,
        homeGoals: match.homeGoals, awayGoals: match.awayGoals,
        homeName: homeT.name, awayName: awayT.name,
        homeBadge: homeT.badge, awayBadge: awayT.badge,
        events: result.events,
      });
    });
    return results;
  }

  function simulateMatchAnimated(homeTeam, awayTeam, competition) {
    return simulateMatch(homeTeam, awayTeam, competition || 'brasileirao');
  }

  function leaguePrizeMoney(pos) {
    const prizes = [30e6,25e6,22e6,20e6,18e6,16e6,15e6,14e6,13e6,12e6,11e6,10e6,9e6,8e6,7e6,6e6,4e6,3e6,2e6,1e6];
    return prizes[pos - 1] || 1e6;
  }

  function copaPrize(round) {
    const prizes = { 1:1.5e6, 2:2e6, 3:3e6, 4:4e6, 5:6e6, 6:25e6, winner:60e6 };
    return prizes[round] || 1e6;
  }

  function simCopa(match, teamsMap) {
    const getTeam = (id) => {
      if (id.startsWith('cpu_')) return { name: id.split('_').slice(2).join(' '), strength: GameData.rnd(40,65), squad: [] };
      return teamsMap[id];
    };
    const h = getTeam(match.home);
    const a = getTeam(match.away);
    if (!h || !a) return;
    const hOvr = h.squad && h.squad.length > 0 ? teamOvr(h.squad) : (h.strength || 55);
    const aOvr = a.squad && a.squad.length > 0 ? teamOvr(a.squad) : (a.strength || 55);
    const hPwr = hOvr + GameData.rnd(-8,8);
    const aPwr = aOvr + GameData.rnd(-8,8);
    const hg = poissonRnd(2.2 * hPwr / (hPwr + aPwr));
    const ag = poissonRnd(2.2 * aPwr / (hPwr + aPwr));
    match.played = true; match.homeGoals = hg; match.awayGoals = ag;
    if (hg > ag) match.winner = match.home;
    else if (ag > hg) match.winner = match.away;
    else match.winner = Math.random() > 0.5 ? match.home : match.away;
  }

  return {
    teamOvr, getStartingXI,
    simulateMatch, simulateMatchAnimated, simulateRound,
    sortTable, updateStandings,
    processCardEvents, serveSuspension, getSuspended, getYellowWarning,
    leaguePrizeMoney, copaPrize, simCopa,
    CARD_RULES,
  };
})();

window.Engine = Engine;
