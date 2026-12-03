import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/hooks/queryKeys'
import { useAuth } from '@/components/auth/AuthProvider'
import type { RoteiroLinkRow, RoteiroPorLink, RoteiroVersaoRow } from '@/types/database'

/**
 * As tabelas do link ainda não existem neste banco.
 *
 * O erro cru do PostgREST fala em "schema cache", que não diz a ninguém o que
 * fazer. A tradução diz — e o resto da gaveta continua funcionando.
 */
function erroDeMigracaoAusente(erro: { message?: string; code?: string }): Error | null {
  const texto = erro.message ?? ''
  const falta =
    erro.code === 'PGRST205' ||
    erro.code === 'PGRST202' ||
    erro.code === '42P01' ||
    (/roteiro_(links|versoes)|roteiro_por_link|salvar_versao_por_link/.test(texto) &&
      /schema cache|does not exist/i.test(texto))
  if (!falta) return null
  return new Error(
    'Falta rodar no Supabase a migração dos links de roteiro ' +
      '(supabase/migrations/20260914002400_links_de_roteiro.sql).',
  )
}

/** O endereço que ele manda para a outra pessoa. */
export function enderecoDoLink(token: string): string {
  return `${window.location.origin}/roteiro/${token}`
}

// ---------------------------------------------------------------------------
// Do lado dele, logado
// ---------------------------------------------------------------------------

/** O link ATIVO de um roteiro, ou `null` quando não há. */
export function useLinkDoRoteiro(itemId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: queryKeys.roteiroLink(itemId),
    enabled: Boolean(user),
    // Tabela ausente não se resolve tentando de novo.
    retry: false,
    queryFn: async (): Promise<RoteiroLinkRow | null> => {
      const { data, error } = await supabase
        .from('roteiro_links')
        .select('*')
        .eq('calendar_item_id', itemId)
        .is('revogado_em', null)
        .maybeSingle<RoteiroLinkRow>()
      if (error) throw erroDeMigracaoAusente(error) ?? error
      return data ?? null
    },
  })
}

export function useCriarLinkDoRoteiro() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (itemId: string): Promise<RoteiroLinkRow> => {
      // O token nasce no banco, pelo default da coluna: o navegador não
      // escolhe a chave, só recebe a que foi sorteada.
      const { data, error } = await supabase
        .from('roteiro_links')
        .insert({ user_id: user!.id, calendar_item_id: itemId })
        .select('*')
        .single<RoteiroLinkRow>()
      if (error) throw erroDeMigracaoAusente(error) ?? error
      return data
    },
    onSuccess: (link) => {
      queryClient.setQueryData(queryKeys.roteiroLink(link.calendar_item_id), link)
    },
  })
}

export function useRevogarLinkDoRoteiro() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (link: RoteiroLinkRow) => {
      // `.select('id')` pelo mesmo motivo do resto do projeto: um UPDATE que
      // não acerta linha nenhuma volta SEM erro — e a tela diria "revogado"
      // para um link que continua abrindo.
      const { data, error } = await supabase
        .from('roteiro_links')
        .update({ revogado_em: new Date().toISOString() })
        .eq('id', link.id)
        .select('id')
      if (error) throw erroDeMigracaoAusente(error) ?? error
      if (!data || data.length === 0) {
        throw new Error('O banco não revogou o link. Recarregue a página e tente de novo.')
      }
    },
    onSuccess: (_resultado, link) => {
      queryClient.setQueryData(queryKeys.roteiroLink(link.calendar_item_id), null)
    },
  })
}

/** As versões de um roteiro, da mais nova para a mais antiga. */
export function useVersoesDoRoteiro(itemId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: queryKeys.roteiroVersoes(itemId),
    enabled: Boolean(user),
    retry: false,
    queryFn: async (): Promise<RoteiroVersaoRow[]> => {
      const { data, error } = await supabase
        .from('roteiro_versoes')
        .select('*')
        .eq('calendar_item_id', itemId)
        .order('criado_em', { ascending: false })
      if (error) throw erroDeMigracaoAusente(error) ?? error
      return (data ?? []) as RoteiroVersaoRow[]
    },
  })
}

/**
 * Passa a usar uma versão recebida como o roteiro do item.
 *
 * Em dois passos, e nesta ordem: primeiro guarda o roteiro que está no item
 * (como versão de origem `original`), depois grava o novo. Na ordem inversa,
 * uma falha no meio deixaria o item com o texto novo e o antigo perdido — que
 * é o único resultado que esta função existe para impedir.
 */
export function useUsarVersaoDoRoteiro() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      itemId,
      roteiroAtual,
      versao,
    }: {
      itemId: string
      roteiroAtual: string
      versao: RoteiroVersaoRow
    }) => {
      if (roteiroAtual.trim() && roteiroAtual !== versao.roteiro) {
        const { error: erroAoGuardar } = await supabase.from('roteiro_versoes').insert({
          user_id: user!.id,
          calendar_item_id: itemId,
          origem: 'original',
          roteiro: roteiroAtual,
        })
        if (erroAoGuardar) throw erroDeMigracaoAusente(erroAoGuardar) ?? erroAoGuardar
      }

      const { data, error } = await supabase
        .from('calendar_items')
        .update({ roteiro: versao.roteiro })
        .eq('id', itemId)
        .select('id')
      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('O banco não alterou o roteiro. Recarregue a página e tente de novo.')
      }
    },
    onSuccess: (_resultado, { itemId }) => {
      void queryClient.invalidateQueries({ queryKey: ['calendar-items'] })
      void queryClient.invalidateQueries({ queryKey: queryKeys.roteiroVersoes(itemId) })
    },
  })
}

// ---------------------------------------------------------------------------
// Do lado de quem recebe o link, sem login
// ---------------------------------------------------------------------------

/** Mensagem para quem abriu um link que não vale. */
export const LINK_INVALIDO = 'Este link não existe ou foi desativado por quem o enviou.'

function erroDoLink(erro: { message?: string; code?: string }): Error {
  const texto = erro.message ?? ''
  if (/inválido ou revogado/.test(texto) || erro.code === '28000') return new Error(LINK_INVALIDO)
  if (/vazio/.test(texto)) return new Error('O roteiro está vazio. Escreva algo antes de salvar.')
  if (/tamanho máximo/.test(texto)) return new Error('O roteiro ficou grande demais para salvar.')
  if (/limite de versões/.test(texto)) {
    return new Error('Este link já recebeu versões demais. Peça um link novo a quem o enviou.')
  }
  return erroDeMigracaoAusente(erro) ?? new Error(texto || 'Não foi possível concluir.')
}

export function useRoteiroPublico(token: string | undefined) {
  return useQuery({
    queryKey: queryKeys.roteiroPublico(token ?? 'nenhum'),
    enabled: Boolean(token),
    retry: false,
    /*
     * Sempre do banco ao abrir, nunca da memória.
     *
     * Guardar a resposta faria a página mostrar um roteiro velho a quem volta
     * a ela — e, pior, continuar abrindo um link que já foi desativado. Sem
     * cache (`gcTime: 0`), cada abertura pergunta ao banco se o link vale.
     *
     * O contrário também é proibido: buscar de novo com a página ABERTA (ao
     * voltar para a aba, ao reconectar) trocaria o texto por baixo de quem
     * está digitando.
     */
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async (): Promise<RoteiroPorLink> => {
      const { data, error } = await supabase.rpc('roteiro_por_link', {
        token_do_link: token as string,
      })
      if (error) throw erroDoLink(error)
      const linha = (Array.isArray(data) ? data[0] : data) as RoteiroPorLink | undefined
      if (!linha) throw new Error(LINK_INVALIDO)
      return linha
    },
  })
}

export function useSalvarVersaoPublica(token: string | undefined) {
  return useMutation({
    mutationFn: async ({ roteiro, autor }: { roteiro: string; autor: string }): Promise<string> => {
      const { data, error } = await supabase.rpc('salvar_versao_por_link', {
        token_do_link: token as string,
        novo_roteiro: roteiro,
        nome_do_autor: autor,
      })
      if (error) throw erroDoLink(error)
      return data as string
    },
  })
}
