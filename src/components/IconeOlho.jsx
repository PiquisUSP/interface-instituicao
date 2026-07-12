// Olho aberto ou cortado — usado para mostrar/esconder senha e saldo.
export default function IconeOlho({ cortado }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.6" />
      {cortado && <path d="M4 4l16 16" />}
    </svg>
  );
}
