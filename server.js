/* =========================================================
   Servidor do site — Maiores Times do Eixo MG / SP / RJ

   - Serve o front end (pasta public) e a API REST do JSON Server (db/db.json)
   - GET /api/tabela: tabela do Brasileirão Série A
       • busca na football-data.org usando a chave FOOTBALL_DATA_KEY
         (variável de ambiente — a chave nunca vai para o navegador)
       • guarda a resposta em cache por 10 minutos
       • se não houver chave ou a API falhar, devolve a última tabela salva no db.json
   ========================================================= */

const fs = require('fs');
const path = require('path');
const jsonServer = require('json-server');

// Lê um arquivo .env local (opcional) — no Render a chave vem das variáveis de ambiente
const arquivoEnv = path.join(__dirname, '.env');
if (fs.existsSync(arquivoEnv)) {
  fs.readFileSync(arquivoEnv, 'utf8').split(/\r?\n/).forEach(linha => {
    const achado = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (achado && !process.env[achado[1]]) process.env[achado[1]] = achado[2].replace(/^["']|["']$/g, '');
  });
}

const PORTA = process.env.PORT || 3000;
const CHAVE = process.env.FOOTBALL_DATA_KEY || '';
const URL_API = process.env.FOOTBALL_DATA_URL || 'https://api.football-data.org/v4/competitions/BSA/standings';
const CACHE_MS = 10 * 60 * 1000;
const ARQUIVO_DB = path.join(__dirname, 'db', 'db.json');

const server = jsonServer.create();
const router = jsonServer.router(ARQUIVO_DB);
server.use(jsonServer.defaults({ static: path.join(__dirname, 'public') }));

let cache = null; // { quando, dados }

function normalizar(texto) {
  return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Liga cada linha da tabela a um time do site (campo "nomesApi" de cada time no db.json)
function ligarAosTimes(linhas) {
  const times = router.db.get('times').value();
  return linhas.map(linha => {
    const nome = normalizar(`${linha.nome} ${linha.nomeCurto || ''}`);
    const time = times.find(t => (t.nomesApi || []).some(chave => nome.includes(normalizar(chave))));
    return { ...linha, timeId: time ? time.id : null };
  });
}

// Tabela salva no db.json (plano B)
function tabelaSalva(motivo) {
  const salva = router.db.get('tabelaBrasileirao').value();
  return {
    aoVivo: false,
    motivo,
    competicao: salva.competicao,
    fonte: salva.fonte,
    atualizadoEm: salva.atualizadoEm,
    rodada: salva.rodada,
    tabela: ligarAosTimes(salva.tabela)
  };
}

async function buscarTabelaAoVivo() {
  const resposta = await fetch(URL_API, { headers: { 'X-Auth-Token': CHAVE } });
  if (!resposta.ok) throw new Error(`football-data.org respondeu ${resposta.status}`);
  const json = await resposta.json();
  const total = (json.standings || []).find(s => s.type === 'TOTAL');
  if (!total) throw new Error('Resposta sem tabela TOTAL');

  return {
    aoVivo: true,
    competicao: `${json.competition?.name || 'Brasileirão Série A'} ${json.season?.startDate?.slice(0, 4) || ''}`.trim(),
    fonte: 'football-data.org',
    atualizadoEm: new Date().toISOString(),
    rodada: json.season?.currentMatchday || null,
    tabela: ligarAosTimes(total.table.map(l => ({
      posicao: l.position,
      nome: l.team.shortName || l.team.name,
      nomeCurto: l.team.name,
      escudo: l.team.crest,
      jogos: l.playedGames,
      vitorias: l.won,
      empates: l.draw,
      derrotas: l.lost,
      golsPro: l.goalsFor,
      golsContra: l.goalsAgainst,
      saldo: l.goalDifference,
      pontos: l.points
    })))
  };
}

server.get('/api/tabela', async (req, res) => {
  if (!CHAVE) {
    return res.json(tabelaSalva('Chave FOOTBALL_DATA_KEY não configurada'));
  }
  if (cache && Date.now() - cache.quando < CACHE_MS) {
    return res.json(cache.dados);
  }
  try {
    const dados = await buscarTabelaAoVivo();
    cache = { quando: Date.now(), dados };
    res.json(dados);
  } catch (erro) {
    console.error('Erro ao buscar a tabela:', erro.message);
    // Se já houve uma resposta ao vivo, ela é melhor que a tabela salva
    res.json(cache ? { ...cache.dados, motivo: 'Usando a última resposta da API' } : tabelaSalva(erro.message));
  }
});

server.use(router);

server.listen(PORTA, '0.0.0.0', () => {
  console.log(`Site no ar em http://localhost:${PORTA}`);
  console.log(CHAVE ? 'Tabela do Brasileirão: ao vivo (football-data.org)' : 'Tabela do Brasileirão: dados salvos (configure FOOTBALL_DATA_KEY para ao vivo)');
});
