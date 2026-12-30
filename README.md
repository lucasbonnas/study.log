# study.log

[![CI](https://github.com/lucasbonnas/study.log/actions/workflows/ci.yml/badge.svg)](https://github.com/lucasbonnas/study.log/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

Meu aplicativo pessoal de estudos. Reúne em um só lugar as trilhas, as aulas, os livros, as anotações e o progresso de tudo o que estou estudando.

![Painel do study.log com a aula atual, a meta da semana, as revisões do dia, a leitura e a atividade](docs/painel.png)

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Arquitetura e segurança](#arquitetura-e-segurança)
- [Como executar](#como-executar)
- [Publicação](#publicação)
- [Comandos](#comandos)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Licença](#licença)

## Sobre o projeto

Criei o study.log para organizar os meus próprios estudos. A ideia é abrir um único aplicativo e saber o que estudar, onde parei e o que preciso revisar. Ele serve de base para tudo o que eu for aprender daqui para frente.

- **Uso pessoal:** o projeto não é um produto nem um serviço. O site publicado é de uso próprio e não aceita cadastros.
- **Feito para a minha rotina:** as funcionalidades surgem do que preciso no dia a dia, e a simplicidade vem antes da quantidade de recursos.
- **Código aberto:** o repositório é público para quem quiser consultar o código ou [executar a própria cópia](#como-executar), com banco e conta separados.
- **Conteúdo privado:** minhas anotações, meu progresso e meus livros não fazem parte do repositório.

## Funcionalidades

- **Painel:** aula atual da trilha em foco, meta semanal (soma o tempo cronometrado e as aulas concluídas), revisões do dia, leitura em andamento e calendário de atividade.
- **Trilhas:** assuntos divididos em etapas e aulas, com edição, ordenação, filtros, adição em lote e previsão de término.
- **Aulas:** vídeo (com modo teatro) e anotações na mesma tela, com situação da aula, cronômetro com pausa e progresso dentro de cursos longos.
- **Notas:** resumos, dúvidas e anotações em Markdown, agrupados por trilha, com salvamento automático e busca.
- **Revisão espaçada:** os resumos voltam em intervalos de 1 a 60 dias.
- **Biblioteca:** estante com o livro em andamento em destaque e filtro por trilha. Leitor de PDF com sumário, busca, zoom, páginas escuras, destaques em quatro cores, notas por página e download do arquivo. O livro abre antes de terminar o download e fica guardado no aparelho.
- **Resumos de livros:** o essencial de cada livro em Markdown, escrito no app ou importado de um arquivo `.md`, com sumário e páginas citadas que abrem o livro.
- **Busca geral:** trilhas, aulas, livros e notas em um só lugar, com `Ctrl+K` ou `⌘K`.
- **Cópia dos dados:** notas em Markdown e todos os registros em JSON.
- **Modelo pronto:** trilha de AI Engineering com 9 etapas e 58 aulas.

A interface se adapta a celulares e computadores e pode ser instalada na tela inicial.

## Tecnologias

| Camada                | Ferramentas                                        |
| --------------------- | -------------------------------------------------- |
| Interface             | React, TypeScript, React Router e Vite             |
| Banco e autenticação  | Neon (PostgreSQL, Data API e Better Auth)          |
| Armazenamento de PDFs | Neon Object Storage                                |
| Função de servidor    | Vercel Functions                                   |
| Leitor de PDF         | PDF.js                                             |
| Testes e qualidade    | Vitest, Testing Library, PGlite, ESLint e Prettier |
| Integração contínua   | GitHub Actions                                     |

## Arquitetura e segurança

O navegador acessa o banco diretamente pela Data API do Neon, com o token de quem fez login. A única função de servidor, `/api/files`, cuida dos PDFs.

- **Isolamento dos dados:** todas as tabelas usam segurança em nível de linha (RLS). Cada pessoa lê e altera apenas os próprios registros, e as chaves estrangeiras impedem vínculos com dados de outra conta.
- **PDFs privados:** a função confere no banco se o arquivo pertence a quem pediu e só então gera um endereço temporário, válido por 5 minutos para leitura e 15 para envio.
- **Credenciais:** as chaves de armazenamento ficam somente no servidor. As URLs do Neon enviadas ao navegador são públicas por natureza e não dão acesso aos dados sem login.

As regras de acesso são verificadas por testes automatizados em `db/tests`.

## Como executar

### Pré-requisitos

- Node.js 22 ou superior
- Um projeto no [Neon](https://neon.com) com Better Auth e Data API ativados
- Um bucket privado chamado `pdfs` no Object Storage do Neon, necessário apenas para usar PDFs

### 1. Instale o projeto

```bash
git clone https://github.com/lucasbonnas/study.log.git
cd study.log
npm install
cp .env.example .env
```

### 2. Configure as variáveis de ambiente

Preencha o arquivo `.env`:

| Variável                    | Uso                  | Descrição                           |
| --------------------------- | -------------------- | ----------------------------------- |
| `VITE_NEON_AUTH_URL`        | Navegador            | URL do Better Auth                  |
| `VITE_NEON_DATA_API_URL`    | Navegador e servidor | URL da Data API                     |
| `STORAGE_ENDPOINT`          | Servidor             | Endereço do Object Storage          |
| `STORAGE_REGION`            | Servidor             | Região do projeto, como `us-east-1` |
| `STORAGE_ACCESS_KEY_ID`     | Servidor             | Identificador da credencial         |
| `STORAGE_SECRET_ACCESS_KEY` | Servidor             | Segredo da credencial               |

A credencial de armazenamento é criada no console do Neon, em **Settings → Credentials**, com os escopos `storage:read` e `storage:write`. Sem as variáveis `STORAGE_*`, a aplicação funciona, exceto pelo envio e pela leitura de PDFs.

> [!WARNING]
> Variáveis com o prefixo `VITE_` são incluídas no código enviado ao navegador. Nunca use esse prefixo em segredos.

### 3. Prepare o banco

1. Execute os arquivos de `db/migrations`, em ordem, no SQL Editor do Neon.
2. Atualize o cache de esquema da Data API.
3. Crie sua conta de acesso no console do Neon. A aplicação não tem tela de cadastro.

### 4. Inicie a aplicação

```bash
npm run dev
```

Acesse `http://localhost:5173`.

## Publicação

1. Importe o repositório na [Vercel](https://vercel.com). As configurações de build estão em `vercel.json`.
2. Cadastre as mesmas variáveis do arquivo `.env`.
3. No Neon, adicione o endereço do site aos domínios confiáveis do Better Auth.
4. Desative no Neon o cadastro de novos usuários e remova os provedores de login social que não usar. O Google vem ativado por padrão.

## Comandos

| Comando           | Descrição                                        |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Inicia o ambiente de desenvolvimento             |
| `npm run build`   | Verifica os tipos e gera a versão de produção    |
| `npm run preview` | Serve localmente a versão de produção, sem a API |
| `npm test`        | Executa os testes                                |
| `npm run lint`    | Analisa o código com o ESLint                    |
| `npm run format`  | Formata os arquivos com o Prettier               |
| `npm run check`   | Executa formatação, lint, testes e build         |

O comando `npm run check` também roda no GitHub Actions a cada pull request e a cada envio para a `main`.

## Estrutura do projeto

```text
api/            Função da Vercel
db/
  migrations/   Esquema do banco e políticas de acesso
  tests/        Testes do esquema e das políticas
server/         Acesso ao armazenamento de arquivos
src/
  components/   Componentes reutilizáveis
  content/      Modelos de trilha
  data/         Acesso aos dados e estado da aplicação
  dialogs/      Janelas de edição
  domain/       Regras de negócio
  pages/        Páginas da aplicação
  reader/       Leitor de PDF
```

## Licença

Distribuído sob a [licença MIT](LICENSE).
