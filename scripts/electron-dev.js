// Abre o Electron em dev sem a variável ELECTRON_RUN_AS_NODE — terminais do
// VS Code trazem essa variável e com ela o Electron abre como Node comum.

const { spawn } = require('node:child_process');
const path = require('node:path');

// Rodando como Node, require('electron') devolve o caminho do executável.
const electron = require('electron');

const env = { ...process.env };
// Tem que deletar mesmo — deixar vazia não resolve no Windows.
delete env.ELECTRON_RUN_AS_NODE;

const filho = spawn(electron, [path.join(__dirname, '..')], {
  stdio: 'inherit',
  env,
});
filho.on('close', (codigo) => process.exit(codigo ?? 0));
