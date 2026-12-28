-- Cria um tema com etapas e aulas de uma vez: ou grava tudo, ou não grava nada.
-- Roda com as permissões de quem chama, então as regras de acesso continuam valendo.
create function import_subject(payload jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  new_subject uuid;
  new_stage uuid;
  stage record;
begin
  insert into subjects (title, goal, color, position)
  values (
    payload ->> 'title',
    coalesce(payload ->> 'goal', ''),
    coalesce(payload ->> 'color', '#0b6467'),
    (select coalesce(max(position), 0) + 1 from subjects)
  )
  returning id into new_subject;

  for stage in
    select value, ordinality from jsonb_array_elements(payload -> 'stages') with ordinality
  loop
    insert into stages (subject_id, title, goal, position)
    values (
      new_subject, stage.value ->> 'title', coalesce(stage.value ->> 'goal', ''), stage.ordinality
    )
    returning id into new_stage;

    insert into lessons
      (stage_id, title, kind, optional, minutes, url, slides_url, source, topics, why, position)
    select
      new_stage,
      value ->> 'title',
      coalesce(value ->> 'kind', 'video'),
      coalesce((value ->> 'optional')::boolean, false),
      coalesce((value ->> 'minutes')::integer, 0),
      value ->> 'url',
      value ->> 'slidesUrl',
      coalesce(value ->> 'source', ''),
      coalesce(value ->> 'topics', ''),
      coalesce(value ->> 'why', ''),
      ordinality
    from jsonb_array_elements(stage.value -> 'lessons') with ordinality;
  end loop;

  return new_subject;
end $$;

revoke execute on function import_subject(jsonb) from public;
grant execute on function import_subject(jsonb) to authenticated;
