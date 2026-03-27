/* =====================================================
   BrasFoot Pro - data.js
   All Brazilian teams (Série A + B) + player generator
   ===================================================== */

'use strict';

// ───────────── HELPERS ─────────────
function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function fmt(n) {
  if (n >= 1e6) return 'R$ ' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return 'R$ ' + (n / 1e3).toFixed(0) + 'K';
  return 'R$ ' + n;
}
window.fmt = fmt;

// ───────────── TEAMS DATA ─────────────
const TEAMS_DATA = [
  // SÉRIE A (20 teams)
  { id:'flamengo',     name:'Flamengo',           city:'Rio de Janeiro', state:'RJ', serie:'A', badge:'🔴⚫', color:'#e32526', strength:90 },
  { id:'palmeiras',    name:'Palmeiras',           city:'São Paulo',      state:'SP', serie:'A', badge:'💚',   color:'#006633', strength:89 },
  { id:'fluminense',   name:'Fluminense',          city:'Rio de Janeiro', state:'RJ', serie:'A', badge:'🔴🟢⚪', color:'#8B0000', strength:83 },
  { id:'atletico_mg',  name:'Atlético Mineiro',    city:'Belo Horizonte', state:'MG', serie:'A', badge:'⚫⚪', color:'#333333', strength:87 },
  { id:'corinthians',  name:'Corinthians',         city:'São Paulo',      state:'SP', serie:'A', badge:'⚪⚫', color:'#000000', strength:82 },
  { id:'sao_paulo',    name:'São Paulo',           city:'São Paulo',      state:'SP', serie:'A', badge:'🔴⚫⚪', color:'#e20713', strength:81 },
  { id:'gremio',       name:'Grêmio',              city:'Porto Alegre',   state:'RS', serie:'A', badge:'🔵⚫⚪', color:'#0048a0', strength:80 },
  { id:'internacional',name:'Internacional',       city:'Porto Alegre',   state:'RS', serie:'A', badge:'🔴⚪', color:'#cc0000', strength:82 },
  { id:'botafogo',     name:'Botafogo',            city:'Rio de Janeiro', state:'RJ', serie:'A', badge:'⚫⚪', color:'#000000', strength:80 },
  { id:'bragantino',   name:'RB Bragantino',       city:'Bragança Paulista',state:'SP',serie:'A',badge:'🔴⚪', color:'#e30000', strength:78 },
  { id:'athletico',    name:'Athletico Paranaense', city:'Curitiba',      state:'PR', serie:'A', badge:'🔴⚫', color:'#cc0000', strength:79 },
  { id:'vasco',        name:'Vasco da Gama',       city:'Rio de Janeiro', state:'RJ', serie:'A', badge:'⚫⚪', color:'#000000', strength:76 },
  { id:'cruzeiro',     name:'Cruzeiro',            city:'Belo Horizonte', state:'MG', serie:'A', badge:'🔵⚪', color:'#003087', strength:77 },
  { id:'bahia',        name:'Bahia',               city:'Salvador',       state:'BA', serie:'A', badge:'🔵🔴', color:'#003087', strength:74 },
  { id:'fortaleza',    name:'Fortaleza',           city:'Fortaleza',      state:'CE', serie:'A', badge:'🔵🔴', color:'#003087', strength:74 },
  { id:'coritiba',     name:'Coritiba',            city:'Curitiba',       state:'PR', serie:'A', badge:'🟢⚪', color:'#006600', strength:70 },
  { id:'goias',        name:'Goiás',               city:'Goiânia',        state:'GO', serie:'A', badge:'🟢⚪', color:'#007a33', strength:69 },
  { id:'cuiaba',       name:'Cuiabá',              city:'Cuiabá',         state:'MT', serie:'A', badge:'🟡🟢', color:'#e6b800', strength:68 },
  { id:'america_mg',   name:'América Mineiro',     city:'Belo Horizonte', state:'MG', serie:'A', badge:'🟢⚫', color:'#00511e', strength:67 },
  { id:'sport',        name:'Sport Recife',        city:'Recife',         state:'PE', serie:'A', badge:'🔴⚫', color:'#cc0000', strength:66 },

  // SÉRIE B (20 teams)
  { id:'avai',         name:'Avaí',                city:'Florianópolis',  state:'SC', serie:'B', badge:'🔵⚪', color:'#003399', strength:63 },
  { id:'chapecoense', name:'Chapecoense',          city:'Chapecó',        state:'SC', serie:'B', badge:'🟢⚪', color:'#00843d', strength:62 },
  { id:'ceara',        name:'Ceará',               city:'Fortaleza',      state:'CE', serie:'B', badge:'⚫⚪', color:'#000000', strength:65 },
  { id:'santos',       name:'Santos',              city:'Santos',         state:'SP', serie:'B', badge:'⚫⚪', color:'#000000', strength:72 },
  { id:'criciuma',     name:'Criciúma',            city:'Criciúma',       state:'SC', serie:'B', badge:'🟡⚫', color:'#f0b400', strength:61 },
  { id:'abc',          name:'ABC',                 city:'Natal',          state:'RN', serie:'B', badge:'🔴⚫⚪', color:'#cc0000', strength:58 },
  { id:'amazonas',     name:'Amazonas FC',         city:'Manaus',         state:'AM', serie:'B', badge:'🟡🔵', color:'#f4c300', strength:57 },
  { id:'aparecidense', name:'Aparecidense',        city:'Aparecida de Goiânia',state:'GO',serie:'B',badge:'🟢🔴',color:'#007a33',strength:55 },
  { id:'guarani',      name:'Guarani',             city:'Campinas',       state:'SP', serie:'B', badge:'🟢⚪', color:'#007a33', strength:60 },
  { id:'ituano',       name:'Ituano',              city:'Itu',            state:'SP', serie:'B', badge:'🔴⚪', color:'#c8102e', strength:59 },
  { id:'juventude',    name:'Juventude',           city:'Caxias do Sul',  state:'RS', serie:'B', badge:'🟢⚪', color:'#008000', strength:62 },
  { id:'mirassol',     name:'Mirassol',            city:'Mirassol',       state:'SP', serie:'B', badge:'🟡🔵', color:'#FFD700', strength:58 },
  { id:'novorizontino',name:'Novorizontino',       city:'Novo Horizonte', state:'SP', serie:'B', badge:'🔵⚪', color:'#003087', strength:57 },
  { id:'operario',     name:'Operário PR',         city:'Ponta Grossa',   state:'PR', serie:'B', badge:'⚫⚪', color:'#000000', strength:60 },
  { id:'ponte_preta',  name:'Ponte Preta',         city:'Campinas',       state:'SP', serie:'B', badge:'⚫⚪', color:'#000000', strength:63 },
  { id:'sampaio',      name:'Sampaio Corrêa',      city:'São Luís',       state:'MA', serie:'B', badge:'🔵🔴', color:'#003087', strength:56 },
  { id:'botafogo_sp',  name:'Botafogo SP',         city:'Ribeirão Preto', state:'SP', serie:'B', badge:'⚫⚪', color:'#000000', strength:58 },
  { id:'tombense',     name:'Tombense',            city:'Tombos',         state:'MG', serie:'B', badge:'🔵⚫', color:'#003087', strength:55 },
  { id:'vila_nova',    name:'Vila Nova',           city:'Goiânia',        state:'GO', serie:'B', badge:'🔴⚪', color:'#cc0000', strength:57 },
  { id:'paysandu',     name:'Paysandu',            city:'Belém',          state:'PA', serie:'B', badge:'🔵🔴', color:'#003087', strength:60 },
];

// ───────────── PLAYER NAMES ─────────────
const FIRST_NAMES = [
  'Gabriel','Lucas','Matheus','Felipe','Rafael','Anderson',
  'Pedro','João','Bruno','Rodrigo','Diego','Carlos','Victor',
  'Alexandre','Marcelo','Fernando','Leandro','Eduardo','Gustavo',
  'Alan','Thiago','Willian','Everton','Renato','Pablo','Caio',
  'Arthur','Léo','Vinicius','Danilo','Yago','Luan','Douglas',
  'Patrick','Wesley','Sandro','Adriano','Paulo','Marco','Júnior'
];

const LAST_NAMES = [
  'Silva','Santos','Oliveira','Ferreira','Lima','Souza',
  'Costa','Rodrigues','Alves','Nascimento','Gomes','Martins',
  'Pereira','Araújo','Ribeiro','Carvalho','Barros','Moura',
  'Moraes','Cardoso','Nunes','Dias','Castro','Cunha','Pinto',
  'Cavalcanti','Gonçalves','Rocha','Teixeira','Azevedo','Melo',
  'Barbosa','Monteiro','Lopes','Mendes','Andrade','Freitas',
  'Almeida','Ramos','Fernandes','Figueiredo','Borges','Machado'
];

const POSITIONS = ['GOL','ZAG','ZAG','LAT','LAT','MEI','MEI','MEI','ATA','ATA','ATA'];

function playerName() {
  const f = pick(FIRST_NAMES);
  const l = pick(LAST_NAMES);
  // Sometimes just last name like Brazilian players
  return Math.random() > 0.4 ? l : f + ' ' + l;
}

function genAttr(base) {
  // base is 0-100 player strength
  const s = base;
  return {
    vel:  clamp(rnd(s-15, s+10), 30, 99),
    fis:  clamp(rnd(s-15, s+10), 30, 99),
    tec:  clamp(rnd(s-12, s+12), 30, 99),
    dri:  clamp(rnd(s-15, s+12), 30, 99),
    pas:  clamp(rnd(s-12, s+8),  30, 99),
    fin:  clamp(rnd(s-18, s+15), 20, 99),
    def:  clamp(rnd(s-15, s+10), 20, 99),
    gol:  clamp(rnd(s-20, s+20), 20, 99),
  };
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
window.clamp = clamp;

function calcOvr(pos, attr) {
  if (pos === 'GOL') return Math.round((attr.gol*0.5 + attr.fis*0.2 + attr.tec*0.15 + attr.pas*0.15));
  if (pos === 'ZAG') return Math.round((attr.def*0.45 + attr.fis*0.25 + attr.tec*0.15 + attr.pas*0.15));
  if (pos === 'LAT') return Math.round((attr.def*0.3 + attr.vel*0.25 + attr.pas*0.25 + attr.tec*0.2));
  if (pos === 'MEI') return Math.round((attr.pas*0.35 + attr.tec*0.25 + attr.dri*0.2 + attr.vel*0.2));
  return Math.round((attr.fin*0.4 + attr.dri*0.25 + attr.vel*0.2 + attr.tec*0.15)); // ATA
}

function playerValue(ovr) {
  if (ovr >= 85) return rnd(20e6, 80e6);
  if (ovr >= 78) return rnd(8e6, 20e6);
  if (ovr >= 70) return rnd(2e6, 8e6);
  if (ovr >= 62) return rnd(500e3, 2e6);
  return rnd(100e3, 500e3);
}

function genPlayer(teamId, teamStrength, forcedPos) {
  const pos = forcedPos || pick(POSITIONS);
  const quality = clamp(rnd(teamStrength - 15, teamStrength + 5), 45, 99);
  const attr = genAttr(quality);
  const ovr = calcOvr(pos, attr);
  const age = rnd(17, 36);
  const salary = Math.round(playerValue(ovr) * 0.03 / 12);
  return {
    id: Math.random().toString(36).substr(2,9),
    name: playerName(),
    pos,
    age,
    ovr: clamp(ovr, 45, 99),
    attr,
    teamId,
    value: playerValue(ovr),
    salary,
    morale: rnd(60, 100),
    goals: 0,
    assists: 0,
    matches: 0,
    nationality: '🇧🇷',
  };
}

// Ensure each team has a proper squad structure
function genSquad(teamId, strength) {
  const squad = [];
  const structure = [
    {pos:'GOL', count:3},
    {pos:'ZAG', count:4},
    {pos:'LAT', count:4},
    {pos:'MEI', count:5},
    {pos:'ATA', count:4},
  ];
  structure.forEach(s => {
    for (let i = 0; i < s.count; i++) {
      squad.push(genPlayer(teamId, strength, s.pos));
    }
  });
  return squad;
}

// Build all teams with squads
function buildTeams() {
  return TEAMS_DATA.map(t => ({
    ...t,
    squad: genSquad(t.id, t.strength),
    money: t.serie === 'A' ? rnd(10e6, 50e6) : rnd(2e6, 15e6),
    fans: t.serie === 'A' ? rnd(10000, 100000) : rnd(1000, 20000),
    stadium: t.serie === 'A' ? rnd(30000, 80000) : rnd(10000, 30000),
    wages: 0,
    points: 0, wins: 0, draws: 0, losses: 0,
    goalsFor: 0, goalsAgainst: 0,
    matchHistory: [],
  }));
}

// ───────────── FREE AGENTS / MARKET ─────────────
function buildFreeAgents() {
  const agents = [];
  for (let i = 0; i < 60; i++) {
    const pos = pick(['GOL','ZAG','LAT','MEI','ATA']);
    const strength = rnd(50, 85);
    const attr = genAttr(strength);
    const ovr = calcOvr(pos, attr);
    agents.push({
      id: 'fa_' + Math.random().toString(36).substr(2,9),
      name: playerName(),
      pos,
      age: rnd(18, 34),
      ovr: clamp(ovr, 45, 95),
      attr,
      teamId: null,
      value: playerValue(ovr),
      salary: Math.round(playerValue(ovr) * 0.03 / 12),
      morale: rnd(70, 100),
      goals: 0, assists: 0, matches: 0,
      nationality: '🇧🇷',
      isFreeAgent: true,
    });
  }
  return agents;
}

// ───────────── SCHEDULE GENERATION ─────────────
// Round-robin for 20 teams = 38 rounds
function generateLeagueSchedule(teamIds) {
  const teams = [...teamIds];
  if (teams.length % 2 !== 0) teams.push(null); // bye
  const n = teams.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const round = [];
    for (let i = 0; i < n / 2; i++) {
      const home = teams[i];
      const away = teams[n - 1 - i];
      if (home !== null && away !== null) {
        round.push({ home, away, played: false, homeGoals: null, awayGoals: null });
      }
    }
    rounds.push(round);
    // Rotate (keep first fixed)
    teams.splice(1, 0, teams.pop());
  }
  // Second leg (swap home/away)
  const secondLeg = rounds.map(round =>
    round.map(m => ({ home: m.away, away: m.home, played: false, homeGoals: null, awayGoals: null }))
  );
  return [...rounds, ...secondLeg];
}

// Copa do Brasil - 64 teams bracket (simplified with our 40 teams + CPU fillers)
function generateCopaBracket(teamIds) {
  // Fill to 64
  const teams = [...teamIds];
  const cpuFill = ['Náutico','CSA','Figueirense','Remo','Londrina','Brusque',
    'CRB','Vila Isabel','CSE','Confiança','Manauara','Jacuipense',
    'Altos','Tombense','Patrocinense','Juazeirense','Madureira','Campinense',
    'Potiguar','Treze','Botafogo-PB','Ferroviário','Imperatriz','Floresta'];
  let id = 1;
  while (teams.length < 64 && cpuFill.length > 0) {
    teams.push('cpu_' + (id++) + '_' + cpuFill.shift());
  }
  // Shuffle and pair
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [teams[i], teams[j]] = [teams[j], teams[i]];
  }
  const matches = [];
  for (let i = 0; i < teams.length; i += 2) {
    matches.push({
      id: 'copa_' + i,
      home: teams[i], away: teams[i+1],
      played: false, homeGoals: null, awayGoals: null,
      winner: null, round: 1
    });
  }
  return { round: 1, matches, maxRounds: 6 }; // R1,R2,R3,Oitavas,Quartas,Semi,Final
}

// ───────────── EXPORTS ─────────────
window.GameData = {
  TEAMS_DATA,
  buildTeams,
  buildFreeAgents,
  generateLeagueSchedule,
  generateCopaBracket,
  rnd,
  pick,
  fmt,
  genPlayer,
  calcOvr,
  playerValue,
  clamp,
};
