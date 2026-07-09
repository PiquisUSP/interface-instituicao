import { useState } from 'react';
import { login, mensagemErro } from '../api/client.js';
import BrandPanel from '../components/BrandPanel.jsx';

export default function Login({ banco, numeroInicial, onLogado, onCriarConta }) {
  const [numeroConta, setNumeroConta] = useState(numeroInicial || '');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    const resp = await login({ numeroConta: numeroConta.trim(), senha });
    setCarregando(false);
    if (resp.status === 200 && resp.data) {
      onLogado(resp.data); // { token, numeroConta }
    } else {
      setErro(mensagemErro(resp, 'Conta ou senha incorretos.'));
    }
  }

  return (
    <div className="auth">
      <BrandPanel banco={banco} />
      <form className="auth-form" onSubmit={entrar}>
        <h2>Entrar na sua conta</h2>
        <div className="field">
          <label htmlFor="loginConta">Número da conta</label>
          <input
            id="loginConta"
            value={numeroConta}
            onChange={(e) => setNumeroConta(e.target.value)}
            placeholder="12345-6"
            autoComplete="off"
            autoFocus
          />
        </div>
        <div className="field">
          <label htmlFor="loginSenha">Senha</label>
          <input
            id="loginSenha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        {erro && <div className="alerta erro" role="alert">{erro}</div>}
        <button className="btn-primary" type="submit" disabled={carregando || !numeroConta.trim() || !senha}>
          {carregando ? 'Entrando…' : 'Entrar'}
        </button>
        <button className="link-btn" type="button" onClick={onCriarConta}>
          Ainda não tem conta? Criar conta
        </button>
      </form>
    </div>
  );
}
