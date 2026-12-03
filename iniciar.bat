@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto :node
node -e "process.exit(Number(process.versions.node.split('.')[0]) < 24 ? 1 : 0)"
if errorlevel 1 goto :node
where npm.cmd >nul 2>nul
if errorlevel 1 goto :node
call npm.cmd ls --omit=dev >nul 2>nul
if errorlevel 1 (
  call npm.cmd ci --omit=dev --no-audit --no-fund
  if errorlevel 1 goto :erro
)
start "" /b node -e "let tentativas=0; const timer=setInterval(async()=>{if(++tentativas>=40)clearInterval(timer); try{const r=await fetch('http://localhost:3000/api/acesso'); if(r.ok){clearInterval(timer);require('node:child_process').spawn('explorer.exe',['http://localhost:3000'],{detached:true,stdio:'ignore'}).unref();}}catch{}},500)"
call npm.cmd start
if errorlevel 1 goto :erro
exit /b 0

:node
echo Instale o Node.js 24 ou superior com npm e abra este arquivo novamente.
pause
exit /b 1

:erro
echo Nao foi possivel iniciar o ClientFlow CRM. Veja a mensagem acima.
pause
exit /b 1
