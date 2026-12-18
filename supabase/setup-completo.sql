-- ============================================================================
-- SETUP COMPLETO DO BANCO — cole tudo isto no SQL Editor do Supabase e rode.
-- ============================================================================
-- Junção das migrações de supabase/migrations/, na ordem correta, para quem
-- prefere um único copiar-e-colar. É idempotente: pode rodar de novo.
--
-- GERADO por scripts/gerar-setup-completo.mjs — não edite à mão.
--
--   1. 20260914000100 — Calendário Editorial + Preview de Conteúdo — schema inicial
--   2. 20260914000200 — Storage: bucket `media`
--   3. 20260914000300 — Corrige o acesso público ao preview: leitura APENAS por id.
--   4. 20260914000400 — Aumenta o limite de upload do bucket `media` de 100 MB para 300 MB.
--   5. 20260914000500 — Ajustes: o retorno do cliente direto no link de preview.
--   6. 20260914000600 — Separa o texto do item de planejamento em dois: briefing e roteiro.
--   7. 20260914000700 — Link da arte no Canva + visto do expert.
--   8. 20260914000800 — Canvas: quadro infinito de ideias (estilo Miro), uma aba nova do app.
--   9. 20260914000900 — Notas: caderno de ideias no estilo do Notas da Apple, com ligações
--   10. 20260914001000 — Notas fixadas: o que é importante sobe para o topo da lista.
--   11. 20260914001100 — Relatório: métricas de perfil arquivadas mês a mês.
--   12. 20260914001200 — Eventos do setor + datas do ano, e a curadoria de notícias.
--   13. 20260914001300 — Stories: o calendário paralelo.
--   14. 20260914001400 — Porta estreita de ingestão: a rotina grava notícias e eventos sem a chave mestra.
--   15. 20260914001500 — A gaveta de ideias soltas: item guardado sem data, em vez de apagado.
--   16. 20260914001600 — A porta estreita também para as métricas do Relatório.
--   17. 20260914001700 — Duas perguntas que o Relatório não respondia
--   18. 20260914001800 — Programar uma publicação para ir ao ar no Instagram
--   19. 20260914001900 — A rotina diária grava sequências de stories, pela mesma porta estreita
--   20. 20260914002000 — Notas aceitam documento, não só imagem
--   21. 20260914002100 — Banco de referências visuais da aba Stories
--   22. 20260914002200 — Roteiros prontos: uma segunda gaveta no calendário
--   23. 20260914002300 — Comunidade: o que já foi falado no grupo
--   24. 20260914002400 — Link para outra pessoa editar um roteiro
--   25. 20260914002500 — Comunidade: as notas de cada assunto
--
-- Se alguma parte de Storage falhar com "must be owner of table objects", rode
-- as demais por aqui e crie os buckets pela interface (Storage > New bucket):
-- `media` como Public e `canvas` como privado.
-- ============================================================================


-- ==========================================================================
-- 20260914000100_init_schema.sql
-- ==========================================================================

-- ============================================================================
-- Calendário Editorial + Preview de Conteúdo — schema inicial
-- ============================================================================
-- Executar no SQL Editor do Supabase (ou `supabase db push`).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- calendar_items — PLANEJAMENTO do dia.
-- Nunca guarda legenda, mídia ou nome do expert: isso pertence a
-- content_previews (a ferramenta de criação da Parte 1).
-- ---------------------------------------------------------------------------
create table if not exists calendar_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  data date not null,
  horario time,
  tipo text check (tipo in ('carrossel','reels','story','post','ideia')) not null,
  status text check (
    status in ('ideia','roteiro','design','em_aprovacao','aprovado','agendado','publicado')
  ) not null default 'ideia',
  notas text,
  criado_em timestamptz default now(),
  atualizado_em timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- content_previews — CONTEÚDO de fato (expert, legenda, tipo) + link público.
-- calendar_item_id é o elo com o planejamento.
-- ---------------------------------------------------------------------------
create table if not exists content_previews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  calendar_item_id uuid references calendar_items(id) on delete set null,
  nome_expert text not null,
  legenda text,
  tipo text check (tipo in ('carrossel','reels','story','post')) not null,
  criado_em timestamptz default now(),
  atualizado_em timestamptz default now()
);

-- Um item de planejamento tem no máximo um conteúdo vinculado: é o que garante
-- que "Editar conteúdo" reuse o mesmo id em vez de criar um segundo registro.
create unique index if not exists content_previews_calendar_item_id_key
  on content_previews (calendar_item_id)
  where calendar_item_id is not null;

-- ---------------------------------------------------------------------------
-- media_assets — imagens do carrossel (ordenadas) ou vídeo do reels/story.
-- ---------------------------------------------------------------------------
create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),
  content_preview_id uuid references content_previews(id) on delete cascade not null,
  url_arquivo text not null,
  ordem int default 0,
  tipo text check (tipo in ('imagem','video')) not null,
  criado_em timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- tags + relação N:N com os itens de planejamento
-- ---------------------------------------------------------------------------
create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  nome text not null,
  cor text default '#6366f1'
);

create unique index if not exists tags_user_nome_key on tags (user_id, lower(nome));

create table if not exists calendar_item_tags (
  calendar_item_id uuid references calendar_items(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  primary key (calendar_item_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Índices de leitura (calendário lê sempre por user_id + faixa de datas)
-- ---------------------------------------------------------------------------
create index if not exists calendar_items_user_data_idx on calendar_items (user_id, data);
create index if not exists content_previews_user_idx on content_previews (user_id);
create index if not exists media_assets_preview_ordem_idx on media_assets (content_preview_id, ordem);

-- ---------------------------------------------------------------------------
-- atualizado_em automático
-- ---------------------------------------------------------------------------
create or replace function set_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

drop trigger if exists calendar_items_set_atualizado_em on calendar_items;
create trigger calendar_items_set_atualizado_em
  before update on calendar_items
  for each row execute function set_atualizado_em();

drop trigger if exists content_previews_set_atualizado_em on content_previews;
create trigger content_previews_set_atualizado_em
  before update on content_previews
  for each row execute function set_atualizado_em();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table calendar_items enable row level security;
alter table content_previews enable row level security;
alter table media_assets enable row level security;
alter table tags enable row level security;
alter table calendar_item_tags enable row level security;

-- --- calendar_items: tudo restrito ao dono -----------------------------------
drop policy if exists "calendar_items_select_own" on calendar_items;
create policy "calendar_items_select_own" on calendar_items
  for select using (auth.uid() = user_id);

drop policy if exists "calendar_items_insert_own" on calendar_items;
create policy "calendar_items_insert_own" on calendar_items
  for insert with check (auth.uid() = user_id);

drop policy if exists "calendar_items_update_own" on calendar_items;
create policy "calendar_items_update_own" on calendar_items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "calendar_items_delete_own" on calendar_items;
create policy "calendar_items_delete_own" on calendar_items
  for delete using (auth.uid() = user_id);

-- --- content_previews --------------------------------------------------------
-- SELECT é PÚBLICO (anon + authenticated): é o que faz o link /preview/:id
-- abrir sem login. Escrita continua restrita ao dono.
drop policy if exists "content_previews_select_public" on content_previews;
create policy "content_previews_select_public" on content_previews
  for select to anon, authenticated using (true);

drop policy if exists "content_previews_insert_own" on content_previews;
create policy "content_previews_insert_own" on content_previews
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "content_previews_update_own" on content_previews;
create policy "content_previews_update_own" on content_previews
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "content_previews_delete_own" on content_previews;
create policy "content_previews_delete_own" on content_previews
  for delete to authenticated using (auth.uid() = user_id);

-- --- media_assets ------------------------------------------------------------
-- SELECT também público: sem isso o visitante anônimo abriria o preview sem as
-- mídias. Escrita permitida apenas ao dono do content_preview correspondente.
drop policy if exists "media_assets_select_public" on media_assets;
create policy "media_assets_select_public" on media_assets
  for select to anon, authenticated using (true);

drop policy if exists "media_assets_insert_own" on media_assets;
create policy "media_assets_insert_own" on media_assets
  for insert to authenticated with check (
    exists (
      select 1 from content_previews cp
      where cp.id = media_assets.content_preview_id and cp.user_id = auth.uid()
    )
  );

drop policy if exists "media_assets_update_own" on media_assets;
create policy "media_assets_update_own" on media_assets
  for update to authenticated using (
    exists (
      select 1 from content_previews cp
      where cp.id = media_assets.content_preview_id and cp.user_id = auth.uid()
    )
  );

drop policy if exists "media_assets_delete_own" on media_assets;
create policy "media_assets_delete_own" on media_assets
  for delete to authenticated using (
    exists (
      select 1 from content_previews cp
      where cp.id = media_assets.content_preview_id and cp.user_id = auth.uid()
    )
  );

-- --- tags --------------------------------------------------------------------
drop policy if exists "tags_select_own" on tags;
create policy "tags_select_own" on tags for select using (auth.uid() = user_id);

drop policy if exists "tags_insert_own" on tags;
create policy "tags_insert_own" on tags for insert with check (auth.uid() = user_id);

drop policy if exists "tags_update_own" on tags;
create policy "tags_update_own" on tags
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tags_delete_own" on tags;
create policy "tags_delete_own" on tags for delete using (auth.uid() = user_id);

-- --- calendar_item_tags (sem user_id: herda o dono do item) -------------------
drop policy if exists "calendar_item_tags_select_own" on calendar_item_tags;
create policy "calendar_item_tags_select_own" on calendar_item_tags
  for select using (
    exists (
      select 1 from calendar_items ci
      where ci.id = calendar_item_tags.calendar_item_id and ci.user_id = auth.uid()
    )
  );

drop policy if exists "calendar_item_tags_insert_own" on calendar_item_tags;
create policy "calendar_item_tags_insert_own" on calendar_item_tags
  for insert with check (
    exists (
      select 1 from calendar_items ci
      where ci.id = calendar_item_tags.calendar_item_id and ci.user_id = auth.uid()
    )
  );

drop policy if exists "calendar_item_tags_delete_own" on calendar_item_tags;
create policy "calendar_item_tags_delete_own" on calendar_item_tags
  for delete using (
    exists (
      select 1 from calendar_items ci
      where ci.id = calendar_item_tags.calendar_item_id and ci.user_id = auth.uid()
    )
  );


-- ==========================================================================
-- 20260914000200_storage_media_bucket.sql
-- ==========================================================================

-- ============================================================================
-- Storage: bucket `media`
-- Leitura pública (o link /preview/:id abre sem login e precisa carregar as
-- mídias) e escrita restrita a usuários autenticados, cada um na sua pasta
-- `<user_id>/...`.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  104857600, -- 100 MB
  array[
    'image/jpeg','image/png','image/webp','image/gif','image/avif',
    'video/mp4','video/quicktime','video/webm'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Leitura pública de qualquer arquivo do bucket.
drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');

-- Upload apenas dentro da própria pasta do usuário.
drop policy if exists "media_authenticated_insert" on storage.objects;
create policy "media_authenticated_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_authenticated_update" on storage.objects;
create policy "media_authenticated_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_authenticated_delete" on storage.objects;
create policy "media_authenticated_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);


-- ==========================================================================
-- 20260914000300_preview_publico_apenas_por_id.sql
-- ==========================================================================

-- ============================================================================
-- Corrige o acesso público ao preview: leitura APENAS por id.
-- ============================================================================
-- A migração 20260914000100 deu SELECT público (`using (true)`) em
-- content_previews e media_assets. Isso faz o link /preview/:id funcionar,
-- mas RLS é por LINHA, não por formato de consulta: com a chave anon — que
-- vai no bundle público do frontend — qualquer pessoa poderia LISTAR todos
-- os previews de todos os clientes e ler as legendas, sem saber id nenhum.
--
-- A especificação pede leitura pública "apenas via id". Em Postgres isso não
-- se expressa numa policy; resolve-se tirando o SELECT anônimo da tabela e
-- expondo uma função SECURITY DEFINER que exige o id como argumento.
-- ============================================================================

-- --- 1. content_previews: SELECT volta a ser só do dono -----------------------
drop policy if exists "content_previews_select_public" on content_previews;

drop policy if exists "content_previews_select_own" on content_previews;
create policy "content_previews_select_own" on content_previews
  for select to authenticated using (auth.uid() = user_id);

-- --- 2. media_assets: idem, via dono do content_preview ----------------------
drop policy if exists "media_assets_select_public" on media_assets;

drop policy if exists "media_assets_select_own" on media_assets;
create policy "media_assets_select_own" on media_assets
  for select to authenticated using (
    exists (
      select 1 from content_previews cp
      where cp.id = media_assets.content_preview_id and cp.user_id = auth.uid()
    )
  );

-- --- 3. A porta pública: exige o id, devolve uma linha ------------------------
-- SECURITY DEFINER roda com os privilégios do dono da função, contornando a
-- RLS de propósito — por isso o search_path é fixado, para a função não poder
-- ser sequestrada por um schema plantado no caminho de busca.
--
-- O retorno omite user_id e calendar_item_id: quem recebe o link não precisa
-- (nem deve) saber a estrutura interna do planejamento.
create or replace function public.get_public_preview(preview_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', cp.id,
    'nome_expert', cp.nome_expert,
    'legenda', cp.legenda,
    'tipo', cp.tipo,
    'criado_em', cp.criado_em,
    'media_assets', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', ma.id,
                   'content_preview_id', ma.content_preview_id,
                   'url_arquivo', ma.url_arquivo,
                   'ordem', ma.ordem,
                   'tipo', ma.tipo,
                   'criado_em', ma.criado_em
                 )
                 order by ma.ordem
               )
        from media_assets ma
        where ma.content_preview_id = cp.id
      ),
      '[]'::jsonb
    )
  )
  from content_previews cp
  where cp.id = preview_id;
$$;

revoke all on function public.get_public_preview(uuid) from public;
grant execute on function public.get_public_preview(uuid) to anon, authenticated;

comment on function public.get_public_preview(uuid) is
  'Leitura pública de um preview, exigindo o id. Substitui o SELECT anônimo '
  'na tabela, que permitia listar todos os previews de todos os usuários.';


-- ==========================================================================
-- 20260914000400_limite_video_300mb.sql
-- ==========================================================================

-- ============================================================================
-- Aumenta o limite de upload do bucket `media` de 100 MB para 300 MB.
-- ============================================================================
-- O limite existe em três lugares e todos precisam concordar, senão o upload
-- falha em algum ponto do caminho:
--   1. o app (MAX_VIDEO_SIZE_MB, validado antes de subir)
--   2. o bucket (esta migração)
--   3. o teto do plano do projeto no Supabase
--
-- O item 3 não se resolve por SQL. No plano Free o teto por arquivo é de
-- 50 MB, e nenhuma configuração de bucket passa por cima disso — um vídeo de
-- 300 MB só sobe em plano pago.
-- ============================================================================

update storage.buckets
set file_size_limit = 314572800 -- 300 MB
where id = 'media';

-- Garante o bucket mesmo em banco novo, onde a migração 200 ainda não passou.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  314572800,
  array[
    'image/jpeg','image/png','image/webp','image/gif','image/avif',
    'video/mp4','video/quicktime','video/webm'
  ]
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      public = excluded.public,
      allowed_mime_types = excluded.allowed_mime_types;


-- ==========================================================================
-- 20260914000500_ajustes_do_cliente.sql
-- ==========================================================================

-- ============================================================================
-- Ajustes: o retorno do cliente direto no link de preview.
-- ============================================================================
-- Quem abre o link é anônimo e não tem sessão. Em vez de abrir INSERT para
-- `anon` na tabela — o que deixaria qualquer um escrever em qualquer lugar —
-- a escrita passa por uma função SECURITY DEFINER que só sabe fazer uma
-- coisa: anexar um texto a um preview que existe.
-- ============================================================================

create table if not exists ajustes (
  id uuid primary key default gen_random_uuid(),
  content_preview_id uuid references content_previews(id) on delete cascade not null,
  autor text,
  texto text not null,
  criado_em timestamptz default now()
);

create index if not exists ajustes_preview_idx on ajustes (content_preview_id, criado_em);

alter table ajustes enable row level security;

-- Leitura e limpeza só do dono do conteúdo. `anon` não toca na tabela.
drop policy if exists "ajustes_select_own" on ajustes;
create policy "ajustes_select_own" on ajustes
  for select to authenticated using (
    exists (
      select 1 from content_previews cp
      where cp.id = ajustes.content_preview_id and cp.user_id = auth.uid()
    )
  );

drop policy if exists "ajustes_delete_own" on ajustes;
create policy "ajustes_delete_own" on ajustes
  for delete to authenticated using (
    exists (
      select 1 from content_previews cp
      where cp.id = ajustes.content_preview_id and cp.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- A porta do cliente: exige um preview existente e um texto não vazio.
-- ---------------------------------------------------------------------------
-- O texto não tem limite prático (o campo é `text`), mas há um teto de 100 mil
-- caracteres. Não é para restringir o cliente — nenhum retorno humano chega
-- perto disso — é para um endpoint anônimo não virar porta de entrada para
-- alguém despejar megabytes no banco.
create or replace function public.enviar_ajuste(
  preview_id uuid,
  texto text,
  autor text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
-- Os parâmetros `texto` e `autor` têm o mesmo nome de colunas de `ajustes`.
-- Sem esta diretiva, o PL/pgSQL resolve o nome para a coluna dentro do
-- INSERT e o valor recebido é descartado — o autor chegava sempre nulo.
#variable_conflict use_variable
declare
  texto_limpo text := btrim(texto);
  autor_limpo text := nullif(btrim(autor), '');
  novo ajustes;
begin
  if texto_limpo is null or texto_limpo = '' then
    raise exception 'Escreva o ajuste antes de enviar.' using errcode = '22023';
  end if;

  if length(texto_limpo) > 100000 then
    raise exception 'O texto passou de 100 mil caracteres.' using errcode = '22023';
  end if;

  if not exists (select 1 from content_previews where id = preview_id) then
    raise exception 'Este preview não foi encontrado.' using errcode = 'P0002';
  end if;

  insert into ajustes (content_preview_id, autor, texto)
  values (preview_id, autor_limpo, texto_limpo)
  returning * into novo;

  return jsonb_build_object(
    'id', novo.id,
    'autor', novo.autor,
    'texto', novo.texto,
    'criado_em', novo.criado_em
  );
end;
$$;

revoke all on function public.enviar_ajuste(uuid, text, text) from public;
grant execute on function public.enviar_ajuste(uuid, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- O preview público passa a devolver os ajustes já enviados, para o cliente
-- ver o que ele mesmo mandou e não repetir o pedido.
-- ---------------------------------------------------------------------------
create or replace function public.get_public_preview(preview_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', cp.id,
    'nome_expert', cp.nome_expert,
    'legenda', cp.legenda,
    'tipo', cp.tipo,
    'criado_em', cp.criado_em,
    'media_assets', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', ma.id,
                   'content_preview_id', ma.content_preview_id,
                   'url_arquivo', ma.url_arquivo,
                   'ordem', ma.ordem,
                   'tipo', ma.tipo,
                   'criado_em', ma.criado_em
                 )
                 order by ma.ordem
               )
        from media_assets ma
        where ma.content_preview_id = cp.id
      ),
      '[]'::jsonb
    ),
    'ajustes', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', aj.id,
                   'autor', aj.autor,
                   'texto', aj.texto,
                   'criado_em', aj.criado_em
                 )
                 order by aj.criado_em
               )
        from ajustes aj
        where aj.content_preview_id = cp.id
      ),
      '[]'::jsonb
    )
  )
  from content_previews cp
  where cp.id = preview_id;
$$;

comment on function public.enviar_ajuste(uuid, text, text) is
  'Única porta de escrita do visitante anônimo: anexa um ajuste a um preview '
  'existente. A tabela `ajustes` continua fechada para anon.';


-- ==========================================================================
-- 20260914000600_roteiro.sql
-- ==========================================================================

-- ============================================================================
-- Separa o texto do item de planejamento em dois: briefing e roteiro.
-- ============================================================================
-- `notas` continua sendo o BRIEFING — é onde já está tudo que foi escrito até
-- aqui, e nada é movido ou reescrito. O roteiro entra como coluna nova, vazia.
--
-- São textos com funções diferentes: o briefing é para pensar (ângulo, gancho,
-- referência), o roteiro é para gravar — e é ele que alimenta o teleprompter.
-- ============================================================================

alter table calendar_items add column if not exists roteiro text;

comment on column calendar_items.notas is
  'Briefing: ângulo, gancho, referências. Texto livre de planejamento.';
comment on column calendar_items.roteiro is
  'Roteiro de gravação, exibido no teleprompter.';


-- ==========================================================================
-- 20260914000700_canva.sql
-- ==========================================================================

-- ============================================================================
-- Link da arte no Canva + visto do expert.
-- ============================================================================
-- O expert abre o link público, clica para ver a arte no Canva e isso marca
-- um visto. Ele pode desmarcar. Como quem clica é anônimo, a escrita passa
-- por uma função SECURITY DEFINER — a tabela continua fechada para `anon`.
-- ============================================================================

alter table content_previews add column if not exists canva_url text;
alter table content_previews add column if not exists canva_visto boolean not null default false;
alter table content_previews add column if not exists canva_visto_em timestamptz;

-- A URL fica visível num link público: restringir aos domínios do Canva evita
-- que um erro de colagem vire um link para qualquer lugar na cara do cliente.
alter table content_previews drop constraint if exists content_previews_canva_url_check;
alter table content_previews add constraint content_previews_canva_url_check
  check (
    canva_url is null
    or canva_url ~* '^https://([a-z0-9-]+\.)?canva\.(com|cn|me|site)(/|$)'
  );

comment on column content_previews.canva_url is
  'Link do projeto no Canva, aberto pelo expert a partir do preview público.';
comment on column content_previews.canva_visto is
  'Marcado quando o expert abre a arte no Canva. Ele também pode desmarcar.';

-- ---------------------------------------------------------------------------
-- A porta do expert: alterna o visto de um preview que existe.
-- ---------------------------------------------------------------------------
create or replace function public.marcar_canva_visto(preview_id uuid, visto boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_variable
declare
  atualizado content_previews;
begin
  update content_previews cp
  set canva_visto = visto,
      canva_visto_em = case when visto then now() else null end
  where cp.id = preview_id
  returning * into atualizado;

  if atualizado.id is null then
    raise exception 'Este preview não foi encontrado.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'canva_visto', atualizado.canva_visto,
    'canva_visto_em', atualizado.canva_visto_em
  );
end;
$$;

revoke all on function public.marcar_canva_visto(uuid, boolean) from public;
grant execute on function public.marcar_canva_visto(uuid, boolean) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- O payload público passa a carregar o link e o visto.
-- ---------------------------------------------------------------------------
create or replace function public.get_public_preview(preview_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', cp.id,
    'nome_expert', cp.nome_expert,
    'legenda', cp.legenda,
    'tipo', cp.tipo,
    'criado_em', cp.criado_em,
    'canva_url', cp.canva_url,
    'canva_visto', cp.canva_visto,
    'canva_visto_em', cp.canva_visto_em,
    'media_assets', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', ma.id,
                   'content_preview_id', ma.content_preview_id,
                   'url_arquivo', ma.url_arquivo,
                   'ordem', ma.ordem,
                   'tipo', ma.tipo,
                   'criado_em', ma.criado_em
                 )
                 order by ma.ordem
               )
        from media_assets ma
        where ma.content_preview_id = cp.id
      ),
      '[]'::jsonb
    ),
    'ajustes', coalesce(
      (
        select jsonb_agg(
                 jsonb_build_object(
                   'id', aj.id,
                   'autor', aj.autor,
                   'texto', aj.texto,
                   'criado_em', aj.criado_em
                 )
                 order by aj.criado_em
               )
        from ajustes aj
        where aj.content_preview_id = cp.id
      ),
      '[]'::jsonb
    )
  )
  from content_previews cp
  where cp.id = preview_id;
$$;


-- ==========================================================================
-- 20260914000800_canvas.sql
-- ==========================================================================

-- ============================================================================
-- Canvas: quadro infinito de ideias (estilo Miro), uma aba nova do app.
-- ============================================================================
-- Guarda a cena (elementos + estado de visualização) num jsonb e as imagens
-- num bucket PRIVADO. Os dois separados de propósito:
--
--   * a cena sem imagens é pequena — alguns KB mesmo com centenas de formas;
--   * imagem colada no Excalidraw vira dataURL base64, e base64 dentro de
--     jsonb infla a linha até o ponto de cada autosave reescrever megabytes.
--
-- Por isso `dados.imagens` guarda só o CAMINHO no storage, e o app remonta a
-- dataURL ao abrir o quadro.
-- ============================================================================

create table if not exists canvas_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nome text not null default 'Principal',
  -- { elements: [...], appState: {...}, imagens: { <fileId>: <caminho> } }
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Um quadro por nome, por dono. É o que torna o "abre ou cria" seguro contra
-- corrida: duas abas abrindo o app ao mesmo tempo não criam dois quadros.
create unique index if not exists canvas_boards_user_id_nome_key
  on canvas_boards (user_id, nome);

create index if not exists canvas_boards_user_id_idx on canvas_boards (user_id);

drop trigger if exists canvas_boards_set_atualizado_em on canvas_boards;
create trigger canvas_boards_set_atualizado_em
  before update on canvas_boards
  for each row execute function set_atualizado_em();

alter table canvas_boards enable row level security;

drop policy if exists "canvas_boards_select_own" on canvas_boards;
create policy "canvas_boards_select_own" on canvas_boards
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "canvas_boards_insert_own" on canvas_boards;
create policy "canvas_boards_insert_own" on canvas_boards
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "canvas_boards_update_own" on canvas_boards;
create policy "canvas_boards_update_own" on canvas_boards
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "canvas_boards_delete_own" on canvas_boards;
create policy "canvas_boards_delete_own" on canvas_boards
  for delete to authenticated using (auth.uid() = user_id);

comment on table canvas_boards is
  'Quadro infinito de ideias. `dados` guarda elements/appState do Excalidraw e o mapa de imagens.';

-- ============================================================================
-- Storage: bucket `canvas` — PRIVADO.
-- ============================================================================
-- Diferente do bucket `media`, que é público porque o link /preview/:id abre
-- sem login. O canvas é material interno de trabalho: referência de
-- concorrente, print de conversa, rascunho de campanha. Nada disso deveria ser
-- legível por quem tiver a URL.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'canvas',
  'canvas',
  false,
  10485760, -- 10 MB por imagem
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','image/svg+xml']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Leitura restrita ao dono: sem política para `anon`, e a pasta é o user_id.
drop policy if exists "canvas_owner_read" on storage.objects;
create policy "canvas_owner_read" on storage.objects
  for select to authenticated
  using (bucket_id = 'canvas' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "canvas_owner_insert" on storage.objects;
create policy "canvas_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'canvas' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "canvas_owner_update" on storage.objects;
create policy "canvas_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'canvas' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "canvas_owner_delete" on storage.objects;
create policy "canvas_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'canvas' and (storage.foldername(name))[1] = auth.uid()::text);


-- ==========================================================================
-- 20260914000900_notas.sql
-- ==========================================================================

-- ============================================================================
-- Notas: caderno de ideias no estilo do Notas da Apple, com ligações
-- entre notas no estilo do Obsidian.
-- ============================================================================
-- Substitui a aba Canvas. A tabela `canvas_boards` NÃO é apagada aqui de
-- propósito: apagar tabela é destrutivo e o conteúdo é de quem escreveu. Quem
-- quiser limpar roda `drop table canvas_boards;` à mão, depois de conferir.
--
-- O conteúdo é o HTML do editor. Imagens não entram embutidas: cada uma vai
-- para o bucket privado e no HTML fica só `src="anexo:<caminho>"`, trocado por
-- uma URL assinada na hora de exibir. Sem isso, cada autosave reescreveria
-- todas as imagens em base64 — o mesmo erro que o canvas quase cometeu.
-- ============================================================================

create table if not exists notas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  /* Primeira linha do conteúdo, como no Notas da Apple. Guardada em coluna
     própria para a lista carregar sem puxar o corpo inteiro de cada nota. */
  titulo text not null default '',
  conteudo text not null default '',
  /* Cena do Excalidraw do desenho desta nota. Null = nota sem desenho. */
  desenho jsonb,
  /* fileId do Excalidraw -> caminho no bucket, para o desenho. */
  imagens jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- A lista abre ordenada pela última edição, como todo app de notas.
create index if not exists notas_user_id_atualizado_em_idx
  on notas (user_id, atualizado_em desc);

drop trigger if exists notas_set_atualizado_em on notas;
create trigger notas_set_atualizado_em
  before update on notas
  for each row execute function set_atualizado_em();

alter table notas enable row level security;

drop policy if exists "notas_select_own" on notas;
create policy "notas_select_own" on notas
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "notas_insert_own" on notas;
create policy "notas_insert_own" on notas
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "notas_update_own" on notas;
create policy "notas_update_own" on notas
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "notas_delete_own" on notas;
create policy "notas_delete_own" on notas
  for delete to authenticated using (auth.uid() = user_id);

comment on table notas is
  'Notas em HTML, com desenho opcional e ligações [[por título]] entre elas.';
comment on column notas.conteudo is
  'HTML do editor. Imagens aparecem como src="anexo:<caminho no bucket canvas>".';

-- ============================================================================
-- Storage: os anexos ficam no bucket `canvas`, que já existe e já é privado.
-- ============================================================================
-- Reaproveitar evita criar mais um bucket (e mais uma chance de a parte de
-- Storage falhar no SQL Editor). As políticas de dono já valem para ele.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'canvas',
  'canvas',
  false,
  10485760, -- 10 MB por imagem
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','image/svg+xml']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;


-- ==========================================================================
-- 20260914001000_notas_fixadas.sql
-- ==========================================================================

-- ============================================================================
-- Notas fixadas: o que é importante sobe para o topo da lista.
-- ============================================================================
-- Duas colunas, e não uma. `fixada` responde "está no topo?"; `fixada_em`
-- responde "em que ordem?".
--
-- Sem a segunda, todas as fixadas empatariam e cairiam na ordem de edição —
-- ou seja, abrir uma nota fixada para reler mudaria a posição dela no ranking.
-- Com `fixada_em`, a ordem entre as fixadas é a ordem em que foram fixadas, e
-- só muda quando a pessoa decide mudá-la: refixar manda a nota para o topo.
-- ============================================================================

alter table notas add column if not exists fixada boolean not null default false;
alter table notas add column if not exists fixada_em timestamptz;

-- O índice cobre exatamente a ordenação da lista: fixadas primeiro, as mais
-- recentemente fixadas na frente, e o resto por última edição.
create index if not exists notas_user_id_ordem_idx
  on notas (user_id, fixada desc, fixada_em desc nulls last, atualizado_em desc);

comment on column notas.fixada is
  'Nota fixada no topo da lista.';
comment on column notas.fixada_em is
  'Quando foi fixada. Define a ordem entre as fixadas — refixar sobe a nota.';

-- ============================================================================
-- Fixar não é editar.
-- ============================================================================
-- O gatilho genérico `set_atualizado_em()` carimba a data em QUALQUER update.
-- Com ele, fixar ou soltar uma nota a tornava "a mais recente": ela pulava
-- para o topo da seção das soltas e a data na lista mudava sem ninguém ter
-- escrito nada. Medido: uma nota de 3 minutos atrás virou a mais nova da lista
-- só por ter sido fixada e solta.
--
-- Este gatilho é só da tabela `notas` e só carimba quando o CONTEÚDO muda.
-- ============================================================================

create or replace function notas_carimbar_edicao()
returns trigger
language plpgsql
as $$
begin
  if new.titulo is distinct from old.titulo
     or new.conteudo is distinct from old.conteudo
     or new.desenho is distinct from old.desenho
     or new.imagens is distinct from old.imagens then
    new.atualizado_em = now();
  else
    new.atualizado_em = old.atualizado_em;
  end if;
  return new;
end;
$$;

drop trigger if exists notas_set_atualizado_em on notas;
drop trigger if exists notas_carimbar_edicao on notas;
create trigger notas_carimbar_edicao
  before update on notas
  for each row execute function notas_carimbar_edicao();


-- ==========================================================================
-- 20260914001100_relatorio.sql
-- ==========================================================================

-- ============================================================================
-- Relatório: métricas de perfil arquivadas mês a mês.
-- ============================================================================
-- Duas decisões que sustentam a aba inteira:
--
-- 1) O GRÃO É O DIA, não o mês. Mensal, semanal e qualquer comparativo saem de
--    uma soma sobre os dias; o contrário não vale — de um total mensal não se
--    extrai a semana. Guardar o mês fechado economizaria linhas (30x menos) e
--    custaria a visão semanal que foi pedida junto.
--
-- 2) TODA MÉTRICA É NULLABLE, e null NÃO é zero. null = "não temos o dado
--    deste dia". Zero = "a Meta devolveu zero". Misturar os dois produz
--    gráficos que mentem para baixo: um mês com 15 dias coletados apareceria
--    com metade do alcance real, e ninguém saberia por quê. Por isso cada
--    período também carrega quantos dias dele têm dado — a tela mostra a
--    cobertura em vez de interpolar.
-- ============================================================================

create table if not exists relatorio_perfis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  rede text not null default 'instagram' check (rede in ('instagram', 'youtube', 'tiktok')),
  -- Sem o "@": ele é enfeite de exibição, não parte da identidade.
  handle text not null check (handle <> '' and handle not like '@%'),
  nome text not null default '',
  -- De onde o dado vem. Serve para a tela avisar o que está desatualizado e
  -- para não tratar importação manual como se fosse coleta automática.
  fonte text not null default 'manual',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, rede, handle)
);

create table if not exists relatorio_metricas_diarias (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references relatorio_perfis (id) on delete cascade,
  dia date not null,

  -- ESTOQUE: o total de seguidores naquele dia. Não se soma — compara-se o
  -- primeiro com o último dia do período.
  seguidores integer,
  -- FLUXO: quanto rendeu NESTE dia. Somável.
  seguidores_ganhos integer,
  alcance integer,
  views integer,
  likes integer,
  comentarios integer,
  salvamentos integer,
  compartilhamentos integer,
  interacoes integer,
  cliques_no_link integer,
  publicacoes integer,

  fonte text not null default 'manual',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  -- O par que torna a importação idempotente: reimportar o mesmo dia atualiza
  -- a linha em vez de duplicar o mês.
  unique (perfil_id, dia)
);

create index if not exists relatorio_metricas_perfil_dia_idx
  on relatorio_metricas_diarias (perfil_id, dia desc);

comment on table relatorio_perfis is
  'Perfis acompanhados no Relatório. Um perfil por rede e handle.';
comment on column relatorio_metricas_diarias.seguidores is
  'Total de seguidores no dia (estoque). Null = dia sem coleta, não zero.';
comment on column relatorio_metricas_diarias.alcance is
  'Contas alcançadas NESTE dia (fluxo). Null = dia sem coleta, não zero.';

-- ============================================================================
-- RLS
-- ============================================================================
-- As métricas não têm user_id de propósito: o dono é o perfil. Duas fontes de
-- verdade para a mesma propriedade é como se cria a linha órfã que escapa da
-- política.
-- ============================================================================

alter table relatorio_perfis enable row level security;
alter table relatorio_metricas_diarias enable row level security;

drop policy if exists "perfis do próprio usuário" on relatorio_perfis;
create policy "perfis do próprio usuário" on relatorio_perfis
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "métricas dos próprios perfis" on relatorio_metricas_diarias;
create policy "métricas dos próprios perfis" on relatorio_metricas_diarias
  for all
  using (
    exists (
      select 1 from relatorio_perfis p
      where p.id = relatorio_metricas_diarias.perfil_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from relatorio_perfis p
      where p.id = relatorio_metricas_diarias.perfil_id and p.user_id = auth.uid()
    )
  );

drop trigger if exists relatorio_perfis_set_atualizado_em on relatorio_perfis;
create trigger relatorio_perfis_set_atualizado_em
  before update on relatorio_perfis
  for each row execute function set_atualizado_em();

drop trigger if exists relatorio_metricas_set_atualizado_em on relatorio_metricas_diarias;
create trigger relatorio_metricas_set_atualizado_em
  before update on relatorio_metricas_diarias
  for each row execute function set_atualizado_em();

-- O Supabase concede isto sozinho para tabelas novas em `public`; declarar
-- explícito torna o arquivo auto-suficiente em qualquer Postgres — e foi o que
-- faltou quando estas tabelas foram recriadas na bancada de testes: a RLS
-- estava certa e a tela dizia "nenhum perfil", porque o privilégio de tabela
-- nem chegava na política.
grant select, insert, update, delete on relatorio_perfis to anon, authenticated;
grant select, insert, update, delete on relatorio_metricas_diarias to anon, authenticated;


-- ==========================================================================
-- 20260914001200_eventos_e_noticias.sql
-- ==========================================================================

-- ============================================================================
-- Eventos do setor + datas do ano, e a curadoria de notícias.
-- ============================================================================
-- As duas tabelas existem pelo mesmo motivo: transformar "o que está
-- acontecendo lá fora" em pauta aqui dentro. Uma olha para FRENTE (o que vai
-- acontecer e merece post), a outra para TRÁS (o que aconteceu e merece
-- leitura). Nenhuma das duas é mural: as duas terminam num botão que vira
-- item do calendário.
-- ============================================================================

create table if not exists eventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  data date not null,
  -- Feira dura três dias; feriado dura um. `data_fim` nulo = evento de um dia.
  data_fim date,

  titulo text not null check (titulo <> ''),
  categoria text not null default 'comercial'
    check (categoria in ('comercial', 'setorial', 'feriado', 'sazonal')),
  escopo text not null default 'brasil'
    check (escopo in ('brasil', 'global', 'eua', 'europa', 'china')),
  local text,

  -- O par que separa este calendário de um calendário de feriados qualquer.
  por_que_importa text not null default '',
  ideia_de_post text not null default '',

  fonte_url text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  check (data_fim is null or data_fim >= data),
  -- Torna a importação do catálogo idempotente: reimportar atualiza o texto
  -- em vez de duplicar a data na grade.
  unique (user_id, data, titulo)
);

create index if not exists eventos_user_id_data_idx on eventos (user_id, data);

comment on column eventos.por_que_importa is
  'O que esta data muda na operação de quem vende moda. Não é descrição da data.';
comment on column eventos.ideia_de_post is
  'Ângulo de conteúdo pronto para virar briefing: promessa, problema, solução.';

create table if not exists noticias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  titulo text not null check (titulo <> ''),
  resumo text not null default '',
  -- O que a notícia muda para quem vende moda. É este campo que justifica a
  -- notícia estar na lista; sem ele, é recorte de jornal.
  por_que_importa text not null default '',

  url text not null,
  fonte text not null default '',
  publicado_em date,
  coletado_em timestamptz not null default now(),

  -- 1 = ruído, 5 = muda decisão esta semana. A curadoria é o produto.
  relevancia smallint not null default 3 check (relevancia between 1 and 5),
  tags text[] not null default '{}',

  lida boolean not null default false,
  -- Marcada quando vira item do calendário: fecha o laço notícia -> conteúdo.
  virou_pauta boolean not null default false,

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  -- A mesma notícia coletada duas vezes é a mesma notícia.
  unique (user_id, url)
);

create index if not exists noticias_user_id_ordem_idx
  on noticias (user_id, publicado_em desc nulls last, relevancia desc);

-- ============================================================================
-- RLS — o padrão do projeto: o dono é quem vê.
-- ============================================================================

alter table eventos enable row level security;
alter table noticias enable row level security;

drop policy if exists "eventos do próprio usuário" on eventos;
create policy "eventos do próprio usuário" on eventos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "notícias do próprio usuário" on noticias;
create policy "notícias do próprio usuário" on noticias
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists eventos_set_atualizado_em on eventos;
create trigger eventos_set_atualizado_em
  before update on eventos
  for each row execute function set_atualizado_em();

drop trigger if exists noticias_set_atualizado_em on noticias;
create trigger noticias_set_atualizado_em
  before update on noticias
  for each row execute function set_atualizado_em();


-- ==========================================================================
-- 20260914001300_stories.sql
-- ==========================================================================

-- ============================================================================
-- Stories: o calendário paralelo.
-- ============================================================================
-- Por que uma tabela separada de `calendar_items`, e não mais um `tipo`:
--
-- Story e post são produtos diferentes. O post tem legenda, mídia, link de
-- aprovação e um expert; o story tem uma SEQUÊNCIA — sete blocos de texto com
-- ordem, gatilho e direção de câmera — e vive 24 horas. Forçar os dois na
-- mesma linha significaria metade das colunas sempre nula e uma tela cheia de
-- `if` perguntando "mas é story?". São duas grades porque são dois ofícios.
--
-- A sequência vai em `jsonb`, e não numa tabela de stories filhos, porque ela
-- é editada como DOCUMENTO: a pessoa reordena, apaga o story 3, reescreve o 5
-- e salva o conjunto. Normalizar isso trocaria um UPDATE por um diff de
-- linhas, sem ganhar nenhuma consulta que a tela precise fazer.
-- ============================================================================

create table if not exists stories_sequencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- O dia em que a sequência vai ao ar.
  data date not null,
  titulo text not null default '',

  -- De onde a sequência nasceu. Nulos quando foi escrita do zero.
  tema_id text,
  arco_id text,

  /*
   * [{ ordem, rotulo, gatilho, direcao_visual, texto, pede_interacao }]
   * Gerada pelo motor em src/lib/stories, e editável depois — o que está aqui
   * é sempre a versão da pessoa, não a do gerador.
   */
  stories jsonb not null default '[]',

  -- Imagem de apoio no bucket privado, e o que ela mostra. A descrição é o
  -- que liga a foto ao texto: é ela que o gerador usa como objeto concreto.
  imagem_caminho text,
  imagem_descricao text not null default '',

  observacao text not null default '',
  publicado boolean not null default false,

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists stories_sequencias_user_id_data_idx
  on stories_sequencias (user_id, data desc);

comment on column stories_sequencias.stories is
  'A sequência como documento: um objeto por story, na ordem de publicação.';
comment on column stories_sequencias.imagem_descricao is
  'O que a imagem mostra, em poucas palavras. Vira o objeto concreto da sequência.';

alter table stories_sequencias enable row level security;

drop policy if exists "sequências do próprio usuário" on stories_sequencias;
create policy "sequências do próprio usuário" on stories_sequencias
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists stories_sequencias_set_atualizado_em on stories_sequencias;
create trigger stories_sequencias_set_atualizado_em
  before update on stories_sequencias
  for each row execute function set_atualizado_em();


-- ==========================================================================
-- 20260914001400_ingestao.sql
-- ==========================================================================

-- Porta estreita de ingestão: a rotina grava notícias e eventos sem a chave mestra.
--
-- O problema que isto resolve
-- ---------------------------------------------------------------------------
-- A coleta diária roda numa sessão agendada, fora do navegador. Para gravar em
-- `noticias` ela precisa de credencial — e a RLS destas tabelas é `auth.uid() =
-- user_id`, que só existe para quem está logado no app. A saída óbvia era a
-- `service_role`, e ela é o oposto de estreita: ignora a RLS inteira, lê e
-- apaga qualquer tabela, e quem a tem é dono do banco.
--
-- Aqui a rotina recebe um token que só sabe fazer uma coisa: inserir linha em
-- `noticias` e em `eventos`, do dono daquele token. Não lê nada, não apaga
-- nada, não enxerga outra tabela. Se vazar, o estrago é alguém sujar a lista de
-- notícias dele — recuperável com um delete. É a diferença entre perder a
-- chave do depósito e perder a chave do cofre.

create table if not exists chaves_de_ingestao (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- Para que serve esta chave. Serve também de identidade: regerar com o mesmo
  -- rótulo troca o token e derruba o antigo, que é como se faz rotação.
  rotulo text not null default 'rotina',

  -- Só o hash. O token em claro existe uma vez, na hora em que é gerado; o
  -- banco nunca consegue mostrá-lo de novo, nem para o dono.
  token_hash text not null unique,

  criado_em timestamptz not null default now(),
  ultimo_uso timestamptz,
  usos integer not null default 0,

  unique (user_id, rotulo)
);

alter table chaves_de_ingestao enable row level security;

drop policy if exists "chaves do próprio usuário" on chaves_de_ingestao;
create policy "chaves do próprio usuário" on chaves_de_ingestao
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists chaves_de_ingestao_user_idx on chaves_de_ingestao (user_id);

-- O Supabase dá SELECT em tudo que está em `public` para `anon` e
-- `authenticated`; a RLS acima já devolve lista vazia, mas o privilégio não
-- precisa existir. O app nunca lê esta tabela — quem lê são as funções abaixo,
-- que rodam como dono. Tirar o grant é a segunda tranca: se um dia alguém
-- criar uma policy permissiva aqui por engano, ainda assim não dá para ler.
revoke all on table chaves_de_ingestao from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Gerar a chave
-- ---------------------------------------------------------------------------
-- Roda no SQL Editor do Supabase, onde `auth.uid()` é nulo — por isso o dono é
-- resolvido pelo e-mail, ou pelo único usuário quando só existe um. Devolve o
-- token UMA vez: é para copiar e colar no agendador, não para guardar aqui.

create or replace function criar_chave_de_ingestao(
  rotulo_da_chave text default 'rotina',
  email_do_dono text default null
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid;
  quantos integer;
  token text := gen_random_uuid()::text || gen_random_uuid()::text;
begin
  if email_do_dono is null then
    select count(*) into quantos from auth.users;
    if quantos <> 1 then
      raise exception 'há % usuários; informe o e-mail: select criar_chave_de_ingestao(''rotina'', ''voce@exemplo.com'')', quantos;
    end if;
    select id into dono from auth.users;
  else
    select id into dono from auth.users where lower(email) = lower(email_do_dono);
    if dono is null then raise exception 'nenhum usuário com o e-mail %', email_do_dono; end if;
  end if;

  insert into chaves_de_ingestao (user_id, rotulo, token_hash)
  values (dono, rotulo_da_chave, encode(sha256(convert_to(token, 'UTF8')), 'hex'))
  on conflict (user_id, rotulo) do update
    set token_hash = excluded.token_hash, criado_em = now(), ultimo_uso = null, usos = 0;

  return token;
end;
$$;

-- Só o editor SQL e o dono logado geram chave. O `anon` (a chave pública que
-- está no bundle do app) não pode: senão qualquer visitante faria a sua.
revoke all on function criar_chave_de_ingestao(text, text) from public, anon;
grant execute on function criar_chave_de_ingestao(text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Usar a chave
-- ---------------------------------------------------------------------------

create or replace function dono_do_token(token text)
returns uuid
language sql
security definer
set search_path = public, pg_temp
as $$
  select user_id from chaves_de_ingestao
   where token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex')
$$;

revoke all on function dono_do_token(text) from public, anon, authenticated;

-- A coleta precisa saber o que já entrou, senão repete a notícia de ontem com
-- outro link. Devolve só as URLs — nem título, nem texto: o mínimo que serve
-- para não repetir é o máximo que esta porta precisa abrir.
create or replace function urls_de_noticias(token text, dias integer default 30)
returns setof text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare dono uuid := dono_do_token(token);
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;
  return query
    select n.url from noticias n
     where n.user_id = dono
       and n.coletado_em >= now() - make_interval(days => greatest(dias, 1));
end;
$$;

grant execute on function urls_de_noticias(text, integer) to anon, authenticated, service_role;

create or replace function ingerir_noticias(token text, linhas jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  gravadas integer;
begin
  -- Token de 72 caracteres aleatórios: adivinhar por HTTP não é um caminho.
  -- Mesmo assim, erro genérico — mensagem de erro que explica demais vira pista.
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  insert into noticias (
    user_id, titulo, resumo, por_que_importa, url, fonte, publicado_em, relevancia, tags
  )
  select
    dono,
    item.titulo,
    coalesce(item.resumo, ''),
    coalesce(item.por_que_importa, ''),
    item.url,
    coalesce(item.fonte, ''),
    item.publicado_em,
    coalesce(item.relevancia, 3),
    coalesce(item.tags, '{}')
  from jsonb_to_recordset(linhas) as item(
    titulo text, resumo text, por_que_importa text, url text,
    fonte text, publicado_em date, relevancia smallint, tags text[]
  )
  -- A mesma notícia coletada duas vezes é a mesma notícia: atualiza o texto em
  -- vez de duplicar a linha na lista dele.
  on conflict (user_id, url) do update set
    titulo = excluded.titulo,
    resumo = excluded.resumo,
    por_que_importa = excluded.por_que_importa,
    fonte = excluded.fonte,
    publicado_em = excluded.publicado_em,
    relevancia = excluded.relevancia,
    tags = excluded.tags,
    atualizado_em = now();

  get diagnostics gravadas = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return gravadas;
end;
$$;

create or replace function ingerir_eventos(token text, linhas jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  gravados integer;
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  insert into eventos (
    user_id, data, data_fim, titulo, categoria, escopo, local,
    por_que_importa, ideia_de_post, fonte_url
  )
  select
    dono, item.data, item.data_fim, item.titulo,
    coalesce(item.categoria, 'comercial'),
    coalesce(item.escopo, 'brasil'),
    item.local,
    coalesce(item.por_que_importa, ''),
    coalesce(item.ideia_de_post, ''),
    item.fonte_url
  from jsonb_to_recordset(linhas) as item(
    data date, data_fim date, titulo text, categoria text, escopo text,
    local text, por_que_importa text, ideia_de_post text, fonte_url text
  )
  on conflict (user_id, data, titulo) do update set
    data_fim = excluded.data_fim,
    categoria = excluded.categoria,
    escopo = excluded.escopo,
    local = excluded.local,
    por_que_importa = excluded.por_que_importa,
    ideia_de_post = excluded.ideia_de_post,
    fonte_url = excluded.fonte_url,
    atualizado_em = now();

  get diagnostics gravados = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return gravados;
end;
$$;

-- É o `anon` quem chama: a rotina não tem login, tem token. A chave `anon` já é
-- pública (está no bundle do app) e sozinha não grava nada — quem autoriza a
-- escrita é o token, dentro da função.
grant execute on function ingerir_noticias(text, jsonb) to anon, authenticated, service_role;
grant execute on function ingerir_eventos(text, jsonb) to anon, authenticated, service_role;


-- ==========================================================================
-- 20260914001500_gaveta.sql
-- ==========================================================================

-- A gaveta de ideias soltas: item guardado sem data, em vez de apagado.
--
-- O caso real: ele cria o item no calendário, a ideia não entra naquele dia e
-- hoje a única saída é apagar ou deixar a data passar com um item morto na
-- grade. As duas são ruins — a primeira perde a ideia, a segunda suja o mês e
-- estraga a contagem de progresso.
--
-- Por que uma coluna e não uma tabela nova: a ideia guardada continua sendo o
-- MESMO item. Ela mantém briefing, roteiro, etiquetas, tipo e o conteúdo já
-- criado. Mover para outra tabela significaria copiar tudo isso e recriar os
-- vínculos na volta — e a volta é o caminho que mais importa aqui.
--
-- Por que `data` continua obrigatória: ela vira a memória de quando a ideia foi
-- pensada, e é a data que a tela mostra ("guardada em 14/11"). Tornar a coluna
-- anulável custaria um `if` em cada lugar que desenha a grade, para ganhar
-- nada.

alter table calendar_items
  add column if not exists na_gaveta boolean not null default false;

alter table stories_sequencias
  add column if not exists na_gaveta boolean not null default false;

-- Índice parcial: a gaveta é lida inteira a cada abertura da aba, e ela é uma
-- fração pequena da tabela. Indexar só as linhas guardadas mantém o índice do
-- tamanho da gaveta, não do calendário.
create index if not exists calendar_items_gaveta_idx
  on calendar_items (user_id, atualizado_em desc) where na_gaveta;

create index if not exists stories_sequencias_gaveta_idx
  on stories_sequencias (user_id, atualizado_em desc) where na_gaveta;


-- ==========================================================================
-- 20260914001600_ingerir_metricas.sql
-- ==========================================================================

-- A porta estreita também para as métricas do Relatório.
--
-- Mesmo desenho de `ingerir_noticias`: o token só sabe inserir, e só nestas
-- duas tabelas, do dono dele. Aqui ele ganha uma capacidade a mais — criar o
-- perfil quando ele ainda não existe —, porque o contrário seria pedir que
-- alguém cadastrasse o perfil à mão antes da primeira coleta funcionar, e o
-- ponto da coleta é não depender de ninguém de manhã.

create or replace function ingerir_metricas(
  token text,
  rede_do_perfil text,
  handle_do_perfil text,
  nome_do_perfil text,
  linhas jsonb
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  perfil uuid;
  gravados integer;
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  insert into relatorio_perfis (user_id, rede, handle, nome, fonte)
  values (dono, rede_do_perfil, lower(ltrim(handle_do_perfil, '@')), coalesce(nome_do_perfil, ''), 'instagram_api')
  on conflict (user_id, rede, handle) do update
    set nome = case when excluded.nome <> '' then excluded.nome else relatorio_perfis.nome end,
        atualizado_em = now()
  returning id into perfil;

  insert into relatorio_metricas_diarias (
    perfil_id, dia, seguidores, seguidores_ganhos, alcance, views, likes,
    comentarios, salvamentos, compartilhamentos, interacoes, cliques_no_link,
    publicacoes, fonte
  )
  select
    perfil, item.dia, item.seguidores, item.seguidores_ganhos, item.alcance,
    item.views, item.likes, item.comentarios, item.salvamentos,
    item.compartilhamentos, item.interacoes, item.cliques_no_link,
    item.publicacoes, 'instagram_api'
  from jsonb_to_recordset(linhas) as item(
    dia date, seguidores integer, seguidores_ganhos integer, alcance integer,
    views integer, likes integer, comentarios integer, salvamentos integer,
    compartilhamentos integer, interacoes integer, cliques_no_link integer,
    publicacoes integer
  )
  on conflict (perfil_id, dia) do update set
    /*
     * `coalesce(novo, antigo)`, e não `novo` direto.
     *
     * Nulo aqui significa "esta coleta não trouxe este campo", não "o valor é
     * nulo". Sobrescrever com nulo apagaria o salvamento que veio de uma
     * importação manual só porque a API de conta não entrega salvamento por
     * dia — e a tela leria isso como buraco de cobertura.
     */
    seguidores = coalesce(excluded.seguidores, relatorio_metricas_diarias.seguidores),
    seguidores_ganhos = coalesce(excluded.seguidores_ganhos, relatorio_metricas_diarias.seguidores_ganhos),
    alcance = coalesce(excluded.alcance, relatorio_metricas_diarias.alcance),
    views = coalesce(excluded.views, relatorio_metricas_diarias.views),
    likes = coalesce(excluded.likes, relatorio_metricas_diarias.likes),
    comentarios = coalesce(excluded.comentarios, relatorio_metricas_diarias.comentarios),
    salvamentos = coalesce(excluded.salvamentos, relatorio_metricas_diarias.salvamentos),
    compartilhamentos = coalesce(excluded.compartilhamentos, relatorio_metricas_diarias.compartilhamentos),
    interacoes = coalesce(excluded.interacoes, relatorio_metricas_diarias.interacoes),
    cliques_no_link = coalesce(excluded.cliques_no_link, relatorio_metricas_diarias.cliques_no_link),
    publicacoes = coalesce(excluded.publicacoes, relatorio_metricas_diarias.publicacoes),
    fonte = 'instagram_api',
    atualizado_em = now();

  get diagnostics gravados = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return gravados;
end;
$$;

grant execute on function ingerir_metricas(text, text, text, text, jsonb) to anon, authenticated, service_role;

-- Para a coleta saber o que já tem e pedir só o que falta.
create or replace function dias_de_metricas(token text, handle_do_perfil text, dias integer default 30)
returns setof date
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare dono uuid := dono_do_token(token);
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;
  return query
    select m.dia
      from relatorio_metricas_diarias m
      join relatorio_perfis p on p.id = m.perfil_id
     where p.user_id = dono
       and p.handle = lower(ltrim(handle_do_perfil, '@'))
       and m.dia >= current_date - greatest(dias, 1);
end;
$$;

grant execute on function dias_de_metricas(text, text, integer) to anon, authenticated, service_role;


-- ==========================================================================
-- 20260914001700_publicacoes_e_perdidos.sql
-- ==========================================================================

-- ============================================================================
-- Duas perguntas que o Relatório não respondia
-- ============================================================================
-- 1) "Quantos seguidores eu PERDI por dia?"
--
--    A coleta trazia só `follower_count`, que a Meta documenta como novos
--    seguidores do dia. Ganho bruto não é crescimento: em outubro de 2026 o
--    perfil ganhou 154 e perdeu 82 em 31 dias — quem só vê o 154 acha que
--    cresceu 154, e quem só vê o total de seguidores parado acha que não
--    aconteceu nada. São duas séries diferentes e as duas decidem conteúdo.
--
--    O dado existe: `follows_and_unfollows` com `breakdown=follow_type`
--    devolve FOLLOWER (seguiu) e NON_FOLLOWER (deixou de seguir) por dia.
--    Conferido contra `follower_count` em 12 dias seguidos: FOLLOWER bate
--    exatamente, dia a dia. E, diferente de `follower_count`, ele responde
--    para muito antes dos últimos 30 dias — é por isso que o histórico pode
--    ser preenchido para trás.
--
-- 2) "Que conteúdo foi postado no dia que eu estou olhando?"
--
--    A tabela diária guardava só a CONTAGEM de publicações. Um pico de
--    alcance no dia 14 não dizia qual post o causou, que é a única leitura
--    que vira decisão de conteúdo. Por isso a publicação em si entra no
--    arquivo, com as métricas dela.
-- ============================================================================

alter table relatorio_metricas_diarias
  add column if not exists seguidores_perdidos integer;

comment on column relatorio_metricas_diarias.seguidores_perdidos is
  'Quantas contas deixaram de seguir NESTE dia (fluxo). Null = dia sem o dado, não zero.';

-- ============================================================================
-- Uma linha por publicação
-- ============================================================================
-- O grão é a publicação, não o dia: um dia com três posts precisa dizer qual
-- dos três puxou o alcance. A agregação por dia continua na tabela diária —
-- aqui ninguém soma nada, só se lê o que saiu e como foi.
--
-- O que NÃO entra, de propósito: `thumbnail_url` e `media_url`. A Meta assina
-- essas URLs com validade de horas (`oe=` no fim). Guardadas, viram imagem
-- quebrada em semanas e o painel passa a parecer defeito. `permalink` é
-- estável e abre o post de verdade.
-- ============================================================================

create table if not exists relatorio_publicacoes (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references relatorio_perfis (id) on delete cascade,

  -- O id da mídia na Meta. É ele que torna a coleta idempotente: repuxar o
  -- mesmo mês atualiza as métricas da publicação em vez de duplicá-la.
  midia_id text not null,

  publicado_em timestamptz not null,
  /*
   * O dia a que a publicação pertence, em horário de Brasília.
   *
   * Derivado, e não redundante: `publicado_em` é UTC, e um post das 22h de
   * Brasília é 01h do dia seguinte em UTC. Guardar o dia já resolvido é o que
   * faz a publicação cair na MESMA barra do gráfico em que está o alcance
   * daquele dia. Sem isso, todo post da noite — que é quando ele publica —
   * apareceria no dia errado.
   */
  dia date not null,

  -- IMAGE, VIDEO, CAROUSEL_ALBUM.
  tipo text not null default '',
  -- FEED, REELS, STORY: é o que muda a leitura de alcance.
  formato text not null default '',
  legenda text not null default '',
  permalink text not null default '',

  alcance integer,
  views integer,
  likes integer,
  comentarios integer,
  salvamentos integer,
  compartilhamentos integer,
  interacoes integer,

  fonte text not null default 'instagram_api',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  unique (perfil_id, midia_id)
);

create index if not exists relatorio_publicacoes_perfil_dia_idx
  on relatorio_publicacoes (perfil_id, dia desc);

comment on table relatorio_publicacoes is
  'Uma linha por publicação do Instagram, com as métricas dela. Serve ao dia a dia do Relatório.';

alter table relatorio_publicacoes enable row level security;

-- Mesma regra das métricas diárias: o dono é o perfil, não a linha. Dois
-- lugares guardando a mesma propriedade é como nasce a linha órfã.
drop policy if exists "publicações dos próprios perfis" on relatorio_publicacoes;
create policy "publicações dos próprios perfis" on relatorio_publicacoes
  for all
  using (
    exists (
      select 1 from relatorio_perfis p
      where p.id = relatorio_publicacoes.perfil_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from relatorio_perfis p
      where p.id = relatorio_publicacoes.perfil_id and p.user_id = auth.uid()
    )
  );

grant select, insert, update, delete on relatorio_publicacoes to authenticated;

-- ============================================================================
-- A porta estreita, agora com `seguidores_perdidos`
-- ============================================================================

create or replace function ingerir_metricas(
  token text,
  rede_do_perfil text,
  handle_do_perfil text,
  nome_do_perfil text,
  linhas jsonb
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  perfil uuid;
  gravados integer;
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  insert into relatorio_perfis (user_id, rede, handle, nome, fonte)
  values (dono, rede_do_perfil, lower(ltrim(handle_do_perfil, '@')), coalesce(nome_do_perfil, ''), 'instagram_api')
  on conflict (user_id, rede, handle) do update
    set nome = case when excluded.nome <> '' then excluded.nome else relatorio_perfis.nome end,
        atualizado_em = now()
  returning id into perfil;

  insert into relatorio_metricas_diarias (
    perfil_id, dia, seguidores, seguidores_ganhos, seguidores_perdidos,
    alcance, views, likes, comentarios, salvamentos, compartilhamentos,
    interacoes, cliques_no_link, publicacoes, fonte
  )
  select
    perfil, item.dia, item.seguidores, item.seguidores_ganhos,
    item.seguidores_perdidos, item.alcance, item.views, item.likes,
    item.comentarios, item.salvamentos, item.compartilhamentos,
    item.interacoes, item.cliques_no_link, item.publicacoes, 'instagram_api'
  from jsonb_to_recordset(linhas) as item(
    dia date, seguidores integer, seguidores_ganhos integer,
    seguidores_perdidos integer, alcance integer, views integer, likes integer,
    comentarios integer, salvamentos integer, compartilhamentos integer,
    interacoes integer, cliques_no_link integer, publicacoes integer
  )
  on conflict (perfil_id, dia) do update set
    /*
     * `coalesce(novo, antigo)`, e não `novo` direto.
     *
     * Nulo aqui significa "esta coleta não trouxe este campo", não "o valor é
     * nulo". Sobrescrever com nulo apagaria o salvamento que veio de uma
     * importação manual só porque aquela corrida não pediu salvamento — e a
     * tela leria isso como buraco de cobertura.
     */
    seguidores = coalesce(excluded.seguidores, relatorio_metricas_diarias.seguidores),
    seguidores_ganhos = coalesce(excluded.seguidores_ganhos, relatorio_metricas_diarias.seguidores_ganhos),
    seguidores_perdidos = coalesce(excluded.seguidores_perdidos, relatorio_metricas_diarias.seguidores_perdidos),
    alcance = coalesce(excluded.alcance, relatorio_metricas_diarias.alcance),
    views = coalesce(excluded.views, relatorio_metricas_diarias.views),
    likes = coalesce(excluded.likes, relatorio_metricas_diarias.likes),
    comentarios = coalesce(excluded.comentarios, relatorio_metricas_diarias.comentarios),
    salvamentos = coalesce(excluded.salvamentos, relatorio_metricas_diarias.salvamentos),
    compartilhamentos = coalesce(excluded.compartilhamentos, relatorio_metricas_diarias.compartilhamentos),
    interacoes = coalesce(excluded.interacoes, relatorio_metricas_diarias.interacoes),
    cliques_no_link = coalesce(excluded.cliques_no_link, relatorio_metricas_diarias.cliques_no_link),
    publicacoes = coalesce(excluded.publicacoes, relatorio_metricas_diarias.publicacoes),
    fonte = 'instagram_api',
    atualizado_em = now();

  get diagnostics gravados = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return gravados;
end;
$$;

grant execute on function ingerir_metricas(text, text, text, text, jsonb) to anon, authenticated, service_role;

-- ============================================================================
-- A porta estreita para as publicações
-- ============================================================================
-- Mesmo desenho: o token só sabe inserir, e só nas tabelas do dono dele. Ele
-- NÃO ganha o direito de apagar — uma coleta com defeito pode sujar o
-- arquivo, nunca esvaziá-lo.
-- ============================================================================

create or replace function ingerir_publicacoes(
  token text,
  rede_do_perfil text,
  handle_do_perfil text,
  linhas jsonb
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  perfil uuid;
  gravados integer;
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  select id into perfil
    from relatorio_perfis
   where user_id = dono
     and rede = rede_do_perfil
     and handle = lower(ltrim(handle_do_perfil, '@'));

  -- Publicação sem perfil não cria perfil: quem cria é `ingerir_metricas`, que
  -- roda antes na mesma corrida. Criar aqui também abriria dois caminhos para
  -- a mesma linha e um deles ficaria sem as métricas diárias.
  if perfil is null then
    raise exception 'perfil @% não existe no Relatório', handle_do_perfil
      using errcode = '23503';
  end if;

  insert into relatorio_publicacoes (
    perfil_id, midia_id, publicado_em, dia, tipo, formato, legenda, permalink,
    alcance, views, likes, comentarios, salvamentos, compartilhamentos,
    interacoes, fonte
  )
  select
    perfil, item.midia_id, item.publicado_em, item.dia,
    coalesce(item.tipo, ''), coalesce(item.formato, ''),
    coalesce(item.legenda, ''), coalesce(item.permalink, ''),
    item.alcance, item.views, item.likes, item.comentarios, item.salvamentos,
    item.compartilhamentos, item.interacoes, 'instagram_api'
  from jsonb_to_recordset(linhas) as item(
    midia_id text, publicado_em timestamptz, dia date, tipo text, formato text,
    legenda text, permalink text, alcance integer, views integer,
    likes integer, comentarios integer, salvamentos integer,
    compartilhamentos integer, interacoes integer
  )
  on conflict (perfil_id, midia_id) do update set
    -- A legenda pode ser editada no Instagram, e as métricas crescem por
    -- semanas depois da publicação: repuxar precisa atualizar, não ignorar.
    publicado_em = excluded.publicado_em,
    dia = excluded.dia,
    tipo = case when excluded.tipo <> '' then excluded.tipo else relatorio_publicacoes.tipo end,
    formato = case when excluded.formato <> '' then excluded.formato else relatorio_publicacoes.formato end,
    legenda = case when excluded.legenda <> '' then excluded.legenda else relatorio_publicacoes.legenda end,
    permalink = case when excluded.permalink <> '' then excluded.permalink else relatorio_publicacoes.permalink end,
    alcance = coalesce(excluded.alcance, relatorio_publicacoes.alcance),
    views = coalesce(excluded.views, relatorio_publicacoes.views),
    likes = coalesce(excluded.likes, relatorio_publicacoes.likes),
    comentarios = coalesce(excluded.comentarios, relatorio_publicacoes.comentarios),
    salvamentos = coalesce(excluded.salvamentos, relatorio_publicacoes.salvamentos),
    compartilhamentos = coalesce(excluded.compartilhamentos, relatorio_publicacoes.compartilhamentos),
    interacoes = coalesce(excluded.interacoes, relatorio_publicacoes.interacoes),
    fonte = 'instagram_api',
    atualizado_em = now();

  get diagnostics gravados = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return gravados;
end;
$$;

grant execute on function ingerir_publicacoes(text, text, text, jsonb) to anon, authenticated, service_role;

-- Para a coleta saber quais publicações já estão no arquivo e só repuxar
-- métrica do que ainda está novo (as da Meta crescem por semanas).
create or replace function midias_arquivadas(token text, handle_do_perfil text, dias integer default 90)
returns setof text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare dono uuid := dono_do_token(token);
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;
  return query
    select pub.midia_id
      from relatorio_publicacoes pub
      join relatorio_perfis p on p.id = pub.perfil_id
     where p.user_id = dono
       and p.handle = lower(ltrim(handle_do_perfil, '@'))
       and pub.dia >= current_date - greatest(dias, 1);
end;
$$;

grant execute on function midias_arquivadas(text, text, integer) to anon, authenticated, service_role;


-- ==========================================================================
-- 20260914001800_publicacoes_agendadas.sql
-- ==========================================================================

-- ============================================================================
-- Programar uma publicação para ir ao ar no Instagram
-- ============================================================================
-- A API do Instagram NÃO agenda. Ela tem duas chamadas — montar o container e
-- publicar — e as duas são imediatas; não existe `scheduled_publish_time` no
-- corpo do pedido. Então o agendamento é NOSSO: esta tabela é a fila, e uma
-- rotina acorda de tempos em tempos, pega o que venceu e publica.
--
-- Três decisões que sustentam a tabela:
--
-- 1) A LINHA É UMA CÓPIA, não um ponteiro. Legenda e mídias são gravadas aqui
--    no momento do agendamento, e não lidas do preview na hora de publicar.
--    Assim o que vai ao ar é exatamente o que ele viu e aprovou — editar o
--    conteúdo depois não muda, sem aviso, um post que já está na fila. A tela
--    avisa quando o preview mudou e oferece reagendar.
--
-- 2) `status` É O CADEADO contra post duplicado. A ferramenta avisa, com estas
--    palavras, que publicar "makes exactly one POST and never retries": não há
--    repetição automática, mas também não há proteção contra chamar duas
--    vezes. Duas corridas sobrepostas publicariam o mesmo carrossel duas vezes
--    no perfil dele. Por isso quem pega a linha faz `agendada -> publicando`
--    numa única sentença atômica: a segunda corrida não encontra mais nada.
--
-- 3) HÁ JANELA DE ATRASO. Post que perdeu a hora não vira post de madrugada, e
--    story atrasado é pior que story nenhum — ele expira em 24 h. Passada a
--    janela, a linha vira `falhou` com o motivo, em vez de ir ao ar fora de
--    hora.
-- ============================================================================

create table if not exists publicacoes_agendadas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- De onde o conteúdo veio. `set null` e não `cascade`: apagar o preview não
  -- pode sumir com o registro de um post que JÁ FOI AO AR.
  content_preview_id uuid references content_previews (id) on delete set null,
  calendar_item_id uuid references calendar_items (id) on delete set null,

  rede text not null default 'instagram' check (rede in ('instagram')),
  -- Sem o "@". A conta é gravada na linha para a rotina não ter que adivinhar
  -- em qual perfil publicar — e para o registro dizer onde o post saiu.
  handle text not null check (handle <> '' and handle not like '@%'),

  /* Quando vai ao ar. timestamptz: o horário é escolhido em Brasília e
     comparado com `now()` do servidor, que é UTC. Guardar `date` + `time`
     separados erraria em toda virada de dia. */
  quando timestamptz not null,

  formato text not null check (formato in ('post', 'carrossel', 'reels', 'story')),
  legenda text not null default '',
  /* [{ "url": "...", "tipo": "imagem" | "video" }], NA ORDEM do carrossel. */
  midias jsonb not null default '[]'::jsonb,

  status text not null default 'agendada'
    check (status in ('agendada', 'publicando', 'publicada', 'falhou', 'cancelada')),

  -- O container da Meta, guardado ANTES de publicar: se a corrida morrer entre
  -- montar e publicar, é por ele que se descobre o que ficou pendurado.
  creation_id text,
  permalink text,
  erro text,
  tentativas integer not null default 0,
  publicada_em timestamptz,

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists publicacoes_agendadas_fila_idx
  on publicacoes_agendadas (status, quando);
create index if not exists publicacoes_agendadas_user_idx
  on publicacoes_agendadas (user_id, quando desc);

comment on table publicacoes_agendadas is
  'Fila de publicações programadas. A rotina de publicação consome por aqui.';
comment on column publicacoes_agendadas.midias is
  'Cópia ordenada das mídias no momento do agendamento — não é lida do preview na hora de publicar.';

alter table publicacoes_agendadas enable row level security;

drop policy if exists "publicações do próprio usuário" on publicacoes_agendadas;
create policy "publicações do próprio usuário" on publicacoes_agendadas
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on publicacoes_agendadas to authenticated;

-- ============================================================================
-- A porta estreita da publicação
-- ============================================================================
-- O token de ingestão ganha duas capacidades novas, e só estas duas: pegar a
-- fila vencida e registrar o desfecho. Ele continua sem conseguir ler uma nota,
-- um item do calendário ou uma métrica.
--
-- O que ele passa a enxergar é a legenda e as URLs das mídias de um post
-- programado. As URLs já são públicas (o bucket `media` é público, porque o
-- link de preview abre sem login), então o que se acrescenta de verdade é a
-- legenda — texto que ele mesmo escreveu para publicar em seguida.
-- ============================================================================

/* Pega a fila e JÁ MARCA como `publicando`, na mesma sentença.
 *
 * Duas corridas sobrepostas: a primeira leva as linhas, a segunda recebe lista
 * vazia. É a trava que impede post duplicado — o erro mais caro desta fila,
 * porque não dá para desfazer um post que já apareceu para os seguidores.
 *
 * `atraso_maximo_minutos` é a janela: o que passou dela não vai ao ar fora de
 * hora, vai para `falhou`. Quem fecha essas linhas é `expirar_publicacoes`.
 */
create or replace function publicacoes_para_publicar(
  token text,
  atraso_maximo_minutos integer default 120
)
returns table (
  id uuid,
  handle text,
  formato text,
  legenda text,
  midias jsonb,
  quando timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare dono uuid := dono_do_token(token);
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  return query
  update publicacoes_agendadas p
     set status = 'publicando',
         tentativas = p.tentativas + 1,
         atualizado_em = now()
   where p.id in (
     select f.id from publicacoes_agendadas f
      where f.user_id = dono
        and f.status = 'agendada'
        and f.quando <= now()
        and f.quando > now() - make_interval(mins => greatest(atraso_maximo_minutos, 1))
      order by f.quando
      -- Uma de cada vez: publicar em lote num perfil só é jeito de tomar
      -- limite de API e deixar metade da fila presa em `publicando`.
      limit 3
      for update skip locked
   )
   returning p.id, p.handle, p.formato, p.legenda, p.midias, p.quando;
end;
$$;

grant execute on function publicacoes_para_publicar(text, integer) to anon, authenticated, service_role;

/* Registra o desfecho. `publicada` exige permalink: sucesso sem prova de que o
 * post existe é a forma mais fácil de a fila mentir. */
create or replace function concluir_publicacao(
  token text,
  publicacao uuid,
  novo_status text,
  creation text default null,
  link text default null,
  mensagem_de_erro text default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  mexidas integer;
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;
  if novo_status not in ('agendada', 'publicada', 'falhou') then
    raise exception 'status inválido: %', novo_status using errcode = '22023';
  end if;
  if novo_status = 'publicada' and coalesce(link, '') = '' then
    raise exception 'publicada exige o permalink do post' using errcode = '22023';
  end if;

  update publicacoes_agendadas
     set status = novo_status,
         creation_id = coalesce(creation, creation_id),
         permalink = coalesce(link, permalink),
         erro = case when novo_status = 'publicada' then null else mensagem_de_erro end,
         publicada_em = case when novo_status = 'publicada' then now() else publicada_em end,
         atualizado_em = now()
   where id = publicacao
     and user_id = dono
     -- Só quem está `publicando` pode ser concluída: fecha a janela para uma
     -- corrida atrasada sobrescrever o desfecho de um post já publicado.
     and status = 'publicando';

  get diagnostics mexidas = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return mexidas;
end;
$$;

grant execute on function concluir_publicacao(text, uuid, text, text, text, text) to anon, authenticated, service_role;

/* Fecha o que perdeu a hora, com o motivo escrito.
 *
 * Roda no começo de cada corrida, ANTES de pegar a fila: assim a tela mostra
 * "não foi ao ar porque passou da janela" em vez de deixar a linha parada em
 * `agendada` para sempre, parecendo que ainda vai sair. */
create or replace function expirar_publicacoes(
  token text,
  atraso_maximo_minutos integer default 120
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  mexidas integer;
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  update publicacoes_agendadas
     set status = 'falhou',
         erro = 'Passou da janela de ' || greatest(atraso_maximo_minutos, 1)
                || ' min depois do horário. Não foi publicada para não sair fora de hora.',
         atualizado_em = now()
   where user_id = dono
     and status = 'agendada'
     and quando < now() - make_interval(mins => greatest(atraso_maximo_minutos, 1));

  get diagnostics mexidas = row_count;
  return mexidas;
end;
$$;

grant execute on function expirar_publicacoes(text, integer) to anon, authenticated, service_role;


-- ==========================================================================
-- 20260914001900_sequencias_da_rotina.sql
-- ==========================================================================

-- ============================================================================
-- A rotina diária grava sequências de stories, pela mesma porta estreita
-- ============================================================================
-- O gerador combinatório do app monta sequências a partir de frases escritas à
-- mão. Isso tem um teto: por mais arcos e variantes que existam, a saída é
-- sempre uma combinação de texto pré-escrito, com os campos do tema
-- substituídos dentro. Variedade de estrutura não vira adaptação ao assunto, e
-- o rascunho sai sem número nenhum da operação de verdade.
--
-- Esta migração abre a porta para o outro caminho: uma rotina diária lê o dado
-- real (ruptura, giro, margem, o que o perfil publicou e como rendeu), escreve
-- as sequências do dia com esse dado dentro e grava aqui como rascunho.
--
-- O que ela cria:
--   · a coluna `origem` em stories_sequencias, para a tela saber o que veio da
--     rotina e o que foi escrito por ele;
--   · `assuntos_de_stories(token, dias)`, que a rotina lê ANTES de escrever
--     para não repetir o ângulo da semana passada;
--   · `ingerir_sequencias(token, linhas)`, que grava.
--
-- Por que não a chave `service_role`: ela ignora a RLS inteira — lê, altera e
-- apaga qualquer tabela do projeto. O token daqui só sabe listar assunto de
-- story e inserir rascunho de story. Se vazar, o estrago é alguém sujar a
-- grade de stories, e um delete resolve.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- De onde veio a sequência
-- ---------------------------------------------------------------------------
-- `manual` cobre tanto o que ele escreveu do zero quanto o que o gerador do
-- app montou — do ponto de vista da tela são a mesma coisa: ele estava ali,
-- viu e aceitou. `rotina` é o que apareceu sozinho enquanto ele dormia, e isso
-- precisa ficar visível: rascunho que aparece sem aviso e parece escrito por
-- ele é o jeito mais rápido de gravar uma frase que não é sua.
alter table stories_sequencias
  add column if not exists origem text not null default 'manual';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'stories_sequencias_origem_valida'
  ) then
    alter table stories_sequencias
      add constraint stories_sequencias_origem_valida
      check (origem in ('manual', 'rotina'));
  end if;
end
$$;

-- A rotina roda todo dia e pode rodar duas vezes no mesmo dia (reexecução
-- manual, retentativa do agendador). Sem esta chave, o dia 12 acumularia três
-- cópias da mesma sugestão. Com ela, a segunda corrida ATUALIZA a primeira.
--
-- Vale só para `rotina`: ele pode ter quantas sequências quiser no mesmo dia
-- com o mesmo assunto, e não cabe ao banco opinar sobre isso.
create unique index if not exists stories_sequencias_rotina_unica
  on stories_sequencias (user_id, data, titulo)
  where origem = 'rotina';

-- ---------------------------------------------------------------------------
-- O que já foi dito — a rotina lê isto ANTES de escrever
-- ---------------------------------------------------------------------------
-- É a memória da aba. Sem ela a rotina reescreve o mesmo ângulo toda semana,
-- porque todo dia ela começa do zero e o assunto mais óbvio do nicho é sempre
-- o mesmo. Devolve o que ele publicou e também o que ficou em rascunho: ângulo
-- sugerido e recusado também não deve voltar na semana seguinte.
create or replace function assuntos_de_stories(token text, dias integer default 30)
returns table (
  data date,
  titulo text,
  tema_id text,
  arco_id text,
  origem text,
  publicado boolean,
  -- A primeira linha de cada story, que é onde mora o ângulo. A sequência
  -- inteira seria texto demais para a rotina ler todo dia, e o ângulo cabe
  -- na abertura.
  aberturas text[]
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
begin
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  return query
  select
    s.data,
    s.titulo,
    s.tema_id,
    s.arco_id,
    s.origem,
    s.publicado,
    (
      select array_agg(split_part(trim(item ->> 'texto'), E'\n', 1) order by (item ->> 'ordem')::int)
      from jsonb_array_elements(s.stories) as item
    )
  from stories_sequencias s
  where s.user_id = dono
    and s.data >= current_date - make_interval(days => greatest(dias, 1))
  order by s.data desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Gravar as sequências do dia
-- ---------------------------------------------------------------------------
-- Entra sempre como rascunho não publicado e fora da gaveta: a sequência tem
-- de aparecer no dia dela, para ele abrir, ler e decidir. O que vai ao ar é o
-- que ele aprovar — a rotina sugere, não publica.
create or replace function ingerir_sequencias(token text, linhas jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dono uuid := dono_do_token(token);
  gravadas integer;
begin
  -- Token de 72 caracteres aleatórios: adivinhar por HTTP não é um caminho.
  -- Mesmo assim, erro genérico — mensagem que explica demais vira pista.
  if dono is null then
    raise exception 'token de ingestão inválido' using errcode = '28000';
  end if;

  insert into stories_sequencias (
    user_id, data, titulo, tema_id, arco_id, stories, observacao, origem
  )
  select
    dono,
    item.data,
    item.titulo,
    item.tema_id,
    item.arco_id,
    coalesce(item.stories, '[]'::jsonb),
    coalesce(item.observacao, ''),
    'rotina'
  from jsonb_to_recordset(linhas) as item(
    data date, titulo text, tema_id text, arco_id text,
    stories jsonb, observacao text
  )
  -- Rodou duas vezes no mesmo dia com o mesmo assunto: é a mesma sugestão,
  -- reescrita. Atualiza em vez de empilhar.
  on conflict (user_id, data, titulo) where origem = 'rotina' do update set
    tema_id = excluded.tema_id,
    arco_id = excluded.arco_id,
    stories = excluded.stories,
    observacao = excluded.observacao,
    atualizado_em = now();

  get diagnostics gravadas = row_count;
  update chaves_de_ingestao set ultimo_uso = now(), usos = usos + 1
   where user_id = dono and token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex');
  return gravadas;
end;
$$;

-- As duas rodam como dono e conferem o token por conta própria. É por isso que
-- `anon` pode chamá-las: a porta é a função, não a tabela.
grant execute on function assuntos_de_stories(text, integer) to anon, authenticated;
grant execute on function ingerir_sequencias(text, jsonb) to anon, authenticated;


-- ==========================================================================
-- 20260914002000_anexos_de_documento.sql
-- ==========================================================================

-- ============================================================================
-- Notas aceitam documento, não só imagem
-- ============================================================================
-- O bucket `canvas` nasceu para as imagens do quadro e herdou as notas. A
-- lista de tipos permitidos ficou só com imagem, e o teto, em 10 MB.
--
-- Isso é uma trava do lado do SERVIDOR: por mais que o app ofereça o botão de
-- anexar PDF, o Storage recusa o upload com "mime type not supported" e a
-- pessoa vê um erro que não explica nada. Por isso esta migração vem junto com
-- a tela, e não depois dela.
--
-- O que muda:
--   · entram os tipos de documento que aparecem no dia a dia dele — PDF em
--     primeiro lugar, mais planilha, apresentação, texto e CSV;
--   · o teto sobe de 10 MB para 25 MB.
--
-- O que NÃO muda: o bucket continua privado, e as políticas continuam sendo as
-- mesmas quatro, que olham o primeiro segmento do caminho (`<user_id>/...`).
-- Documento entra pela mesma porta da imagem e fica igualmente inacessível
-- sem URL assinada.
-- ============================================================================

-- Por que 25 MB: os PDFs de material e apostila que ele costuma guardar vão a
-- 15 MB sem esforço. 10 MB recusaria metade deles; um teto muito maior
-- convidaria a usar a nota como disco, e o bucket é o mesmo das imagens.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'canvas',
  'canvas',
  false,
  26214400, -- 25 MB por arquivo
  array[
    -- imagens: o que já valia, sem tirar nada
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml',
    -- documentos
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/rtf',
    'application/zip',
    'application/json',
    'text/plain',
    'text/csv',
    'text/markdown'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

comment on column notas.conteudo is
  'HTML do editor. Imagens aparecem como src="anexo:<caminho no bucket canvas>"; '
  'documentos, como <div data-documento data-anexo="<caminho>">. O documento '
  'guarda só o caminho — a URL assinada é pedida na hora de abrir ou baixar, '
  'nunca gravada, porque ela expira em uma hora e o HTML fica para sempre.';


-- ==========================================================================
-- 20260914002100_referencias_de_stories.sql
-- ==========================================================================

-- ============================================================================
-- Banco de referências visuais da aba Stories
-- ============================================================================
-- A gaveta de ideias soltas guarda SEQUÊNCIA — texto, tema, arco. Não havia
-- onde guardar o outro insumo de quem grava story: a imagem que ele viu e quer
-- imitar. Print de um story alheio, foto de uma arara, uma tela de relatório,
-- um enquadramento que funcionou.
--
-- Hoje isso mora no rolo da câmera e some: a imagem que explicaria a sequência
-- de quinta-feira está a três mil fotos de distância na quinta-feira.
--
-- A referência é só imagem e uma linha de legenda, de propósito. Ela não tem
-- data e não entra na grade — não é conteúdo planejado, é insumo. Por isso
-- também não tem `na_gaveta`: o banco inteiro É a gaveta.
-- ============================================================================

create table if not exists stories_referencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- Caminho no bucket `canvas`, nunca uma URL: o bucket é privado e a URL
  -- assinada expira em uma hora, enquanto a linha fica guardada para sempre.
  caminho text not null,

  /*
   * O que a imagem mostra, em uma linha.
   *
   * Não é enfeite: é o campo que o gerador de sequências lê como objeto
   * concreto do tema. O app roda no navegador e não tem como LER a imagem, e
   * fingir que lê exigiria uma chave de modelo de visão dentro do bundle — que
   * é chave pública. A linha escrita à mão é o que falta, e são cinco palavras.
   */
  legenda text not null default '',

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- O banco abre pela mais recente: referência nova é a que acabou de ser vista,
-- e é a que a pessoa está procurando quando abre a aba.
create index if not exists stories_referencias_user_criado_idx
  on stories_referencias (user_id, criado_em desc);

-- A mesma imagem não entra duas vezes. Colar o mesmo print de novo é o gesto
-- mais provável de todos — e o caminho é um UUID por upload, então a trava
-- real está no app; esta aqui pega o caso de reenvio da mesma linha.
create unique index if not exists stories_referencias_caminho_unico
  on stories_referencias (user_id, caminho);

drop trigger if exists stories_referencias_set_atualizado_em on stories_referencias;
create trigger stories_referencias_set_atualizado_em
  before update on stories_referencias
  for each row execute function set_atualizado_em();

alter table stories_referencias enable row level security;

drop policy if exists "stories_referencias_select_own" on stories_referencias;
create policy "stories_referencias_select_own" on stories_referencias
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "stories_referencias_insert_own" on stories_referencias;
create policy "stories_referencias_insert_own" on stories_referencias
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "stories_referencias_update_own" on stories_referencias;
create policy "stories_referencias_update_own" on stories_referencias
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "stories_referencias_delete_own" on stories_referencias;
create policy "stories_referencias_delete_own" on stories_referencias
  for delete to authenticated using (auth.uid() = user_id);

-- O arquivo em si vai para o bucket `canvas`, na pasta `<user_id>/stories/`,
-- que já é onde a imagem de apoio das sequências mora. Nada de bucket novo:
-- as políticas de lá olham o primeiro segmento do caminho e já servem.
comment on table stories_referencias is
  'Referências visuais da aba Stories: print, foto ou tela que inspira uma '
  'sequência. O arquivo fica no bucket canvas em <user_id>/stories/.';


-- ==========================================================================
-- 20260914002200_roteiros_prontos.sql
-- ==========================================================================

-- ============================================================================
-- Roteiros prontos: uma segunda gaveta no calendário
-- ============================================================================
-- A gaveta de ideias soltas guarda o que ainda NÃO está pronto: a ideia que
-- nasceu com data e não foi usada. Faltava o lugar do oposto — o roteiro que
-- já está escrito e só espera o dia de gravar.
--
-- Misturar os dois na mesma lista estraga as duas perguntas que a gaveta
-- responde. "O que eu posso gravar hoje, se sobrar uma hora?" exige achar os
-- prontos no meio dos rascunhos; "que ideia eu ainda não desenvolvi?" exige o
-- contrário. Duas gavetas respondem cada uma com um olhar.
--
-- `na_gaveta` continua dizendo SE o item saiu da grade. Esta coluna diz PARA
-- QUAL das duas ele foi. Separar assim é o que deixa tudo que já existe
-- funcionando sem tocar: a grade segue filtrando por `na_gaveta = false`, e o
-- que estava guardado antes desta migração cai em 'ideias', que é onde estava.
--
-- Pode rodar mais de uma vez.
-- ============================================================================

alter table calendar_items
  add column if not exists gaveta text not null default 'ideias';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'calendar_items_gaveta_valida'
  ) then
    alter table calendar_items
      add constraint calendar_items_gaveta_valida
      check (gaveta in ('ideias', 'roteiros'));
  end if;
end
$$;

comment on column calendar_items.gaveta is
  'Para qual gaveta o item vai quando na_gaveta = true: ideias (ainda não '
  'desenvolvida) ou roteiros (roteiro pronto, esperando gravação). Fora da '
  'gaveta o valor fica guardado e não significa nada.';


-- ==========================================================================
-- 20260914002300_comunidade.sql
-- ==========================================================================

-- ============================================================================
-- Comunidade: o que já foi falado no grupo
-- ============================================================================
-- A aba Comunidade é um calendário semanal de temas para o grupo de WhatsApp:
-- um tema por semana, um subtema por dia. A pauta em si mora no código do app
-- (src/lib/comunidade.ts) — é texto curado, igual para todo dia do ciclo, e
-- não faz sentido no banco.
--
-- O que precisa de banco é a única coisa que ele produz ali: o "falei sobre
-- esse tema". Guardar isso no navegador não serviria — ele marca no celular,
-- de dentro do grupo, e confere no computador.
--
-- Uma linha por DIA marcado. A chave é a data, não o subtema: a pauta se
-- repete a cada ciclo, e "falei disso em setembro" não pode marcar sozinho o
-- dia de dezembro. O subtema vai junto como registro — é o que permite dizer,
-- no ciclo seguinte, "você já falou disto em 02/09".
-- ============================================================================

create table if not exists comunidade_falados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,

  -- O dia do calendário que foi marcado.
  data date not null,

  -- O identificador do subtema na pauta do app (ex.: 'margem-conta-por-pedido').
  -- Texto livre de propósito: a pauta evolui, e uma chave estrangeira ou um
  -- check aqui obrigaria uma migração a cada subtema reescrito.
  subtema_id text not null,

  criado_em timestamptz not null default now()
);

-- Um check por dia. Dois cliques seguidos não criam duas linhas.
create unique index if not exists comunidade_falados_dia_unico
  on comunidade_falados (user_id, data);

alter table comunidade_falados enable row level security;

drop policy if exists "comunidade_falados_select_own" on comunidade_falados;
create policy "comunidade_falados_select_own" on comunidade_falados
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "comunidade_falados_insert_own" on comunidade_falados;
create policy "comunidade_falados_insert_own" on comunidade_falados
  for insert to authenticated with check (auth.uid() = user_id);

-- Sem política de UPDATE: a linha não muda. Desmarcar é apagar.
drop policy if exists "comunidade_falados_delete_own" on comunidade_falados;
create policy "comunidade_falados_delete_own" on comunidade_falados
  for delete to authenticated using (auth.uid() = user_id);

comment on table comunidade_falados is
  'Aba Comunidade: os dias em que ele marcou "falei sobre esse tema" no grupo '
  'de WhatsApp. A pauta (temas e subtemas) fica no código, em src/lib/comunidade.ts.';


-- ==========================================================================
-- 20260914002400_links_de_roteiro.sql
-- ==========================================================================

-- ============================================================================
-- Link para outra pessoa editar um roteiro
-- ============================================================================
-- Ele escreve o roteiro e quer que outra pessoa mexa: quem vai gravar, quem
-- revisa, um cliente. Até aqui o caminho era copiar o texto para o WhatsApp,
-- receber de volta colado numa mensagem e comparar no olho com o que tinha.
--
-- Esta migração cria o link: um endereço que abre AQUELE roteiro, sem login,
-- para quem o recebe editar e salvar.
--
-- ----------------------------------------------------------------------------
-- A decisão que organiza o resto: o link NÃO sobrescreve o roteiro
-- ----------------------------------------------------------------------------
-- Quem tem o link é qualquer pessoa para quem o link for encaminhado. Se salvar
-- pelo link gravasse por cima de calendar_items.roteiro, um link que escapou
-- para o grupo errado apagaria o trabalho dele — sem rastro e sem volta.
--
-- Então cada salvamento pelo link vira uma VERSÃO, numa tabela à parte. O
-- roteiro original fica intacto. Ele abre o item, vê o original e as versões
-- recebidas, e decide se usa alguma. É também exatamente o que ele pediu: ver
-- o original e as versões alteradas pelo link.
--
-- ----------------------------------------------------------------------------
-- Como o anônimo entra — e só por onde
-- ----------------------------------------------------------------------------
-- Nenhuma das duas tabelas tem política para `anon`. Quem não está logado não
-- lê nem grava nada nelas diretamente. Entra por duas funções, que conferem o
-- token e fazem uma coisa cada:
--
--   · roteiro_por_link(token)            — lê o título e o texto daquele roteiro;
--   · salvar_versao_por_link(token, …)   — acrescenta uma versão.
--
-- Com o token, dá para ler UM roteiro e empilhar versões nele. Não dá para ver
-- briefing, outros itens, o calendário, nem apagar ou alterar o que já existe.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- O link
-- ---------------------------------------------------------------------------
create table if not exists roteiro_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  calendar_item_id uuid not null references calendar_items (id) on delete cascade,

  /*
   * A chave que vai no endereço. Dois UUIDs aleatórios colados: 244 bits de
   * acaso, o que tira adivinhação por tentativa do campo do possível.
   *
   * Fica em texto, e não só o hash, de propósito: ele precisa conseguir copiar
   * o link de novo amanhã, e um hash não devolve o link. Quem lê esta coluna é
   * só o dono, pela RLS abaixo — o anônimo nunca enxerga a tabela.
   */
  token text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),

  -- Revogar é carimbar, não apagar: as versões recebidas continuam ligadas ao
  -- link de onde vieram, e o histórico mostra que ele existiu.
  revogado_em timestamptz,
  criado_em timestamptz not null default now()
);

-- Um link ATIVO por roteiro. Dois links valendo ao mesmo tempo para o mesmo
-- texto só serviriam para ele não saber qual mandou para quem.
create unique index if not exists roteiro_links_um_ativo_por_item
  on roteiro_links (calendar_item_id)
  where revogado_em is null;

alter table roteiro_links enable row level security;

drop policy if exists "roteiro_links_select_own" on roteiro_links;
create policy "roteiro_links_select_own" on roteiro_links
  for select to authenticated using (auth.uid() = user_id);

/*
 * O insert confere duas coisas: que a linha é dele e que o ITEM é dele.
 *
 * Só a primeira deixaria alguém criar um link apontando para o roteiro de
 * outra conta — e ler esse roteiro pela função pública, que confia no vínculo.
 */
drop policy if exists "roteiro_links_insert_own" on roteiro_links;
create policy "roteiro_links_insert_own" on roteiro_links
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from calendar_items i
      where i.id = calendar_item_id and i.user_id = auth.uid()
    )
  );

drop policy if exists "roteiro_links_update_own" on roteiro_links;
create policy "roteiro_links_update_own" on roteiro_links
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "roteiro_links_delete_own" on roteiro_links;
create policy "roteiro_links_delete_own" on roteiro_links
  for delete to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- As versões
-- ---------------------------------------------------------------------------
create table if not exists roteiro_versoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  calendar_item_id uuid not null references calendar_items (id) on delete cascade,
  -- `set null`: apagar o link não leva as versões junto.
  link_id uuid references roteiro_links (id) on delete set null,

  /*
   * De onde veio a versão.
   *
   *   link     — alguém salvou pelo link.
   *   original — o roteiro que ESTAVA no item quando ele decidiu usar uma
   *              versão recebida. Guardado na hora da troca, para "usar esta
   *              versão" nunca ser um caminho sem volta.
   */
  origem text not null default 'link' check (origem in ('link', 'original')),

  roteiro text not null,
  -- O nome que a pessoa escreveu na página do link. Opcional, e é só um
  -- rótulo: não prova quem ela é.
  autor text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists roteiro_versoes_item_idx
  on roteiro_versoes (calendar_item_id, criado_em desc);

alter table roteiro_versoes enable row level security;

drop policy if exists "roteiro_versoes_select_own" on roteiro_versoes;
create policy "roteiro_versoes_select_own" on roteiro_versoes
  for select to authenticated using (auth.uid() = user_id);

-- O dono só insere a cópia do próprio original. Versão "de link" entra
-- exclusivamente pela função, que confere o token.
drop policy if exists "roteiro_versoes_insert_original" on roteiro_versoes;
create policy "roteiro_versoes_insert_original" on roteiro_versoes
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and origem = 'original'
    and exists (
      select 1 from calendar_items i
      where i.id = calendar_item_id and i.user_id = auth.uid()
    )
  );

-- Sem política de UPDATE: versão não se reescreve. O histórico só serve se
-- o que está nele for o que foi salvo.
drop policy if exists "roteiro_versoes_delete_own" on roteiro_versoes;
create policy "roteiro_versoes_delete_own" on roteiro_versoes
  for delete to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Ler o roteiro pelo link
-- ---------------------------------------------------------------------------
-- Devolve o que a página pública precisa, e mais nada: o título (a primeira
-- linha do briefing — o resto do briefing NÃO sai daqui), o texto para editar
-- e o original.
--
-- O texto para editar é a última versão salva por ESTE link, quando há. Quem
-- volta ao link no dia seguinte continua de onde parou, e não do zero.
create or replace function roteiro_por_link(token_do_link text)
returns table (
  titulo text,
  roteiro text,
  original text,
  versoes integer,
  ultima_em timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  o_link roteiro_links%rowtype;
  o_item calendar_items%rowtype;
begin
  select * into o_link from roteiro_links l
   where l.token = token_do_link and l.revogado_em is null;
  -- Token errado e link revogado respondem igual: quem está chutando não
  -- deve descobrir que acertou um link que já existiu.
  if not found then
    raise exception 'link inválido ou revogado' using errcode = '28000';
  end if;

  select * into o_item from calendar_items i where i.id = o_link.calendar_item_id;

  return query
  select
    coalesce(nullif(trim(split_part(ltrim(coalesce(o_item.notas, ''), E' \n\r\t'), E'\n', 1)), ''), 'Roteiro'),
    coalesce(
      (select v.roteiro from roteiro_versoes v
        where v.link_id = o_link.id and v.origem = 'link'
        order by v.criado_em desc limit 1),
      coalesce(o_item.roteiro, '')
    ),
    coalesce(o_item.roteiro, ''),
    (select count(*)::integer from roteiro_versoes v where v.link_id = o_link.id and v.origem = 'link'),
    (select max(v.criado_em) from roteiro_versoes v where v.link_id = o_link.id and v.origem = 'link');
end;
$$;

-- ---------------------------------------------------------------------------
-- Salvar uma versão pelo link
-- ---------------------------------------------------------------------------
create or replace function salvar_versao_por_link(
  token_do_link text,
  novo_roteiro text,
  nome_do_autor text default ''
)
returns timestamptz
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  o_link roteiro_links%rowtype;
  a_ultima roteiro_versoes%rowtype;
  quantas integer;
  quando timestamptz;
begin
  select * into o_link from roteiro_links l
   where l.token = token_do_link and l.revogado_em is null;
  if not found then
    raise exception 'link inválido ou revogado' using errcode = '28000';
  end if;

  if novo_roteiro is null or length(trim(novo_roteiro)) = 0 then
    raise exception 'o roteiro está vazio' using errcode = '22023';
  end if;

  /*
   * Dois limites, porque esta função é chamada por quem não está logado.
   *
   * Tamanho: um roteiro de dez minutos de fala tem uns 9 mil caracteres;
   * 50 mil é folga de sobra e impede que o link vire depósito de arquivo.
   *
   * Quantidade: 200 versões por link. Uma pessoa revisando não chega perto
   * disso; um script rodando em laço chega em segundos, e para aqui.
   */
  if length(novo_roteiro) > 50000 then
    raise exception 'o roteiro passou do tamanho máximo' using errcode = '22001';
  end if;

  select count(*) into quantas from roteiro_versoes v
   where v.link_id = o_link.id and v.origem = 'link';
  if quantas >= 200 then
    raise exception 'este link atingiu o limite de versões' using errcode = '54000';
  end if;

  -- Salvar duas vezes o mesmo texto não cria duas versões iguais: devolve a
  -- que já existe. O botão de salvar pode ser apertado sem medo.
  select * into a_ultima from roteiro_versoes v
   where v.link_id = o_link.id and v.origem = 'link'
   order by v.criado_em desc limit 1;
  if found and a_ultima.roteiro = novo_roteiro then
    return a_ultima.criado_em;
  end if;

  insert into roteiro_versoes (user_id, calendar_item_id, link_id, origem, roteiro, autor)
  values (
    o_link.user_id,
    o_link.calendar_item_id,
    o_link.id,
    'link',
    novo_roteiro,
    left(trim(coalesce(nome_do_autor, '')), 80)
  )
  returning criado_em into quando;

  return quando;
end;
$$;

-- As duas conferem o token por conta própria. É por isso que `anon` pode
-- chamá-las: a porta é a função, não a tabela.
grant execute on function roteiro_por_link(text) to anon, authenticated;
grant execute on function salvar_versao_por_link(text, text, text) to anon, authenticated;

comment on table roteiro_links is
  'Links públicos para editar um roteiro. O anônimo nunca lê esta tabela: '
  'entra pelas funções roteiro_por_link e salvar_versao_por_link.';
comment on table roteiro_versoes is
  'Versões de um roteiro: as salvas pelo link (origem = link) e o original '
  'guardado quando ele adota uma delas (origem = original).';


-- ==========================================================================
-- 20260914002500_notas_da_comunidade.sql
-- ==========================================================================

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
