/* =====================================================
   BrasFoot Pro - market.js
   Player transfer market logic
   ===================================================== */

'use strict';

const Market = (() => {

  // Buy a player from the market (free agent or from another team)
  function buyPlayer(state, playerId) {
    const { teams, myTeamId, freeAgents } = state;
    const myTeam = teams.find(t => t.id === myTeamId);
    if (!myTeam) return { ok: false, msg: 'Time não encontrado.' };

    // Find in free agents
    let player = freeAgents.find(p => p.id === playerId);
    let fromTeam = null;

    if (!player) {
      // Search in other team squads
      for (const t of teams) {
        if (t.id === myTeamId) continue;
        const idx = t.squad.findIndex(p => p.id === playerId);
        if (idx !== -1) {
          player = t.squad[idx];
          fromTeam = t;
          break;
        }
      }
    }

    if (!player) return { ok: false, msg: 'Jogador não encontrado.' };

    // Check funds
    const cost = player.value;
    if (myTeam.money < cost) {
      return { ok: false, msg: `Saldo insuficiente. Você precisa de ${GameData.fmt(cost)}.` };
    }

    // Squad limit 25 players
    if (myTeam.squad.length >= 25) {
      return { ok: false, msg: 'Elenco cheio! Venda ou libere jogadores antes de contratar.' };
    }

    // Transfer
    myTeam.money -= cost;
    player.teamId = myTeamId;
    player.isFreeAgent = false;
    myTeam.squad.push({ ...player });

    if (fromTeam) {
      fromTeam.squad = fromTeam.squad.filter(p => p.id !== playerId);
      fromTeam.money = (fromTeam.money || 0) + cost * 0.9;
    } else {
      state.freeAgents = freeAgents.filter(p => p.id !== playerId);
    }

    return { ok: true, msg: `${player.name} contratado por ${GameData.fmt(cost)}!`, player };
  }

  // Sell a player from my team
  function sellPlayer(state, playerId) {
    const { teams, myTeamId } = state;
    const myTeam = teams.find(t => t.id === myTeamId);
    if (!myTeam) return { ok: false, msg: 'Time não encontrado.' };

    const idx = myTeam.squad.findIndex(p => p.id === playerId);
    if (idx === -1) return { ok: false, msg: 'Jogador não está no seu elenco.' };

    const player = myTeam.squad[idx];
    const value = player.value;

    // Remove from squad, add to free agents, add money
    myTeam.squad.splice(idx, 1);
    myTeam.money = (myTeam.money || 0) + value;
    player.teamId = null;
    player.isFreeAgent = true;
    state.freeAgents.push(player);

    return { ok: true, msg: `${player.name} vendido por ${GameData.fmt(value)}!` };
  }

  // Get all available players for purchase (free agents + transferable from other teams)
  function getMarketPlayers(state, posFilter) {
    const { teams, myTeamId, freeAgents } = state;
    let players = [];

    // Free agents
    freeAgents.forEach(p => {
      players.push({ ...p, fromTeam: 'Livre', marketType: 'free' });
    });

    // Players in other teams (can be bought if we can afford)
    teams.forEach(t => {
      if (t.id === myTeamId) return;
      t.squad.forEach(p => {
        // Only list some players (simulating transfer market)
        if (p.listed || (p.ovr < 80 && Math.random() > 0.3)) {
          players.push({ ...p, fromTeam: t.name, fromBadge: t.badge, marketType: 'team' });
        }
      });
    });

    if (posFilter && posFilter !== 'all') {
      players = players.filter(p => p.pos === posFilter);
    }

    // Sort by ovr
    players.sort((a, b) => b.ovr - a.ovr);
    return players;
  }

  // Refresh market listings (call each round)
  function refreshMarket(state) {
    // Randomly list some AI team players
    state.teams.forEach(t => {
      if (t.id === state.myTeamId) return;
      t.squad.forEach(p => {
        p.listed = Math.random() > 0.85; // 15% chance listed each round
      });
    });
    // Generate new free agents occasionally
    if (Math.random() > 0.5) {
      const pos = GameData.pick(['GOL','ZAG','LAT','MEI','ATA']);
      const str = GameData.rnd(55, 80);
      const newPlayer = GameData.genPlayer(null, str, pos);
      newPlayer.isFreeAgent = true;
      newPlayer.teamId = null;
      state.freeAgents.push(newPlayer);
    }
    // Remove some old ones
    if (state.freeAgents.length > 80) {
      state.freeAgents = state.freeAgents.slice(-70);
    }
  }

  return { buyPlayer, sellPlayer, getMarketPlayers, refreshMarket };
})();

window.Market = Market;
