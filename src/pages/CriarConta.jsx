import { useState } from 'react';
import { criarConta, mensagemErro } from '../api/client.js';
import BrandPanel from '../components/BrandPanel.jsx';
import CampoSenha from '../components/CampoSenha.jsx';
import { forcaSenha, mascararCpfDigitando, SENHA_MINIMO, soDigitos, validarCpf } from '../validacao.js';

const ROTULO_FORCA = { fraca: 'senha fraca', media: 'senha razoável', forte: 'senha forte' };

export default function CriarConta({ banco, onVoltar }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  // Erros por campo aparecem quando a pessoa sai do campo, não a cada tecla.
  const [erroCpf, setErroCpf] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [erroConfirmacao, setErroConfirmacao] = useState('');
  const [numeroCriado, setNumeroCriado] = useState('');
  const [carregando, setCarregando] = useState(false);

  const forca = forcaSenha(senha);
  const preenchido = nome.trim() && cpf.trim() && senha && confirmacao;
  const valido =
    preenchido && validarCpf(cpf) && senha.length >= SENHA_MINIMO && senha === confirmacao;

  async function criar(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    // CPF vai só com os dígitos — é a forma canônica que o resto do sistema compara.
    const resp = await criarConta({ cpf: soDigitos(cpf), nome: nome.trim(), senha });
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
            É rápido: seu nome, CPF e uma senha. Leva menos de um minuto.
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
              onChange={(e) => {
                setCpf(mascararCpfDigitando(e.target.value));
                setErroCpf('');
              }}
              onBlur={() => {
                if (cpf && !validarCpf(cpf)) setErroCpf('CPF inválido — confira os números.');
              }}
              placeholder="529.982.247-25"
              autoComplete="off"
              inputMode="numeric"
              aria-invalid={erroCpf ? true : undefined}
            />
            {erroCpf && <span className="field-erro" role="alert">{erroCpf}</span>}
          </div>
          <CampoSenha
            id="criarSenha"
            label="Senha"
            value={senha}
            onChange={(e) => {
              setSenha(e.target.value);
              setErroSenha('');
            }}
            onBlur={() => {
              if (senha && senha.length < SENHA_MINIMO) {
                setErroSenha(`A senha precisa de pelo menos ${SENHA_MINIMO} caracteres.`);
              }
            }}
            placeholder={`pelo menos ${SENHA_MINIMO} caracteres`}
            erro={erroSenha}
          />
          {senha && (
            <div className={`senha-forca ${forca}`}>
              <span className="senha-forca-barras" aria-hidden="true">
                <i /><i /><i />
              </span>
              {ROTULO_FORCA[forca]}
            </div>
          )}
          <CampoSenha
            id="criarConfirmacao"
            label="Confirme a senha"
            value={confirmacao}
            onChange={(e) => {
              setConfirmacao(e.target.value);
              setErroConfirmacao('');
            }}
            onBlur={() => {
              if (confirmacao && senha !== confirmacao) {
                setErroConfirmacao('As senhas não são iguais. Confira e tente de novo.');
              }
            }}
            placeholder="repita a senha"
            erro={erroConfirmacao}
          />
          {erro && <div className="alerta erro" role="alert">{erro}</div>}
          <button className="btn-primary" type="submit" disabled={carregando || !valido}>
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
