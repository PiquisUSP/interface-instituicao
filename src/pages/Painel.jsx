import { useCallback, useEffect, useState } from 'react';
import {
  atualizarChave,
  consultarConta,
  consultarExtrato,
  consultarSaldo,
  listarChaves,
  mensagemErro,
  registrarChave,
} from '../api/client.js';
import { formatarCentavos, formatarDataHora, mascararCpf } from '../format.js';
import {
  formatarChave,
  mascararCpfDigitando,
  mascararTelefoneDigitando,
  soDigitos,
  validarEmail,
  validarTelefone,
} from '../validacao.js';
import Logo from '../components/Logo.jsx';
import IconeOlho from '../components/IconeOlho.jsx';
import { useToast } from '../components/Toasts.jsx';
import Transferir from './Transferir.jsx';
import Cobrar from './Cobrar.jsx';

const TIPOS_CHAVE = ['CPF', 'TELEFONE', 'EMAIL', 'ALEATORIA'];

// Tipos em que a pessoa digita o valor: como mascarar e validar cada um.
const VALIDACAO_CHAVE = {
  TELEFONE: {
    mascarar: mascararTelefoneDigitando,
    validar: validarTelefone,
    msgInvalida: 'Telefone incompleto — use DDD e número.',
  },
  EMAIL: {
    validar: validarEmail,
    msgInvalida: 'Esse e-mail não parece completo.',
  },
};

const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// O servidor devolve só o valor da chave, sem o tipo. Deduzimos pelo formato:
// e-mail tem @, chave aleatória é um UUID, e um valor igual ao CPF do dono é do
// tipo CPF; o resto tratamos como telefone.
function inferirTipo(valor, cpf) {
  if (!valor) return 'ALEATORIA';
  if (valor.includes('@')) return 'EMAIL';
  if (RE_UUID.test(valor)) return 'ALEATORIA';
  if (cpf && soDigitos(valor) === soDigitos(cpf)) return 'CPF';
  return 'TELEFONE';
}

export default function Painel({ banco, sessao, onSair }) {
  const { token, numeroConta } = sessao;

  const [saldo, setSaldo] = useState(null);
  // null = primeiro carregamento (skeleton); depois vira { erro } ou a lista.
  const [extrato, setExtrato] = useState(null);
  const [cpf, setCpf] = useState('');
  const [nome, setNome] = useState('');
  const [erroConsulta, setErroConsulta] = useState('');
  const [atualizando, setAtualizando] = useState(false);
  const [transferindo, setTransferindo] = useState(false);
  const [cobrando, setCobrando] = useState(false);
  const [saldoOculto, setSaldoOculto] = useState(
    () => localStorage.getItem('saldoOculto') === '1'
  );

  function alternarSaldoOculto() {
    const novo = !saldoOculto;
    setSaldoOculto(novo);
    localStorage.setItem('saldoOculto', novo ? '1' : '0');
  }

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
    if (x.status === 200 && x.data) setExtrato({ transacoes: x.data.transacoes ?? [] });
    // Falhou de novo depois de já ter carregado? Mantém a lista antiga na tela.
    else setExtrato((atual) => (atual?.transacoes ? atual : { erro: true }));
    if (c.status === 200 && c.data) {
      setCpf(c.data.cpf ?? '');
      setNome(c.data.nome ?? '');
    }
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
          <div className="usuario">
            <span className="usuario-nome">{nome || '—'}</span>
            <span className="usuario-sub">
              {mascararCpf(cpf)} · Conta {numeroConta}
            </span>
          </div>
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
            <div className="saldo-linha">
              <div className="saldo-valor">
                {saldo === null ? (
                  erroConsulta ? '—' : <span className="skeleton sk-saldo" aria-hidden="true" />
                ) : saldoOculto ? (
                  <span aria-label="Saldo oculto">••••••</span>
                ) : (
                  formatarCentavos(saldo)
                )}
              </div>
              <button
                className="icone-btn"
                type="button"
                onClick={alternarSaldoOculto}
                aria-label={saldoOculto ? 'Mostrar saldo' : 'Ocultar saldo'}
                aria-pressed={saldoOculto}
              >
                <IconeOlho cortado={saldoOculto} />
              </button>
            </div>
            {erroConsulta && <div className="alerta erro" role="alert">{erroConsulta}</div>}
            <div className="saldo-acoes">
              <button className="btn-primary" type="button" onClick={() => setTransferindo(true)}>
                Transferir
              </button>
              <button className="btn-ghost" type="button" onClick={() => setCobrando(true)}>
                Cobrar
              </button>
            </div>
          </section>

          <ChavesPiquis banco={banco} numeroConta={numeroConta} token={token} cpf={cpf} />
        </div>

        <section className="card">
          <div className="card-head">
            <h3 className="card-title">Extrato</h3>
          </div>
          <Extrato extrato={extrato} numeroConta={numeroConta} />
        </section>
      </div>
      {transferindo && (
        <Transferir banco={banco} sessao={sessao} saldoCentavos={saldo} onClose={() => setTransferindo(false)} />
      )}
      {cobrando && (
        <Cobrar banco={banco} numeroConta={numeroConta} onClose={() => setCobrando(false)} />
      )}
    </div>
  );
}

function SkeletonLinhas({ quantidade }) {
  return (
    <div className="sk-lista" aria-hidden="true">
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="sk-item">
          <span className="skeleton sk-linha" />
          <span className="skeleton sk-linha curta" />
        </div>
      ))}
    </div>
  );
}

function Extrato({ extrato, numeroConta }) {
  if (extrato === null) {
    return <SkeletonLinhas quantidade={4} />;
  }
  if (extrato.erro) {
    return (
      <p className="vazio">
        Não foi possível carregar o extrato. Use o “atualizar” ali em cima para tentar de novo.
      </p>
    );
  }
  const { transacoes } = extrato;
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
  const avisar = useToast();
  const [tipo, setTipo] = useState('CPF');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');
  const [erroValor, setErroValor] = useState('');
  const [carregando, setCarregando] = useState(false);
  // O servidor é a fonte da verdade da lista: ele guarda só o valor de cada
  // chave (o tipo é deduzido na hora de exibir). Recarregamos ao abrir e depois
  // de cada cadastro — assim a chave aleatória aparece com o valor real gerado
  // lá, e não como um rótulo genérico. null = ainda carregando (skeleton).
  const [chaves, setChaves] = useState(null);
  // Preenchida quando o servidor avisa que a chave já existe em outro banco:
  // a pessoa decide se cancela ou traz a chave para cá.
  const [conflito, setConflito] = useState(null);
  // Valor da chave copiada há pouco — vira o "copiado!" ao lado dela.
  const [copiada, setCopiada] = useState('');

  const aleatoria = tipo === 'ALEATORIA';
  // Chave do tipo CPF é sempre o CPF do dono — o banco preenche por você.
  const tipoCpf = tipo === 'CPF';
  // O que vai para o servidor: CPF e telefone na forma canônica, só dígitos.
  const valorFinal = aleatoria
    ? null
    : tipoCpf
      ? soDigitos(cpf)
      : tipo === 'TELEFONE'
        ? soDigitos(valor)
        : valor.trim();
  const validacao = VALIDACAO_CHAVE[tipo];
  const valorValido = !validacao?.validar || !valorFinal || validacao.validar(valorFinal);

  const carregarChaves = useCallback(async () => {
    const resp = await listarChaves(numeroConta, token);
    if (resp.status === 200 && resp.data) {
      setChaves((resp.data.chaves ?? []).map((valor) => ({ valor })));
    } else {
      // Sem lista não dá para mostrar skeleton para sempre — assume vazia.
      setChaves((atuais) => atuais ?? []);
    }
  }, [numeroConta, token]);

  // Ao abrir o painel, traz as chaves que a conta já tinha no servidor.
  useEffect(() => {
    carregarChaves();
  }, [carregarChaves]);

  function aoMudarValor(e) {
    const texto = validacao?.mascarar ? validacao.mascarar(e.target.value) : e.target.value;
    setValor(texto);
    setErroValor('');
  }

  function aoSairDoValor() {
    if (valorFinal && !valorValido) setErroValor(validacao.msgInvalida);
  }

  async function copiar(valorChave) {
    try {
      await navigator.clipboard.writeText(valorChave);
      setCopiada(valorChave);
      setTimeout(() => setCopiada((c) => (c === valorChave ? '' : c)), 2000);
    } catch {
      // sem acesso à área de transferência — segue sem feedback
    }
  }

  async function cadastrar(e) {
    e.preventDefault();
    if (!valorValido) {
      setErroValor(validacao.msgInvalida);
      return;
    }
    setErro('');
    setCarregando(true);
    const resp = await registrarChave(numeroConta, token, {
      tipo,
      valor: valorFinal,
    });
    if (resp.status === 201 && resp.data) {
      setValor('');
      await carregarChaves();
      avisar('Chave cadastrada.');
    } else if (resp.status === 409) {
      setConflito({ tipo, valor: valorFinal });
    } else {
      setErro(mensagemErro(resp, 'Não foi possível cadastrar a chave.'));
    }
    setCarregando(false);
  }

  async function trazerChave() {
    setErro('');
    setCarregando(true);
    const resp = await atualizarChave(numeroConta, token, conflito);
    setConflito(null);
    if (resp.status === 200 && resp.data) {
      setValor('');
      await carregarChaves();
      avisar(`Chave trazida para o ${banco.nome}.`);
    } else {
      setErro(mensagemErro(resp, 'Não foi possível trazer a chave.'));
    }
    setCarregando(false);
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
            onChange={(e) => {
              setTipo(e.target.value);
              setValor('');
              setErroValor('');
            }}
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
            value={aleatoria ? '' : tipoCpf ? mascararCpfDigitando(cpf) : valor}
            onChange={aoMudarValor}
            onBlur={aoSairDoValor}
            disabled={aleatoria || tipoCpf || !!conflito}
            placeholder={aleatoria ? 'criada automaticamente para você' : 'valor da chave'}
            autoComplete="off"
            inputMode={tipo === 'TELEFONE' ? 'tel' : undefined}
            aria-invalid={erroValor ? true : undefined}
          />
        </div>
        {erroValor && (
          <span className="field-erro chave-form-erro" role="alert">{erroValor}</span>
        )}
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
              disabled={carregando || (!aleatoria && !valorFinal) || !valorValido}
            >
              {carregando ? 'Cadastrando…' : 'Cadastrar chave'}
            </button>
          </>
        )}
      </form>
      {chaves === null ? (
        <div className="chave-skeleton">
          <SkeletonLinhas quantidade={2} />
        </div>
      ) : (
        chaves.length > 0 && (
          <ul className="chave-list">
            {chaves.map((c, i) => (
              <li key={c.valor ?? i}>
                <span className="chave-tipo">{inferirTipo(c.valor, cpf)}</span>
                {/* na tela com máscara; o copiar leva o valor cru, que é o registrado */}
                <span className="chave-valor">{formatarChave(c.valor)}</span>
                <button
                  type="button"
                  className="btn-copiar"
                  onClick={() => copiar(c.valor)}
                >
                  {copiada === c.valor ? 'copiado!' : 'copiar'}
                </button>
              </li>
            ))}
          </ul>
        )
      )}
      <p className="chave-nota">
        Cadastrar chave é opcional, mas facilita receber: quem te paga usa a
        chave no lugar do número da conta.
      </p>
    </section>
  );
}
