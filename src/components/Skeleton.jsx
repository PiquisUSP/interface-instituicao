// Blocos cinza pulsantes mostrados enquanto os dados reais não chegam.
export default function SkeletonLinhas({ quantidade }) {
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
