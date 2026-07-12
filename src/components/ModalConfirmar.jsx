import { useEffect, useRef } from 'react';

// Confirmação para ações sem volta (ex.: remover favorito). O foco nasce no
// "Cancelar" de propósito: Enter distraído não confirma a exclusão.
export default function ModalConfirmar({ titulo, texto, rotuloConfirmar, onConfirmar, onCancelar }) {
  const cancelarRef = useRef(null);

  useEffect(() => {
    cancelarRef.current?.focus();
  }, []);

  function aoTeclar(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCancelar();
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancelar}>
      <div
        className="modal"
        role="alertdialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={aoTeclar}
      >
        <h3 className="modal-titulo">{titulo}</h3>
        <p className="modal-texto">{texto}</p>
        <div className="modal-acoes">
          <button ref={cancelarRef} type="button" className="btn-ghost" onClick={onCancelar}>
            Cancelar
          </button>
          <button type="button" className="btn-primary perigo" onClick={onConfirmar}>
            {rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
