import { useState } from 'react';
import { gerarCodigoCobranca } from '../cobranca.js';

// Gera o código "copia e cola" desta conta para mandar a quem vai pagar.
// Colado no campo de chave da transferência (em qualquer banco do PIQUIS),
// ele preenche banco, conta e — se definido — o valor.
export default function Cobrar({ banco, numeroConta, onClose }) {
  const [centavos, setCentavos] = useState(0);
  const [copiado, setCopiado] = useState(false);

  const codigo = gerarCodigoCobranca({
    instituicao: banco.instituicaoId,
    conta: numeroConta,
    centavos,
  });

  function onValor(e) {
    const d = e.target.value.replace(/\D/g, '');
    setCentavos(d ? parseInt(d, 10) : 0);
    setCopiado(false);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
    } catch {
      // sem acesso à área de transferência — o código dá para selecionar à mão
    }
  }

  const valorInput = centavos
    ? (centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Cobrar com copia e cola"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <h3 className="modal-titulo">Cobrar com copia e cola</h3>
        <p className="modal-texto">
          Mande este código para quem vai te pagar. Colado no campo de chave da
          transferência, ele preenche o destino sozinho — e o valor, se você definir um.
        </p>
        <div className="field">
          <label htmlFor="cobrarValor">Valor (opcional)</label>
          <div className="cobranca-valor">
            <span aria-hidden="true">R$</span>
            <input
              id="cobrarValor"
              inputMode="decimal"
              value={valorInput}
              onChange={onValor}
              placeholder="quem paga escolhe"
              autoComplete="off"
              autoFocus
            />
          </div>
        </div>
        <code className="cobranca-codigo">{codigo}</code>
        <div className="modal-acoes">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Fechar
          </button>
          <button type="button" className="btn-primary" onClick={copiar}>
            {copiado ? 'Copiado!' : 'Copiar código'}
          </button>
        </div>
      </div>
    </div>
  );
}
