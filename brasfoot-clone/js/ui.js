/* =====================================================
   BrasFoot Pro - ui.js
   All rendering functions for screens and components
   ===================================================== */

'use strict';

const UI = (() => {

  // ─── Utility ───
  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return document.querySelectorAll(sel); }

  function showToast(msg, type = 'info', duration = 3000) {
    const t = $('toast');
    t.textContent = msg;
    t.className = `toast ${type}`;
    setTimeout(() => { t.className = 'toast hidden'; }, duration);
  }

  function setScreen(id) {
    qsa('.screen').forEach(s => s.classList.remove('active'));
    const s = $(id);
    if (s) { s.classList.add('active'); window.scrollTo(0, 0); }
  }

  function showModal(id) { $(id)?.classList.remove('hidden'); }
  function hideModal(id) { $(id)?.classList.add('hidden'); }

  // OVR color class
  function ovrClass(ovr) {
    if (ovr >= 85) return 'ovr-gold';
    if (ovr >= 75) return 'ovr-silver';
    if (ovr >= 65) return 'ovr-bronze';
    return 'ovr-normal';
  }

  function posClass(pos) { return `pos-${pos}`; }

  function resultClass(gf, ga) {
    if (gf > ga) return 'win';
    if (gf < ga) return 'loss';
    return 'draw';
  }

  // Morale color
  function moraleColor(val) {
    if (val >= 75) return 'var(--c-primary)';
    if (val >= 50) return 'var(--c-accent)';
    return 'var(--c-red)';
  }

  // ─── Team Selection ───
  function renderTeamSelector(teams, filter, search, onSelect) {
    const grid = $('teams-grid');
    if (!grid) return;

    let list = teams;
    if (filter && filter !== 'all') list = list.filter(t => t.serie === filter);
    if (search) list = list.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.city.toLowerCase().includes(search.toLowerCase()));

    grid.innerHTML = list.map(t => `
      <div class="team-card" data-id="${t.id}">
        <div class="team-card-badge">${t.badge}</div>
        <div class="team-card-name">${t.name}</div>
        <div class="team-card-city">${t.city} - ${t.state}</div>
        <div class="team-card-serie serie-${t.serie.toLowerCase()}">Série ${t.serie}</div>
      </div>
    `).join('');

    grid.querySelectorAll('.team-card').forEach(card => {
      card.addEventListener('click', () => onSelect(card.dataset.id));
    });
  }

  // ─── Top Bar ───
  function updateTopBar(state) {
    const team = state.teams.find(t => t.id === state.myTeamId);
    if (!team) return;
    $('top-badge').textContent = team.badge;
    $('top-team-name').textContent = team.name;
    $('top-season-info').textContent = `Temporada ${state.season} · Rodada ${state.currentRound + 1} de ${state.schedule.length}`;
    $('top-money').textContent = GameData.fmt(Math.round(team.money || 0));
    $('top-fame').textContent = team.points || 0;
  }

  // ─── HOME TAB ───
  function renderHome(state) {
    const team = state.teams.find(t => t.id === state.myTeamId);
    if (!team) return;

    // Next match
    const roundIdx = state.currentRound;
    const allDone = roundIdx >= state.schedule.length;
    const nextMatchEl = $('next-match-content');
    if (!allDone) {
      const round = state.schedule[roundIdx];
      const myMatch = round.find(m => m.home === state.myTeamId || m.away === state.myTeamId);
      if (myMatch) {
        const homeT = state.teams.find(t => t.id === myMatch.home);
        const awayT = state.teams.find(t => t.id === myMatch.away);
        nextMatchEl.innerHTML = `
          <div class="next-match-display">
            <div class="nm-team"><div class="nm-badge">${homeT?.badge||'⚽'}</div><div class="nm-name">${homeT?.name||''}</div></div>
            <div class="nm-vs">VS</div>
            <div class="nm-team"><div class="nm-badge">${awayT?.badge||'⚽'}</div><div class="nm-name">${awayT?.name||''}</div></div>
          </div>
          <div style="font-size:11px;color:var(--c-muted);text-align:center;margin-bottom:10px;">Rodada ${roundIdx + 1} · Brasileirão Série ${team.serie}</div>
        `;
      } else {
        nextMatchEl.innerHTML = `<div style="color:var(--c-muted);font-size:13px;text-align:center;padding:12px 0;">Folga nesta rodada</div>`;
      }
    } else {
      nextMatchEl.innerHTML = `<div style="color:var(--c-primary);font-size:13px;text-align:center;padding:12px 0;">🏆 Temporada finalizada!</div>`;
      $('btn-play-round').textContent = '🔄 Iniciar Nova Temporada';
    }

    // Team stats
    const gd = (team.goalsFor || 0) - (team.goalsAgainst || 0);
    $('team-stats-summary').innerHTML = `
      <div class="stat-row"><span class="stat-label">Pontos</span><span class="stat-value stat-yellow">${team.points || 0}</span></div>
      <div class="stat-row"><span class="stat-label">Posição</span><span class="stat-value">${getMyPosition(state)}º</span></div>
      <div class="stat-row"><span class="stat-label">V / E / D</span><span class="stat-value">${team.wins||0} / ${team.draws||0} / ${team.losses||0}</span></div>
      <div class="stat-row"><span class="stat-label">Gols</span><span class="stat-value">${team.goalsFor||0} : ${team.goalsAgainst||0} (${gd >= 0 ? '+' : ''}${gd})</span></div>
      <div class="stat-row"><span class="stat-label">Saldo R$</span><span class="stat-value stat-green">${GameData.fmt(Math.round(team.money||0))}</span></div>
    `;

    // News feed
    renderNews(state);

    // Club morale / state
    const ovr = Engine.teamOvr(team.squad);
    const morale = team.morale || 75;
    $('club-morale').innerHTML = `
      <div class="morale-bar-wrap">
        <div class="morale-label"><span>Moral</span><span>${morale}%</span></div>
        <div class="morale-bar"><div class="morale-fill" style="width:${morale}%;background:${moraleColor(morale)}"></div></div>
      </div>
      <div class="morale-bar-wrap">
        <div class="morale-label"><span>Overall Médio</span><span>${ovr}</span></div>
        <div class="morale-bar"><div class="morale-fill" style="width:${ovr}%;background:var(--c-blue)"></div></div>
      </div>
      <div class="morale-bar-wrap">
        <div class="morale-label"><span>Elenco</span><span>${team.squad?.length||0} jogadores</span></div>
        <div class="morale-bar"><div class="morale-fill" style="width:${Math.min(100,(team.squad?.length||0)*4)}%;background:var(--c-accent)"></div></div>
      </div>
    `;
  }

  function getMyPosition(state) {
    const t = state.teams.find(t => t.id === state.myTeamId);
    const mySerie = t?.serie || 'A';
    const sorted = Engine.sortTable(state.teams.filter(x => x.serie === mySerie));
    return sorted.findIndex(x => x.id === state.myTeamId) + 1;
  }

  function renderNews(state) {
    const news = state.news || [];
    const el = $('news-feed');
    if (!el) return;
    if (news.length === 0) {
      el.innerHTML = '<div class="news-item">⚽ Boas-vindas à nova temporada! Faça história com seu time.</div>';
      return;
    }
    el.innerHTML = news.slice(-5).reverse().map(n =>
      `<div class="news-item">${n}</div>`
    ).join('');
  }

  // ─── SQUAD TAB ───
  function renderSquad(state) {
    const team = state.teams.find(t => t.id === state.myTeamId);
    if (!team) return;

    const squad = team.squad || [];
    const ovr = Engine.teamOvr(squad);
    $('squad-overall').textContent = `OVR ${ovr}`;

    const byPos = { GOL: [], ZAG: [], LAT: [], MEI: [], ATA: [] };
    squad.forEach(p => { if (byPos[p.pos]) byPos[p.pos].push(p); });
    Object.keys(byPos).forEach(pos => byPos[pos].sort((a, b) => b.ovr - a.ovr));

    const posLabels = { GOL: '🧤 Goleiros', ZAG: '🛡️ Zagueiros', LAT: '↔️ Laterais', MEI: '⚙️ Meias', ATA: '⚡ Atacantes' };

    // Suspended players banner
    const suspended = Engine.getSuspended(squad);
    const warning = Engine.getYellowWarning(squad, 'brasileirao');
    let bannerHtml = '';
    if (suspended.length > 0) {
      bannerHtml += `<div class="suspension-banner">🚫 <strong>Suspensos:</strong> ${suspended.map(p => p.name).join(', ')}</div>`;
    }
    if (warning.length > 0) {
      bannerHtml += `<div class="suspension-banner" style="border-color:rgba(255,215,0,0.3);background:rgba(255,215,0,0.08);color:var(--c-accent)">⚠️ <strong>Próximo da suspensão (1 amarelo):</strong> ${warning.map(p => p.name).join(', ')}</div>`;
    }

    let html = bannerHtml;
    Object.entries(byPos).forEach(([pos, players]) => {
      if (players.length === 0) return;
      html += `<div class="squad-section-title">${posLabels[pos]}</div>`;
      html += players.map(p => {
        const yellows = p.cards?.brasileirao?.yellows || 0;
        const isSusp = !!p.suspended;
        const isWarning = warning.some(w => w.id === p.id);
        let cardBadges = '';
        if (yellows > 0) {
          cardBadges += `<span class="card-badge card-yellow">🟨 ${yellows}</span>`;
        }
        if (isSusp) cardBadges += `<span class="card-badge card-red">🚫 SUSP</span>`;
        return `
          <div class="player-row ${isSusp ? 'player-suspended' : isWarning ? 'player-warning' : ''}" data-player-id="${p.id}">
            <div class="player-pos ${posClass(p.pos)}">${p.pos}</div>
            <div class="player-info">
              <div class="player-name">${p.name}${cardBadges}</div>
              <div class="player-detail">${p.age} anos · ${p.nationality}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
              <div class="player-ovr ${ovrClass(p.ovr)}">${p.ovr}</div>
              <div class="player-value">${GameData.fmt(p.value)}</div>
            </div>
          </div>
        `;
      }).join('');
    });

    $('squad-list').innerHTML = html;

    document.querySelectorAll('.player-row').forEach(row => {
      row.addEventListener('click', () => {
        const pid = row.dataset.playerId;
        const player = squad.find(p => p.id === pid);
        if (player) renderPlayerModal(player, team, state, true);
      });
    });
  }


  // ─── CHAMPIONSHIP TAB ───
  function renderChampionship(state, which) {
    const el = $('champ-content');
    if (!el) return;

    if (which === 'brasileirao') renderLeagueTable(state, el);
    else if (which === 'copa') renderCopa(state, el);
    else if (which === 'history') renderRoundHistory(state, el);
    else if (which === 'libertadores') renderLibertadores(state, el);
  }

  function renderLeagueTable(state, el) {
    const myTeam = state.teams.find(t => t.id === state.myTeamId);
    const mySerie = myTeam?.serie || 'A';
    const serieTeams = state.teams.filter(t => t.serie === mySerie);
    const sorted = Engine.sortTable(serieTeams);

    const posClass = (pos) => {
      const n = serieTeams.length;
      if (mySerie === 'A') {
        if (pos <= 6) return 'pos-liberta';
        if (pos <= 12) return 'pos-sulam';
        if (pos >= n - 3) return 'pos-rebaixamento';
      } else {
        if (pos <= 4) return 'pos-liberta'; // promotes
        if (pos >= n - 3) return 'pos-rebaixamento';
      }
      return 'pos-normal';
    };

    const tableRows = sorted.map((t, i) => {
      const pos = i + 1;
      const gd = (t.goalsFor || 0) - (t.goalsAgainst || 0);
      const isMe = t.id === state.myTeamId;
      return `<tr class="${isMe ? 'my-team' : ''}">
        <td>
          <span class="pos-indicator ${posClass(pos)}">${pos}</span>
          <span class="team-td">
            <span class="team-td-badge">${t.badge}</span>
            <span class="team-td-name">${t.name}</span>
          </span>
        </td>
        <td>${(t.wins||0)+(t.draws||0)+(t.losses||0)}</td>
        <td>${t.wins||0}</td>
        <td>${t.draws||0}</td>
        <td>${t.losses||0}</td>
        <td>${t.goalsFor||0}</td>
        <td>${t.goalsAgainst||0}</td>
        <td>${gd >= 0 ? '+' : ''}${gd}</td>
        <td><strong>${t.points||0}</strong></td>
      </tr>`;
    }).join('');

    // Recent fixtures involving my team
    const myFixtures = [];
    state.schedule.forEach((round, ri) => {
      round.forEach(m => {
        if ((m.home === state.myTeamId || m.away === state.myTeamId) && m.played) {
          const homeT = state.teams.find(t => t.id === m.home);
          const awayT = state.teams.find(t => t.id === m.away);
          const isHome = m.home === state.myTeamId;
          const gf = isHome ? m.homeGoals : m.awayGoals;
          const ga = isHome ? m.awayGoals : m.homeGoals;
          myFixtures.push({ round: ri + 1, homeT, awayT, m, gf, ga });
        }
      });
    });

    const legendHtml = mySerie === 'A'
      ? `<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;margin-bottom:14px;color:var(--c-muted)">
           <span><span class="pos-indicator pos-liberta" style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;"></span>Libertadores</span>
           <span><span class="pos-indicator pos-sulam" style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;"></span>Sul-Americana</span>
           <span><span class="pos-indicator pos-rebaixamento" style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;"></span>Rebaixamento</span>
         </div>`
      : `<div style="font-size:11px;color:var(--c-muted);margin-bottom:14px"><span class="pos-indicator pos-liberta" style="display:inline-block;width:10px;height:10px;border-radius:2px"></span> Acesso para Série A &nbsp; <span class="pos-indicator pos-rebaixamento" style="display:inline-block;width:10px;height:10px;border-radius:2px"></span> Rebaixamento</div>`;

    const fixturesHtml = myFixtures.length > 0
      ? `<div class="champ-section-title">Meus Resultados</div>` +
        myFixtures.slice(-8).reverse().map(f => `
          <div class="fixture-card">
            <div class="fixture-teams">
              <span>${f.homeT?.badge||'⚽'}</span>
              <span style="font-size:12px;font-weight:600">${f.homeT?.name||''}</span>
              <span class="fixture-vs">×</span>
              <span style="font-size:12px;font-weight:600">${f.awayT?.name||''}</span>
              <span>${f.awayT?.badge||'⚽'}</span>
            </div>
            <span class="fixture-score ${resultClass(f.gf, f.ga)}">${f.m.homeGoals} × ${f.m.awayGoals}</span>
            <span class="fixture-round">Rod. ${f.round}</span>
          </div>
        `).join('')
      : '';

    el.innerHTML = `
      <div class="champ-section-title">📊 Classificação - Brasileirão Série ${mySerie}</div>
      ${legendHtml}
      <div class="table-wrap">
        <table class="league-table">
          <thead><tr>
            <th>Time</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>Pts</th>
          </tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
      ${fixturesHtml}
    `;
  }

  function renderCopa(state, el) {
    const copa = state.copa;
    if (!copa) { el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🏆</div><div class="empty-state-text">Copa do Brasil em breve</div></div>'; return; }

    const myMatches = copa.matches.filter(m =>
      m.home === state.myTeamId || m.away === state.myTeamId
    );

    const roundNames = { 1:'1ª Fase', 2:'2ª Fase', 3:'3ª Fase', 4:'Oitavas de Final', 5:'Quartas de Final', 6:'Semifinal', 7:'Final' };

    const matchHtml = (m) => {
      const getTeamInfo = (id) => {
        if (id.startsWith('cpu_')) {
          const name = id.split('_').slice(2).join(' ');
          return { name, badge: '⚽' };
        }
        const t = state.teams.find(x => x.id === id);
        return { name: t?.name || id, badge: t?.badge || '⚽' };
      };
      const h = getTeamInfo(m.home);
      const a = getTeamInfo(m.away);
      const winH = m.winner === m.home;
      const winA = m.winner === m.away;
      return `
        <div class="bracket-match">
          <div class="bracket-team ${winH ? 'winner' : ''}">${h.badge} ${h.name}</div>
          <div class="bracket-score">${m.played ? `${m.homeGoals} × ${m.awayGoals}` : 'vs'}</div>
          <div class="bracket-team ${winA ? 'winner' : ''}">${a.badge} ${a.name}</div>
        </div>
      `;
    };

    const myHtml = myMatches.length > 0
      ? `<div class="champ-section-title">Minha Participação</div>
         <div class="bracket-round">${myMatches.map(matchHtml).join('')}</div>`
      : `<div style="color:var(--c-muted);font-size:13px;padding:16px 0;">Seu time foi eliminado ou ainda não entrou na Copa.</div>`;

    el.innerHTML = `
      <div class="champ-section-title">🏆 Copa do Brasil · ${roundNames[copa.round] || 'Fase ' + copa.round}</div>
      ${myHtml}
      <div class="champ-section-title">Chave Atual</div>
      <div class="bracket-round">
        ${copa.matches.filter(m => m.round === copa.round).slice(0, 10).map(matchHtml).join('')}
      </div>
    `;
  }

  function renderLibertadores(state, el) {
    const myTeam = state.teams.find(t => t.id === state.myTeamId);
    const pos = getMyPosition(state);
    const qualified = myTeam?.serie === 'A' && pos <= 6;

    if (!qualified) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🌎</div>
          <div class="empty-state-text">Termine entre os 6 primeiros do Brasileirão para se classificar!</div>
          <div style="margin-top:12px;font-size:12px;color:var(--c-muted)">Posição atual: ${pos}º</div>
        </div>`;
      return;
    }

    const liberta = state.libertadores;
    if (!liberta) {
      el.innerHTML = `
        <div style="text-align:center;padding:32px 16px">
          <div style="font-size:48px">🌎</div>
          <div style="font-size:16px;font-weight:800;margin:12px 0;color:var(--c-primary)">CLASSIFICADO!</div>
          <div style="font-size:13px;color:var(--c-muted)">Você se classificou para a Libertadores!<br>A competição começa na próxima temporada.</div>
        </div>`;
      return;
    }

    el.innerHTML = '<div style="color:var(--c-muted);font-size:13px;padding:16px">Sistema de grupos em desenvolvimento.</div>';
  }

  function renderRoundHistory(state, el) {
    const hasPlayed = state.schedule.some(round => round.some(m => m.played));
    
    if (!hasPlayed) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-text">Nenhuma rodada disputada ainda.</div>
        </div>`;
      return;
    }

    const html = state.schedule.map((round, ri) => {
      if (!round.some(m => m.played)) return '';

      const matchHtml = round.map(m => {
        const homeT = state.teams.find(t => t.id === m.home);
        const awayT = state.teams.find(t => t.id === m.away);
        const isMyMatch = m.home === state.myTeamId || m.away === state.myTeamId;
        
        return `
          <div class="history-match-row">
            <div class="history-team home">
              <span class="history-name">${homeT?.name || ''}</span>
              <span class="history-badge">${homeT?.badge || ''}</span>
            </div>
            <div class="history-score ${isMyMatch ? 'my-match' : ''}">
              ${m.homeGoals} × ${m.awayGoals}
            </div>
            <div class="history-team away">
              <span class="history-badge">${awayT?.badge || ''}</span>
              <span class="history-name">${awayT?.name || ''}</span>
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="round-card">
          <div class="round-card-header">
            <div class="round-card-title">Rodada ${ri + 1}</div>
          </div>
          <div class="round-card-matches">
            ${matchHtml}
          </div>
        </div>
      `;
    }).reverse().join('');

    el.innerHTML = `<div class="round-history-wrap">${html}</div>`;
  }

  // ─── MARKET TAB ───
  function renderMarket(state, posFilter, search) {
    let players = Market.getMarketPlayers(state, posFilter);
    if (search) players = players.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

    const myTeam = state.teams.find(t => t.id === state.myTeamId);
    const myMoney = myTeam?.money || 0;

    if (players.length === 0) {
      $('market-list').innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-text">Nenhum jogador disponível</div></div>';
      return;
    }

    $('market-list').innerHTML = players.slice(0, 50).map(p => `
      <div class="market-player-card">
        <div class="market-player-ovr ${ovrClass(p.ovr)}">${p.ovr}</div>
        <div class="market-player-info">
          <div class="market-player-name">${p.name}</div>
          <div class="market-player-team">${p.fromBadge || '⚽'} ${p.fromTeam} · ${p.age} anos</div>
          <div class="market-player-stats">
            <span class="market-stat player-pos ${posClass(p.pos)}">${p.pos}</span>
            <span class="market-stat">Vel ${p.attr?.vel||'-'}</span>
            <span class="market-stat">Tec ${p.attr?.tec||'-'}</span>
            ${p.pos === 'ATA' ? `<span class="market-stat">Fin ${p.attr?.fin||'-'}</span>` : ''}
            ${p.pos === 'GOL' ? `<span class="market-stat">Gol ${p.attr?.gol||'-'}</span>` : ''}
          </div>
        </div>
        <div class="market-player-right">
          <div class="market-price">${GameData.fmt(p.value)}</div>
          <button class="btn-buy" data-player-id="${p.id}" ${myMoney < p.value ? 'disabled' : ''}>
            ${myMoney < p.value ? '💸 Caro' : '✅ Contratar'}
          </button>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.btn-buy:not([disabled])').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = btn.dataset.playerId;
        window.App?.onBuyPlayer(pid);
      });
    });
  }

  // ─── FINANCE TAB ───
  function renderFinance(state) {
    const team = state.teams.find(t => t.id === state.myTeamId);
    if (!team) return;

    const wages = team.squad?.reduce((s, p) => s + (p.salary || 0), 0) || 0;
    const ph = state.financeHistory || [];

    const histHtml = ph.slice(-5).reverse().map(h => `
      <div class="finance-row">
        <span>${h.label}</span>
        <span class="${h.amount >= 0 ? 'finance-inc' : 'finance-exp'}">${h.amount >= 0 ? '+' : ''}${GameData.fmt(Math.abs(h.amount))}</span>
      </div>
    `).join('') || '<div style="color:var(--c-muted);font-size:13px;padding:12px 0">Sem histórico ainda.</div>';

    $('finance-content').innerHTML = `
      <div class="finance-balance">
        <div class="finance-balance-label">💰 Saldo atual</div>
        <div class="finance-balance-amount">${GameData.fmt(Math.round(team.money || 0))}</div>
      </div>
      <div class="finance-card">
        <div class="card-label">📋 Despesas mensais</div>
        <div class="finance-row"><span>Folha de pagamentos</span><span class="finance-exp">-${GameData.fmt(wages)}</span></div>
        <div class="finance-row"><span>Manutenção do estádio</span><span class="finance-exp">-${GameData.fmt(50000)}</span></div>
        <div class="finance-row"><span>Comissão técnica</span><span class="finance-exp">-${GameData.fmt(200000)}</span></div>
      </div>
      <div class="finance-card">
        <div class="card-label">📈 Receitas</div>
        <div class="finance-row"><span>Premiação Brasileirão</span><span class="finance-inc">+${GameData.fmt((team.wins||0) * 300000)}</span></div>
        <div class="finance-row"><span>Bilheteria (estimada)</span><span class="finance-inc">+${GameData.fmt(team.stadium * 20 * (team.wins+team.draws||1))}</span></div>
      </div>
      <div class="finance-card">
        <div class="card-label">📜 Histórico Recente</div>
        ${histHtml}
      </div>
    `;
  }

  // ─── PLAYER MODAL ───
  function renderPlayerModal(player, team, state, showSell) {
    const myTeam = state.teams.find(t => t.id === state.myTeamId);
    const canSell = showSell && player.teamId === state.myTeamId;

    const attrs = [
      { key: 'vel', label: 'Velocidade', color: '#ff9500' },
      { key: 'fis', label: 'Físico',     color: '#4a9eff' },
      { key: 'tec', label: 'Técnica',    color: '#00e676' },
      { key: 'dri', label: 'Drible',     color: '#ff6b35' },
      { key: 'pas', label: 'Passe',      color: '#ffd700' },
      { key: 'fin', label: 'Finalização',color: '#ff4757' },
      { key: 'def', label: 'Defesa',     color: '#7a8099' },
      { key: 'gol', label: 'Goleiro',    color: '#a29bfe' },
    ];

    const attrHtml = attrs.map(a => {
      const val = player.attr?.[a.key] || 0;
      return `
        <div class="attr-item">
          <div class="attr-name">${a.label}</div>
          <div class="attr-val" style="color:${a.color}">${val}</div>
          <div class="attr-bar"><div class="attr-fill" style="width:${val}%;background:${a.color}"></div></div>
        </div>
      `;
    }).join('');

    $('player-detail-content').innerHTML = `
      <div class="player-detail-header">
        <div class="player-detail-ovr ${ovrClass(player.ovr)}">${player.ovr}</div>
        <div>
          <div class="player-detail-name">${player.name}</div>
          <div class="player-detail-pos"><span class="player-pos ${posClass(player.pos)}">${player.pos}</span> · ${player.age} anos</div>
          <div class="player-detail-team">${team?.badge || '⚽'} ${team?.name || ''}</div>
        </div>
      </div>
      <div class="player-attrs">${attrHtml}</div>
      <div class="stat-row"><span class="stat-label">Valor de mercado</span><span class="stat-value stat-green">${GameData.fmt(player.value)}</span></div>
      <div class="stat-row"><span class="stat-label">Salário</span><span class="stat-value">${GameData.fmt(player.salary)}/mês</span></div>
      <div class="stat-row"><span class="stat-label">Gols</span><span class="stat-value">${player.goals||0}</span></div>
      <div class="stat-row"><span class="stat-label">Assistências</span><span class="stat-value">${player.assists||0}</span></div>
      ${canSell ? `<button class="btn-sell" style="width:100%;margin-top:16px" data-sell-id="${player.id}">💸 Vender por ${GameData.fmt(player.value)}</button>` : ''}
    `;

    showModal('modal-player');

    if (canSell) {
      document.querySelector('[data-sell-id]')?.addEventListener('click', () => {
        window.App?.onSellPlayer(player.id);
        hideModal('modal-player');
      });
    }
  }

  // ─── MATCH ANIMATION ───
  function runMatchAnimation(homeTeam, awayTeam, result, onComplete) {
    const modal = $('modal-match');
    modal.classList.remove('hidden');

    $('match-home-side').innerHTML = `<div class="match-team-badge-anim">${homeTeam.badge}</div><div class="match-team-name-anim">${homeTeam.name}</div>`;
    $('match-away-side').innerHTML = `<div class="match-team-badge-anim">${awayTeam.badge}</div><div class="match-team-name-anim">${awayTeam.name}</div>`;

    $('anim-score-home').textContent = '0';
    $('anim-score-away').textContent = '0';
    $('match-progress-bar').style.width = '0%';
    $('match-minute').textContent = "0'";
    $('match-events-log').innerHTML = '';
    $('match-result-summary').classList.add('hidden');

    let homeScore = 0, awayScore = 0;
    const events = result.events || [];
    const totalDuration = 3000; // 3 seconds total animation
    const progressStep = 100 / 90;

    // Animate progress (fast, 3 seconds = 90 minutes)
    let animMin = 0;
    const progressInterval = setInterval(() => {
      animMin = Math.min(animMin + 3, 90);
      $('match-progress-bar').style.width = (animMin * progressStep) + '%';
      $('match-minute').textContent = animMin + "'";
      if (animMin >= 90) clearInterval(progressInterval);
    }, totalDuration / 30);

    // Dispatch events at correct relative times
    events.forEach(ev => {
      const delay = (ev.min / 90) * totalDuration;
      setTimeout(() => {
        if (ev.type === 'goal' || ev.icon === '⚽') {
          if (ev.side === 'home') { homeScore++; $('anim-score-home').textContent = homeScore; }
          else { awayScore++; $('anim-score-away').textContent = awayScore; }
          // Score pulse
          const scoreEl = ev.side === 'home' ? $('anim-score-home') : $('anim-score-away');
          scoreEl.style.transform = 'scale(1.4)';
          setTimeout(() => { scoreEl.style.transform = 'scale(1)'; scoreEl.style.transition = 'transform 0.3s'; }, 300);
        }
        const log = $('match-events-log');
        const item = document.createElement('div');
        item.className = 'event-item';
        item.innerHTML = `<span class="event-min">${ev.min}'</span><span class="event-icon">${ev.icon}</span><span class="event-text">${ev.text}</span>`;
        log.appendChild(item);
        log.scrollTop = log.scrollHeight;
      }, delay);
    });

    // Show result after animation
    setTimeout(() => {
      clearInterval(progressInterval);
      $('match-progress-bar').style.width = '100%';
      $('match-minute').textContent = "90'";
      $('match-result-summary').classList.remove('hidden');
      $('match-final-score').innerHTML = `${homeTeam.badge} <span style="color:var(--c-primary)">${result.homeGoals}</span> × <span style="color:var(--c-primary)">${result.awayGoals}</span> ${awayTeam.badge}<br><small style="font-size:14px;color:var(--c-muted)">${homeTeam.name} vs ${awayTeam.name}</small>`;
      onComplete();
    }, totalDuration + 400);
  }

  function showRoundResults(roundResults, myTeamId, suspensions, onClose) {
    const rrList = $('round-results-list');
    // Suspension notices for my team
    let suspHtml = '';
    if (suspensions && suspensions.length > 0) {
      const mySusps = suspensions.filter(s => s.team && s.team.id === myTeamId);
      if (mySusps.length > 0) {
        suspHtml = mySusps.map(s =>
          `<div style="font-size:11px;color:var(--c-red);padding:4px 0;display:flex;gap:6px">🚫 <span><strong>${s.player.name}</strong> suspenso (${s.reason})</span></div>`
        ).join('');
        suspHtml = `<div style="background:rgba(255,71,87,0.08);border:1px solid rgba(255,71,87,0.2);border-radius:6px;padding:8px;margin-bottom:10px">${suspHtml}</div>`;
      }
    }

    rrList.innerHTML = suspHtml + roundResults.slice(0, 8).map(r => {
      const isMe = r.homeId === myTeamId || r.awayId === myTeamId;
      return `
        <div class="round-result-item" style="${isMe ? 'color:var(--c-primary);font-weight:700' : ''}">
          <span style="flex:1;font-size:11px">${r.homeBadge} ${r.homeName}</span>
          <span class="rr-score">${r.homeGoals} × ${r.awayGoals}</span>
          <span style="flex:1;font-size:11px;text-align:right">${r.awayName} ${r.awayBadge}</span>
        </div>
      `;
    }).join('');

    $('btn-close-match').onclick = () => {
      hideModal('modal-match');
      onClose();
    };
  }

  // ─── SEASON END OVERLAY ───
  function showSeasonEnd(state, onNewSeason) {
    const myTeam = state.teams.find(t => t.id === state.myTeamId);
    const pos = getMyPosition(state);
    const mySerie = myTeam?.serie || 'A';

    let msg = '';
    let trophy = '🏆';
    if (pos === 1) { msg = `CAMPEÃO DO BRASILEIRÃO SÉRIE ${mySerie}!`; trophy = '🏆'; }
    else if (pos <= 6) { msg = 'Classificado para a Libertadores!'; trophy = '🌎'; }
    else if (pos <= 12) { msg = 'Temporada concluída com sucesso!'; trophy = '⭐'; }
    else { msg = 'Temporada encerrada. Lute mais na próxima!'; trophy = '💪'; }

    const overlay = document.createElement('div');
    overlay.className = 'season-end-overlay';
    overlay.innerHTML = `
      <div class="season-end-card">
        <div class="trophy-big">${trophy}</div>
        <div class="season-end-title">FIM DE TEMPORADA</div>
        <div style="font-size:20px;font-weight:800;color:var(--c-text);margin-bottom:8px">${myTeam?.name}</div>
        <div class="season-end-subtitle">Posição final: <strong>${pos}º</strong> | Pontos: <strong>${myTeam?.points||0}</strong><br>${msg}</div>
        <div class="stat-row"><span class="stat-label">Prêmio recebido</span><span class="stat-value stat-green">${GameData.fmt(Engine.leaguePrizeMoney(pos))}</span></div>
        <div style="margin-top:20px">
          <button class="btn-primary" style="width:100%" id="btn-new-season">🔄 Iniciar Nova Temporada</button>
        </div>
      </div>
    `;
    document.getElementById('app').appendChild(overlay);
    document.getElementById('btn-new-season').onclick = () => {
      overlay.remove();
      onNewSeason();
    };
  }

  // ─── PARTICLES ───
  function initParticles() {
    const container = $('particles');
    if (!container) return;
    for (let i = 0; i < 20; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDelay = Math.random() * 5 + 's';
      p.style.animationDuration = (4 + Math.random() * 6) + 's';
      p.style.width = p.style.height = (3 + Math.random() * 4) + 'px';
      container.appendChild(p);
    }
  }

  return {
    $, showToast, setScreen, showModal, hideModal,
    ovrClass, posClass, resultClass, getMyPosition,
    renderTeamSelector, updateTopBar,
    renderHome, renderSquad, renderChampionship, renderMarket, renderFinance,
    renderPlayerModal, renderNews,
    runMatchAnimation, showRoundResults,
    showSeasonEnd, initParticles,
  };
})();

window.UI = UI;
