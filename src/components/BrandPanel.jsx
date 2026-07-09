import Logo from './Logo.jsx';

/** Painel lateral com a cara do banco, usado no login e na criação de conta. */
export default function BrandPanel({ banco }) {
  return (
    <div className="brand-panel">
      <div>
        <Logo className="logo logo-grande" />
        <div className="brand-nome">{banco.nome}</div>
        <p className="brand-slogan">{banco.slogan}</p>
      </div>
    </div>
  );
}
