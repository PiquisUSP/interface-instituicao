// Resolve a porta do Vite em dev: PORTA_VITE explícita vence, senão a
// portaDev do banco.json do banco escolhido (variável BANCO), senão 5173.
// Cada banco tem a sua para poderem rodar lado a lado sem conflito.

const fs = require('node:fs');
const path = require('node:path');

function portaDev() {
  if (process.env.PORTA_VITE) return Number(process.env.PORTA_VITE);
  const id = process.env.BANCO || 'meridiano';
  const arquivo = path.join(__dirname, '..', 'bancos', id, 'banco.json');
  try {
    const cfg = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    if (cfg.portaDev) return Number(cfg.portaDev);
  } catch {
    // banco.json ausente ou inválido — o main.js já mostra o erro amigável;
    // aqui só cai no padrão para o Vite conseguir subir.
  }
  return 5173;
}

module.exports = { portaDev };
