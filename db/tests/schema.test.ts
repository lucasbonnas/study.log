// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const TABLES = [
  'subjects',
  'stages',
  'files',
  'lessons',
  'books',
  'notes',
  'study_sessions',
  'settings',
]
let db: PGlite

/** Executa como a pessoa informada, do mesmo jeito que a Data API do Neon. */
async function as<T = Record<string, unknown>>(user: string | null, sql: string) {
  await db.query(`select set_config('test.user_id', $1, false)`, [user ?? ''])
  await db.exec('set role authenticated')
  try {
    return (await db.query<T>(sql)).rows
  } finally {
    await db.exec('reset role')
  }
}

beforeAll(async () => {
  db = new PGlite()
  // Substitutos do que o Neon cria ao ativar o login.
  await db.exec(`
    create role authenticated nologin;
    create schema auth;
    grant usage on schema auth to authenticated;
    create function auth.user_id() returns text language sql stable
      as $$ select nullif(current_setting('test.user_id', true), '') $$;
  `)
  const dir = new URL('../migrations/', import.meta.url).pathname
  for (const file of readdirSync(dir).sort()) await db.exec(readFileSync(dir + file, 'utf8'))
}, 60_000)

afterAll(() => db.close())

const createSubject = async (user: string) =>
  (await as<{ id: string }>(user, `insert into subjects (title) values ('Tema') returning id`))[0]!
    .id

describe('isolamento entre pessoas', () => {
  it('liga a segurança por linha em todas as tabelas', async () => {
    const { rows } = await db.query<{ relname: string }>(
      `select relname from pg_class where relnamespace = 'public'::regnamespace
         and relkind = 'r' and relrowsecurity`,
    )
    expect(rows.map((row) => row.relname).sort()).toEqual([...TABLES].sort())
  })

  it('esconde e protege os dados dos outros', async () => {
    const id = await createSubject('ana')
    expect(await as('bia', `select * from subjects where id = '${id}'`)).toEqual([])
    expect(
      await as('bia', `update subjects set title = 'x' where id = '${id}' returning id`),
    ).toEqual([])
    expect(await as('bia', `delete from subjects where id = '${id}' returning id`)).toEqual([])
    expect(await as('ana', `select title from subjects where id = '${id}'`)).toEqual([
      { title: 'Tema' },
    ])
  })

  it('impede criar linhas em nome de outra pessoa ou sem login', async () => {
    await expect(
      as('bia', `insert into subjects (title, user_id) values ('x', 'ana')`),
    ).rejects.toThrow(/row-level security/)
    await expect(as(null, `insert into subjects (title) values ('x')`)).rejects.toThrow()
    expect(await as(null, 'select * from subjects')).toEqual([])
  })

  it('impede apontar para o tema de outra pessoa', async () => {
    const id = await createSubject('ana')
    await expect(
      as('bia', `insert into stages (subject_id, title) values ('${id}', 'x')`),
    ).rejects.toThrow(/foreign key/)
  })
})

describe('regras dos dados', () => {
  async function createLesson() {
    const subject = await createSubject('ana')
    const [stage] = await as<{ id: string }>(
      'ana',
      `insert into stages (subject_id, title) values ('${subject}', 'Etapa') returning id`,
    )
    const [lesson] = await as<{ id: string }>(
      'ana',
      `insert into lessons (stage_id, title) values ('${stage!.id}', 'Aula') returning id`,
    )
    return { subject, lesson: lesson!.id }
  }

  it('mantém a nota quando o tema e a aula são apagados', async () => {
    const { subject, lesson } = await createLesson()
    const [note] = await as<{ id: string }>(
      'ana',
      `insert into notes (lesson_id, body) values ('${lesson}', 'meu resumo') returning id`,
    )
    await as('ana', `delete from subjects where id = '${subject}'`)
    expect(await as('ana', `select id from lessons where id = '${lesson}'`)).toEqual([])
    expect(await as('ana', `select lesson_id, body from notes where id = '${note!.id}'`)).toEqual([
      { lesson_id: null, body: 'meu resumo' },
    ])
  })

  it('exige a data ao concluir uma aula', async () => {
    const { lesson } = await createLesson()
    await expect(
      as('ana', `update lessons set status = 'done' where id = '${lesson}'`),
    ).rejects.toThrow(/check constraint/)
    await as(
      'ana',
      `update lessons set status = 'done', completed_on = current_date where id = '${lesson}'`,
    )
  })

  it('recusa links que não sejam https', async () => {
    await expect(
      as('ana', `insert into books (title, url) values ('x', 'javascript:alert(1)')`),
    ).rejects.toThrow(/check constraint/)
  })
})

describe('preferências', () => {
  it('só aceita em foco uma trilha da própria pessoa e solta o foco ao apagá-la', async () => {
    const [{ id }] = (await as(
      'duda',
      `insert into subjects (title) values ('MLOps') returning id`,
    )) as [{ id: string }]
    await expect(
      as('eva', `insert into settings (focus_subject_id) values ('${id}')`),
    ).rejects.toThrow(/foreign key/)
    await as('duda', `insert into settings (focus_subject_id) values ('${id}')`)
    await as('duda', `delete from subjects where id = '${id}'`)
    expect(await as('duda', `select focus_subject_id from settings`)).toEqual([
      { focus_subject_id: null },
    ])
  })

  it('recusa uma cor de destaque desconhecida', async () => {
    await as('duda', `insert into notes (highlight_color) values ('green')`)
    await expect(as('duda', `insert into notes (highlight_color) values ('red')`)).rejects.toThrow(
      /check constraint/,
    )
  })
})

describe('import_subject', () => {
  const template = readFileSync(
    new URL('../../src/content/ai-engineering.json', import.meta.url).pathname,
    'utf8',
  )
  const importAs = (user: string | null, json: string) =>
    as<{ id: string }>(user, `select import_subject('${json.replaceAll("'", "''")}'::jsonb) as id`)

  it('grava a trilha inteira, na ordem do modelo', async () => {
    const [{ id }] = (await importAs('caio', template)) as [{ id: string }]
    const rows = await as<{ title: string }>(
      'caio',
      `select l.title from lessons l join stages s on s.id = l.stage_id
         where s.subject_id = '${id}' order by s.position, l.position`,
    )
    const expected = JSON.parse(template).stages.flatMap((s: { lessons: { title: string }[] }) =>
      s.lessons.map((l) => l.title),
    )
    expect(rows.map((row) => row.title)).toEqual(expected)
    expect(await as('bia', `select id from lessons where user_id = 'caio'`)).toEqual([])
  })

  it('não deixa nada pela metade quando uma aula é inválida', async () => {
    const bad = {
      title: 'Quebrado',
      stages: [{ title: 'E', lessons: [{ title: 'ok' }, { title: 'x', url: 'ftp://x' }] }],
    }
    await expect(importAs('caio', JSON.stringify(bad))).rejects.toThrow(/check constraint/)
    expect(await as('caio', `select id from subjects where title = 'Quebrado'`)).toEqual([])
  })

  it('exige login', async () => {
    await expect(importAs(null, template)).rejects.toThrow()
  })
})
