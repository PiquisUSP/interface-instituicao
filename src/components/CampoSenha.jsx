import { useState } from 'react';
import IconeOlho from './IconeOlho.jsx';

// Campo de senha com o "olhinho" para conferir o que foi digitado.
export default function CampoSenha({ id, label, value, onChange, onBlur, placeholder, erro }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="senha-campo">
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-invalid={erro ? true : undefined}
        />
        <button
          type="button"
          className="senha-olho"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? 'Esconder senha' : 'Mostrar senha'}
          aria-pressed={visivel}
        >
          <IconeOlho cortado={visivel} />
        </button>
      </div>
      {erro && <span className="field-erro" role="alert">{erro}</span>}
    </div>
  );
}
