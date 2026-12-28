# Studylog

[![CI](https://github.com/lucasbonnas/studylog/actions/workflows/ci.yml/badge.svg)](https://github.com/lucasbonnas/studylog/actions/workflows/ci.yml)

Aplicação web para organizar estudos em trilhas e acompanhar o progresso de cada aula.

## Funcionalidades

- Painel com a aula atual, meta semanal, sequência de dias e calendário de atividade
- Trilhas por tema, etapa e aula, com edição, ordenação, filtros e adição em lote
- Cronômetro e histórico de sessões de estudo
- Resumos, notas e dúvidas em Markdown, ligados às aulas, com busca e filtros
- Revisão espaçada das notas, em intervalos de 1 a 60 dias
- Trilha de AI Engineering pronta para usar, com 9 etapas e 56 aulas
- Contas individuais, com recuperação de senha e dados isolados por usuário no banco

## Tecnologias

- **Interface:** React, TypeScript e Vite
- **Banco de dados e autenticação:** Neon (PostgreSQL, Data API e Better Auth)
- **Testes:** Vitest, Testing Library e PGlite
- **Integração contínua:** GitHub Actions

## Como executar

### Pré-requisitos

- Node.js 22 ou superior
- Um projeto no [Neon](https://neon.com) com Better Auth e Data API ativados

### Instalação

```bash
git clone https://github.com/lucasbonnas/studylog.git
cd studylog
npm install
cp .env.example .env
```

Preencha o arquivo `.env`:

| Variável                 | Descrição                              |
| ------------------------ | -------------------------------------- |
| `VITE_NEON_AUTH_URL`     | URL do Better Auth, no console do Neon |
| `VITE_NEON_DATA_API_URL` | URL da Data API, no console do Neon    |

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
db/
  migrations/   Esquema do banco e políticas de acesso
  tests/        Testes do esquema
src/
  components/   Componentes reutilizáveis
  content/      Modelos de trilha
  data/         Acesso aos dados e estado da aplicação
  dialogs/      Janelas de edição
  domain/       Regras de negócio
  pages/        Páginas da aplicação
```
