# ⚽ Maiores Times do Eixo MG · SP · RJ

Site sobre os 11 maiores clubes de futebol de Minas Gerais, São Paulo e Rio de Janeiro. Reúne história, títulos, estádios e estatísticas da temporada 2026, com a **tabela do Brasileirão ao vivo**, um mapa interativo, login de usuários e favoritos.

### 🔗 [Acessar o site](https://maiores-times-mg-sp-rj.onrender.com)

> Hospedado no plano gratuito do Render: no primeiro acesso o servidor pode levar de 30 a 60 segundos para "acordar".

![Página inicial](public/assets/img/prints/print-home.png)

---

## Sumário

- [Funcionalidades](#-funcionalidades)
- [Tecnologias](#️-tecnologias)
- [Telas](#-telas)
- [Arquitetura](#-arquitetura)
- [API](#-api)
- [Modelo de dados](#️-modelo-de-dados)
- [Como rodar no seu computador](#️-como-rodar-no-seu-computador)
- [Deploy no Render](#️-deploy-no-render)
- [Limitações conhecidas](#️-limitações-conhecidas)
- [Fontes dos dados](#-fontes-dos-dados)
- [Autor](#-autor)

---

## ✨ Funcionalidades

**Para qualquer visitante**
- **Tabela do Brasileirão ao vivo**, vinda da API da [football-data.org](https://www.football-data.org/): os 20 clubes, com os clubes do site destacados e a zona de rebaixamento sinalizada
- **Carrossel** com os clubes em destaque e **cards** de todos os clubes
- **Pesquisa** por nome, apelido ou descrição, que ignora acentos e maiúsculas e se combina com o filtro por estado
- **Gráfico interativo** (Chart.js) com pontos no Brasileirão 2026, tamanho da torcida, títulos estaduais e idade dos clubes. Clicar numa barra abre o clube
- **Mapa dos estádios** (Leaflet + OpenStreetMap) com os escudos dos clubes e zoom por região
- **Página de cada clube** com a campanha na temporada 2026, sala de troféus, recordes, ficha técnica e galeria de fotos
- **Layout responsivo** para celular, tablet e desktop

**Para usuários logados**
- **Cadastro e login**, com a sessão guardada no `sessionStorage`
- **Favoritos por usuário**: coração nos cards, na tabela e na página do clube, mais a página **Meus Favoritos**

**Para administradores**
- **CRUD completo dos clubes**: listar, cadastrar, editar e excluir

---

## 🛠️ Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Front end | HTML5, CSS3, JavaScript (ES6+, Fetch API, async/await), Bootstrap 5 |
| Visualizações | Chart.js (gráfico) e Leaflet + OpenStreetMap (mapa) |
| Back end | Node.js, JSON Server (API REST sobre `db.json`) e uma rota própria `/api/tabela` |
| API externa | football-data.org v4 (classificação do Brasileirão Série A) |
| Deploy | Render (Web Service, plano gratuito) |

---

## 📸 Telas

| | |
| --- | --- |
| ![Tabela ao vivo](public/assets/img/prints/print-tabela.png) **Tabela do Brasileirão ao vivo** | ![Página do clube](public/assets/img/prints/print-detalhes.png) **Página do clube** |
| ![Temporada 2026](public/assets/img/prints/print-temporada.png) **Temporada 2026 do clube** | ![Gráfico](public/assets/img/prints/print-grafico-2026.png) **Gráfico interativo** |
| ![Mapa](public/assets/img/prints/print-mapa-rio.png) **Mapa dos estádios** | ![Pesquisa](public/assets/img/prints/print-pesquisa.png) **Pesquisa e favoritos** |
| ![Meus Favoritos](public/assets/img/prints/print-favoritos.png) **Meus Favoritos** | ![CRUD](public/assets/img/prints/print-cadastro.png) **Área do administrador** |
| ![Login](public/assets/img/prints/print-login.png) **Login e cadastro** | ![Celular](public/assets/img/prints/print-celular.png) **Versão para celular** |

---

## 🧱 Arquitetura

```
                       ┌──────────────────────────── server.js (Node) ───────────────────────────┐
navegador ──HTTP──►    │  arquivos estáticos (public/)                                           │
                       │  API REST do JSON Server  ──►  db/db.json                               │
                       │  GET /api/tabela  ──► cache 10 min ──► football-data.org (X-Auth-Token) │
                       │                        └─ se falhar: tabela salva no db.json            │
                       └─────────────────────────────────────────────────────────────────────────┘
```

- **A chave da API fica só no servidor**, numa variável de ambiente (`FOOTBALL_DATA_KEY`). Ela nunca chega ao navegador nem ao GitHub.
- **Cache de 10 minutos** para respeitar o limite do plano gratuito, que é de 10 requisições por minuto.
- **Plano B:** sem chave, ou se a API falhar, o site usa a última tabela salva no `db.json` e continua funcionando.
- **Uma fonte de dados para tudo:** cada linha da tabela é ligada ao clube do site pelo campo `nomesApi`. Assim a tabela, o gráfico e a página de cada clube mostram os mesmos números.

### Estrutura de pastas

```
├── server.js                    Servidor: front end + JSON Server + /api/tabela
├── db/db.json                   Dados: times, fotos, categorias, estados, usuarios, tabela salva
├── public/
│   ├── index.html               Home: carrossel, cards, pesquisa, tabela, gráfico, mapa, autor
│   ├── detalhes.html            Página do clube (detalhes.html?id=1)
│   ├── favoritos.html           Meus Favoritos
│   ├── cadastro_times.html      CRUD (administrador)
│   ├── modulos/login/index.html Login e cadastro de usuários
│   └── assets/
│       ├── css/styles.css
│       ├── js/login.js          Sessão do usuário (sessionStorage)
│       ├── scripts/app.js       Lógica de todas as páginas
│       └── img/                 Escudos, fotos, prints e imagem de preview
├── .env.example                 Modelo para a chave da API
└── package.json
```

---

## 🔌 API

Todas as rotas são servidas pelo `server.js`.

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/tabela` | Classificação do Brasileirão Série A (ao vivo ou salva) |
| GET | `/times` | Lista os clubes |
| GET | `/times/:id` | Um clube |
| POST | `/times` | Cadastra um clube (usado na área do administrador) |
| PATCH | `/times/:id` | Atualiza campos de um clube |
| DELETE | `/times/:id` | Exclui um clube |
| GET | `/fotos?timeId=:id` | Fotos da galeria de um clube |
| GET | `/categorias` | Categorias (maior conquista do clube) |
| GET | `/estados` | MG, SP e RJ |
| GET / POST | `/usuarios` | Usuários (login e cadastro) |

Exemplo de resposta de `/api/tabela`:

```json
{
  "aoVivo": true,
  "competicao": "Campeonato Brasileiro Série A 2026",
  "fonte": "football-data.org",
  "atualizadoEm": "2026-12-03T18:06:00.000Z",
  "rodada": 38,
  "tabela": [
    { "posicao": 1, "nome": "Flamengo", "escudo": "https://crests.football-data.org/1783.png",
      "jogos": 38, "vitorias": 24, "empates": 10, "derrotas": 4,
      "golsPro": 76, "golsContra": 33, "saldo": 43, "pontos": 82, "timeId": 8 }
  ]
}
```

`timeId` liga a linha ao clube do site. Ele vem como `null` para clubes que não têm página.

---

## 🗂️ Modelo de dados

Um clube em `db.json` (alguns campos resumidos):

```json
{
  "id": 1,
  "nome": "Cruzeiro",
  "apelido": "Raposa",
  "descricaoCurta": "O primeiro campeão da Tríplice Coroa no Brasil...",
  "descricaoCompleta": "...",
  "imagem": "assets/img/escudos/cruzeiro.png",
  "imagemPrincipal": "assets/img/fotos/cruzeiro-estadio.jpg",
  "categoria": "Multicampeão da Libertadores",
  "estado": "Minas Gerais", "uf": "MG", "cidade": "Belo Horizonte",
  "fundacao": 1921,
  "estadio": "Mineirão", "capacidade": "61.000", "torcida": "8 milhões",
  "coordenadas": { "lat": -19.8658, "lng": -43.9711 },
  "tags": ["Belo Horizonte", "Mineirão", "Raposa", "Libertadores", "Brasileirão"],
  "destaque": true,
  "titulos": { "internacionais": "...", "nacionais": "...", "estaduais": "..." },
  "recordes": { "artilheiro": "...", "maisJogos": "...", "publico": "..." },
  "temporada2026": { "competicao": "Brasileirão Série A 2026", "posicao": 3, "pontos": 69, "...": "..." },
  "nomesApi": ["Cruzeiro"]
}
```

| Coleção | O que guarda |
| --- | --- |
| `times` | Os 11 clubes (dados acima) |
| `fotos` | Galeria de cada clube (`timeId`, `titulo`, `imagem`) |
| `categorias` | Maior conquista do clube: Campeão Mundial, Multicampeão da Libertadores, Campeão da Libertadores, Campeão da Série B |
| `estados` | MG, SP e RJ |
| `usuarios` | `login`, `senha`, `nome`, `email` e `admin` (true/false) |
| `tabelaBrasileirao` | Última tabela salva, usada como plano B |

**Favoritos:** ficam no `localStorage` do navegador, com a chave `favoritos_<idDoUsuario>` e uma lista de ids, por exemplo `[1, 7, 8]`.

---

## ▶️ Como rodar no seu computador

Pré-requisito: [Node.js](https://nodejs.org) 18 ou mais recente.

```bash
git clone https://github.com/mauriciobenevenuto18-sketch/maiores-times-mg-sp-rj.git
cd maiores-times-mg-sp-rj
npm install
npm start
```

Depois abra **http://localhost:3000**.

| Usuário | Senha | Perfil |
| --- | --- | --- |
| `admin` | `123` | Administrador (acessa o CRUD) |
| `user` | `123` | Usuário comum |

**Tabela ao vivo (opcional):** crie uma chave grátis em [football-data.org](https://www.football-data.org/client/register), copie `.env.example` para `.env` e cole a chave em `FOOTBALL_DATA_KEY=`. Sem a chave, o site usa a tabela salva.

> **Windows/PowerShell:** se aparecer o erro "a execução de scripts foi desabilitada", use `npm.cmd install` e `npm.cmd start`.

---

## ☁️ Deploy no Render

1. **New → Web Service → Public Git Repository**, colando a URL deste repositório.
2. **Build Command:** `npm install` · **Start Command:** `npm start` · **Instance Type:** Free
3. **Environment Variables:** `FOOTBALL_DATA_KEY` = sua chave da football-data.org
4. **Deploy Web Service**

**Para publicar mudanças:** depois de enviar ao GitHub, abra o serviço no Render e clique em **Manual Deploy → Deploy latest commit**. Como o repositório foi ligado como público, sem conectar a conta do GitHub, o deploy não é automático.

---

## ⚠️ Limitações conhecidas

- **Projeto de estudo, não de produção:** as senhas ficam em texto puro no `db.json` e o login é feito no navegador. Em produção seria preciso hash de senha (bcrypt) e autenticação no servidor (JWT ou sessão).
- **Dados temporários no Render grátis:** usuários e clubes cadastrados pelo site voltam ao original quando o serviço reinicia. Os favoritos ficam no navegador e não são afetados.
- **Servidor "dorme"** depois de 15 minutos sem acesso, e o primeiro carregamento seguinte é mais lento.

### Próximos passos

- [ ] Autenticação no servidor com senhas criptografadas
- [ ] Banco de dados persistente (PostgreSQL ou MongoDB)
- [ ] Artilheiros e próximos jogos pela mesma API
- [ ] Testes automatizados no repositório

---

## 📊 Fontes dos dados

- **Tabela ao vivo:** [football-data.org](https://www.football-data.org/)
- **Tabela salva e estatísticas de reserva:** ESPN, consulta em 01/12/2026
- **História, títulos e estádios:** Wikipédia, CBF e sites oficiais dos clubes
- **Mapas:** © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright)

Escudos e imagens pertencem aos respectivos clubes e autores, com uso educacional e sem fins comerciais.

---

## 👤 Autor

<img src="public/assets/img/autor.jpg" alt="Mauricio Benevenuto" width="90" align="left" style="border-radius:50%;margin-right:12px">

**Mauricio Benevenuto Camargos Leroy**
Estudante de Sistemas de Informação na PUC Minas (Betim) e técnico em Informática pela UFV.

[LinkedIn](https://www.linkedin.com/in/mauricio-benevenuto-709996434/) · [GitHub](https://github.com/mauriciobenevenuto18-sketch) · [Instagram](https://www.instagram.com/mauricio_benevenuto/)
