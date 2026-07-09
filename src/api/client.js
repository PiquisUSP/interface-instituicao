// Conversa com o servidor do banco através do processo main do Electron.
// Toda resposta volta como { status, data }; status 0 = servidor não respondeu.

const request = (req) => window.api.request(req);

// O número da conta fica por conta do servidor, que gera um novo.
export function criarConta({ cpf, senha }) {
  return request({ method: 'POST', path: '/contas', body: { cpf, senha } });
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
