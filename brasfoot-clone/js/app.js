/* =====================================================
   BrasFoot Pro - app.js
   Save via CÓDIGO PORTÁTIL (Base64) + card processing
   ===================================================== */

'use strict';

(function() {

const SAVE_KEY = 'brasfootpro_save'; // still used as local cache

// ─────────── STATE ───────────
let state = null;
let activeTab = 'home';
let champTab = 'brasileirao';
let marketPos = 'all';
let marketSearch = '';
let teamFilter = 'all';
let teamSearch = '';
let isPlaying = false;

// ─────────── SAVE CODE SYSTEM ───────────
// Encodes the game state as a portable Base64 string the user can copy/paste on any device.

function buildSavePayload() {
  return {
    v: 2, // version
    myTeamId: state.myTeamId,
    season: state.season,
    currentRound: state.currentRound,
    news: (state.news || []).slice(-10),
    financeHistory: (state.financeHistory || []).slice(-20),
    copa: state.copa,
    teams: state.teams.map(t => ({
      id: t.id, name: t.name, badge: t.badge, city: t.city, state: t.state,
      serie: t.serie, color: t.color, strength: t.strength,
      money: t.money, fans: t.fans, stadium: t.stadium, morale: t.morale,
      points: t.points, wins: t.wins, draws: t.draws, losses: t.losses,
      goalsFor: t.goalsFor, goalsAgainst: t.goalsAgainst,
      squad: t.squad,
    })),
    freeAgents: (state.freeAgents || []).slice(0, 40),
    schedule: state.schedule,
  };
}

function generateSaveCode() {
  try {
    const payload = buildSavePayload();
    const json = JSON.stringify(payload);
    // Compress with btoa (Base64). For large states, we trim schedule events.
    const code = btoa(unescape(encodeURIComponent(json)));
    return code;
  } catch(e) {
    console.error('Erro ao gerar código:', e);
    return null;
  }
}

function loadFromCode(code) {
  try {
    const json = decodeURIComponent(escape(atob(code.trim())));
    const payload = JSON.parse(json);
    if (!payload.myTeamId || !payload.teams) throw new Error('Código inválido');
    return payload;
  } catch(e) {
    return null;
  }
}

// Local cache save (just for convenience on same browser)
function saveLocal() {
  try {
    const payload = buildSavePayload();
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch(e) { /* ignore */ }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch(e) { return null; }
}

function applyLoadedState(saved) {
  state = saved;
  state.teams.forEach(t => { if (!t.morale) t.morale = 75; });
  // Ensure card fields on players
  state.teams.forEach(t => {
    (t.squad || []).forEach(p => {
      if (!p.cards) p.cards = {};
      if (p.suspended === undefined) p.suspended = false;
    });
  });
}

// Show the save code modal
function showSaveCodeModal(code) {
  let modal = document.getElementById('modal-save-code');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-save-code';
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-inner" style="padding:24px;max-width:420px">
        <button class="modal-close" id="close-save-modal" style="position:absolute;top:14px;right:14px">✕</button>
        <h3 style="font-size:18px;font-weight:800;margin-bottom:6px">💾 Código de Save</h3>
        <p style="font-size:12px;color:var(--c-muted);margin-bottom:16px;line-height:1.5">
          Copie este código e guarde em qualquer lugar (bloco de notas, e-mail, etc.).<br>
          Em outro dispositivo, cole em <strong>Continuar → Inserir Código</strong>.
        </p>
        <textarea id="save-code-text" style="
          width:100%;height:100px;background:var(--c-bg);color:var(--c-primary);
          border:1px solid var(--c-border);border-radius:8px;padding:10px;
          font-size:11px;font-family:monospace;resize:none;
        " readonly></textarea>
        <div style="display:flex;gap:10px;margin-top:12px">
          <button class="btn-primary" id="btn-copy-code" style="flex:1">📋 Copiar Código</button>
          <button class="btn-secondary" id="btn-close-save-modal2" style="flex:1">Fechar</button>
        </div>
      </div>`;
    document.getElementById('app').appendChild(modal);
  }
  modal.classList.remove('hidden');
  document.getElementById('save-code-text').value = code;
  document.getElementById('close-save-modal').onclick =
  document.getElementById('btn-close-save-modal2').onclick = () => modal.classList.add('hidden');
  document.getElementById('btn-copy-code').onclick = () => {
    navigator.clipboard.writeText(code).then(() => {
      UI.showToast('Código copiado! ✅', 'success');
    }).catch(() => {
      document.getElementById('save-code-text').select();
      document.execCommand('copy');
      UI.showToast('Código copiado! ✅', 'success');
    });
  };
  modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
}

// Show load-from-code modal
function showLoadCodeModal() {
  let modal = document.getElementById('modal-load-code');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-load-code';
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-inner" style="padding:24px;max-width:420px">
        <button class="modal-close" id="close-load-modal" style="position:absolute;top:14px;right:14px">✕</button>
        <h3 style="font-size:18px;font-weight:800;margin-bottom:6px">📂 Carregar Jogo</h3>
        <p style="font-size:12px;color:var(--c-muted);margin-bottom:16px;line-height:1.5">
          Cole abaixo o código de save gerado anteriormente.
        </p>
        <textarea id="load-code-text" placeholder="Cole o código aqui..." style="
          width:100%;height:100px;background:var(--c-bg);color:var(--c-text);
          border:1px solid var(--c-border);border-radius:8px;padding:10px;
          font-size:11px;font-family:monospace;resize:none;
        "></textarea>
        <div style="display:flex;gap:10px;margin-top:12px">
          <button class="btn-primary" id="btn-confirm-load" style="flex:1">✅ Carregar</button>
          <button class="btn-secondary" id="btn-close-load-modal" style="flex:1">Cancelar</button>
        </div>
      </div>`;
    document.getElementById('app').appendChild(modal);
  }
  modal.classList.remove('hidden');
  document.getElementById('load-code-text').value = '';
  document.getElementById('close-load-modal').onclick =
  document.getElementById('btn-close-load-modal').onclick = () => modal.classList.add('hidden');
  document.getElementById('btn-confirm-load').onclick = () => {
    const code = document.getElementById('load-code-text').value.trim();
    if (!code) { UI.showToast('Cole um código válido!', 'error'); return; }
    const saved = loadFromCode(code);
    if (!saved) { UI.showToast('Código inválido ou corrompido!', 'error'); return; }
    applyLoadedState(saved);
    saveLocal(); // cache locally
    modal.classList.add('hidden');
    launchDashboard();
    UI.showToast('Jogo carregado com sucesso! ✅', 'success');
  };
  modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
}

// ─────────── NEW GAME ───────────
function startNewGame(teamId) {
  const teams = GameData.buildTeams();
  const teamIds = teams.map(t => t.id);
  const myTeam = teams.find(t => t.id === teamId);
  if (!myTeam) return;

  const serieTeams = teams.filter(t => t.serie === myTeam.serie).map(t => t.id);
  const schedule = GameData.generateLeagueSchedule(serieTeams);
  const copa = GameData.generateCopaBracket(teamIds);
  const freeAgents = GameData.buildFreeAgents();

  state = {
    myTeamId: teamId, season: 2026, currentRound: 0,
    teams, schedule, copa, freeAgents,
    news: [`🏟️ Bem-vindo ao ${myTeam.name}! A temporada 2026 começa agora!`],
    financeHistory: [{ label: 'Saldo inicial', amount: myTeam.money }],
    libertadores: null,
  };

  saveLocal();
  launchDashboard();
}

// ─────────── DASHBOARD ───────────
function launchDashboard() {
  UI.setScreen('screen-dashboard');
  switchTab('home');
  UI.updateTopBar(state);
}

function refreshAllUI() {
  UI.updateTopBar(state);
  if (activeTab === 'home') UI.renderHome(state);
  else if (activeTab === 'squad') UI.renderSquad(state);
  else if (activeTab === 'championship') UI.renderChampionship(state, champTab);
  else if (activeTab === 'market') UI.renderMarket(state, marketPos, marketSearch);
  else if (activeTab === 'finance') UI.renderFinance(state);
}

// ─────────── TABS ───────────
function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === 'tab-' + tab));
  refreshAllUI();
}

// ─────────── PLAY ROUND ───────────
async function playRound() {
  if (isPlaying) return;
  isPlaying = true;
  UI.$('btn-play-round').disabled = true;

  const roundIdx = state.currentRound;
  if (roundIdx >= state.schedule.length) {
    endSeason(); isPlaying = false; return;
  }

  const round = state.schedule[roundIdx];
  const teamsMap = {};
  state.teams.forEach(t => { teamsMap[t.id] = t; });

  const myMatch = round.find(m => m.home === state.myTeamId || m.away === state.myTeamId);
  let myResult = null;

  if (myMatch && !myMatch.played) {
    const homeTeam = teamsMap[myMatch.home];
    const awayTeam = teamsMap[myMatch.away];
    myResult = Engine.simulateMatchAnimated(homeTeam, awayTeam, 'brasileirao');
  }

  // Simulate others
  const otherResults = Engine.simulateRound(
    round.filter(m => m !== myMatch || !myResult), teamsMap, 'brasileirao'
  );

  if (myResult && myMatch) {
    const homeTeam = teamsMap[myMatch.home];
    const awayTeam = teamsMap[myMatch.away];

    await new Promise(resolve => {
      UI.runMatchAnimation(homeTeam, awayTeam, myResult, () => {
        myMatch.played = true;
        myMatch.homeGoals = myResult.homeGoals;
        myMatch.awayGoals = myResult.awayGoals;

        // Process card events (register on players)
        const suspensions = Engine.processCardEvents(homeTeam, awayTeam, myResult.events, 'brasileirao');

        Engine.updateStandings(homeTeam, myResult.homeGoals, myResult.awayGoals, true);
        Engine.updateStandings(awayTeam, myResult.homeGoals, myResult.awayGoals, false);

        // Serve suspensions from PREVIOUS round (clear the flag after they sit out)
        Engine.serveSuspension(homeTeam.squad || []);
        Engine.serveSuspension(awayTeam.squad || []);

        const prize = GameData.rnd(200000, 600000);
        homeTeam.money = (homeTeam.money || 0) + prize;
        awayTeam.money = (awayTeam.money || 0) + prize * 0.8;

        // News about suspensions
        suspensions.forEach(s => {
          if (s.team.id === state.myTeamId) {
            state.news.push(`🚨 ${s.player.name} está SUSPENSO para o próximo jogo (${s.reason})!`);
          }
        });

        const allResults = [{
          homeId: myMatch.home, awayId: myMatch.away,
          homeName: homeTeam.name, awayName: awayTeam.name,
          homeBadge: homeTeam.badge, awayBadge: awayTeam.badge,
          homeGoals: myResult.homeGoals, awayGoals: myResult.awayGoals,
        }, ...otherResults];

        UI.showRoundResults(allResults, state.myTeamId, suspensions, () => resolve());
      });
    });
  } else {
    UI.showModal('modal-match');
    UI.$('match-result-summary').classList.remove('hidden');
    UI.$('match-home-side').innerHTML = '<div style="font-size:40px">💤</div><div style="font-size:12px">Folga</div>';
    UI.$('match-away-side').innerHTML = '';
    UI.$('anim-score-home').textContent = '';
    UI.$('anim-score-away').textContent = '';
    UI.$('match-progress-bar').style.width = '100%';
    UI.$('match-minute').textContent = 'FT';
    UI.$('match-events-log').innerHTML = '<div style="color:var(--c-muted);font-size:13px;padding:8px">Folga nesta rodada.</div>';
    UI.showRoundResults(otherResults, state.myTeamId, [], () => {});
    await new Promise(r => { UI.$('btn-close-match').onclick = () => { UI.hideModal('modal-match'); r(); }; });
  }

  // Advance round
  state.currentRound++;

  // Wages every 4 rounds
  if (state.currentRound % 4 === 0) {
    const myTeam = state.teams.find(t => t.id === state.myTeamId);
    const wages = myTeam.squad.reduce((s, p) => s + (p.salary || 0), 0);
    myTeam.money = Math.max(0, (myTeam.money || 0) - wages);
    state.financeHistory.push({ label: `Folha Salários (Rod. ${state.currentRound})`, amount: -wages });
  }

  // Status news
  const myTeam = state.teams.find(t => t.id === state.myTeamId);
  const pos = UI.getMyPosition(state);
  if (state.currentRound % 5 === 0) {
    state.news.push(`📊 Após ${state.currentRound} rodadas, ${myTeam.name} está em ${pos}º lugar.`);
  }

  myTeam.morale = clamp((myTeam.morale || 75) + GameData.rnd(-5, 8), 30, 100);
  Market.refreshMarket(state);

  // Auto local cache + show save button pulse
  saveLocal();

  isPlaying = false;
  UI.$('btn-play-round').disabled = false;
  refreshAllUI();
}

// ─────────── SEASON END ───────────
function endSeason() {
  const myTeam = state.teams.find(t => t.id === state.myTeamId);
  const pos = UI.getMyPosition(state);
  const prize = Engine.leaguePrizeMoney(pos);
  myTeam.money = (myTeam.money || 0) + prize;
  state.financeHistory.push({ label: `Prêmio Brasileirão (${pos}º)`, amount: prize });
  // Reset card counts for new season
  state.teams.forEach(t => {
    (t.squad || []).forEach(p => {
      p.cards = {};
      p.suspended = false;
      p.yellowsThisMatch = 0;
    });
  });
  saveLocal();
  UI.showSeasonEnd(state, () => newSeason());
}

function newSeason() {
  state.season++;
  state.currentRound = 0;
  state.news = [`🏟️ Temporada ${state.season} começou!`];
  state.teams.forEach(t => {
    t.points = 0; t.wins = 0; t.draws = 0; t.losses = 0;
    t.goalsFor = 0; t.goalsAgainst = 0;
  });
  const myTeam = state.teams.find(t => t.id === state.myTeamId);
  const serieTeams = state.teams.filter(t => t.serie === myTeam.serie).map(t => t.id);
  state.schedule = GameData.generateLeagueSchedule(serieTeams);
  state.copa = GameData.generateCopaBracket(state.teams.map(t => t.id));
  saveLocal();
  launchDashboard();
}

// ─────────── BUY / SELL ───────────
function onBuyPlayer(pid) {
  const res = Market.buyPlayer(state, pid);
  if (res.ok) {
    state.financeHistory.push({ label: `Contratação: ${res.player.name}`, amount: -res.player.value });
    saveLocal();
    UI.showToast(res.msg, 'success');
    UI.renderMarket(state, marketPos, marketSearch);
    UI.updateTopBar(state);
  } else {
    UI.showToast(res.msg, 'error');
  }
}

function onSellPlayer(pid) {
  const res = Market.sellPlayer(state, pid);
  if (res.ok) {
    state.financeHistory.push({ label: `Venda de jogador`, amount: res.value || 0 });
    saveLocal();
    UI.showToast(res.msg, 'success');
    UI.renderSquad(state);
    UI.updateTopBar(state);
  } else {
    UI.showToast(res.msg, 'error');
  }
}

window.App = { onBuyPlayer, onSellPlayer };

// ─────────── INIT ───────────
function init() {
  UI.initParticles();

  // Menu buttons
  document.getElementById('btn-new-game').onclick = () => UI.setScreen('screen-select-team');
  document.getElementById('btn-load-game').onclick = () => {
    // Show options: local cache or code
    const local = loadLocal();
    if (local) {
      // Offer both options
      showContinueOptions(local);
    } else {
      showLoadCodeModal();
    }
  };
  document.getElementById('btn-about').onclick = () => {
    UI.showToast('BrasFoot Pro v2.0 · Use o código de save para jogar em qualquer device!', 'info', 4000);
  };

  // Team selection
  UI.renderTeamSelector(GameData.TEAMS_DATA, teamFilter, teamSearch, (id) => startNewGame(id));
  document.getElementById('btn-back-menu').onclick = () => UI.setScreen('screen-menu');
  document.getElementById('team-search').oninput = (e) => {
    teamSearch = e.target.value;
    UI.renderTeamSelector(GameData.TEAMS_DATA, teamFilter, teamSearch, (id) => startNewGame(id));
  };
  document.querySelectorAll('.filter-tab').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      teamFilter = btn.dataset.serie;
      UI.renderTeamSelector(GameData.TEAMS_DATA, teamFilter, teamSearch, (id) => startNewGame(id));
    };
  });

  // Bottom nav
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  // Play round
  document.getElementById('btn-play-round').onclick = playRound;

  // Save code button (in top bar)
  const saveBtn = document.getElementById('btn-save-code');
  if (saveBtn) saveBtn.onclick = () => {
    if (!state) return;
    const code = generateSaveCode();
    if (code) showSaveCodeModal(code);
    else UI.showToast('Erro ao gerar código de save', 'error');
  };

  // Championship sub-tabs
  document.querySelectorAll('.champ-tab').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.champ-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      champTab = btn.dataset.champ;
      UI.renderChampionship(state, champTab);
    };
  });

  // Market filters
  document.querySelectorAll('.mf-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.mf-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      marketPos = btn.dataset.pos;
      if (state) UI.renderMarket(state, marketPos, marketSearch);
    };
  });
  document.getElementById('market-search').oninput = (e) => {
    marketSearch = e.target.value;
    if (state) UI.renderMarket(state, marketPos, marketSearch);
  };

  // Player modal
  document.getElementById('close-player-modal').onclick = () => UI.hideModal('modal-player');
  document.getElementById('modal-player').onclick = (e) => {
    if (e.target === document.getElementById('modal-player')) UI.hideModal('modal-player');
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state) saveLocal();
  });
}

function showContinueOptions(localSave) {
  let modal = document.getElementById('modal-continue-opts');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-continue-opts';
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-inner" style="padding:24px;max-width:380px;text-align:center">
        <h3 style="font-size:18px;font-weight:800;margin-bottom:6px">📂 Continuar Jogo</h3>
        <p style="font-size:12px;color:var(--c-muted);margin-bottom:20px">Como deseja carregar o jogo?</p>
        <div style="display:flex;flex-direction:column;gap:10px">
          <button class="btn-primary" id="btn-continue-local">💻 Jogo salvo neste dispositivo</button>
          <button class="btn-secondary" id="btn-continue-code">🔑 Usar Código de Save</button>
          <button class="btn-ghost" id="btn-cancel-continue">Cancelar</button>
        </div>
      </div>`;
    document.getElementById('app').appendChild(modal);
  }
  modal.classList.remove('hidden');
  document.getElementById('btn-continue-local').onclick = () => {
    modal.classList.add('hidden');
    applyLoadedState(localSave);
    launchDashboard();
    UI.showToast('Jogo carregado! ✅', 'success');
  };
  document.getElementById('btn-continue-code').onclick = () => {
    modal.classList.add('hidden');
    showLoadCodeModal();
  };
  document.getElementById('btn-cancel-continue').onclick = () => modal.classList.add('hidden');
  modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();
