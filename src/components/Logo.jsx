/** Logo do banco, lida de bancos/<id>/logo.svg. */
export default function Logo({ className }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: window.banco.logoSvg }} />;
}
