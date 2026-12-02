/* =========================================================
   Módulo de login — Maiores Times do Eixo MG / SP / RJ
   Autor: Mauricio Benevenuto Camargos Leroy

   Funções principais:
   - initLoginApp()            carrega o usuário corrente (sessionStorage) e a lista de usuários (JSON Server)
   - loginUser(login, senha)   valida login e senha; se ok, salva usuarioCorrente no sessionStorage
   - logoutUser()              apaga usuarioCorrente e volta para o formulário de login
   - addUser(nome, login, senha, email)  cadastra um novo usuário no JSON Server
   - usuarioEstaLogado()       true se existe usuário corrente
   - usuarioEhAdmin()          true se o usuário corrente é administrador
   ========================================================= */

const LOGIN_URL = '/modulos/login/index.html';
const HOME_URL = '/index.html';
const API_USUARIOS = '/usuarios';
const CHAVE_USUARIO = 'usuarioCorrente';

// Objeto do usuário logado: { id, nome, login, senha, email, admin }
let usuarioCorrente = {};

// Lista de usuários carregada do JSON Server
let db_usuarios = [];

// Lê o usuário corrente do sessionStorage
function carregarUsuarioCorrente() {
  try {
    usuarioCorrente = JSON.parse(sessionStorage.getItem(CHAVE_USUARIO)) || {};
  } catch (erro) {
    usuarioCorrente = {};
  }
  return usuarioCorrente;
}

function usuarioEstaLogado() {
  return Boolean(usuarioCorrente && usuarioCorrente.login);
}

// Administradores podem cadastrar, alterar e excluir times
function usuarioEhAdmin() {
  return usuarioEstaLogado() && usuarioCorrente.admin === true;
}

// Inicializa o módulo: usuário corrente + usuários do servidor
async function initLoginApp() {
  carregarUsuarioCorrente();
  try {
    const resposta = await fetch(API_USUARIOS);
    if (!resposta.ok) throw new Error('Erro HTTP: ' + resposta.status);
    db_usuarios = await resposta.json();
  } catch (erro) {
    console.error('Não foi possível carregar os usuários:', erro);
    db_usuarios = [];
  }
  return db_usuarios;
}

// Procura o usuário e valida a senha. Retorna true se o login deu certo.
function loginUser(login, senha) {
  const usuario = db_usuarios.find(u => u.login === login);
  if (!usuario || usuario.senha !== senha) {
    return false;
  }

  usuarioCorrente = {
    id: usuario.id,
    nome: usuario.nome,
    login: usuario.login,
    senha: usuario.senha,
    email: usuario.email,
    admin: usuario.admin === true
  };
  sessionStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuarioCorrente));
  return true;
}

// Encerra a sessão e volta para o formulário de login
function logoutUser() {
  usuarioCorrente = {};
  sessionStorage.removeItem(CHAVE_USUARIO);
  window.location.href = LOGIN_URL;
}

// Cadastra um novo usuário no JSON Server
async function addUser(nome, login, senha, email) {
  if (db_usuarios.some(u => u.login === login)) {
    throw new Error('Já existe um usuário com esse login.');
  }
  const resposta = await fetch(API_USUARIOS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, login, senha, email, admin: false })
  });
  if (!resposta.ok) throw new Error('Erro HTTP: ' + resposta.status);
  const novo = await resposta.json();
  db_usuarios.push(novo);
  return novo;
}

// O usuário corrente já fica disponível assim que o script é carregado
carregarUsuarioCorrente();
