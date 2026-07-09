const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatarCentavos(centavos) {
  return brl.format((centavos ?? 0) / 100);
}

const dataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** A hora vem do servidor como texto, tipo 2026-07-08T14:32:01. */
export function formatarDataHora(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : dataHora.format(d);
}

// Mostra só o fim do CPF (•••.•••.247-25) — não expõe o número inteiro na tela.
export function mascararCpf(cpf) {
  const d = (cpf ?? '').replace(/\D/g, '');
  if (d.length !== 11) return cpf || '';
  return `•••.•••.${d.slice(6, 9)}-${d.slice(9)}`;
}
