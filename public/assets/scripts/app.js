/* =========================================================
   Maiores Times do Eixo MG / SP / RJ
   Autor: Mauricio Benevenuto Camargos Leroy
   Os dados agora vêm do JSON Server (db/db.json) via Fetch API.
   Este arquivo atende index.html, detalhes.html, cadastro_times.html e favoritos.html.
   Depende do assets/js/login.js (usuarioCorrente, usuarioEstaLogado, logoutUser).
   ========================================================= */

// Endereço da API RESTful disponibilizada pelo JSON Server
// Endereço relativo: funciona no seu computador (localhost:3000) e no site publicado (Render)
const API_URL = '';
const URL_TIMES = `${API_URL}/times`;

/* ---------- utilidades ---------- */

// Imagem reserva: se a foto não existir, mostra o escudo do clube
function fallback(img, escudo) {
  img.onerror = null;
  img.src = escudo;
  img.classList.add('img-reserva');
}

function mostrarMensagem(elemento, titulo, texto) {
  elemento.innerHTML = `
    <div class="mensagem text-center py-5">
      <h1 class="h3">${titulo}</h1>
      <p>${texto}</p>
      <a href="index.html" class="btn btn-success">Voltar para o início</a>
    </div>`;
}

// Menu "Times" do cabeçalho (usado nas três páginas)
function montarMenu(times) {
  const menu = document.getElementById('menu-times');
  if (!menu) return;
  const estados = [...new Set(times.map(t => t.estado))];
  menu.innerHTML = estados.map(e => `
    <li><h6 class="dropdown-header">${e}</h6></li>
    ${times.filter(t => t.estado === e).map(t =>
      `<li><a class="dropdown-item" href="detalhes.html?id=${t.id}">${t.nome}</a></li>`).join('')}
  `).join('<li><hr class="dropdown-divider"></li>');
}

/* =========================================================
   Login: área do usuário no cabeçalho (todas as páginas)
   Usa o usuarioCorrente lido do sessionStorage pelo login.js
   ========================================================= */

function urlLogin() {
  const destino = window.location.pathname + window.location.search;
  return `${LOGIN_URL}?destino=${encodeURIComponent(destino)}`;
}

function montarAreaLogin() {
  // Menu: "Meus Favoritos" só para quem está logado; "Cadastro de times" só para administradores
  document.getElementById('menu-favoritos')?.classList.toggle('d-none', !usuarioEstaLogado());
  document.getElementById('menu-cadastro')?.classList.toggle('d-none', !usuarioEhAdmin());

  const area = document.getElementById('area-login');
  if (!area) return;

  if (usuarioEstaLogado()) {
    const primeiroNome = usuarioCorrente.nome.split(' ')[0];
    area.innerHTML = `
      <span class="saudacao">Olá, <strong>${primeiroNome}</strong></span>
      <span class="separador" aria-hidden="true">|</span>
      <a href="#" id="link-sair" class="link-login">Sair</a>`;
    document.getElementById('link-sair').addEventListener('click', ev => {
      ev.preventDefault();
      logoutUser();
    });
  } else {
    area.innerHTML = `<a href="${urlLogin()}" class="btn btn-sm btn-warning fw-semibold">Entrar</a>`;
  }
}

// Aviso rápido no canto da tela
function mostrarAviso(html) {
  let aviso = document.getElementById('aviso-flutuante');
  if (!aviso) {
    aviso = document.createElement('div');
    aviso.id = 'aviso-flutuante';
    aviso.className = 'aviso-flutuante';
    aviso.setAttribute('role', 'status');
    document.body.appendChild(aviso);
  }
  aviso.innerHTML = html;
  aviso.classList.add('visivel');
  clearTimeout(aviso.timer);
  aviso.timer = setTimeout(() => aviso.classList.remove('visivel'), 4000);
}

/* =========================================================
   Favoritos por usuário (localStorage, chave favoritos_<idDoUsuario>)
   ========================================================= */

function chaveFavoritos() {
  return `favoritos_${usuarioCorrente.id}`;
}

// Retorna o array de ids favoritados do usuário logado, ex.: [3, 7, 11]
function lerFavoritos() {
  if (!usuarioEstaLogado()) return [];
  try {
    return JSON.parse(localStorage.getItem(chaveFavoritos())) || [];
  } catch (erro) {
    return [];
  }
}

function salvarFavoritos(ids) {
  localStorage.setItem(chaveFavoritos(), JSON.stringify(ids));
}

function ehFavorito(id) {
  return lerFavoritos().includes(Number(id));
}

// Marca ou desmarca o time; retorna true se ficou favoritado
function alternarFavorito(id) {
  const numero = Number(id);
  const favoritos = lerFavoritos();
  const posicao = favoritos.indexOf(numero);
  if (posicao === -1) {
    favoritos.push(numero);
  } else {
    favoritos.splice(posicao, 1);
  }
  salvarFavoritos(favoritos);
  return posicao === -1;
}

// Atualiza a aparência do card conforme o estado de favorito
function marcarCard(card, favoritado) {
  const artigo = card.querySelector('.card-time');
  const botao = card.querySelector('.btn-favorito');
  artigo.classList.toggle('favoritado', favoritado);
  botao.classList.toggle('ativo', favoritado);
  botao.setAttribute('aria-pressed', favoritado);
  botao.title = favoritado ? 'Remover dos favoritos' : 'Favoritar';
  botao.querySelector('.icone').textContent = favoritado ? '♥' : '♡';
}

// Trata o clique no coração de qualquer grade de cards
function tratarCliqueFavorito(ev, aoMudar) {
  const botao = ev.target.closest('.btn-favorito');
  if (!botao) return;
  ev.preventDefault();

  // Recurso bloqueado para quem não está logado
  if (!usuarioEstaLogado()) {
    mostrarAviso(`Faça login para favoritar times. <a href="${urlLogin()}">Entrar</a>`);
    return;
  }

  const card = botao.closest('.col');
  const nome = card.querySelector('.card-title').textContent;
  const ficou = alternarFavorito(botao.dataset.id);
  marcarCard(card, ficou);
  mostrarAviso(ficou ? `<strong>${nome}</strong> foi adicionado aos seus favoritos.`
                     : `<strong>${nome}</strong> saiu dos seus favoritos.`);
  if (aoMudar) aoMudar();
}

/* =========================================================
   index.html — Home
   ========================================================= */

let todosOsTimes = [];

// Busca todos os itens no JSON Server e retorna um array
async function fetchItems() {
  const resposta = await fetch(URL_TIMES);
  if (!resposta.ok) {
    throw new Error('Erro HTTP: ' + resposta.status);
  }
  return await resposta.json();
}

// Cria e retorna o elemento do card de um time
function createCard(item) {
  const coluna = document.createElement('div');
  coluna.className = 'col';
  coluna.innerHTML = `
    <article class="card h-100 card-time">
      <button type="button" class="btn-favorito" data-id="${item.id}" aria-pressed="false" title="Favoritar">
        <span class="icone" aria-hidden="true">♡</span><span class="visually-hidden">Favoritar ${item.nome}</span>
      </button>
      <span class="selo-favorito">Favorito</span>
      <a href="detalhes.html?id=${item.id}" class="card-topo">
        <img src="${item.imagem}" class="card-escudo" alt="Escudo do ${item.nome}">
      </a>
      <div class="card-body d-flex flex-column">
        <span class="etiqueta-estado">${item.estado}</span>
        <h3 class="card-title h5"><a href="detalhes.html?id=${item.id}">${item.nome}</a></h3>
        <span class="badge-categoria">${item.categoria}</span>
        <p class="card-text">${item.descricaoCurta}</p>
        <ul class="list-unstyled dados-mini mt-auto">
          <li><span>Fundação</span>${item.fundacao}</li>
          <li><span>Torcida</span>${item.torcida}</li>
        </ul>
      </div>
      <div class="card-footer bg-transparent border-0 pt-0 pb-3">
        <a href="detalhes.html?id=${item.id}" class="btn btn-outline-success btn-sm w-100">Ver detalhes</a>
      </div>
    </article>`;
  marcarCard(coluna, ehFavorito(item.id));
  return coluna;
}

// Limpa a lista e adiciona os cards na tela
function renderCards(items) {
  const grade = document.getElementById('grade-times');
  grade.innerHTML = '';

  if (items.length === 0) {
    grade.innerHTML = '<p class="text-muted">Nenhum time encontrado.</p>';
  }
  items.forEach(item => grade.appendChild(createCard(item)));

  const contador = document.getElementById('contador-times');
  if (contador) contador.textContent = `${items.length} clube${items.length !== 1 ? 's' : ''}`;
}

// Carrossel com os times marcados como destaque
function montarCarrossel(times) {
  const indicadores = document.getElementById('carrossel-indicadores');
  const itens = document.getElementById('carrossel-itens');
  if (!itens) return;

  const destaques = times.filter(t => t.destaque);

  indicadores.innerHTML = destaques.map((t, i) => `
    <button type="button" data-bs-target="#carrosselDestaques" data-bs-slide-to="${i}"
      ${i === 0 ? 'class="active" aria-current="true"' : ''} aria-label="${t.nome}"></button>
  `).join('');

  itens.innerHTML = destaques.map((t, i) => `
    <div class="carousel-item ${i === 0 ? 'active' : ''}">
      <img src="${t.imagemPrincipal}" class="d-block w-100 slide-foto" alt="${t.estadio}"
           onerror="this.onerror=null;this.src='assets/img/banner.jpg'">
      <div class="slide-sombra"></div>
      <a href="detalhes.html?id=${t.id}" class="slide-link" aria-label="Ver detalhes do ${t.nome}"></a>
      <div class="carousel-caption slide-legenda text-start">
        <img src="${t.imagem}" alt="Escudo do ${t.nome}" class="slide-escudo">
        <div>
          <span class="badge rounded-pill text-bg-warning mb-2">${t.uf} · desde ${t.fundacao}</span>
          <h2 class="slide-titulo"><a href="detalhes.html?id=${t.id}">${t.nome}</a></h2>
          <p class="d-none d-md-block mb-3">${t.descricaoCurta}</p>
          <a href="detalhes.html?id=${t.id}" class="btn btn-sm btn-warning fw-semibold">Ver detalhes</a>
        </div>
      </div>
    </div>
  `).join('');
}

/* ---------- Pesquisa + filtro por estado ---------- */

let estadoAtual = 'todos';
let termoAtual = '';

// Deixa o texto sem acentos e em minúsculas para comparar ("São" casa com "sao")
function normalizar(texto) {
  return String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// O time aparece se o nome (título) ou a descrição tiverem o texto pesquisado
function combinaComPesquisa(time, termo) {
  if (!termo) return true;
  const campos = [time.nome, time.apelido, time.descricaoCurta, time.descricaoCompleta];
  return campos.some(campo => normalizar(campo).includes(termo));
}

function aplicarFiltros() {
  const termo = normalizar(termoAtual);
  const filtrados = todosOsTimes.filter(t =>
    (estadoAtual === 'todos' || t.estado === estadoAtual) && combinaComPesquisa(t, termo));
  renderCards(filtrados);

  const resumo = document.getElementById('resumo-pesquisa');
  if (resumo) {
    resumo.innerHTML = termo
      ? `${filtrados.length} resultado${filtrados.length !== 1 ? 's' : ''} para “<strong>${termoAtual.trim()}</strong>”`
      : '';
  }
}

function montarPesquisa() {
  const form = document.getElementById('form-pesquisa');
  const campo = document.getElementById('campo-pesquisa');
  if (!form) return;

  // Pesquisar: botão ou Enter
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    termoAtual = campo.value;
    aplicarFiltros();
  });

  // Ao limpar o campo (apagando o texto ou no "x" do campo), volta a mostrar todos
  campo.addEventListener('input', () => {
    if (campo.value.trim() === '') {
      termoAtual = '';
      aplicarFiltros();
    }
  });

  document.getElementById('limpar-pesquisa').addEventListener('click', () => {
    campo.value = '';
    termoAtual = '';
    aplicarFiltros();
    campo.focus();
  });
}

// Botões de filtro por estado
function montarFiltros(times) {
  const caixa = document.getElementById('filtros');
  if (!caixa) return;

  const estados = ['todos', ...new Set(times.map(t => t.estado))];
  caixa.innerHTML = estados.map((e, i) => `
    <button type="button" class="btn btn-filtro ${i === 0 ? 'ativo' : ''}" data-estado="${e}">
      ${e === 'todos' ? 'Todos' : e}
    </button>
  `).join('');

  caixa.addEventListener('click', ev => {
    const botao = ev.target.closest('button');
    if (!botao) return;
    caixa.querySelectorAll('button').forEach(b => b.classList.remove('ativo'));
    botao.classList.add('ativo');
    estadoAtual = botao.dataset.estado;
    aplicarFiltros();
  });
}

/* ---------- Tabela do Brasileirão (servidor: /api/tabela) ---------- */

let promessaTabela = null;
let dadosTabela = null;

// Uma única busca por página; se falhar, devolve null e o site segue com os dados do db.json
function buscarTabela() {
  if (!promessaTabela) {
    promessaTabela = fetch(`${API_URL}/api/tabela`)
      .then(r => { if (!r.ok) throw new Error('Erro HTTP: ' + r.status); return r.json(); })
      .catch(erro => { console.error('Tabela indisponível:', erro); return null; });
  }
  return promessaTabela;
}

function dataCurta(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

// Atualiza a "temporada2026" dos times do site com a tabela (ao vivo ou salva)
function aplicarTabelaAosTimes(times, dados) {
  if (!dados) return;
  dados.tabela.filter(l => l.timeId).forEach(l => {
    const time = times.find(t => t.id === l.timeId);
    if (!time) return;
    time.temporada2026 = {
      competicao: dados.competicao,
      posicao: l.posicao, pontos: l.pontos, jogos: l.jogos,
      vitorias: l.vitorias, empates: l.empates, derrotas: l.derrotas,
      golsPro: l.golsPro, golsContra: l.golsContra,
      fonte: dados.fonte, atualizadoEm: dados.atualizadoEm, aoVivo: dados.aoVivo
    };
  });
}

function renderTabela(modo = 'todos') {
  const corpo = document.getElementById('corpo-tabela');
  if (!corpo) return;
  if (!dadosTabela) {
    corpo.innerHTML = '<tr><td colspan="10" class="text-muted p-3">Não foi possível carregar a tabela agora.</td></tr>';
    return;
  }

  const total = dadosTabela.tabela.length;
  const linhas = modo === 'site' ? dadosTabela.tabela.filter(l => l.timeId) : dadosTabela.tabela;

  corpo.innerHTML = linhas.map(l => {
    const time = l.timeId ? todosOsTimes.find(t => t.id === l.timeId) : null;
    const escudo = l.escudo || time?.imagem;
    const nome = time
      ? `<a href="detalhes.html?id=${time.id}">${time.nome}</a>`
      : l.nome;
    const z4 = total === 20 && l.posicao >= 17;
    const favorito = time && ehFavorito(time.id) ? ' <span class="coracao-tabela" title="Favorito">♥</span>' : '';
    return `
      <tr class="${time ? 'do-site' : ''} ${z4 ? 'z4' : ''}">
        <td class="text-center pos">${l.posicao}</td>
        <td class="clube">${escudo ? `<img src="${escudo}" alt="" loading="lazy">` : '<span class="sem-escudo"></span>'}${nome}${favorito}</td>
        <td class="text-center fw-bold">${l.pontos}</td>
        <td class="text-center">${l.jogos}</td>
        <td class="text-center">${l.vitorias}</td>
        <td class="text-center d-none d-sm-table-cell">${l.empates}</td>
        <td class="text-center d-none d-sm-table-cell">${l.derrotas}</td>
        <td class="text-center d-none d-md-table-cell">${l.golsPro}</td>
        <td class="text-center d-none d-md-table-cell">${l.golsContra}</td>
        <td class="text-center">${l.saldo > 0 ? '+' : ''}${l.saldo}</td>
      </tr>`;
  }).join('');
}

async function montarTabela() {
  const secao = document.getElementById('tabela');
  if (!secao) return;
  dadosTabela = await buscarTabela();
  renderTabela();
  if (!dadosTabela) return;

  document.getElementById('titulo-tabela').textContent = dadosTabela.competicao;
  document.getElementById('status-tabela').innerHTML = dadosTabela.aoVivo
    ? '· <span class="ao-vivo">● ao vivo</span>'
    : '· dados salvos';
  const quando = dadosTabela.aoVivo
    ? `atualizado em ${dataCurta(dadosTabela.atualizadoEm)} às ${new Date(dadosTabela.atualizadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}`
    : `dados de ${dataCurta(dadosTabela.atualizadoEm)}`;
  document.getElementById('fonte-tabela').textContent =
    `Fonte: ${dadosTabela.fonte} · ${quando}${dadosTabela.rodada ? ` · rodada ${dadosTabela.rodada}` : ''}.`;

  document.getElementById('filtros-tabela').addEventListener('click', ev => {
    const botao = ev.target.closest('button');
    if (!botao) return;
    document.querySelectorAll('#filtros-tabela button').forEach(b => b.classList.remove('ativo'));
    botao.classList.add('ativo');
    renderTabela(botao.dataset.modo);
  });
}

/* ---------- Gráfico com dados dos clubes (Chart.js) ---------- */

// Uma cor fixa por estado (a cor acompanha o estado, não a posição da barra)
const CORES_ESTADO = {
  'Minas Gerais': '#1E7A55',
  'São Paulo': '#B8901A',
  'Rio de Janeiro': '#A63446'
};

// "8 milhões" -> 8 · "1,5 milhão" -> 1.5
function torcidaEmMilhoes(texto) {
  const numero = parseFloat(String(texto || '').replace(',', '.'));
  return Number.isNaN(numero) ? 0 : numero;
}

// "38 Campeonatos Mineiros" -> 38
function primeiroNumero(texto) {
  const achado = String(texto || '').match(/\d+/);
  return achado ? Number(achado[0]) : 0;
}

const METRICAS = {
  torcida: {
    titulo: 'Tamanho das torcidas',
    unidade: 'milhões de torcedores',
    valor: t => torcidaEmMilhoes(t.torcida),
    formatar: v => `${String(v).replace('.', ',')} mi`,
    nota: 'Estimativas de torcida (milhões), como cadastradas no JSON Server.'
  },
  estaduais: {
    titulo: 'Títulos estaduais',
    unidade: 'títulos estaduais',
    valor: t => primeiroNumero(t.titulos?.estaduais),
    formatar: v => `${v}`,
    nota: 'Campeonatos Mineiro, Paulista e Carioca conquistados por cada clube.'
  },
  pontos2026: {
    titulo: 'Pontos no Brasileirão 2026',
    valor: t => (t.temporada2026?.competicao?.includes('Série A') ? t.temporada2026.pontos : null),
    formatar: v => `${v} pts`,
    nota: times => {
      const c = times.find(t => t.temporada2026?.competicao?.includes('Série A'))?.temporada2026;
      const origem = c ? `fonte: ${c.fonte}${c.aoVivo ? ', ao vivo' : ''}, ${dataCurta(c.atualizadoEm)}` : 'dados salvos';
      return `Pontos na Série A 2026 (${origem}). Clubes que disputam outra divisão ficam de fora.`;
    }
  },
  fundacao: {
    titulo: 'Idade dos clubes',
    unidade: 'anos de história',
    valor: t => (t.fundacao ? new Date().getFullYear() - t.fundacao : 0),
    formatar: v => `${v} anos`,
    nota: 'Anos desde a fundação de cada clube.'
  }
};

let grafico = null;

// Escreve o valor na ponta de cada barra (o rótulo usa cor de texto, não a cor da série)
const pluginRotulos = {
  id: 'rotulosValor',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    const formatar = chart.config.options.plugins.rotulosValor.formatar;
    ctx.save();
    ctx.font = '600 12px "Source Serif 4", Georgia, serif';
    ctx.fillStyle = '#1C1B18';
    ctx.textBaseline = 'middle';
    meta.data.forEach((barra, i) => {
      ctx.fillText(formatar(chart.data.datasets[0].data[i]), barra.x + 6, barra.y);
    });
    ctx.restore();
  }
};

function desenharGrafico(times, chave) {
  const metrica = METRICAS[chave];
  const linhas = times
    .map(t => ({ id: t.id, nome: t.nome, estado: t.estado, valor: metrica.valor(t) }))
    .filter(l => l.valor !== null && l.valor !== undefined)
    .sort((a, b) => b.valor - a.valor);

  document.getElementById('titulo-grafico').textContent = metrica.titulo;
  document.getElementById('nota-grafico').textContent = typeof metrica.nota === 'function' ? metrica.nota(times) : metrica.nota;

  // Tabela com os mesmos dados (acessibilidade)
  document.getElementById('tabela-grafico').innerHTML = `
    <thead><tr><th>Clube</th><th>Estado</th><th class="text-end">${metrica.titulo}</th></tr></thead>
    <tbody>${linhas.map(l => `
      <tr><td><a href="detalhes.html?id=${l.id}">${l.nome}</a></td><td>${l.estado}</td>
      <td class="text-end">${metrica.formatar(l.valor)}</td></tr>`).join('')}
    </tbody>`;

  const dados = {
    labels: linhas.map(l => l.nome),
    datasets: [{
      label: metrica.titulo,
      data: linhas.map(l => l.valor),
      backgroundColor: linhas.map(l => CORES_ESTADO[l.estado] || '#55554E'),
      borderRadius: 4,
      borderSkipped: 'start',
      maxBarThickness: 22
    }]
  };

  if (grafico) {
    grafico.data = dados;
    grafico.options.plugins.rotulosValor.formatar = metrica.formatar;
    grafico.options.plugins.tooltip.callbacks.label = ctx => ` ${metrica.formatar(ctx.raw)} · ${linhas[ctx.dataIndex].estado}`;
    grafico.$linhas = linhas;
    grafico.update();
    return;
  }

  grafico = new Chart(document.getElementById('canvas-grafico'), {
    type: 'bar',
    data: dados,
    plugins: [pluginRotulos],
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 56 } },
      scales: {
        x: { beginAtZero: true, grid: { color: 'rgba(0,0,0,.06)' }, border: { display: false }, ticks: { color: '#55554E' } },
        y: { grid: { display: false }, border: { display: false }, ticks: { color: '#1C1B18', font: { size: 13 } } }
      },
      plugins: {
        legend: { display: false },
        rotulosValor: { formatar: metrica.formatar },
        tooltip: {
          backgroundColor: '#0F3D2E',
          callbacks: { label: ctx => ` ${metrica.formatar(ctx.raw)} · ${linhas[ctx.dataIndex].estado}` }
        }
      },
      // Clique na barra -> página de detalhes do clube
      onClick: (ev, elementos, chart) => {
        if (elementos.length) {
          window.location.href = `detalhes.html?id=${chart.$linhas[elementos[0].index].id}`;
        }
      },
      onHover: (ev, elementos) => {
        ev.native.target.style.cursor = elementos.length ? 'pointer' : 'default';
      }
    }
  });
  grafico.$linhas = linhas;
}

function montarGrafico(times) {
  const canvas = document.getElementById('canvas-grafico');
  if (!canvas) return;
  if (typeof Chart === 'undefined') {
    canvas.parentElement.innerHTML = '<p class="text-danger">Não foi possível carregar a biblioteca de gráficos (Chart.js). Verifique a conexão com a internet.</p>';
    return;
  }

  // Legenda: identidade da cor sempre escrita, nunca só a cor
  document.getElementById('legenda-grafico').innerHTML = Object.entries(CORES_ESTADO)
    .map(([estado, cor]) => `<li><span class="amostra" style="background:${cor}"></span>${estado}</li>`).join('');

  desenharGrafico(times, 'torcida');

  document.querySelector('#grafico .filtros').addEventListener('click', ev => {
    const botao = ev.target.closest('button');
    if (!botao) return;
    document.querySelectorAll('#grafico .filtros button').forEach(b => b.classList.remove('ativo'));
    botao.classList.add('ativo');
    desenharGrafico(times, botao.dataset.metrica);
  });
}

/* ---------- Mapa dos estádios (Leaflet + OpenStreetMap) ---------- */

function montarMapa(times) {
  const elemento = document.getElementById('mapa-estadios');
  if (!elemento) return;
  if (typeof L === 'undefined') {
    elemento.innerHTML = '<p class="text-danger p-3">Não foi possível carregar o mapa. Verifique a conexão com a internet.</p>';
    return;
  }

  const mapa = L.map(elemento, { scrollWheelZoom: false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  // Agrupa clubes que dividem o mesmo estádio (ex.: Maracanã)
  const estadios = new Map();
  times.filter(t => t.coordenadas).forEach(t => {
    const chave = `${t.coordenadas.lat},${t.coordenadas.lng}`;
    if (!estadios.has(chave)) estadios.set(chave, { ...t.coordenadas, nome: t.estadio, cidade: t.cidade, capacidade: t.capacidade, clubes: [] });
    estadios.get(chave).clubes.push(t);
  });

  const marcadores = [];
  estadios.forEach(e => {
    const escudos = e.clubes.map(t =>
      `<img src="${t.imagem}" alt="" style="border-color:${CORES_ESTADO[t.estado] || '#55554E'}">`).join('');
    const icone = L.divIcon({
      className: 'marcador-estadio',
      html: `<div class="marcador-escudos">${escudos}</div>`,
      iconSize: [44 * e.clubes.length, 44],
      iconAnchor: [22 * e.clubes.length, 22]
    });
    const popup = `
      <div class="popup-estadio">
        <strong>${e.nome}</strong>
        <span>${e.cidade}${e.capacidade ? ` · ${e.capacidade} lugares` : ''}</span>
        ${e.clubes.map(t => `<a href="detalhes.html?id=${t.id}">${t.nome} →</a>`).join('')}
      </div>`;
    const marcador = L.marker([e.lat, e.lng], { icon: icone, title: e.nome, alt: e.nome }).bindPopup(popup).addTo(mapa);
    marcador.estado = e.clubes[0].estado;
    marcadores.push(marcador);
  });

  // Enquadra os estádios de um estado (ou todos)
  const enquadrar = estado => {
    const escolhidos = marcadores.filter(m => estado === 'todos' || m.estado === estado);
    if (escolhidos.length) {
      mapa.flyToBounds(L.featureGroup(escolhidos).getBounds(), { padding: [50, 50], maxZoom: 13, duration: 0.8 });
    }
  };
  if (marcadores.length) {
    mapa.fitBounds(L.featureGroup(marcadores).getBounds(), { padding: [40, 40] });
  }

  document.getElementById('filtros-mapa')?.addEventListener('click', ev => {
    const botao = ev.target.closest('button');
    if (!botao) return;
    document.querySelectorAll('#filtros-mapa button').forEach(b => b.classList.remove('ativo'));
    botao.classList.add('ativo');
    mapa.closePopup();
    enquadrar(botao.dataset.estado);
  });
}

// Chama fetchItems() e depois renderCards()
async function init() {
  const grade = document.getElementById('grade-times');
  grade.innerHTML = '<p class="text-muted">Carregando times...</p>';
  grade.addEventListener('click', ev => tratarCliqueFavorito(ev));

  try {
    todosOsTimes = await fetchItems();
    renderCards(todosOsTimes);
    montarCarrossel(todosOsTimes);
    montarFiltros(todosOsTimes);
    montarPesquisa();
    montarMenu(todosOsTimes);
    // A tabela (ao vivo ou salva) atualiza a temporada 2026 antes de desenhar o gráfico
    await montarTabela();
    aplicarTabelaAosTimes(todosOsTimes, dadosTabela);
    montarGrafico(todosOsTimes);
    montarMapa(todosOsTimes);
  } catch (erro) {
    console.error(erro);
    grade.innerHTML = '<p class="text-danger">Erro ao carregar os times. Verifique se o JSON Server está rodando (npm start).</p>';
  }
}

/* =========================================================
   detalhes.html — página de detalhes por QueryString
   ========================================================= */

// Busca um time específico pelo id: GET /times/<id>
async function fetchItem(id) {
  const resposta = await fetch(`${URL_TIMES}/${id}`);
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new Error('Erro HTTP: ' + resposta.status);
  return await resposta.json();
}

// Busca as fotos vinculadas ao time: GET /fotos?timeId=<id>
async function fetchFotos(timeId) {
  const resposta = await fetch(`${API_URL}/fotos?timeId=${timeId}`);
  if (!resposta.ok) return [];
  return await resposta.json();
}

// Bloco "Temporada 2026": campanha real no Brasileirão
function renderTemporada(c) {
  if (!c) return '';
  const aproveitamento = c.jogos ? Math.round((c.pontos / (c.jogos * 3)) * 100) : 0;
  const saldo = c.golsPro - c.golsContra;
  const data = dataCurta(c.atualizadoEm.length === 10 ? c.atualizadoEm + 'T12:00:00' : c.atualizadoEm);
  const pct = n => (c.jogos ? (n / c.jogos) * 100 : 0);
  const itens = [
    [`${c.posicao}º`, 'Posição', true], [c.pontos, 'Pontos'], [c.jogos, 'Jogos'], [`${aproveitamento}%`, 'Aproveitamento'],
    [c.golsPro, 'Gols marcados'], [c.golsContra, 'Gols sofridos'], [`${saldo > 0 ? '+' : ''}${saldo}`, 'Saldo']
  ];
  return `
        <div class="bloco">
          <h2 class="titulo-bloco">Temporada 2026</h2>
          <p class="mb-3">Campanha no <strong>${c.competicao}</strong>.</p>
          <div class="temporada-grade mb-3">
            ${itens.map(([valor, rotulo, destaque]) => `
              <div class="temporada-item ${destaque ? 'destaque' : ''}"><span class="valor">${valor}</span><span class="rotulo">${rotulo}</span></div>`).join('')}
          </div>
          <div class="barra-campanha" role="img" aria-label="${c.vitorias} vitórias, ${c.empates} empates e ${c.derrotas} derrotas">
            <span style="width:${pct(c.vitorias)}%;background:#1E7A55"></span>
            <span style="width:${pct(c.empates)}%;background:#9A988F"></span>
            <span style="width:${pct(c.derrotas)}%;background:#A63446"></span>
          </div>
          <div class="legenda-campanha">
            <span><i style="background:#1E7A55"></i>${c.vitorias} vitórias</span>
            <span><i style="background:#9A988F"></i>${c.empates} empates</span>
            <span><i style="background:#A63446"></i>${c.derrotas} derrotas</span>
          </div>
          <p class="small text-muted mt-2 mb-0">Fonte: ${c.fonte}${c.aoVivo ? ' (ao vivo)' : ''} · dados de ${data}.</p>
        </div>`;
}

function renderDetalhes(time, todos) {
  const area = document.getElementById('detalhe-time');
  document.title = `${time.nome} | Maiores Times MG/SP/RJ`;

  const idx = todos.findIndex(t => t.id === time.id);
  const anterior = todos[(idx - 1 + todos.length) % todos.length];
  const proximo = todos[(idx + 1) % todos.length];

  area.innerHTML = `
    <nav aria-label="breadcrumb">
      <ol class="breadcrumb">
        <li class="breadcrumb-item"><a href="index.html">Início</a></li>
        <li class="breadcrumb-item"><a href="index.html#times">${time.estado}</a></li>
        <li class="breadcrumb-item active" aria-current="page">${time.nome}</li>
      </ol>
    </nav>

    <header class="faixa-clube">
      <img src="${time.imagem}" alt="Escudo do ${time.nome}" class="faixa-escudo">
      <div>
        <span class="etiqueta-estado claro">${time.cidade} · ${time.uf} · ${time.categoria}</span>
        <h1 class="faixa-nome">${time.nome}</h1>
        <p class="faixa-apelido">“${time.apelido}” · fundado em ${time.fundacao}</p>
        <button type="button" class="btn-favorito-detalhe mt-2" id="favorito-detalhe" data-id="${time.id}" aria-pressed="false">
          <span class="icone" aria-hidden="true">♡</span><span class="texto">Favoritar</span>
        </button>
      </div>
    </header>

    <div class="row g-4 mt-1">
      <div class="col-lg-8">
        <div class="bloco">
          <h2 class="titulo-bloco">Sobre o clube</h2>
          <p class="lead">${time.descricaoCurta}</p>
          <p>${time.descricaoCompleta}</p>
          <ul class="lista-tags" aria-label="Tags">
            ${(time.tags || []).map(tag => `<li class="chip">${tag}</li>`).join('')}
          </ul>
        </div>

        ${renderTemporada(time.temporada2026)}

        ${time.titulos ? `
        <div class="bloco">
          <h2 class="titulo-bloco">Sala de troféus</h2>
          <div class="row g-3">
            ${[['Internacionais', time.titulos.internacionais, '🌎'],
               ['Nacionais', time.titulos.nacionais, '🇧🇷'],
               ['Estaduais', time.titulos.estaduais, '🏆']].map(([rotulo, valor, icone]) => `
              <div class="col-md-4">
                <div class="trofeu">
                  <span class="trofeu-icone" aria-hidden="true">${icone}</span>
                  <span class="trofeu-rotulo">${rotulo}</span>
                  <strong>${valor || '—'}</strong>
                </div>
              </div>`).join('')}
          </div>
        </div>` : ''}

        ${time.recordes ? `
        <div class="bloco">
          <h2 class="titulo-bloco">Recordes e história</h2>
          <ul class="lista-recordes">
            <li><span>Maior artilheiro</span>${time.recordes.artilheiro || '—'}</li>
            <li><span>Mais partidas</span>${time.recordes.maisJogos || '—'}</li>
            <li><span>Público recorde</span>${time.recordes.publico || '—'}</li>
            <li><span>Momento histórico</span>${time.momentoHistorico || '—'}</li>
            <li><span>Maior rival</span>${time.rival || '—'}</li>
          </ul>
        </div>` : ''}
      </div>

      <aside class="col-lg-4">
        <div class="ficha">
          <img src="${time.imagemPrincipal || time.imagem}" alt="${time.estadio}" class="ficha-foto"
               onerror="fallback(this, '${time.imagem}')">
          <div class="ficha-corpo">
            <h2 class="h6 text-uppercase mb-3">Ficha técnica</h2>
            <dl class="ficha-dados">
              <dt>Categoria</dt><dd>${time.categoria}</dd>
              <dt>Fundação</dt><dd>${time.fundacao}</dd>
              <dt>Cidade</dt><dd>${time.cidade} (${time.uf})</dd>
              <dt>Cores</dt><dd>${time.cores || '—'}</dd>
              <dt>Mascote</dt><dd>${time.mascote || '—'}</dd>
              <dt>Estádio</dt><dd>${time.estadio}</dd>
              <dt>Capacidade</dt><dd>${time.capacidade ? time.capacidade + ' lugares' : '—'}</dd>
              <dt>Torcida</dt><dd>${time.torcida} (estimativa)</dd>
            </dl>
          </div>
        </div>
      </aside>
    </div>

    <nav class="navegacao-times" aria-label="Outros clubes">
      <a href="detalhes.html?id=${anterior.id}" class="btn btn-outline-success">← ${anterior.nome}</a>
      <a href="detalhes.html?id=${proximo.id}" class="btn btn-outline-success">${proximo.nome} →</a>
    </nav>
  `;
}

function renderFotos(fotos, time) {
  const secao = document.getElementById('secao-fotos');
  const galeria = document.getElementById('galeria-fotos');
  if (fotos.length === 0) {
    secao.remove();
    return;
  }
  galeria.innerHTML = fotos.map(f => `
    <div class="col-12 col-sm-6 col-lg-4">
      <figure class="foto-card">
        <img src="${f.imagem}" alt="${f.titulo}" loading="lazy" onerror="fallback(this, '${time.imagem}')">
        <figcaption>${f.titulo}</figcaption>
      </figure>
    </div>
  `).join('');
}

// Botão de favorito da página de detalhes (preenchido = favorito, vazado = não favorito)
function marcarFavoritoDetalhe(botao, favoritado) {
  botao.classList.toggle('ativo', favoritado);
  botao.setAttribute('aria-pressed', favoritado);
  botao.querySelector('.icone').textContent = favoritado ? '♥' : '♡';
  botao.querySelector('.texto').textContent = favoritado ? 'Favorito' : 'Favoritar';
}

function ligarFavoritoDetalhe(time) {
  const botao = document.getElementById('favorito-detalhe');
  marcarFavoritoDetalhe(botao, ehFavorito(time.id));
  botao.addEventListener('click', () => {
    if (!usuarioEstaLogado()) {
      mostrarAviso(`Faça login para favoritar times. <a href="${urlLogin()}">Entrar</a>`);
      return;
    }
    const ficou = alternarFavorito(time.id);
    marcarFavoritoDetalhe(botao, ficou);
    mostrarAviso(ficou ? `<strong>${time.nome}</strong> foi adicionado aos seus favoritos.`
                       : `<strong>${time.nome}</strong> saiu dos seus favoritos.`);
  });
}

async function initDetalhes() {
  const area = document.getElementById('detalhe-time');

  // Lê o parâmetro id da URL
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    mostrarMensagem(area, 'Nenhum clube informado',
      'O endereço não traz o parâmetro <code>id</code>. Volte para a página inicial e escolha um time.');
    document.getElementById('secao-fotos')?.remove();
    return;
  }

  area.innerHTML = '<p class="text-muted py-5">Carregando clube...</p>';

  try {
    const [time, todos, tabela] = await Promise.all([fetchItem(id), fetchItems(), buscarTabela()]);
    if (time) aplicarTabelaAosTimes([time], tabela);
    montarMenu(todos);

    if (!time) {
      mostrarMensagem(area, 'Clube não encontrado',
        `Não existe nenhum time com o id <strong>${id}</strong>. Volte para a página inicial e escolha um time da lista.`);
      document.getElementById('secao-fotos')?.remove();
      return;
    }

    renderDetalhes(time, todos);
    ligarFavoritoDetalhe(time);
    renderFotos(await fetchFotos(time.id), time);
  } catch (erro) {
    console.error(erro);
    mostrarMensagem(area, 'Erro ao carregar o clube',
      'Não foi possível falar com o servidor. Verifique se o JSON Server está rodando (npm start).');
    document.getElementById('secao-fotos')?.remove();
  }
}

/* =========================================================
   favoritos.html — Meus Favoritos (somente do usuário logado)
   ========================================================= */

function renderFavoritos(todos) {
  const grade = document.getElementById('grade-favoritos');
  const ids = lerFavoritos();
  const favoritos = todos.filter(t => ids.includes(t.id));

  grade.innerHTML = '';
  document.getElementById('contador-times').textContent =
    `${favoritos.length} clube${favoritos.length !== 1 ? 's' : ''}`;

  if (favoritos.length === 0) {
    grade.innerHTML = `
      <div class="col-12 w-100">
        <div class="mensagem text-center py-5 my-0">
          <p class="h5">Você ainda não favoritou nenhum time.</p>
          <p>Clique no coração ♡ de um card na página inicial para salvar seus clubes aqui.</p>
          <a href="index.html#times" class="btn btn-success">Escolher times</a>
        </div>
      </div>`;
    return;
  }
  favoritos.forEach(time => grade.appendChild(createCard(time)));
}

async function initFavoritos() {
  const grade = document.getElementById('grade-favoritos');

  // Página protegida: só faz sentido com usuário logado
  if (!usuarioEstaLogado()) {
    document.getElementById('contador-times').textContent = 'acesso restrito';
    grade.innerHTML = `
      <div class="col-12 w-100">
        <div class="mensagem text-center py-5 my-0">
          <p class="h5">Entre na sua conta para ver seus favoritos.</p>
          <p>Os favoritos ficam salvos por usuário.</p>
          <a href="${urlLogin()}" class="btn btn-success">Entrar</a>
        </div>
      </div>`;
    try { montarMenu(await fetchItems()); } catch (erro) { console.error(erro); }
    return;
  }

  document.getElementById('titulo-favoritos').textContent =
    `Favoritos de ${usuarioCorrente.nome.split(' ')[0]}`;
  grade.innerHTML = '<p class="text-muted">Carregando favoritos...</p>';

  try {
    const todos = await fetchItems();
    montarMenu(todos);
    renderFavoritos(todos);
    // Ao desfavoritar aqui, o card sai da lista
    grade.addEventListener('click', ev => tratarCliqueFavorito(ev, () => renderFavoritos(todos)));
  } catch (erro) {
    console.error(erro);
    grade.innerHTML = '<p class="text-danger">Erro ao carregar os times. Verifique se o JSON Server está rodando (npm start).</p>';
  }
}

/* =========================================================
   cadastro_times.html — CRUD de times (somente administradores)
   ========================================================= */

// Campos do formulário (id do input = nome do campo no db.json)
const CAMPOS_FORM = ['nome', 'apelido', 'estado', 'cidade', 'categoria', 'fundacao', 'estadio', 'torcida',
  'descricaoCurta', 'descricaoCompleta', 'imagem', 'imagemPrincipal'];
const UFS = { 'Minas Gerais': 'MG', 'São Paulo': 'SP', 'Rio de Janeiro': 'RJ' };

let timesCrud = [];

function avisoCrud(tipo, texto) {
  const aviso = document.getElementById('aviso-cadastro');
  aviso.className = `alert alert-${tipo}`;
  aviso.textContent = texto;
}

// READ: lista todos os times na tabela
function renderTabelaCrud() {
  document.getElementById('total-crud').textContent = `(${timesCrud.length})`;
  document.getElementById('lista-crud').innerHTML = timesCrud.map(t => `
    <tr data-id="${t.id}">
      <td>${t.id}</td>
      <td><img src="${t.imagem}" alt="" onerror="this.style.visibility='hidden'"></td>
      <td><a href="detalhes.html?id=${t.id}">${t.nome}</a></td>
      <td class="d-none d-md-table-cell">${t.estado || '—'}</td>
      <td class="d-none d-lg-table-cell">${t.categoria || '—'}</td>
      <td class="d-none d-md-table-cell">${t.destaque ? 'Sim' : 'Não'}</td>
      <td class="text-end text-nowrap">
        <button type="button" class="btn btn-sm btn-outline-success" data-acao="editar">Editar</button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-acao="excluir">Excluir</button>
      </td>
    </tr>`).join('');
}

async function carregarTimesCrud() {
  timesCrud = await fetchItems();
  renderTabelaCrud();
  montarMenu(timesCrud);
}

function limparFormulario() {
  const form = document.getElementById('form-time');
  form.reset();
  form.classList.remove('was-validated');
  document.getElementById('id-time').value = '';
  document.getElementById('titulo-form').textContent = 'Novo time';
  document.getElementById('botao-salvar').textContent = 'Cadastrar';
  document.getElementById('botao-cancelar-edicao').classList.add('d-none');
}

// Preenche o formulário com um time para edição
function editarTime(id) {
  const time = timesCrud.find(t => String(t.id) === String(id));
  if (!time) return;
  CAMPOS_FORM.forEach(campo => { document.getElementById(campo).value = time[campo] ?? ''; });
  document.getElementById('tags').value = (time.tags || []).join(', ');
  document.getElementById('destaque').checked = Boolean(time.destaque);
  document.getElementById('id-time').value = time.id;
  document.getElementById('titulo-form').textContent = `Editando: ${time.nome}`;
  document.getElementById('botao-salvar').textContent = 'Salvar alterações';
  document.getElementById('botao-cancelar-edicao').classList.remove('d-none');
  document.getElementById('form-time').scrollIntoView({ behavior: 'smooth' });
}

// DELETE /times/<id>
async function excluirTime(id) {
  const time = timesCrud.find(t => String(t.id) === String(id));
  if (!time || !window.confirm(`Excluir o time "${time.nome}"? Essa ação não pode ser desfeita.`)) return;
  try {
    const resposta = await fetch(`${URL_TIMES}/${id}`, { method: 'DELETE' });
    if (!resposta.ok) throw new Error('Erro HTTP: ' + resposta.status);
    if (document.getElementById('id-time').value === String(id)) limparFormulario();
    await carregarTimesCrud();
    avisoCrud('success', `"${time.nome}" foi excluído.`);
  } catch (erro) {
    console.error(erro);
    avisoCrud('danger', 'Não foi possível excluir o time.');
  }
}

function dadosDoFormulario() {
  const valor = campo => document.getElementById(campo).value.trim();
  const estado = valor('estado');
  const imagem = valor('imagem') || 'assets/img/banner.jpg';
  return {
    nome: valor('nome'),
    apelido: valor('apelido'),
    descricaoCurta: valor('descricaoCurta'),
    descricaoCompleta: valor('descricaoCompleta'),
    imagem,
    imagemPrincipal: valor('imagemPrincipal') || imagem,
    categoria: valor('categoria'),
    estado,
    uf: UFS[estado],
    cidade: valor('cidade'),
    fundacao: Number(valor('fundacao')),
    estadio: valor('estadio'),
    torcida: valor('torcida'),
    tags: valor('tags').split(',').map(t => t.trim()).filter(Boolean),
    destaque: document.getElementById('destaque').checked
  };
}

async function initCadastro() {
  // Só administradores acessam o cadastro
  if (!usuarioEhAdmin()) {
    const negado = document.getElementById('acesso-negado');
    negado.classList.remove('d-none');
    negado.innerHTML = usuarioEstaLogado()
      ? `<div class="mensagem text-center py-5 my-0"><p class="h5">Acesso restrito a administradores.</p>
         <p>Seu usuário (${usuarioCorrente.login}) não tem permissão para cadastrar times.</p>
         <a href="index.html" class="btn btn-success">Voltar para o início</a></div>`
      : `<div class="mensagem text-center py-5 my-0"><p class="h5">Entre como administrador para cadastrar times.</p>
         <a href="${urlLogin()}" class="btn btn-success">Entrar</a></div>`;
    try { montarMenu(await fetchItems()); } catch (erro) { console.error(erro); }
    return;
  }

  document.getElementById('area-crud').classList.remove('d-none');
  const form = document.getElementById('form-time');

  try {
    const categorias = await fetch(`${API_URL}/categorias`).then(r => r.json());
    document.getElementById('categoria').innerHTML =
      '<option value="">Selecione...</option>' + categorias.map(c => `<option>${c.nome}</option>`).join('');
    await carregarTimesCrud();
  } catch (erro) {
    console.error(erro);
    avisoCrud('danger', 'Erro ao falar com o servidor. Verifique se o JSON Server está rodando.');
  }

  document.getElementById('lista-crud').addEventListener('click', ev => {
    const botao = ev.target.closest('button[data-acao]');
    if (!botao) return;
    const id = botao.closest('tr').dataset.id;
    if (botao.dataset.acao === 'editar') editarTime(id);
    if (botao.dataset.acao === 'excluir') excluirTime(id);
  });

  document.getElementById('botao-cancelar-edicao').addEventListener('click', limparFormulario);

  // CREATE (POST) ou UPDATE (PATCH)
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    const id = document.getElementById('id-time').value;
    const dados = dadosDoFormulario();

    try {
      const resposta = await fetch(id ? `${URL_TIMES}/${id}` : URL_TIMES, {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });
      if (!resposta.ok) throw new Error('Erro HTTP: ' + resposta.status);
      limparFormulario();
      await carregarTimesCrud();
      avisoCrud('success', id ? `"${dados.nome}" foi atualizado.` : `"${dados.nome}" foi cadastrado.`);
      document.getElementById('aviso-cadastro').scrollIntoView({ behavior: 'smooth' });
    } catch (erro) {
      console.error(erro);
      avisoCrud('danger', 'Não foi possível salvar o time. Tente novamente.');
    }
  });
}

/* ---------- inicialização automática conforme a página ---------- */

document.addEventListener('DOMContentLoaded', () => {
  const ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  montarAreaLogin();
  if (document.getElementById('grade-times')) init();
  if (document.getElementById('grade-favoritos')) initFavoritos();
  if (document.getElementById('detalhe-time')) initDetalhes();
  if (document.getElementById('form-time')) initCadastro();
});
