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

const dataHoraCompleta = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Data e hora inteiras para o comprovante: 08/07/2026 14:32. */
export function formatarDataHoraCompleta(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : dataHoraCompleta.format(d);
}

const diaMesLongo = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });

/** Cabeçalho de grupo do extrato: Hoje, Ontem ou "8 de julho". Recebe "AAAA-MM-DD". */
export function rotuloDia(dia) {
  if (!dia) return '';
  // meio-dia para o fuso não empurrar a data para o dia anterior
  const d = new Date(`${dia}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dia;
  const mesmaData = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const hoje = new Date();
  const ontem = new Date();
  ontem.setDate(hoje.getDate() - 1);
  if (mesmaData(d, hoje)) return 'Hoje';
  if (mesmaData(d, ontem)) return 'Ontem';
  return diaMesLongo.format(d);
}

// No extrato a conta é informação de apoio — esconde o começo, mostra só o fim.
export function mascararConta(numero) {
  const t = (numero ?? '').trim();
  if (t.length <= 4) return t;
  return `${'•'.repeat(t.length - 4)}${t.slice(-4)}`;
}

// Mostra só o fim do CPF (•••.•••.247-25) — não expõe o número inteiro na tela.
export function mascararCpf(cpf) {
  const d = (cpf ?? '').replace(/\D/g, '');
  if (d.length !== 11) return cpf || '';
  return `•••.•••.${d.slice(6, 9)}-${d.slice(9)}`;
}
