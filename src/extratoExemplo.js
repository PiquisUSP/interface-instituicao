// Extrato de exemplo, inventado aqui na interface: deixa a tela do extrato
// viva para demonstração enquanto não existem transferências de verdade.
// Mesmo formato do TransacaoResponse do servidor; as datas são relativas a
// hoje para os grupos (Hoje, Ontem…) aparecerem.

function horaIso(diasAtras, hora, minuto) {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  d.setHours(hora, minuto, 12, 0);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

// Donos das contas do exemplo — no extrato real esses nomes vêm do servidor.
export const NOMES_EXEMPLO = {
  '4821-7': 'Marina Duarte',
  '77031-2': 'Rafael Nogueira',
  '8802-0': 'Luiza Prado',
  '31245-8': 'Padaria do Seu Chico',
};

// [dias atrás, hora, minuto, centavos (negativo = enviada), outra conta]
const MOVIMENTOS = [
  [0, 11, 24, 12050, '4821-7'],
  [0, 9, 2, -4600, '77031-2'],
  [1, 19, 41, 250000, '8802-0'],
  [1, 12, 15, -8990, '4821-7'],
  [3, 16, 33, -15000, '31245-8'],
  [4, 8, 55, 68231, '77031-2'],
  [4, 14, 7, -3200, '8802-0'],
  [6, 20, 18, 50000, '31245-8'],
];

export function extratoExemplo(numeroConta) {
  return MOVIMENTOS.map(([diasAtras, hora, minuto, centavos, outraConta], i) => {
    const recebida = centavos > 0;
    return {
      id: `exemplo-${String(i + 1).padStart(2, '0')}`,
      contaOrigem: recebida ? outraConta : numeroConta,
      contaDestino: recebida ? numeroConta : outraConta,
      valorCentavos: Math.abs(centavos),
      horaTransacao: horaIso(diasAtras, hora, minuto),
    };
  });
}
