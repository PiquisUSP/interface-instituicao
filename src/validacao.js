// Validações e máscaras dos formulários. Elas só ajudam a pessoa a acertar
// antes de enviar — o servidor continua validando tudo de novo.
//
// Importante: máscara é só para a TELA. O que vai para o servidor é a forma
// canônica (CPF e telefone só dígitos), porque o servidor de chaves compara
// as strings exatamente como chegam.

export const soDigitos = (s) => (s ?? '').replace(/\D/g, '');

// Texto composto só de dígitos e pontuação de máscara (CPF/telefone digitado).
const pareceNumerico = (t) => /^[\d().\-\s]+$/.test(t);

/** Confere os dois dígitos verificadores do CPF. */
export function validarCpf(cpf) {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (fatia, pesoInicial) => {
    let soma = 0;
    for (let i = 0; i < fatia.length; i++) soma += Number(fatia[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(d.slice(0, 9), 10) === Number(d[9]) && dv(d.slice(0, 10), 11) === Number(d[10]);
}

/** Formata o CPF conforme a pessoa digita: 529.982.247-25. */
export function mascararCpfDigitando(texto) {
  const d = soDigitos(texto).slice(0, 11);
  let saida = d.slice(0, 3);
  if (d.length > 3) saida += '.' + d.slice(3, 6);
  if (d.length > 6) saida += '.' + d.slice(6, 9);
  if (d.length > 9) saida += '-' + d.slice(9);
  return saida;
}

/** Só o formato geral (algo@dominio.algo) — pega erro de digitação, não mais que isso. */
export function validarEmail(texto) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((texto ?? '').trim());
}

/** Telefone brasileiro: DDD + 8 ou 9 dígitos. */
export function validarTelefone(texto) {
  const d = soDigitos(texto);
  return d.length === 10 || d.length === 11;
}

/** Formata o telefone conforme a pessoa digita: (11) 98765-4321. */
export function mascararTelefoneDigitando(texto) {
  const d = soDigitos(texto).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  // Com 11 dígitos o hífen entra depois do 5º; com 10, depois do 4º.
  const corte = d.length === 11 ? 7 : 6;
  if (d.length <= corte) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}-${d.slice(corte)}`;
}

/**
 * Número de conta não tem formato fixo (o servidor gera 8 dígitos, mas aceita
 * outros, tipo "1001-1") — a máscara só barra o que nunca faz parte: letras etc.
 */
export function mascararNumeroConta(texto) {
  return (texto ?? '').replace(/[^\d-]/g, '');
}

/** Forma canônica de uma chave para enviar ao servidor: CPF/telefone viram só dígitos. */
export function normalizarChave(texto) {
  const t = (texto ?? '').trim();
  const d = soDigitos(t);
  return t && d && pareceNumerico(t) ? d : t;
}

/**
 * Máscara ao vivo do campo de chave (CPF, telefone ou e-mail no mesmo campo).
 * Enquanto a pessoa digita dígitos, formata como CPF; se os 11 dígitos não
 * fecharem os verificadores, é telefone celular. Texto com letra ou @ (e-mail,
 * chave aleatória) passa reto. O caso do fixo (10 dígitos) se resolve no blur,
 * com formatarChave.
 */
export function mascararChaveDigitando(texto) {
  const t = texto ?? '';
  const d = soDigitos(t);
  if (!d || !pareceNumerico(t) || d.length > 11) return t;
  // Já está com cara de telefone (ou a pessoa abriu parêntese)? Segue telefone —
  // senão apagar um dígito de um telefone completo voltaria para o formato de CPF.
  if (t.startsWith('(')) return mascararTelefoneDigitando(d);
  if (d.length === 11 && !validarCpf(d)) return mascararTelefoneDigitando(d);
  return mascararCpfDigitando(d);
}

/**
 * Deixa uma chave apresentável: CPF ganha pontos e traço (reconhecido pelos
 * dígitos verificadores), telefone ganha DDD entre parênteses, o resto fica como está.
 */
export function formatarChave(valor) {
  const t = (valor ?? '').trim();
  const d = soDigitos(t);
  if (!t || !d || !pareceNumerico(t)) return t;
  if (d.length === 11 && validarCpf(d)) return mascararCpfDigitando(d);
  if (d.length === 10 || d.length === 11) return mascararTelefoneDigitando(d);
  return t;
}

export const SENHA_MINIMO = 6;

/**
 * Classifica a senha em fraca | media | forte, só como dica visual:
 * comprimento e variedade (letras, números, símbolos) contam pontos.
 */
export function forcaSenha(senha) {
  const s = senha ?? '';
  let pontos = 0;
  if (s.length >= SENHA_MINIMO) pontos++;
  if (s.length >= 10) pontos++;
  if (/[a-zA-Z]/.test(s) && /\d/.test(s)) pontos++;
  if (/[^a-zA-Z0-9]/.test(s)) pontos++;
  if (pontos >= 3) return 'forte';
  if (pontos === 2) return 'media';
  return 'fraca';
}
