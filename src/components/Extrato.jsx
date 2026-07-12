import { useEffect, useState } from 'react';
import { consultarConta } from '../api/client.js';
import {
  formatarCentavos,
  formatarDataHoraCompleta,
  mascararConta,
  rotuloDia,
} from '../format.js';
import SkeletonLinhas from './Skeleton.jsx';

// Agrupa por dia, das mais recentes para as mais antigas, para os cabeçalhos
// Hoje/Ontem/data do extrato.
function agruparPorDia(transacoes) {
  const ordenadas = [...transacoes].sort((a, b) =>
    (b.horaTransacao ?? '').localeCompare(a.horaTransacao ?? '')
  );
  const grupos = [];
  for (const t of ordenadas) {
    const dia = (t.horaTransacao ?? '').slice(0, 10);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.dia === dia) ultimo.itens.push(t);
    else grupos.push({ dia, itens: [t] });
  }
  return grupos;
}

export default function Extrato({ extrato, numeroConta }) {
  // Transação aberta no comprovante.
  const [detalhe, setDetalhe] = useState(null);
  // Nome do dono de cada conta que aparece no extrato (dado público da conta;
  // null = servidor não conhece, ex.: conta de outro banco).
  const [nomes, setNomes] = useState({});

  useEffect(() => {
    const transacoes = extrato?.transacoes ?? [];
    const pendentes = [
      ...new Set(
        transacoes.map((t) => (t.contaDestino === numeroConta ? t.contaOrigem : t.contaDestino))
      ),
    ].filter((conta) => conta && !(conta in nomes));
    if (pendentes.length === 0) return undefined;
    let cancelado = false;
    Promise.all(
      pendentes.map(async (conta) => {
        const resp = await consultarConta(conta);
        return [conta, (resp.status === 200 && resp.data?.nome) || null];
      })
    ).then((pares) => {
      if (!cancelado) setNomes((atuais) => ({ ...Object.fromEntries(pares), ...atuais }));
    });
    return () => {
      cancelado = true;
    };
  }, [extrato, numeroConta, nomes]);

  const nomeDono = (conta) => nomes[conta] ?? null;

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
  if (extrato.transacoes.length === 0) {
    return <p className="vazio">Você ainda não tem movimentações na sua conta.</p>;
  }

  const grupos = agruparPorDia(extrato.transacoes);

  return (
    <>
      {grupos.map((g) => (
        <div key={g.dia} className="extrato-grupo">
          <p className="extrato-dia">{rotuloDia(g.dia)}</p>
          <ul className="extrato-list">
            {g.itens.map((t, i) => {
              const recebida = t.contaDestino === numeroConta;
              const outraConta = recebida ? t.contaOrigem : t.contaDestino;
              const nome = nomeDono(outraConta);
              return (
                <li key={t.id ?? `${g.dia}-${i}`}>
                  <button type="button" className="extrato-item" onClick={() => setDetalhe(t)}>
                    <span className="tx-desc">
                      {nome ?? (outraConta ? `Conta ${mascararConta(outraConta)}` : '—')}
                    </span>
                    <span className="tx-meta">
                      {recebida ? 'Transferência recebida' : 'Transferência enviada'} ·{' '}
                      {(t.horaTransacao ?? '').slice(11, 16) || '—'}
                    </span>
                    <span className={`tx-valor ${recebida ? 'pos' : 'neg'}`}>
                      {recebida ? '+ ' : '− '}
                      {formatarCentavos(Math.abs(t.valorCentavos))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {detalhe && (
        <Comprovante
          transacao={detalhe}
          numeroConta={numeroConta}
          nomeDono={nomeDono}
          onClose={() => setDetalhe(null)}
        />
      )}
    </>
  );
}

// Uma ponta da transação: o dono na frente, a conta mascarada como apoio.
function DonoConta({ nome, conta }) {
  const contaMascarada = conta ? `Conta ${mascararConta(conta)}` : '—';
  if (!nome) return <dd className="mono">{contaMascarada}</dd>;
  return (
    <dd>
      {nome}
      <span className="comprovante-conta mono">{contaMascarada}</span>
    </dd>
  );
}

// Detalhe de uma transação, estilo comprovante.
function Comprovante({ transacao, numeroConta, nomeDono, onClose }) {
  const recebida = transacao.contaDestino === numeroConta;
  const contraparte = recebida ? transacao.contaOrigem : transacao.contaDestino;
  const nomeContraparte = nomeDono(contraparte);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Detalhes da transferência"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <h3 className="modal-titulo">
          {recebida ? 'Transferência recebida' : 'Transferência enviada'}
        </h3>
        <div className={`comprovante-valor ${recebida ? 'pos' : 'neg'}`}>
          {recebida ? '+ ' : '− '}
          {formatarCentavos(Math.abs(transacao.valorCentavos))}
        </div>
        <dl className="comprovante-linhas">
          <dt>De</dt>
          <DonoConta
            nome={recebida ? nomeContraparte : 'Você'}
            conta={transacao.contaOrigem}
          />
          <dt>Para</dt>
          <DonoConta
            nome={recebida ? 'Você' : nomeContraparte}
            conta={transacao.contaDestino}
          />
          <dt>Quando</dt>
          <dd>{formatarDataHoraCompleta(transacao.horaTransacao) || '—'}</dd>
          <dt>Identificador</dt>
          <dd className="mono">{transacao.id ?? '—'}</dd>
        </dl>
        <div className="modal-acoes">
          <button type="button" className="btn-primary" onClick={onClose} autoFocus>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
