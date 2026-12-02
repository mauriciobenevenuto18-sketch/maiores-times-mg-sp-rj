# ⚽ Maiores Times do Eixo MG · SP · RJ

Site sobre os 11 maiores clubes de futebol de Minas Gerais, São Paulo e Rio de Janeiro, com história, títulos, estádios, estatísticas da temporada 2026, mapa interativo, login de usuários e favoritos.

**🔗 Site no ar:** _(link do Render aqui)_
> Hospedado no plano gratuito do Render: o primeiro acesso pode levar até 1 minuto, enquanto o servidor "acorda".

![Home](public/assets/img/prints/print-home.png)

## ✨ Funcionalidades

- **Tabela do Brasileirão ao vivo**, vinda da API da [football-data.org](https://www.football-data.org/) por meio do servidor Node. A chave fica protegida no back end, a resposta fica em cache por 10 minutos e, se a API falhar, o site usa a última tabela salva
- **Carrossel de destaques** e **cards** de todos os clubes, carregados de uma API REST
- **Pesquisa** por nome, apelido ou descrição, sem diferenciar acentos e maiúsculas, combinada com filtro por estado
- **Gráfico interativo** (Chart.js) com pontos no Brasileirão 2026, torcida, títulos estaduais e idade dos clubes. Clicar numa barra abre o clube
- **Mapa dos estádios** (Leaflet + OpenStreetMap) com os escudos dos clubes e zoom por estado
- **Página de detalhes** com campanha na temporada 2026, sala de troféus, recordes e galeria de fotos
- **Login e cadastro de usuários**, com a sessão guardada no `sessionStorage`
- **Favoritos por usuário**: coração nos cards e nos detalhes, mais uma página "Meus Favoritos" (`localStorage`)
- **Área do administrador** com CRUD completo dos clubes (listar, inserir, editar e excluir)
- **Responsivo** para celular, tablet e desktop

## 🛠️ Tecnologias

HTML5 · CSS3 · JavaScript (ES6+, Fetch API, async/await) · Bootstrap 5 · Chart.js · Leaflet · Node.js · JSON Server (API REST) · API football-data.org · Render (deploy)

## 📸 Telas

| | |
| --- | --- |
| ![Tabela](public/assets/img/prints/print-tabela.png) Tabela do Brasileirão | ![Detalhes](public/assets/img/prints/print-detalhes.png) Página do clube |
| ![Mapa](public/assets/img/prints/print-mapa-rio.png) Mapa dos estádios | ![Gráfico](public/assets/img/prints/print-grafico-2026.png) Gráfico do Brasileirão 2026 |
| ![Temporada](public/assets/img/prints/print-temporada.png) Temporada 2026 nos detalhes | ![Pesquisa](public/assets/img/prints/print-pesquisa.png) Pesquisa e favoritos |
| ![Favoritos](public/assets/img/prints/print-favoritos.png) Meus Favoritos | ![CRUD](public/assets/img/prints/print-cadastro.png) CRUD do administrador |
| ![Login](public/assets/img/prints/print-login.png) Login | ![Celular](public/assets/img/prints/print-celular.png) Versão para celular |

## ▶️ Como rodar no seu computador

```bash
npm install
npm start
```

Depois abra http://localhost:3000.

Usuários de teste: **admin / 123** (administrador) e **user / 123**.

**Tabela ao vivo (opcional):** crie uma chave grátis em [football-data.org](https://www.football-data.org/client/register), copie o arquivo `.env.example` para `.env` e cole a chave em `FOOTBALL_DATA_KEY=`. Sem a chave, o site mostra a última tabela salva no `db.json`.

## 🔌 Como funciona a integração com a API

```
navegador  →  GET /api/tabela  →  server.js  →  football-data.org (X-Auth-Token)
                                     │
                                     ├─ cache de 10 minutos
                                     └─ se falhar, usa a tabela salva no db.json
```

A chave fica só no servidor, numa variável de ambiente, e nunca chega ao navegador nem ao GitHub. Cada linha da tabela é ligada ao clube do site pelo campo `nomesApi` do `db.json`. Assim, a temporada de cada clube, o gráfico e a tabela usam os mesmos dados.

## ☁️ Deploy no Render

New → Web Service → este repositório

- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment:** `FOOTBALL_DATA_KEY` = sua chave da football-data.org
- **Plano:** Free

> No plano gratuito os arquivos do servidor são temporários: usuários e clubes cadastrados pelo site voltam ao estado original quando o serviço reinicia.

## 📂 Estrutura

```
server.js                   Servidor: front end + JSON Server + /api/tabela
db/db.json                  times, fotos, categorias, estados, usuarios, tabela salva
public/index.html           Home (carrossel, cards, pesquisa, gráfico, mapa, autor)
public/detalhes.html        Detalhes do clube
public/favoritos.html       Meus Favoritos
public/cadastro_times.html  CRUD (administrador)
public/modulos/login/       Login e cadastro de usuários
public/assets/js/login.js   Sessão do usuário (sessionStorage)
public/assets/scripts/app.js
public/assets/css/styles.css
```

## 📊 Fontes dos dados

Wikipédia, CBF e sites oficiais dos clubes. Tabela ao vivo: football-data.org. Tabela salva e estatísticas de reserva: ESPN (consulta em 01/12/2026). Escudos e imagens pertencem aos respectivos clubes e autores, com uso educacional.

## 👤 Autor

**Mauricio Benevenuto Camargos Leroy**, estudante de Sistemas de Informação na PUC Minas (Betim)

[LinkedIn](https://www.linkedin.com/in/mauricio-benevenuto-709996434/) · [GitHub](https://github.com/mauriciobenevenuto18-sketch) · [Instagram](https://www.instagram.com/mauricio_benevenuto/)
