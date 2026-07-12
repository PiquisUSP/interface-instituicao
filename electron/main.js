const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

let config;

/**
 * Descobre qual banco este app deve vestir: empacotado, o banco já vem junto;
 * em dev vale --banco=<id>, depois a variável BANCO, senão meridiano.
 */
function resolverPastaBanco() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'banco');
  }
  const arg = process.argv.find((a) => a.startsWith('--banco='));
  const id = arg ? arg.slice('--banco='.length) : process.env.BANCO || 'meridiano';
  return path.join(app.getAppPath(), 'bancos', id);
}

function carregarConfig() {
  const pasta = resolverPastaBanco();
  const cfg = JSON.parse(fs.readFileSync(path.join(pasta, 'banco.json'), 'utf8'));
  cfg.logoSvg = fs.readFileSync(path.join(pasta, cfg.logo || 'logo.svg'), 'utf8');
  return cfg;
}

/**
 * As chamadas ao servidor saem daqui (main) porque o backend não libera CORS.
 * O renderer sempre recebe { status, data }; status 0 = servidor fora do ar.
 */
async function apiRequest(_evento, { method, path: rota, body, token }) {
  try {
    const res = await fetch(config.apiBaseUrl + rota, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    });
    const texto = await res.text();
    let data = null;
    try {
      data = texto ? JSON.parse(texto) : null;
    } catch {
      // resposta sem JSON — tudo bem, segue com data null
    }
    return { status: res.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

function criarJanela() {
  const win = new BrowserWindow({
    width: 1000,
    height: 720,
    // Mínimo baixo de propósito: o layout tem breakpoints em 900px e 600px.
    minWidth: 480,
    minHeight: 560,
    title: `${config.nome} — Instituição`,
    backgroundColor: '#101318',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.removeMenu();

  // Ctrl+N abre outra janela do mesmo banco — bom para testar transferências
  // entre duas contas lado a lado. Cada janela tem sessão própria (o token
  // vive na memória do renderer), então dá para logar duas contas diferentes.
  win.webContents.on('before-input-event', (evento, input) => {
    if (input.type === 'keyDown' && input.control && input.key.toLowerCase() === 'n') {
      evento.preventDefault();
      criarJanela();
    }
  });

  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  } else {
    // Em dev, joga o console do app no terminal para ajudar a depurar.
    win.webContents.on('console-message', (_e, _nivel, mensagem) => {
      console.log(`[renderer] ${mensagem}`);
    });
    const porta = process.env.PORTA_VITE || config.portaDev || 5173;
    win.loadURL(`http://127.0.0.1:${porta}`);
  }
}

app.whenReady().then(() => {
  try {
    config = carregarConfig();
  } catch (e) {
    dialog.showErrorBox(
      'Configuração do banco não encontrada',
      `Não foi possível carregar ${resolverPastaBanco()}\\banco.json\n\n` +
        'Use --banco=<id> (ou a variável BANCO) apontando para uma pasta em bancos/.\n\n' +
        e.message
    );
    app.quit();
    return;
  }

  ipcMain.on('banco:config', (evento) => {
    evento.returnValue = config;
  });
  ipcMain.handle('api:request', apiRequest);

  criarJanela();
});

app.on('window-all-closed', () => app.quit());
