# Studylog

Plataforma pessoal de estudos: trilhas por tema, leitor de PDF com destaques, notas e revisão espaçada.

> Em desenvolvimento. Esta versão mostra as trilhas em modo de leitura. Login, progresso, PDFs e notas entram nas próximas fases.

## Rodar

Requer Node 22 ou mais novo.

```bash
npm install
npm run dev
```

`npm run check` executa formatação, lint, testes e build, os mesmos passos da integração contínua.

## Como está organizado

| Pasta           | O que tem                                                        |
| --------------- | ---------------------------------------------------------------- |
| `src/domain`    | Regras de progresso, sequência e revisão, sem depender da tela   |
| `src/content`   | Modelos de trilha, como AI Engineering                           |
| `src/pages`     | Telas                                                            |
| `db/migrations` | Esquema do Postgres e regras de acesso                           |
| `db/tests`      | Testes do esquema em um Postgres local (PGlite), sem usar o Neon |

## Decisões

- **React, TypeScript e Vite**, publicado na Vercel.
- **Neon** para Postgres, login e arquivos. O navegador acessa os dados pela Data API.
- **Segurança por linha no banco:** cada pessoa só lê e altera o que é dela. Os testes verificam isso.
- **Apagar uma aula não apaga as notas** escritas nela.
- **Só tema escuro** por enquanto.
- **PDFs e senhas nunca entram no repositório.**

## Roteiro

- [x] Base do projeto, regras testadas e esquema do banco
- [ ] Login e dados no Neon
- [ ] Painel, trilhas editáveis e cronômetro
- [ ] Leitor de PDF com destaques
- [ ] Notas e revisão espaçada
- [ ] Uso offline e exportação dos dados
- [ ] Perguntas aos PDFs e às notas com IA
