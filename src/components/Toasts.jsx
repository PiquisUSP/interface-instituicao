import { createContext, useCallback, useContext, useRef, useState } from 'react';

// Avisos rápidos de sucesso ("Chave cadastrada") que somem sozinhos.
// Use: const avisar = useToast(); avisar('Chave cadastrada.');

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const proximoId = useRef(1);

  const avisar = useCallback((mensagem) => {
    const id = proximoId.current++;
    setToasts((atuais) => [...atuais, { id, mensagem }]);
    setTimeout(() => {
      setToasts((atuais) => atuais.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={avisar}>
      {children}
      {/* aria-live: leitores de tela anunciam o aviso sem roubar o foco. */}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.mensagem}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
