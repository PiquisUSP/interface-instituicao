import { useState } from 'react';
import Login from './pages/Login.jsx';
import CriarConta from './pages/CriarConta.jsx';
import Painel from './pages/Painel.jsx';

export default function App({ banco }) {
  const [tela, setTela] = useState('login');
  const [sessao, setSessao] = useState(null); // { token, numeroConta }
  const [numeroPrefill, setNumeroPrefill] = useState('');

  return (
    <div className="app">
      <div className="conteudo">
        {tela === 'login' && (
          <Login
            banco={banco}
            numeroInicial={numeroPrefill}
            onLogado={(s) => {
              setSessao(s);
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
              setTela('login');
            }}
          />
        )}
      </div>
    </div>
  );
}
