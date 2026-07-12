// Conversa com o servidor do banco através do processo main do Electron.
// Toda resposta volta como { status, data }; status 0 = servidor não respondeu.

// Avisado quando uma chamada COM token volta 401: o token venceu no servidor.
// O App usa isso para voltar ao login — só o login errado (sem token) não conta.
let aoExpirarSessao = null;
export function definirAoExpirarSessao(fn) {
  aoExpirarSessao = fn;
}

const request = async (req) => {
  const resp = await window.api.request(req);
  if (resp.status === 401 && req.token && aoExpirarSessao) aoExpirarSessao();
  return resp;
};

// O número da conta fica por conta do servidor, que gera um novo.
export function criarConta({ cpf, nome, senha }) {
  return request({ method: 'POST', path: '/contas', body: { cpf, nome, senha } });
}

export function login({ numeroConta, senha }) {
  return request({ method: 'POST', path: '/sessoes', body: { numeroConta, senha } });
}

// Dados públicos da conta (número e CPF) — usado para sugerir o CPF como chave.
export function consultarConta(numero) {
  return request({ method: 'GET', path: `/contas/${encodeURIComponent(numero)}` });
}

export function consultarSaldo(numero, token) {
  return request({ method: 'GET', path: `/contas/${encodeURIComponent(numero)}/saldo`, token });
}

export function consultarExtrato(numero, token) {
  return request({ method: 'GET', path: `/contas/${encodeURIComponent(numero)}/extrato`, token });
}

// Chaves já atreladas a esta conta (o servidor devolve só os valores).
export function listarChaves(numero, token) {
  return request({ method: 'GET', path: `/contas/${encodeURIComponent(numero)}/chaves`, token });
}

export function registrarChave(numero, token, { tipo, valor }) {
  return request({
    method: 'POST',
    path: `/contas/${encodeURIComponent(numero)}/chaves`,
    token,
    body: { tipo, valor: valor || null },
  });
}

// Portabilidade: uma chave que já existe passa a apontar para esta conta.
export function atualizarChave(numero, token, { tipo, valor }) {
  return request({
    method: 'PUT',
    path: `/contas/${encodeURIComponent(numero)}/chaves`,
    token,
    body: { tipo, valor },
  });
}

// Favoritos de transferência da conta (destinos salvos com apelido, guardados no
// banco da instituição). Exigem login.
export function listarFavoritos(numero, token) {
  return request({ method: 'GET', path: `/contas/${encodeURIComponent(numero)}/favoritos`, token });
}

export function adicionarFavorito(numero, token, { apelido, chave, idInstituicao, numeroConta, nome }) {
  return request({
    method: 'POST',
    path: `/contas/${encodeURIComponent(numero)}/favoritos`,
    token,
    body: { apelido, chave: chave || null, idInstituicao, numeroConta, nome },
  });
}

export function removerFavorito(numero, token, id) {
  return request({
    method: 'DELETE',
    path: `/contas/${encodeURIComponent(numero)}/favoritos/${encodeURIComponent(id)}`,
    token,
  });
}

export function transferir(numero, token, { idInstituicaoDestino, contaDestino, valorCentavos }) {
  return request({
    method: 'POST',
    path: `/contas/${encodeURIComponent(numero)}/transferir`,
    token,
    body: { idInstituicaoDestino, contaDestino, valorCentavos },
  });
}

// Resolve o destino de uma transferência (por chave OU instituição+conta). A
// instituição pergunta ao Banco Central, que roteia para a instituição de destino.
export function resolverDestino({ chave, instituicao, conta }) {
  const p = new URLSearchParams();
  if (chave) p.set('chave', chave);
  if (instituicao) p.set('instituicao', instituicao);
  if (conta) p.set('conta', conta);
  return request({ method: 'GET', path: `/destino?${p.toString()}` });
}

/** Converte uma resposta de erro em mensagem amigável para o usuário. */
export function mensagemErro(resp, padrao) {
  // 0/502/503 vêm com mensagens técnicas do servidor; trocamos antes de exibir.
  if (resp.status === 0) return 'Não conseguimos falar com o banco agora. Tente de novo em instantes.';
  if (resp.status === 503) return 'Estamos passando por uma instabilidade. Tente novamente já já.';
  if (resp.status === 502) return 'O cadastro de chaves está temporariamente fora do ar.';
  if (resp.data && resp.data.erro) return resp.data.erro;
  if (resp.status === 401) return 'Sua sessão expirou. Entre novamente.';
  return padrao || 'Algo não saiu como esperado. Tente de novo.';
}
