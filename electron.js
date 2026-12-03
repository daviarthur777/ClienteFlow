const { app, BrowserWindow, dialog, Menu } = require('electron');
const { join } = require('node:path');
const { iniciarServidor } = require('./server');

let servidor;
let janela;
let encerrando = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId('br.com.clientflow.crm');
  app.on('second-instance', () => {
    if (!janela || janela.isDestroyed()) return;
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    servidor = await iniciarServidor({
      porta: 0,
      host: '127.0.0.1',
      pastaDados: join(app.getPath('userData'), 'data')
    });
    const url = 'http://127.0.0.1:' + servidor.address().port;
    janela = new BrowserWindow({
      title: 'ClientFlow CRM',
      width: 1200,
      height: 800,
      minWidth: 420,
      minHeight: 580,
      icon: join(__dirname, 'build', 'icon.ico'),
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
    });
    janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    janela.webContents.on('will-navigate', (evento, destino) => {
      if (new URL(destino).origin !== url) evento.preventDefault();
    });
    await janela.loadURL(url);
  }).catch((erro) => {
    dialog.showErrorBox('ClientFlow CRM', 'Não foi possível abrir o sistema.\n\n' + erro.message);
    app.quit();
  });

  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', (evento) => {
    if (!servidor || encerrando) return;
    evento.preventDefault();
    encerrando = true;
    servidor.close(() => app.quit());
    servidor.closeAllConnections();
  });
}
