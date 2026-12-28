# Studylog

[![CI](https://github.com/lucasbonnas/studylog/actions/workflows/ci.yml/badge.svg)](https://github.com/lucasbonnas/studylog/actions/workflows/ci.yml)

Aplicação web para organizar estudos em trilhas e acompanhar o progresso de cada aula.

## Funcionalidades

- Trilhas organizadas por tema, etapa e aula
- Progresso por etapa e por tema, com aulas essenciais e opcionais
- Painel com a próxima aula de cada tema
- Trilha de AI Engineering pronta para usar, com 9 etapas e 56 aulas
- Contas individuais, com dados isolados por usuário no banco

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
  data/         Acesso aos dados
  domain/       Regras de negócio
  pages/        Páginas da aplicação
```

## Licença

Distribuído sob a [licença MIT](LICENSE).
