import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// A identidade do banco vem do Electron e vira variáveis de CSS —
// os componentes não precisam saber qual banco está rodando.
const banco = window.banco;
const raiz = document.documentElement.style;
raiz.setProperty('--brand-light', banco.cores.claro.primaria);
raiz.setProperty('--brand-ink-light', banco.cores.claro.texto);
raiz.setProperty('--brand-dark', banco.cores.escuro.primaria);
raiz.setProperty('--brand-ink-dark', banco.cores.escuro.texto);
document.title = `${banco.nome} — Instituição`;

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App banco={banco} />
  </React.StrictMode>
);
