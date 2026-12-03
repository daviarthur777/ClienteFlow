const express = require('express');
const { join } = require('node:path');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { abrirBanco } = require('./banco');
const ClienteService = require('./ClienteService');

async function iniciarServidor({ porta = 3000, host = 'localhost', pastaDados } = {}) {
  const app = express();
  const db = abrirBanco(pastaDados);
  const clientes = new ClienteService(db);

  const localizarConta = db.prepare('SELECT usuario, sal, senha_hash FROM atendente WHERE id = 1');
  const gravarConta = db.prepare('INSERT INTO atendente VALUES (1, ?, ?, ?) ON CONFLICT(id) DO NOTHING');
  const sessoes = new Map();
  const duracaoSessao = 8 * 60 * 60 * 1000;
  const opcoesCookie = { httpOnly: true, sameSite: 'strict', path: '/' };

  function entrar(req, res, usuario, status = 200) {
    const agora = Date.now();
    for (const [token, sessao] of sessoes) {
      if (sessao.expira <= agora) sessoes.delete(token);
    }
    sessoes.delete(req.token);
    const token = randomBytes(32).toString('hex');
    sessoes.set(token, { usuario, expira: agora + duracaoSessao });
    res.cookie('clientflow', token, opcoesCookie).status(status).json({ usuario });
  }

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use('/bootstrap', express.static(join(__dirname, 'node_modules/bootstrap/dist/css')));
  app.use(express.static(join(__dirname, 'public')));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    req.token = /(?:^|;\s*)clientflow=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
    const sessao = sessoes.get(req.token);
    if (sessao?.expira > Date.now()) req.usuario = sessao.usuario;
    else sessoes.delete(req.token);
    next();
  });

  app.get('/api/acesso', (req, res) => {
    res.json({ precisaCadastro: !localizarConta.get(), usuario: req.usuario || null });
  });

  app.post('/api/atendente', (req, res) => {
    if (localizarConta.get()) return res.status(409).json({ erro: 'A conta de atendente já existe.' });
    const { usuario, senha } = req.body || {};
    const nome = typeof usuario === 'string' ? usuario.trim() : '';
    if (nome.length < 3 || nome.length > 60) throw new TypeError('Informe um usuário de 3 a 60 caracteres.');
    if (typeof senha !== 'string' || senha.length < 6 || senha.length > 128) {
      throw new TypeError('Escolha uma senha de 6 a 128 caracteres.');
    }
    const sal = randomBytes(16).toString('hex');
    const hash = scryptSync(senha, sal, 64).toString('hex');
    if (!gravarConta.run(nome, sal, hash).changes) {
      return res.status(409).json({ erro: 'A conta de atendente já existe.' });
    }
    entrar(req, res, nome, 201);
  });

  app.post('/api/login', (req, res) => {
    const { usuario, senha } = req.body || {};
    const conta = localizarConta.get();
    if (!conta || typeof usuario !== 'string' || usuario.trim() !== conta.usuario ||
        typeof senha !== 'string' || senha.length > 128 ||
        !timingSafeEqual(scryptSync(senha, conta.sal, 64), Buffer.from(conta.senha_hash, 'hex'))) {
      return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
    }
    entrar(req, res, conta.usuario);
  });

  app.post('/api/sair', (req, res) => {
    sessoes.delete(req.token);
    res.clearCookie('clientflow', opcoesCookie).sendStatus(204);
  });

  app.use('/api', (req, res, next) => {
    if (!req.usuario) return res.status(401).json({ erro: 'Entre para continuar.' });
    next();
  });

  app.get('/api/resumo', (req, res) => res.json(clientes.resumo()));
  app.get('/api/clientes', (req, res) => res.json(clientes.listar(req.query.cpf)));
  app.post('/api/clientes', (req, res) => res.status(201).json(clientes.cadastrar(req.body || {})));
  app.get('/api/clientes/:id/compras', (req, res) => res.json(clientes.historico(Number(req.params.id))));
  app.get('/api/compras', (req, res) => res.json(clientes.compras()));
  app.post('/api/compras', (req, res) => {
    clientes.registrar(req.body || {});
    res.status(201).json({ mensagem: 'Compra registrada.' });
  });
  app.use('/api', (req, res) => res.status(404).json({ erro: 'Recurso não encontrado.' }));
  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    const status = erro.status || (erro instanceof TypeError ? 400 : 500);
    if (status >= 500) console.error(erro);
    const mensagem = erro.type === 'entity.parse.failed' ? 'Dados inválidos.' : erro.message;
    res.status(status).json({ erro: status >= 500 ? 'Erro interno do servidor.' : mensagem });
  });

  return new Promise((resolve, reject) => {
    const servidor = app.listen(porta, host, (erro) => {
      if (erro) {
        db.close();
        reject(erro);
        return;
      }
      servidor.once('close', () => db.close());
      resolve(servidor);
    });
  });
}

if (require.main === module) {
  iniciarServidor().then(() => {
    console.log('ClientFlow CRM disponível em http://localhost:3000');
  }).catch((erro) => {
    console.error('Não foi possível iniciar o servidor:', erro.message);
    process.exitCode = 1;
  });
}

module.exports = { iniciarServidor };
