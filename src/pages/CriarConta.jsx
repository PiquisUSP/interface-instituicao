import { useState } from 'react';
import { criarConta, mensagemErro } from '../api/client.js';
import BrandPanel from '../components/BrandPanel.jsx';

export default function CriarConta({ banco, onVoltar }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [numeroCriado, setNumeroCriado] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function criar(e) {
    e.preventDefault();
    setErro('');
    if (senha !== confirmacao) {
      setErro('As senhas não são iguais. Confira e tente de novo.');
      return;
    }
    setCarregando(true);
    const resp = await criarConta({ cpf: cpf.trim(), nome: nome.trim(), senha });
    setCarregando(false);
    if (resp.status === 201 && resp.data) {
      setNumeroCriado(resp.data.numeroConta);
    } else {
      setErro(mensagemErro(resp, 'Não foi possível criar a conta.'));
    }
  }

  return (
    <div className="auth">
      <BrandPanel banco={banco} />
      {numeroCriado ? (
        <div className="auth-form">
          <h2>Conta criada</h2>
          <div className="alerta sucesso" role="status">
            Sua conta está pronta! Número:{' '}
            <strong className="mono">{numeroCriado}</strong>
            <br />
            Guarde esse número — é com ele que você entra.
          </div>
          <button className="btn-primary" type="button" onClick={() => onVoltar(numeroCriado)}>
            Ir para o login
          </button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={criar}>
          <h2>Abrir uma conta</h2>
          <p className="hint">
            Só precisamos do seu CPF e de uma senha — leva menos de um minuto.
          </p>
          <div className="field">
            <label htmlFor="criarNome">Nome</label>
            <input
              id="criarNome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome completo"
              autoComplete="off"
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="criarCpf">CPF</label>
            <input
              id="criarCpf"
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
              placeholder="529.982.247-25"
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="criarSenha">Senha</label>
            <input
              id="criarSenha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="escolha uma senha"
            />
          </div>
          <div className="field">
            <label htmlFor="criarConfirmacao">Confirme a senha</label>
            <input
              id="criarConfirmacao"
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              placeholder="repita a senha"
            />
          </div>
          {erro && <div className="alerta erro" role="alert">{erro}</div>}
          <button
            className="btn-primary"
            type="submit"
            disabled={carregando || !nome.trim() || !cpf.trim() || !senha || !confirmacao}
          >
            {carregando ? 'Criando…' : 'Criar conta'}
          </button>
          <button className="link-btn" type="button" onClick={() => onVoltar('')}>
            Já tenho conta — voltar ao login
          </button>
        </form>
      )}
    </div>
  );
}
