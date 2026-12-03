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
