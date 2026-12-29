-- Trilha em foco no painel, pausa do cronômetro e cor dos destaques.
alter table settings
  add column focus_subject_id uuid,
  add column timer_paused_at timestamptz,
  add foreign key (user_id, focus_subject_id)
    references subjects (user_id, id) on delete set null (focus_subject_id);

-- Sem cor, o destaque é amarelo.
alter table notes
  add column highlight_color text check (highlight_color in ('yellow', 'green', 'blue', 'pink'));
