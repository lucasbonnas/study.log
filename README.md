# Studylog

[![CI](https://github.com/lucasbonnas/studylog/actions/workflows/ci.yml/badge.svg)](https://github.com/lucasbonnas/studylog/actions/workflows/ci.yml)

Aplicação web para organizar estudos em trilhas e acompanhar o progresso de cada aula.

## Funcionalidades

- Painel com a aula atual, meta semanal, revisões do dia, sequência e calendário de atividade
- Página da aula com o vídeo e as notas lado a lado
- Trilhas por tema, etapa e aula, com edição, ordenação, filtros e adição em lote
- Cronômetro e histórico de sessões de estudo
- Resumos, notas e dúvidas em Markdown, ligados às aulas, com busca e filtros
- Revisão espaçada das notas, em intervalos de 1 a 60 dias
- Biblioteca com leitor de PDF: sumário, busca, zoom, destaques e notas por página
- Trilha de AI Engineering pronta para usar, com 9 etapas e 56 aulas
- Instalável na tela inicial do celular
- Contas individuais, com recuperação de senha e dados isolados por usuário no banco

## Tecnologias

- **Interface:** React, TypeScript e Vite
- **Banco de dados e autenticação:** Neon (PostgreSQL, Data API e Better Auth)
- **Arquivos:** Neon Object Storage, com endereços temporários gerados em uma função da Vercel
- **Leitor:** PDF.js
- **Testes:** Vitest, Testing Library e PGlite
- **Integração contínua:** GitHub Actions

## Como executar

### Pré-requisitos

- Node.js 22 ou superior
- Um projeto no [Neon](https://neon.com) com Better Auth e Data API ativados e um bucket privado chamado `pdfs`

### Instalação

```bash
git clone https://github.com/lucasbonnas/studylog.git
cd studylog
npm install
cp .env.example .env
```

Preencha o arquivo `.env`:

| Variável                    | Onde é lida          | Descrição                           |
| --------------------------- | -------------------- | ----------------------------------- |
| `VITE_NEON_AUTH_URL`        | Navegador            | URL do Better Auth                  |
| `VITE_NEON_DATA_API_URL`    | Navegador e servidor | URL da Data API                     |
| `STORAGE_ENDPOINT`          | Servidor             | Endereço do Object Storage          |
| `STORAGE_REGION`            | Servidor             | Região do projeto, como `us-east-1` |
| `STORAGE_ACCESS_KEY_ID`     | Servidor             | Identificador da credencial         |
| `STORAGE_SECRET_ACCESS_KEY` | Servidor             | Segredo da credencial               |

A credencial é criada no console do Neon, em **Settings → Credentials**, com os escopos `storage:read` e `storage:write`. As variáveis do servidor são secretas e não devem receber o prefixo `VITE_`. Sem elas, tudo funciona, exceto o envio e a leitura de PDFs.

Execute os arquivos de `db/migrations` em ordem no SQL Editor do Neon e atualize o cache de esquema da Data API. Em seguida, inicie a aplicação:

```bash
npm run dev
```

A aplicação fica disponível em `http://localhost:5173`.

## Comandos

| Comando           | Descrição                                |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Inicia o ambiente de desenvolvimento     |
| `npm run build`   | Gera a versão de produção                |
| `npm run preview` | Serve localmente a versão de produção    |
| `npm test`        | Executa os testes                        |
| `npm run check`   | Executa formatação, lint, testes e build |

## Estrutura do projeto

```text
api/            Funções da Vercel
db/
  migrations/   Esquema do banco e políticas de acesso
  tests/        Testes do esquema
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
