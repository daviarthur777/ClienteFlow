const $ = (id) => document.getElementById(id);
const menu = [...document.querySelectorAll('[data-tela]')];
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const emReais = (centavos) => moeda.format(centavos / 100);
const formatarCpf = (cpf) => cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
const formatarData = (data) => data.split('-').reverse().join('/');
const hoje = () => new Intl.DateTimeFormat('sv-SE').format(new Date());
const titulos = {
  painel: ['Dashboard', 'Visão geral do ClientFlow CRM'],
  clientes: ['Clientes', 'Preencha seus dados para fazer o primeiro cadastro.'],
  compras: ['Compras', 'Acompanhe as compras dos clientes.'],
  historico: ['Histórico de compras', 'Consulte as compras e o total gasto pelo cliente.']
};

function aviso(mensagem, tipo = 'danger') {
  $('aviso').className = 'alert alert-' + tipo;
  $('aviso').textContent = mensagem;
  $('aviso').hidden = !mensagem;
}

async function api(caminho, metodo = 'GET', dados) {
  const resposta = await fetch('/api' + caminho, {
    method: metodo,
    headers: dados ? { 'Content-Type': 'application/json' } : undefined,
    body: dados ? JSON.stringify(dados) : undefined
  });
  if (resposta.status === 204) return;
  const resultado = await resposta.json();
  if (!resposta.ok) {
    if (resposta.status === 401 && !$('sistema').hidden) mostrarAcesso(false);
    throw new Error(resultado.erro);
  }
  return resultado;
}

function elemento(tag, texto, classe) {
  const no = document.createElement(tag);
  if (texto !== undefined) no.textContent = texto;
  if (classe) no.className = classe;
  return no;
}

function tabela(destino, colunas, linhas, vazio) {
  if (!linhas.length) {
    $(destino).replaceChildren(elemento('p', vazio, 'text-secondary mb-0'));
    return;
  }
  const caixa = elemento('div', undefined, 'table-responsive');
  const tabela = elemento('table', undefined, 'table align-middle');
  const cabecalho = tabela.createTHead().insertRow();
  for (const coluna of colunas) {
    const celula = elemento('th', coluna);
    celula.scope = 'col';
    cabecalho.append(celula);
  }
  const corpo = tabela.createTBody();
  for (const valores of linhas) {
    const linha = corpo.insertRow();
    for (const valor of valores) linha.insertCell().append(valor);
  }
  caixa.append(tabela);
  $(destino).replaceChildren(caixa);
}

async function listarClientes(cpf = '') {
  const clientes = await api('/clientes' + (cpf ? '?' + new URLSearchParams({ cpf }) : ''));
  const colunas = ['Nome', 'CPF', 'Telefone', 'Histórico'];
  const linhas = clientes.map((cliente) => {
    const botao = elemento('button', 'Ver histórico', 'btn btn-sm btn-outline-primary');
    botao.setAttribute('aria-label', 'Ver histórico de ' + cliente.nome);
    botao.addEventListener('click', () => executar(() => abrirTela('historico', cliente.id)));
    return [cliente.nome, formatarCpf(cliente.cpf), cliente.telefone, botao];
  });
  tabela('lista-clientes', colunas, linhas, 'Nenhum cliente encontrado.');
}

function exibirCompras(destino, compras, geral) {
  const colunas = ['Descrição', 'Data', 'Valor'];
  if (geral) colunas.unshift('Cliente');
  const linhas = compras.map((compra) => {
    const linha = [compra.descricao, formatarData(compra.data), emReais(compra.centavos)];
    if (geral) linha.unshift(compra.cliente);
    return linha;
  });
  tabela(destino, colunas, linhas, 'Nenhuma compra registrada.');
}

async function abrirTela(tela, id) {
  aviso('');
  for (const nome of Object.keys(titulos)) $(nome).hidden = nome !== tela;
  for (const botao of menu) {
    if (botao.dataset.tela === (tela === 'historico' ? 'clientes' : tela)) botao.setAttribute('aria-current', 'page');
    else botao.removeAttribute('aria-current');
  }
  const [titulo, subtitulo] = titulos[tela];
  $('titulo').textContent = titulo;
  $('subtitulo').textContent = subtitulo;
  $('titulo').focus();

  if (tela === 'painel') {
    $('indicadores').replaceChildren();
    const resumo = await api('/resumo');
    const indicadores = [
      ['Clientes cadastrados', resumo.clientes],
      ['Compras registradas', resumo.compras],
      ['Total em vendas', emReais(resumo.total)]
    ];
    for (const [rotulo, valor] of indicadores) {
      const card = elemento('div', undefined, 'card indicador');
      card.append(elemento('span', rotulo), elemento('strong', valor));
      $('indicadores').append(card);
    }
  } else if (tela === 'clientes') {
    $('busca').reset();
    $('lista-clientes').replaceChildren();
    await listarClientes();
  } else if (tela === 'compras') {
    $('lista-compras').replaceChildren();
    const [clientes, compras] = await Promise.all([api('/clientes'), api('/compras')]);
    $('clienteId').replaceChildren(new Option('Selecione um cliente', ''));
    for (const cliente of clientes) {
      $('clienteId').add(new Option(cliente.nome + ' — ' + formatarCpf(cliente.cpf), cliente.id));
    }
    $('data').value = hoje();
    exibirCompras('lista-compras', compras, true);
  } else {
    $('nome-historico').textContent = '';
    $('dados-historico').textContent = '';
    $('total-historico').textContent = '';
    $('lista-historico').replaceChildren();
    const { cliente, compras, total } = await api('/clientes/' + id + '/compras');
    $('nome-historico').textContent = cliente.nome;
    $('dados-historico').textContent = formatarCpf(cliente.cpf) + ' · ' + cliente.telefone;
    $('total-historico').textContent = emReais(total);
    exibirCompras('lista-historico', compras, false);
  }
}

async function executar(acao) {
  aviso('');
  try {
    await acao();
  } catch (erro) {
    if ($('sistema').hidden) {
      $('erro-acesso').textContent = erro.message;
      $('erro-acesso').hidden = false;
    } else {
      aviso(erro.message);
    }
  }
}

function formulario(id, acao) {
  $(id).addEventListener('submit', (evento) => {
    evento.preventDefault();
    const form = evento.currentTarget;
    const botao = form.querySelector('button');
    if (botao.disabled) return;
    const dados = Object.fromEntries(new FormData(form));
    botao.disabled = true;
    executar(() => acao(dados, form)).finally(() => { botao.disabled = false; });
  });
}

formulario('form-cliente', async (dados, form) => {
  await api('/clientes', 'POST', dados);
  form.reset();
  $('busca').reset();
  await listarClientes();
  aviso('Cliente cadastrado com sucesso.', 'success');
});

formulario('form-compra', async (dados, form) => {
  dados.clienteId = Number(dados.clienteId);
  await api('/compras', 'POST', dados);
  form.reset();
  $('data').value = hoje();
  exibirCompras('lista-compras', await api('/compras'), true);
  aviso('Compra registrada com sucesso.', 'success');
});

formulario('busca', ({ cpf }) => listarClientes(cpf.trim()));
$('limpar').addEventListener('click', () => executar(() => {
  $('busca').reset();
  return listarClientes();
}));
$('voltar').addEventListener('click', () => executar(() => abrirTela('clientes')));
for (const botao of menu) botao.addEventListener('click', () => executar(() => abrirTela(botao.dataset.tela)));

function mostrarAcesso(cadastrar) {
  $('sistema').hidden = true;
  $('acesso').hidden = false;
  const form = $('form-acesso');
  form.reset();
  form.hidden = false;
  form.dataset.rota = cadastrar ? '/atendente' : '/login';
  $('titulo-acesso').textContent = cadastrar ? 'Crie sua conta de atendente' : 'Acesso do atendente';
  $('botao-acesso').textContent = cadastrar ? 'Criar conta' : 'Entrar';
  $('ajuda-senha').hidden = !cadastrar;
  $('senha').autocomplete = cadastrar ? 'new-password' : 'current-password';
  $('erro-acesso').hidden = true;
  $('usuario').focus();
}

async function mostrarSistema(usuario) {
  $('usuario-ativo').textContent = usuario;
  $('acesso').hidden = true;
  $('sistema').hidden = false;
  await abrirTela('clientes');
}

formulario('form-acesso', async (dados, form) => {
  $('erro-acesso').hidden = true;
  const conta = await api(form.dataset.rota, 'POST', dados);
  form.reset();
  await mostrarSistema(conta.usuario);
});

$('sair').addEventListener('click', () => executar(async () => {
  await api('/sair', 'POST');
  $('form-cliente').reset();
  $('form-compra').reset();
  mostrarAcesso(false);
}));

executar(async () => {
  const estado = await api('/acesso');
  if (estado.usuario) await mostrarSistema(estado.usuario);
  else mostrarAcesso(estado.precisaCadastro);
});
