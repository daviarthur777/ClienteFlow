const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function abrirBanco(pasta = join(__dirname, 'data')) {
  mkdirSync(pasta, { recursive: true });
  const db = new DatabaseSync(join(pasta, 'clientflow-local.sqlite'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS atendente (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      usuario TEXT NOT NULL,
      sal TEXT NOT NULL,
      senha_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY, nome TEXT NOT NULL, cpf TEXT NOT NULL UNIQUE, telefone TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS compras (
      id INTEGER PRIMARY KEY, cliente_id INTEGER NOT NULL REFERENCES clientes(id),
      descricao TEXT NOT NULL, centavos INTEGER NOT NULL CHECK (centavos > 0), data TEXT NOT NULL
    );
  `);
  return db;
}

module.exports = { abrirBanco };
