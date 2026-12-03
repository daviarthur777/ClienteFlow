class ClienteService {
  constructor(db) {
    this.db = db;
  }

  texto(valor, campo, limite) {
    const texto = typeof valor === 'string' ? valor.trim() : '';
    if (!texto || texto.length > limite) {
      throw new TypeError(`Informe ${campo} com até ${limite} caracteres.`);
    }
    return texto;
  }

  cpf(valor) {
    const texto = this.texto(valor, 'o CPF', 14);
    if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(texto)) {
      throw new TypeError('Informe um CPF com 11 dígitos.');
    }
    return texto.replace(/\D/g, '');
  }

  cadastrar({ nome, cpf, telefone }) {
    nome = this.texto(nome, 'o nome', 120);
    cpf = this.cpf(cpf);
    telefone = this.texto(telefone, 'o telefone', 24);
    if (!/^[\d()+\s-]+$/.test(telefone) || !/^\d{10,13}$/.test(telefone.replace(/\D/g, ''))) {
      throw new TypeError('Informe um telefone com DDD.');
    }
    const resultado = this.db.prepare(
      'INSERT INTO clientes (nome, cpf, telefone) VALUES (?, ?, ?) ON CONFLICT(cpf) DO NOTHING'
    ).run(nome, cpf, telefone);
    if (!resultado.changes) throw Object.assign(new Error('CPF já cadastrado.'), { status: 409 });
    return this.buscar(resultado.lastInsertRowid);
  }

  listar(cpf) {
    if (cpf !== undefined) return this.db.prepare('SELECT * FROM clientes WHERE cpf = ?').all(this.cpf(cpf));
    return this.db.prepare('SELECT * FROM clientes ORDER BY nome, id').all();
  }

  buscar(id) {
    const cliente = this.db.prepare('SELECT * FROM clientes WHERE id = ?').get(id);
    if (!cliente) throw Object.assign(new Error('Cliente não encontrado.'), { status: 404 });
    return cliente;
  }

  registrar({ clienteId, descricao, valor, data }) {
    if (!Number.isSafeInteger(clienteId) || clienteId < 1) throw new TypeError('Selecione o cliente.');
    this.buscar(clienteId);
    descricao = this.texto(descricao, 'a descrição', 160);
    valor = this.texto(valor, 'o valor', 12);
    if (!/^\d{1,9}(?:[,.]\d{1,2})?$/.test(valor)) throw new TypeError('Informe um valor positivo com até duas casas decimais.');
    const [reais, fracao = ''] = valor.split(/[,.]/);
    const centavos = Number(reais) * 100 + Number(fracao.padEnd(2, '0'));
    if (!centavos) throw new TypeError('O valor deve ser maior que zero.');
    data = this.texto(data, 'a data', 10);
    const dia = new Date(data + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !Number.isFinite(+dia) || dia.toISOString().slice(0, 10) !== data) {
      throw new TypeError('Informe uma data válida.');
    }
    this.db.prepare('INSERT INTO compras (cliente_id, descricao, centavos, data) VALUES (?, ?, ?, ?)')
      .run(clienteId, descricao, centavos, data);
  }

  historico(id) {
    const cliente = this.buscar(id);
    const compras = this.db.prepare('SELECT * FROM compras WHERE cliente_id = ? ORDER BY data DESC, id DESC').all(id);
    return { cliente, compras, total: compras.reduce((total, compra) => total + compra.centavos, 0) };
  }

  compras() {
    return this.db.prepare(`
      SELECT compras.*, clientes.nome AS cliente FROM compras
      JOIN clientes ON clientes.id = compras.cliente_id
      ORDER BY compras.data DESC, compras.id DESC
    `).all();
  }

  resumo() {
    const { quantidade } = this.db.prepare('SELECT COUNT(*) AS quantidade FROM clientes').get();
    const vendas = this.db.prepare('SELECT COUNT(*) AS compras, COALESCE(SUM(centavos), 0) AS total FROM compras').get();
    return { clientes: quantidade, ...vendas };
  }
}

module.exports = ClienteService;
