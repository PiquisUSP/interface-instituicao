import { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import CriarConta from './pages/CriarConta.jsx';
import Painel from './pages/Painel.jsx';
import { ToastProvider } from './components/Toasts.jsx';
import { definirAoExpirarSessao } from './api/client.js';

export default function App({ banco }) {
  const [tela, setTela] = useState('login');
  const [sessao, setSessao] = useState(null); // { token, numeroConta }
  const [numeroPrefill, setNumeroPrefill] = useState('');
  // Preenchido quando o servidor derruba a sessão (token vencido) — o login mostra o porquê.
  const [avisoLogin, setAvisoLogin] = useState('');

  useEffect(() => {
    definirAoExpirarSessao(() => {
      setSessao(null);
      setAvisoLogin('Sua sessão expirou. Entre de novo para continuar.');
      setTela('login');
    });
    return () => definirAoExpirarSessao(null);
  }, []);

  return (
    <ToastProvider>
      <div className="app">
        <div className="conteudo">
          {tela === 'login' && (
            <Login
              banco={banco}
              numeroInicial={numeroPrefill}
              aviso={avisoLogin}
              onLogado={(s) => {
                setSessao(s);
                setAvisoLogin('');
                setTela('painel');
              }}
              onCriarConta={() => setTela('criar')}
            />
          )}
          {tela === 'criar' && (
            <CriarConta
              banco={banco}
              onVoltar={(numeroCriado) => {
                if (numeroCriado) setNumeroPrefill(numeroCriado);
                setTela('login');
              }}
            />
          )}
          {tela === 'painel' && sessao && (
            <Painel
              banco={banco}
              sessao={sessao}
              onSair={() => {
                setSessao(null);
                setAvisoLogin('');
                setTela('login');
              }}
            />
          )}
        </div>
      </div>
    </ToastProvider>
  );
}
