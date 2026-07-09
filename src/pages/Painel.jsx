import { useCallback, useEffect, useState } from 'react';
import {
  atualizarChave,
  consultarConta,
  consultarExtrato,
  consultarSaldo,
  mensagemErro,
  registrarChave,
} from '../api/client.js';
import { formatarCentavos, formatarDataHora } from '../format.js';
import Logo from '../components/Logo.jsx';

const TIPOS_CHAVE = ['CPF', 'TELEFONE', 'EMAIL', 'ALEATORIA'];

export default function Painel({ banco, sessao, onSair }) {
  const { token, numeroConta } = sessao;

  const [saldo, setSaldo] = useState(null);
  const [transacoes, setTransacoes] = useState(null);
  const [cpf, setCpf] = useState('');
  const [erroConsulta, setErroConsulta] = useState('');
  const [atualizando, setAtualizando] = useState(false);

  const atualizar = useCallback(async () => {
    setAtualizando(true);
    setErroConsulta('');
    const [s, x, c] = await Promise.all([
      consultarSaldo(numeroConta, token),
      consultarExtrato(numeroConta, token),
      consultarConta(numeroConta),
    ]);
    setAtualizando(false);
    if (s.status === 200 && s.data) setSaldo(s.data.saldoCentavos);
    else setErroConsulta(mensagemErro(s, 'Não foi possível consultar o saldo.'));
    if (x.status === 200 && x.data) setTransacoes(x.data.transacoes ?? []);
    if (c.status === 200 && c.data) setCpf(c.data.cpf ?? '');
  }, [numeroConta, token]);

  useEffect(() => {
    atualizar();
  }, [atualizar]);

  return (
    <div className="painel">
      <header className="app-header">
        <Logo className="logo logo-media" />
        <span className="app-header-nome">{banco.nome}</span>
        <div className="app-header-direita">
          <span className="conta-chip">Conta {numeroConta}</span>
          <button className="btn-sair" type="button" onClick={onSair}>
            Sair
          </button>
        </div>
      </header>

      <div className="painel-body">
        <div className="coluna">
          <section className="card">
            <div className="card-head">
              <h3 className="card-title">Saldo disponível</h3>
              <button className="link-btn" type="button" onClick={atualizar} disabled={atualizando}>
                {atualizando ? 'atualizando…' : 'atualizar'}
              </button>
            </div>
            <div className="saldo-valor">{saldo === null ? '—' : formatarCentavos(saldo)}</div>
            {erroConsulta && <div className="alerta erro" role="alert">{erroConsulta}</div>}
          </section>

          <ChavesPiquis banco={banco} numeroConta={numeroConta} token={token} cpf={cpf} />
        </div>

        <section className="card">
          <div className="card-head">
            <h3 className="card-title">Extrato</h3>
          </div>
          <Extrato transacoes={transacoes} numeroConta={numeroConta} />
        </section>
      </div>
    </div>
  );
}

function Extrato({ transacoes, numeroConta }) {
  if (transacoes === null) {
    return <p className="vazio">Carregando extrato…</p>;
  }
  if (transacoes.length === 0) {
    return <p className="vazio">Você ainda não tem movimentações na sua conta.</p>;
  }
  return (
    <ul className="extrato-list">
      {transacoes.map((t, i) => {
        const recebida = t.contaDestino === numeroConta;
        const outraConta = recebida ? t.contaOrigem : t.contaDestino;
        return (
          <li key={t.id ?? i}>
            <span className="tx-desc">
              {recebida ? 'Transferência recebida' : 'Transferência enviada'}
            </span>
            <span className="tx-meta">
              {recebida ? 'de' : 'para'} {outraConta ?? '—'} · {formatarDataHora(t.horaTransacao)}
            </span>
            <span className={`tx-valor ${recebida ? 'pos' : 'neg'}`}>
              {recebida ? '+ ' : '− '}
              {formatarCentavos(Math.abs(t.valorCentavos))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ChavesPiquis({ banco, numeroConta, token, cpf }) {
  const [tipo, setTipo] = useState('CPF');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  // O servidor não devolve as chaves já cadastradas, então guardamos
  // aqui só as que a pessoa criar enquanto estiver logada.
  const [chaves, setChaves] = useState([]);
  // Preenchida quando o servidor avisa que a chave já existe em outro banco:
  // a pessoa decide se cancela ou traz a chave para cá.
  const [conflito, setConflito] = useState(null);

  const aleatoria = tipo === 'ALEATORIA';
  // Chave do tipo CPF é sempre o CPF do dono — o banco preenche por você.
  const tipoCpf = tipo === 'CPF';
  const valorFinal = aleatoria ? null : tipoCpf ? cpf : valor.trim();

  function registrou(data) {
    setChaves((antes) => [...antes, { tipo: data.tipo, valor: data.valor }]);
    setValor('');
  }

  async function cadastrar(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    const resp = await registrarChave(numeroConta, token, {
      tipo,
      valor: valorFinal,
    });
    setCarregando(false);
    if (resp.status === 201 && resp.data) {
      registrou(resp.data);
    } else if (resp.status === 409) {
      setConflito({ tipo, valor: valorFinal });
    } else {
      setErro(mensagemErro(resp, 'Não foi possível cadastrar a chave.'));
    }
  }

  async function trazerChave() {
    setErro('');
    setCarregando(true);
    const resp = await atualizarChave(numeroConta, token, conflito);
    setCarregando(false);
    setConflito(null);
    if (resp.status === 200 && resp.data) {
      registrou(resp.data);
    } else {
      setErro(mensagemErro(resp, 'Não foi possível trazer a chave.'));
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <h3 className="card-title">Chaves Piquis</h3>
      </div>
      <form className="chave-form" onSubmit={cadastrar}>
        <div className="field">
          <label htmlFor="chaveTipo">Tipo</label>
          <select
            id="chaveTipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            disabled={!!conflito}
          >
            {TIPOS_CHAVE.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="chaveValor">Valor</label>
          <input
            id="chaveValor"
            value={aleatoria ? '' : tipoCpf ? cpf : valor}
            onChange={(e) => setValor(e.target.value)}
            disabled={aleatoria || tipoCpf || !!conflito}
            placeholder={aleatoria ? 'criada automaticamente para você' : 'valor da chave'}
            autoComplete="off"
          />
        </div>
        {conflito ? (
          <div className="alerta aviso" role="alert">
            Essa chave já está cadastrada em outro banco. Quer trazer para o {banco.nome}?
            <div className="conflito-acoes">
              <button
                type="button"
                className="btn-primary"
                onClick={trazerChave}
                disabled={carregando}
              >
                {carregando ? 'Trazendo…' : `Trazer para o ${banco.nome}`}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setConflito(null)}
                disabled={carregando}
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            {erro && <div className="alerta erro" role="alert">{erro}</div>}
            <button
              className="btn-primary"
              type="submit"
              disabled={carregando || (!aleatoria && !valorFinal)}
            >
              {carregando ? 'Cadastrando…' : 'Cadastrar chave'}
            </button>
          </>
        )}
      </form>
      {chaves.length > 0 && (
        <ul className="chave-list">
          {chaves.map((c, i) => (
            <li key={i}>
              <span className="chave-tipo">{c.tipo}</span>
              <span className="chave-valor">{c.valor ?? 'chave aleatória cadastrada'}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="chave-nota">
        Cadastrar chaves é opcional — as que você criar aparecem aqui em cima.
      </p>
    </section>
  );
}
