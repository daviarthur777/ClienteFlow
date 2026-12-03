const { copyFile, mkdir, mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { Arch, build, Platform } = require('electron-builder');

async function compilar() {
  const temporaria = await mkdtemp(join(tmpdir(), 'clientflow-build-'));
  try {
    await build({
      targets: Platform.WINDOWS.createTarget('portable', Arch.x64),
      config: {
        electronDist: dirname(require('electron')),
        directories: { output: temporaria }
      }
    });
    const dist = join(__dirname, '..', 'dist');
    await mkdir(dist, { recursive: true });
    await copyFile(join(temporaria, 'ClientFlow.exe'), join(dist, 'ClientFlow.exe'));
    console.log('Executável disponível em ' + join(dist, 'ClientFlow.exe'));
  } finally {
    await rm(temporaria, { recursive: true, force: true, maxRetries: 3 });
  }
}

compilar().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
