-- ============================================================================
-- Comunidade: as notas de cada assunto
-- ============================================================================
-- Cada assunto da aba Comunidade ganha um bloco de notas: o roteiro do que ele
-- vai falar no grupo de WhatsApp sobre aquele assunto.
--
-- A nota é do ASSUNTO, e não do dia. A pauta gira: o mesmo assunto volta
-- semanas depois, e o roteiro que ele escreveu da primeira vez é exatamente o
-- que ele quer encontrar na segunda. Presa ao dia, a nota sumiria junto com a
-- semana em que foi escrita.
--
-- Precisa de banco pelo mesmo motivo do "falei sobre esse tema": ele escreve
-- no computador e lê no celular, de dentro do grupo.
-- ============================================================================

create table if not exists comunidade_notas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- O identificador do assunto na pauta do app (ex.: 'M01', 'coringa-...').
  -- Texto livre, como em `comunidade_falados.subtema_id`: a pauta evolui, e
  -- uma chave estrangeira aqui obrigaria uma migração a cada assunto novo.
  assunto_id text not null,

  -- O roteiro, em texto puro. O teto existe só para um erro de programa não
  -- gravar megabytes; ninguém escreve 200 mil caracteres num roteiro.
  texto text not null default '' check (char_length(texto) <= 200000),

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Uma nota por assunto. É este índice que faz o "salvar" ser um upsert.
create unique index if not exists comunidade_notas_assunto_unico
  on comunidade_notas (user_id, assunto_id);

alter table comunidade_notas enable row level security;

drop policy if exists "comunidade_notas_select_own" on comunidade_notas;
create policy "comunidade_notas_select_own" on comunidade_notas
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "comunidade_notas_insert_own" on comunidade_notas;
create policy "comunidade_notas_insert_own" on comunidade_notas
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "comunidade_notas_update_own" on comunidade_notas;
create policy "comunidade_notas_update_own" on comunidade_notas
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Apagar o texto inteiro apaga a linha: nota vazia não precisa existir.
drop policy if exists "comunidade_notas_delete_own" on comunidade_notas;
create policy "comunidade_notas_delete_own" on comunidade_notas
  for delete to authenticated using (auth.uid() = user_id);

comment on table comunidade_notas is
  'Aba Comunidade: o roteiro que ele escreveu para cada assunto da pauta. '
  'Uma nota por assunto; a pauta em si fica no código, em src/lib/comunidade.ts.';
