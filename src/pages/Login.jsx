import { useState } from 'react';
import { login, mensagemErro } from '../api/client.js';
import BrandPanel from '../components/BrandPanel.jsx';
import CampoSenha from '../components/CampoSenha.jsx';
import { mascararNumeroConta } from '../validacao.js';

export default function Login({ banco, numeroInicial, aviso, onLogado, onCriarConta }) {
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
        {aviso && !erro && <div className="alerta aviso" role="status">{aviso}</div>}
        <div className="field">
          <label htmlFor="loginConta">Número da conta</label>
          <input
            id="loginConta"
            value={numeroConta}
            onChange={(e) => setNumeroConta(mascararNumeroConta(e.target.value))}
            placeholder="12345-6"
            autoComplete="off"
            inputMode="numeric"
            autoFocus
          />
        </div>
        <CampoSenha
          id="loginSenha"
          label="Senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="••••••••"
        />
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
