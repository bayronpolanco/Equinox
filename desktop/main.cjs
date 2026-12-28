// Envoltorio de escritorio: sirve el juego compilado con el protocolo app://
// para que las rutas absolutas de las imágenes (/src/assets/...) funcionen.
const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

app.whenReady().then(() => {
  const raiz = path.join(__dirname, 'app');
  protocol.handle('app', (peticion) => {
    const ruta = decodeURIComponent(new URL(peticion.url).pathname);
    const archivo = path.join(raiz, ruta === '/' ? 'index.html' : ruta);
    if (!archivo.startsWith(raiz)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(archivo).toString());
  });
  const ventana = new BrowserWindow({
    width: 1280,
    height: 860,
    backgroundColor: '#090d1f',
    autoHideMenuBar: true,
    webPreferences: { autoplayPolicy: 'no-user-gesture-required' },
  });
  ventana.loadURL('app://equinox/');
});

app.on('window-all-closed', () => app.quit());
