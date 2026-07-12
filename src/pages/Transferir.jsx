import { useCallback, useEffect, useRef, useState } from 'react';
import {
  adicionarFavorito,
  listarFavoritos,
  mensagemErro,
  removerFavorito,
  resolverDestino,
  transferir,
} from '../api/client.js';
import { formatarCentavos } from '../format.js';
import {
  formatarChave,
  mascararChaveDigitando,
  mascararNumeroConta,
  normalizarChave,
} from '../validacao.js';
import { lerCodigoCobranca, pareceCodigoCobranca } from '../cobranca.js';
import Logo from '../components/Logo.jsx';
import ModalConfirmar from '../components/ModalConfirmar.jsx';
import { useToast } from '../components/Toasts.jsx';

// Bancos de destino que a pessoa pode escolher pelo número da conta.
const INSTITUICOES = [
  { id: 'INST-0001', nome: 'Banco Meridiano' },
  { id: 'INST-0002', nome: 'Aurora' },
  { id: 'INST-0003', nome: 'Vetor' },
];

const NOME_POR_ID = Object.fromEntries(INSTITUICOES.map((i) => [i.id, i.nome]));
const nomeBanco = (id) => NOME_POR_ID[id] || id;

function IconeCarteira() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10.5h18" />
      <circle cx="16.5" cy="14.5" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function Transferir({ banco, sessao, saldoCentavos, onClose, onTransferido }) {
  const { numeroConta, token } = sessao;
  const origemSub = `${banco.nome} · Conta ${numeroConta}`;
  const avisar = useToast();

  const [etapa, setEtapa] = useState('form'); // form | revisao | sucesso | falha
  const [enviando, setEnviando] = useState(false);
  const [resolvendo, setResolvendo] = useState(false);
  const [centavos, setCentavos] = useState(0);
  const [modo, setModo] = useState('chave'); // chave | conta
  const [instId, setInstId] = useState(INSTITUICOES[0].id);
  const [conta, setConta] = useState('');
  const [chave, setChave] = useState('');
  const [erro, setErro] = useState('');
  const [destino, setDestino] = useState(null); // { id, conta, nome }
  const [preview, setPreview] = useState({ estado: 'idle', destino: null, alvo: '' }); // idle|buscando|ok|nao
  const [favoritos, setFavoritos] = useState([]);
  const [salvar, setSalvar] = useState(false); // marcar o destino como favorito
  const [apelido, setApelido] = useState('');
  // Favorito esperando a pessoa confirmar a remoção no modal.
  const [removendo, setRemovendo] = useState(null);
  // Por que a transferência não saiu — mostrado na tela de falha.
  const [motivoFalha, setMotivoFalha] = useState('');

  const drawerRef = useRef(null);

  const destinoOk = modo === 'chave' ? chave.trim() !== '' : conta.trim() !== '';
  // Transferir mais do que se tem falharia lá na frente — barra já aqui.
  const excedeSaldo = typeof saldoCentavos === 'number' && centavos > saldoCentavos;
  // Transferir para si mesmo não faz sentido — barra assim que o destino resolve.
  const ehPropriaConta = (d) => !!d && d.id === banco.instituicaoId && d.conta === numeroConta;
  const podeAvancar = centavos > 0 && destinoOk && !excedeSaldo && preview.estado !== 'propria';

  // O destino já está entre os favoritos? Então não oferece salvar de novo.
  const jaFavorito =
    !!destino &&
    favoritos.some((f) => f.idInstituicao === destino.id && f.numeroConta === destino.conta);

  // Quem abriu o drawer recupera o foco quando ele fechar.
  useEffect(() => {
    const anterior = document.activeElement;
    return () => anterior?.focus?.();
  }, []);

  // Esc fecha o drawer; Tab circula só entre os controles dele (focus trap).
  useEffect(() => {
    function aoTeclar(e) {
      if (e.key === 'Escape') {
        if (!enviando) onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const focaveis = drawerRef.current?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled)'
      );
      if (!focaveis?.length) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (document.activeElement === ultimo || !drawerRef.current.contains(document.activeElement))) {
        e.preventDefault();
        primeiro.focus();
      }
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [enviando, onClose]);

  // Favoritos ficam no servidor (banco da instituição). Traz ao abrir e recarrega
  // depois de salvar/remover.
  const carregarFavoritos = useCallback(async () => {
    const resp = await listarFavoritos(numeroConta, token);
    if (resp.status === 200 && resp.data) {
      setFavoritos(resp.data.favoritos ?? []);
    }
  }, [numeroConta, token]);

  useEffect(() => {
    carregarFavoritos();
  }, [carregarFavoritos]);

  // Escolher um favorito preenche o destino; o preview resolve sozinho em seguida.
  function escolherFavorito(f) {
    setErro('');
    if (f.chave) {
      setModo('chave');
      setChave(formatarChave(f.chave));
    } else {
      setModo('conta');
      setInstId(f.idInstituicao);
      setConta(f.numeroConta);
    }
  }

  async function excluirFavorito(id) {
    const resp = await removerFavorito(numeroConta, token, id);
    if (resp.status === 204 || resp.status === 200) {
      setFavoritos((atuais) => atuais.filter((f) => f.id !== id));
    }
  }

  // Feedback ao vivo: assim que a chave (ou instituição + conta) resolve de verdade, já
  // mostra pra quem vai o dinheiro, antes de prosseguir. Debounce pra não consultar o
  // Banco Central a cada tecla; a resposta boa é reaproveitada no "Continuar".
  useEffect(() => {
    // A chave vai na forma canônica (CPF/telefone só dígitos) — é assim que
    // o servidor de chaves guarda e compara.
    const alvo = modo === 'chave' ? normalizarChave(chave) : conta.trim();
    if (!alvo) {
      setPreview({ estado: 'idle', destino: null, alvo: '' });
      return undefined;
    }
    let cancelado = false;
    setPreview((p) => ({ ...p, estado: 'buscando' }));
    const args = modo === 'chave' ? { chave: alvo } : { instituicao: instId, conta: alvo };
    const t = setTimeout(async () => {
      const resp = await resolverDestino(args);
      if (cancelado) return;
      if (resp.status === 200 && resp.data) {
        const dest = { id: resp.data.idInstituicao, conta: resp.data.numeroConta, nome: resp.data.nome };
        if (ehPropriaConta(dest)) setPreview({ estado: 'propria', destino: null, alvo });
        else setPreview({ estado: 'ok', alvo, destino: dest });
      } else if (resp.status === 404) {
        setPreview({ estado: 'nao', destino: null, alvo });
      } else {
        setPreview({ estado: 'idle', destino: null, alvo });
      }
    }, 500);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [modo, chave, conta, instId]);

  function onValor(e) {
    const d = e.target.value.replace(/\D/g, '');
    setCentavos(d ? parseInt(d, 10) : 0);
  }

  // Colou um código de cobrança em algum campo de destino? Preenche banco,
  // conta e valor de uma vez; o preview resolve o destinatário como sempre.
  // Devolve true quando o texto era um código (válido ou não) e já foi tratado.
  function aplicarCodigoCobranca(texto) {
    if (!pareceCodigoCobranca(texto)) return false;
    const cobranca = lerCodigoCobranca(texto);
    if (!cobranca) {
      setErro('Código de cobrança incompleto — copie e cole o código inteiro.');
      return true;
    }
    if (!NOME_POR_ID[cobranca.instituicao]) {
      setErro('Esse código de cobrança é de um banco que esta interface não conhece.');
      return true;
    }
    if (cobranca.instituicao === banco.instituicaoId && cobranca.conta === numeroConta) {
      setErro('Esse código de cobrança é da sua própria conta — mande-o para quem vai te pagar.');
      return true;
    }
    setErro('');
    setModo('conta');
    setInstId(cobranca.instituicao);
    setConta(cobranca.conta);
    setChave('');
    if (cobranca.centavos) setCentavos(cobranca.centavos);
    return true;
  }

  // Pergunta o destino de verdade: a instituição consulta o Banco Central, que roteia
  // para a instituição de destino. Por chave, ele resolve a chave antes.
  async function avancar(e) {
    e.preventDefault();
    if (!podeAvancar) {
      setErro('Informe o valor e o destino.');
      return;
    }
    setErro('');

    // Já resolvido no preview? Aproveita e vai direto pra revisão.
    const alvo = modo === 'chave' ? normalizarChave(chave) : conta.trim();
    if (preview.estado === 'ok' && preview.alvo === alvo && preview.destino) {
      setDestino(preview.destino);
      setEtapa('revisao');
      return;
    }

    setResolvendo(true);
    const args = modo === 'chave' ? { chave: alvo } : { instituicao: instId, conta: alvo };
    const resp = await resolverDestino(args);
    setResolvendo(false);

    if (resp.status === 200 && resp.data) {
      const dest = { id: resp.data.idInstituicao, conta: resp.data.numeroConta, nome: resp.data.nome };
      if (ehPropriaConta(dest)) {
        setErro('Não dá para transferir para a sua própria conta.');
        return;
      }
      setDestino(dest);
      setEtapa('revisao');
    } else if (resp.status === 404) {
      setErro(modo === 'chave' ? 'Chave não encontrada.' : 'Conta de destino não encontrada.');
    } else {
      setErro(mensagemErro(resp, 'Não foi possível encontrar o destino.'));
    }
  }

  async function efetivar() {
    setEnviando(true);
    // Marcou favoritar? Salva antes, independente do resultado da transferência.
    if (salvar && apelido.trim() && !jaFavorito) {
      adicionarFavorito(numeroConta, token, {
        apelido: apelido.trim(),
        chave: modo === 'chave' ? normalizarChave(chave) : null,
        idInstituicao: destino.id,
        numeroConta: destino.conta,
        nome: destino.nome,
      }).then((resp) => {
        if (resp.status === 201) {
          carregarFavoritos();
          avisar('Favorito salvo.');
        }
      });
    }
    const resp = await transferir(numeroConta, token, {
      idInstituicaoDestino: destino.id,
      contaDestino: destino.conta,
      valorCentavos: centavos,
    });
    setEnviando(false);
    if (resp.status === 200) {
      setEtapa('sucesso');
      // O saldo e o extrato do painel mudaram — pede para recarregar já.
      onTransferido?.();
    } else {
      setMotivoFalha(
        resp.status === 502
          ? 'O Banco Central está fora do ar agora. Por segurança, nenhum valor saiu da sua conta.'
          : resp.status === 0
            ? 'Não conseguimos falar com o seu banco. Por segurança, nenhum valor saiu da sua conta.'
            : 'As instituições não confirmaram a transferência. Por segurança, nenhum valor saiu da sua conta.'
      );
      setEtapa('falha');
    }
  }

  const valorInput = centavos
    ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '';

  const cardOrigem = (
    <div className="tx-secao">
      <p className="tx-secao-titulo">De onde sai</p>
      <div className="item-card">
        <span className="item-card-icone">
          <IconeCarteira />
        </span>
        <div className="item-card-corpo">
          <div className="item-card-titulo">Sua conta</div>
          <div className="item-card-sub">
            {origemSub}
            {typeof saldoCentavos === 'number' ? ` · ${formatarCentavos(saldoCentavos)}` : ''}
          </div>
        </div>
      </div>
    </div>
  );

  function cardDestino(titulo) {
    return (
      <div className="tx-secao">
        <p className="tx-secao-titulo">{titulo}</p>
        <div className="item-card">
          <span className="item-card-icone avatar">{(destino.nome || '?').charAt(0)}</span>
          <div className="item-card-corpo">
            <div className="item-card-titulo">{destino.nome}</div>
            <div className="item-card-sub">
              {nomeBanco(destino.id)} · Conta {destino.conta}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={enviando ? undefined : onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Transferir" ref={drawerRef}>
        <div className="drawer-head">
          <Logo className="logo logo-media" />
          <span className="drawer-head-titulo">Transferir</span>
          <button
            className="drawer-fechar"
            type="button"
            onClick={onClose}
            disabled={enviando}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        <div className="drawer-body">
          {etapa === 'form' && (
            <form className="transferir-form" onSubmit={avancar}>
              <div className="valor-grande">
                <span className="valor-grande-label">Valor</span>
                <div className="valor-grande-campo">
                  <span className="cur">R$</span>
                  <input
                    inputMode="decimal"
                    value={valorInput}
                    onChange={onValor}
                    placeholder="0,00"
                    autoComplete="off"
                    autoFocus
                    aria-label="Valor da transferência"
                    aria-invalid={excedeSaldo ? true : undefined}
                  />
                </div>
                {excedeSaldo && (
                  <p className="valor-grande-erro" role="alert">
                    Valor maior que o saldo disponível ({formatarCentavos(saldoCentavos)}).
                  </p>
                )}
              </div>

              {favoritos.length > 0 && (
                <div className="tx-secao">
                  <p className="tx-secao-titulo">Favoritos</p>
                  <div className="fav-list">
                    {favoritos.map((f) => (
                      <div key={f.id} className="fav-item">
                        <button type="button" className="fav-pick" onClick={() => escolherFavorito(f)}>
                          <span className="item-card-icone avatar">{(f.apelido || '?').charAt(0)}</span>
                          <div className="item-card-corpo">
                            <div className="item-card-titulo">{f.apelido}</div>
                            <div className="item-card-sub">
                              {f.nome || `Conta ${f.numeroConta}`}
                              {f.chave ? ` · ${formatarChave(f.chave)}` : ''}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          className="fav-remover"
                          onClick={() => setRemovendo(f)}
                          aria-label={`Remover favorito ${f.apelido}`}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="tx-secao">
                <p className="tx-secao-titulo">Quem vai receber</p>
                <div className="modo-toggle">
                  <button
                    type="button"
                    className={modo === 'chave' ? 'ativo' : ''}
                    onClick={() => setModo('chave')}
                  >
                    Chave
                  </button>
                  <button
                    type="button"
                    className={modo === 'conta' ? 'ativo' : ''}
                    onClick={() => setModo('conta')}
                  >
                    Banco e conta
                  </button>
                </div>

                {modo === 'chave' ? (
                  <div className="field">
                    <input
                      value={chave}
                      onChange={(e) => {
                        if (aplicarCodigoCobranca(e.target.value)) return;
                        setChave(mascararChaveDigitando(e.target.value));
                      }}
                      onBlur={() => setChave((c) => formatarChave(c))}
                      placeholder="CPF, e-mail, telefone ou copia e cola…"
                      autoComplete="off"
                      aria-label="Chave"
                    />
                  </div>
                ) : (
                  <>
                    <div className="field">
                      <select
                        value={instId}
                        onChange={(e) => setInstId(e.target.value)}
                        aria-label="Banco de destino"
                      >
                        {INSTITUICOES.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <input
                        value={conta}
                        onChange={(e) => {
                          if (aplicarCodigoCobranca(e.target.value)) return;
                          setConta(mascararNumeroConta(e.target.value));
                        }}
                        placeholder="Número da conta"
                        autoComplete="off"
                        inputMode="numeric"
                        aria-label="Número da conta"
                      />
                    </div>
                  </>
                )}

                {preview.estado === 'buscando' && (
                  <div className="tx-preview buscando">
                    <span className="ponto" aria-hidden="true" />
                    Procurando destinatário…
                  </div>
                )}
                {preview.estado === 'ok' && preview.destino && (
                  <div className="tx-preview ok">
                    <span className="item-card-icone avatar">
                      {(preview.destino.nome || '?').charAt(0)}
                    </span>
                    <div className="item-card-corpo">
                      <div className="item-card-titulo">{preview.destino.nome}</div>
                      <div className="item-card-sub">
                        {nomeBanco(preview.destino.id)} · Conta {preview.destino.conta}
                      </div>
                    </div>
                    <span className="tx-preview-check" aria-hidden="true">✓</span>
                  </div>
                )}
                {preview.estado === 'nao' && (
                  <div className="tx-preview nao" role="status">
                    Nenhuma conta encontrada para {modo === 'chave' ? 'essa chave' : 'esses dados'}.
                  </div>
                )}
                {preview.estado === 'propria' && (
                  <div className="tx-preview nao" role="status">
                    Essa é a sua própria conta — escolha outro destino.
                  </div>
                )}
              </div>

              {cardOrigem}

              {erro && <div className="alerta erro" role="alert">{erro}</div>}

              <button className="btn-primary" type="submit" disabled={!podeAvancar || resolvendo}>
                {resolvendo ? 'Buscando…' : 'Continuar'}
              </button>
            </form>
          )}

          {etapa === 'revisao' && destino && (
            <>
              <div className="valor-grande">
                <span className="valor-grande-label">Valor</span>
                <div className="valor-grande-static">{formatarCentavos(centavos)}</div>
              </div>

              {cardDestino('Quem vai receber')}
              {cardOrigem}

              {!jaFavorito && (
                <div className="tx-secao">
                  <label className="fav-check">
                    <input
                      type="checkbox"
                      checked={salvar}
                      onChange={(e) => setSalvar(e.target.checked)}
                      disabled={enviando}
                    />
                    <span>Salvar como favorito</span>
                  </label>
                  {salvar && (
                    <div className="field">
                      <input
                        value={apelido}
                        onChange={(e) => setApelido(e.target.value)}
                        placeholder="Apelido (ex.: Maria, Aluguel)"
                        maxLength={40}
                        autoComplete="off"
                        disabled={enviando}
                        aria-label="Apelido do favorito"
                      />
                    </div>
                  )}
                </div>
              )}

              {enviando && (
                <div className="alerta aviso" role="status">
                  Confirmando sua transferência…
                </div>
              )}

              <div className="transferir-acoes">
                <button
                  className="btn-ghost"
                  type="button"
                  onClick={() => setEtapa('form')}
                  disabled={enviando}
                >
                  Voltar
                </button>
                <button className="btn-primary" type="button" onClick={efetivar} disabled={enviando}>
                  {enviando ? 'Transferindo…' : 'Transferir'}
                </button>
              </div>
            </>
          )}

          {etapa === 'sucesso' && destino && (
            <>
              <div className="tx-central">
                <p className="tx-central-titulo pos">Transferência concluída</p>
                <p className="tx-central-texto">
                  O dinheiro saiu da sua conta e chegou para quem você indicou.
                </p>
              </div>

              {cardDestino('Quem recebeu')}

              <div className="tx-secao">
                <p className="tx-secao-titulo">Valor</p>
                <div className="item-card">
                  <div className="item-card-corpo">
                    <div className="item-card-titulo">{formatarCentavos(centavos)}</div>
                    <div className="item-card-sub" style={{ color: 'var(--ok)' }}>Concluída</div>
                  </div>
                </div>
              </div>

              <div className="transferir-acoes">
                <button className="btn-primary" type="button" onClick={onClose}>
                  Fechar
                </button>
              </div>
            </>
          )}

          {etapa === 'falha' && destino && (
            <>
              <div className="tx-central">
                <p className="tx-central-titulo neg">Transferência não concluída</p>
                <p className="tx-central-texto">
                  {motivoFalha ||
                    'Não conseguimos confirmar a transferência. Por segurança, nenhum valor saiu da sua conta.'}
                </p>
              </div>

              {cardDestino('Quem receberia')}

              <div className="tx-secao">
                <p className="tx-secao-titulo">Valor</p>
                <div className="item-card">
                  <div className="item-card-corpo">
                    <div className="item-card-titulo">{formatarCentavos(centavos)}</div>
                    <div className="item-card-sub" style={{ color: 'var(--neg)' }}>Não concluída</div>
                  </div>
                </div>
              </div>

              <div className="transferir-acoes">
                <button className="btn-ghost" type="button" onClick={onClose}>
                  Fechar
                </button>
                <button className="btn-primary" type="button" onClick={() => setEtapa('form')}>
                  Tentar de novo
                </button>
              </div>
            </>
          )}
        </div>

        {removendo && (
          <ModalConfirmar
            titulo="Remover favorito"
            texto={`Remover “${removendo.apelido}” dos favoritos? Dá para salvar de novo na próxima transferência.`}
            rotuloConfirmar="Remover"
            onConfirmar={() => {
              excluirFavorito(removendo.id);
              setRemovendo(null);
            }}
            onCancelar={() => setRemovendo(null)}
          />
        )}
      </aside>
    </>
  );
}
