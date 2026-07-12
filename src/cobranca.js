// "Cobrança copia e cola": um código de texto que carrega instituição, conta e
// valor opcional. Só a interface entende essa sintaxe — o servidor nunca a vê:
// ao colar, o app preenche a transferência e resolve o destino como sempre.
//
// Formato: PIQUIS-CP1:<instituicao>:<conta>:<centavos ou vazio>:<soma>
// A soma verificadora (2 caracteres, base 36) pega código cortado ou alterado
// no meio do caminho (WhatsApp, e-mail…).

const PREFIXO = 'PIQUIS-CP1';

function somaVerificadora(texto) {
  let soma = 0;
  for (let i = 0; i < texto.length; i++) soma = (soma * 31 + texto.charCodeAt(i)) % 1296;
  return soma.toString(36).toUpperCase().padStart(2, '0');
}

export function gerarCodigoCobranca({ instituicao, conta, centavos }) {
  const corpo = `${instituicao}:${conta}:${centavos ? String(centavos) : ''}`;
  return `${PREFIXO}:${corpo}:${somaVerificadora(corpo)}`;
}

/** O texto tem cara de código de cobrança? (para decidir tratar o que foi colado) */
export function pareceCodigoCobranca(texto) {
  return (texto ?? '').trim().toUpperCase().startsWith(`${PREFIXO}:`);
}

/** Devolve { instituicao, conta, centavos } ou null se o código não fechar. */
export function lerCodigoCobranca(texto) {
  const partes = (texto ?? '').trim().split(':');
  if (partes.length !== 5 || partes[0].toUpperCase() !== PREFIXO) return null;
  const [, instituicao, conta, valor, soma] = partes;
  if (!instituicao || !conta) return null;
  if (somaVerificadora(`${instituicao}:${conta}:${valor}`) !== soma.toUpperCase()) return null;
  if (valor && !/^[1-9]\d*$/.test(valor)) return null;
  return { instituicao, conta, centavos: valor ? parseInt(valor, 10) : 0 };
}
