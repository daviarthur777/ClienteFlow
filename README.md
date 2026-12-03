# ClientFlow CRM

> **[Baixar ClientFlow CRM pronto para uso — Windows 64 bits](https://github.com/daviarthur777/ClienteFlow/releases/download/v1.0.0/ClientFlow-Pronto-Para-Uso.zip)**
> Extraia o ZIP e abra `ClientFlow.exe` com um clique duplo. O pacote inclui instruções de demonstração.

CRM local para pequenas empresas, desenvolvido como projeto acadêmico de Análise e Desenvolvimento de Sistemas. Reúne cadastros de clientes, registros de compras e consultas de histórico em uma interface que funciona no navegador ou como aplicativo portátil para Windows.

## Funcionalidades

- Criação da conta de atendente na primeira abertura e login nas próximas sessões.
- Cadastro de clientes com nome, CPF e telefone, com bloqueio de CPFs duplicados.
- Listagem e busca de clientes por CPF.
- Registro de compras, consulta de histórico individual e cálculo do total gasto por cliente.
- Dashboard com totais de clientes, compras e vendas.

## Tecnologias

- **Backend** · Node.js 24+, Express e SQLite via `node:sqlite`.
- **Interface** · HTML, CSS, JavaScript e Bootstrap.
- **Aplicativo desktop** · Electron e Electron Builder.

## Instalação e execução

### Versão web

Com o Node.js 24 ou superior instalado, abra o terminal na pasta do projeto:

```sh
npm ci --omit=dev
npm start
```

Acesse [http://localhost:3000](http://localhost:3000). No Windows, você também pode abrir `iniciar.bat` para instalar as dependências quando necessário, iniciar o servidor e abrir o navegador.

### Aplicativo portátil para Windows

Abra `ClientFlow.exe` no Windows de 64 bits. O pacote inclui o runtime necessário e abre o CRM em uma janela própria.

Para compilar o executável a partir do código-fonte, execute os comandos abaixo no Windows com o Node.js 24 ou superior:

```sh
npm ci
npm run build:win
```

O executável é gerado em `dist/ClientFlow.exe`. Durante o desenvolvimento, use `npm run desktop` para abrir o aplicativo a partir dos fontes.

## Conta fictícia de demonstração

Se o banco estiver novo, clique em **Criar conta** na primeira abertura e use, por exemplo:

| Campo | Valor fictício |
| --- | --- |
| Usuário | `atendente.demo` |
| Senha | `DemoClientFlow2026!` |

Esses valores servem para criar uma conta durante a demonstração. O sistema começa sem conta pronta, clientes ou compras. Use as credenciais cadastradas nas próximas aberturas.

## Dados locais

A versão web grava em `data/clientflow-local.sqlite`. O aplicativo portátil grava em `%APPDATA%\ClientFlow CRM\data\clientflow-local.sqlite`. As senhas são armazenadas como hashes scrypt com salt individual. Os bancos são excluídos do Git.

## Desenvolvedor

**Davi Arthur Altino de Souza** · [daviarthur777 no GitHub](https://github.com/daviarthur777)
