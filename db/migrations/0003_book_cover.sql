-- Miniatura da primeira página do PDF, para a capa aparecer sem baixar o livro.
alter table books
  add column cover text
  check (cover like 'data:image/jpeg;base64,%' and length(cover) <= 200000);
