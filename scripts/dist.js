// Gera um executável por banco: o app é o mesmo, muda a pasta bancos/<id>
// embutida. Uso: npm run dist -- meridiano  |  npm run dist:all

const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const pastaBancos = path.join(raiz, 'bancos');

const arg = process.argv[2];
if (!arg) {
  console.error('uso: npm run dist -- <id-do-banco>   |   npm run dist:all');
  process.exit(1);
}

const ids =
  arg === '--all'
    ? fs
        .readdirSync(pastaBancos)
        .filter((d) => fs.existsSync(path.join(pastaBancos, d, 'banco.json')))
    : [arg];

for (const id of ids) {
  if (!fs.existsSync(path.join(pastaBancos, id, 'banco.json'))) {
    console.error(`Banco desconhecido: "${id}" (não há bancos/${id}/banco.json)`);
    process.exit(1);
  }
}

console.log('=== Compilando o renderer (vite build) ===');
execSync('npx vite build', { cwd: raiz, stdio: 'inherit' });

for (const id of ids) {
  const banco = JSON.parse(fs.readFileSync(path.join(pastaBancos, id, 'banco.json'), 'utf8'));

  const configBuilder = {
    appId: `br.each.dsid.instituicao.${id}`,
    productName: banco.nome,
    directories: { output: `release/${id}` },
    files: ['dist/**', 'electron/**', 'package.json'],
    extraResources: [{ from: `bancos/${id}`, to: 'banco' }],
    win: { target: 'portable' },
  };

  const arquivoConfig = path.join(raiz, 'release', `builder-${id}.json`);
  fs.mkdirSync(path.dirname(arquivoConfig), { recursive: true });
  fs.writeFileSync(arquivoConfig, JSON.stringify(configBuilder, null, 2));

  console.log(`\n=== Gerando ${banco.nome} (${id}) ===`);
  execSync(`npx electron-builder --config "${arquivoConfig}"`, { cwd: raiz, stdio: 'inherit' });
}

console.log('\nPronto. Executáveis em release/<id>/.');
