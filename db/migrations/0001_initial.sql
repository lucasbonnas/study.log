-- Esquema inicial. Requer o papel "authenticated" e a função auth.user_id(),
-- criados pelo Neon ao ativar o login e a Data API.
--
-- As chaves estrangeiras incluem user_id: assim o banco impede que uma linha
-- aponte para dados de outra pessoa, mesmo se o aplicativo errar.

create table subjects (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  title text not null check (length(trim(title)) between 1 and 200),
  goal text not null default '',
  color text not null default '#0b6467' check (color ~ '^#[0-9a-f]{6}$'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table stages (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  subject_id uuid not null,
  title text not null check (length(trim(title)) between 1 and 200),
  goal text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, subject_id) references subjects (user_id, id) on delete cascade
);

-- Metadados dos PDFs. O conteúdo fica no armazenamento de objetos.
create table files (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  name text not null,
  size_bytes bigint not null check (size_bytes > 0),
  status text not null default 'pending' check (status in ('pending', 'ready')),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table lessons (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  stage_id uuid not null,
  file_id uuid,
  title text not null check (length(trim(title)) between 1 and 300),
  kind text not null default 'video' check (kind in ('video', 'reading', 'course', 'project')),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  optional boolean not null default false,
  minutes integer not null default 0 check (minutes >= 0),
  url text check (url like 'https://%'),
  slides_url text check (slides_url like 'https://%'),
  source text not null default '',
  topics text not null default '',
  why text not null default '',
  position integer not null default 0,
  completed_on date,
  last_studied_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  check ((status = 'done') = (completed_on is not null)),
  foreign key (user_id, stage_id) references stages (user_id, id) on delete cascade,
  foreign key (user_id, file_id) references files (user_id, id) on delete set null (file_id)
);

create table books (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  subject_id uuid,
  file_id uuid,
  title text not null check (length(trim(title)) between 1 and 300),
  author text not null default '',
  url text check (url like 'https://%'),
  current_page integer not null default 0 check (current_page >= 0),
  total_pages integer not null default 0 check (total_pages >= 0),
  last_opened_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, subject_id) references subjects (user_id, id) on delete set null (subject_id),
  foreign key (user_id, file_id) references files (user_id, id) on delete set null (file_id)
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  subject_id uuid,
  lesson_id uuid,
  book_id uuid,
  kind text not null default 'note' check (kind in ('note', 'summary', 'question', 'highlight')),
  title text not null default '',
  body text not null default '',
  quote text,
  page integer check (page > 0),
  -- Retângulos do destaque, relativos ao tamanho da página: [[x, y, largura, altura], ...]
  highlight_rects jsonb,
  pinned boolean not null default false,
  resolved boolean not null default false,
  review_step smallint check (review_step between 0 and 5),
  review_due date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((review_step is null) = (review_due is null)),
  check (num_nonnulls(lesson_id, book_id) <= 1),
  -- Apagar uma aula ou um livro não apaga o que a pessoa escreveu.
  foreign key (user_id, subject_id) references subjects (user_id, id) on delete set null (subject_id),
  foreign key (user_id, lesson_id) references lessons (user_id, id) on delete set null (lesson_id),
  foreign key (user_id, book_id) references books (user_id, id) on delete set null (book_id)
);

create table study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.user_id(),
  lesson_id uuid,
  book_id uuid,
  studied_on date not null,
  minutes integer not null check (minutes between 1 and 960),
  created_at timestamptz not null default now(),
  foreign key (user_id, lesson_id) references lessons (user_id, id) on delete set null (lesson_id),
  foreign key (user_id, book_id) references books (user_id, id) on delete set null (book_id)
);

create table settings (
  user_id text primary key default auth.user_id(),
  weekly_goal_minutes integer not null default 300 check (weekly_goal_minutes > 0),
  timer_started_at timestamptz,
  timer_lesson_id uuid,
  timer_book_id uuid,
  foreign key (user_id, timer_lesson_id) references lessons (user_id, id) on delete set null (timer_lesson_id),
  foreign key (user_id, timer_book_id) references books (user_id, id) on delete set null (timer_book_id)
);

create index on stages (user_id, subject_id, position);
create index on lessons (user_id, stage_id, position);
create index on lessons (user_id, file_id);
create index on books (user_id, subject_id);
create index on books (user_id, file_id);
create index on notes (user_id, updated_at desc);
create index on notes (user_id, subject_id);
create index on notes (user_id, lesson_id);
create index on notes (user_id, book_id);
create index on notes (user_id, review_due) where review_due is not null;
create index on study_sessions (user_id, studied_on);
create index on study_sessions (user_id, lesson_id);
create index on study_sessions (user_id, book_id);

-- Cada pessoa só lê e altera as próprias linhas.
do $$
declare
  t text;
begin
  foreach t in array array[
    'subjects', 'stages', 'files', 'lessons', 'books', 'notes', 'study_sessions', 'settings'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy owner_only on %I for all to authenticated
         using ((select auth.user_id()) = user_id)
         with check ((select auth.user_id()) = user_id)', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
