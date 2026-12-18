import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { queryKeys } from '@/hooks/queryKeys'
import { useAuth } from '@/components/auth/AuthProvider'
import type { ComunidadeFaladoRow, ComunidadeNotaRow } from '@/types/database'

type Falado = Pick<ComunidadeFaladoRow, 'data' | 'subtema_id'>

/**
 * Uma tabela da aba Comunidade ainda não existe neste banco.
 *
 * O erro cru do PostgREST é "Could not find the table 'public.comunidade_falados'
 * in the schema cache", que não diz a ninguém o que fazer. A tradução diz.
 */
const MIGRACAO = {
  comunidade_falados: {
    arquivo: '20260914002300_comunidade.sql',
    consequencia: 'A pauta aparece normalmente; só o "Falei sobre esse tema" depende dela.',
  },
  comunidade_notas: {
    arquivo: '20260914002500_notas_da_comunidade.sql',
    consequencia:
      'O que você escrever fica guardado só neste aparelho até a migração ser rodada.',
  },
} as const

function erroDeTabelaAusente(
  erro: { message?: string; code?: string },
  tabela: keyof typeof MIGRACAO = 'comunidade_falados',
): Error | null {
  const texto = erro.message ?? ''
  const falta =
    erro.code === 'PGRST205' ||
    erro.code === '42P01' ||
    (texto.includes(tabela) && /schema cache|does not exist/i.test(texto))
  if (!falta) return null
  const { arquivo, consequencia } = MIGRACAO[tabela]
  return new Error(
    `Falta rodar no Supabase a migração da aba Comunidade (supabase/migrations/${arquivo}). ${consequencia}`,
  )
}

/**
 * Todos os dias já marcados, de uma vez.
 *
 * Sem recorte por semana, de propósito. São no máximo 365 linhas curtas por
 * ano, e ter todas na mão é o que permite dizer "você já falou disto em 02/09"
 * quando o tema volta no ciclo seguinte — sem uma segunda busca por subtema.
 */
export function useTemasFalados() {
  const { user } = useAuth()

  return useQuery({
    queryKey: queryKeys.comunidadeFalados(),
    enabled: Boolean(user),
    // Tabela ausente não se resolve tentando de novo.
    retry: false,
    queryFn: async (): Promise<Falado[]> => {
      const { data, error } = await supabase
        .from('comunidade_falados')
        .select('data, subtema_id')
        .order('data', { ascending: false })
      if (error) throw erroDeTabelaAusente(error) ?? error
      return (data ?? []) as Falado[]
    },
  })
}

/**
 * Marca ou desmarca um dia.
 *
 * Otimista: o check responde no toque. Ele marca de dentro do grupo, no
 * celular, entre uma mensagem e outra — esperar a ida e volta do banco para o
 * quadradinho mudar faria o gesto parecer que não pegou, e o segundo toque
 * desfaria o primeiro.
 */
export function useMarcarFalado() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const chave = queryKeys.comunidadeFalados()

  return useMutation({
    mutationFn: async ({
      data,
      subtemaId,
      falado,
    }: {
      data: string
      subtemaId: string
      falado: boolean
    }) => {
      if (falado) {
        const { error } = await supabase
          .from('comunidade_falados')
          .insert({ user_id: user!.id, data, subtema_id: subtemaId })
        // 23505 = o dia já estava marcado (dois toques, ou outra aba). O
        // resultado que ele queria já é verdade: não é erro.
        if (error && error.code !== '23505') throw erroDeTabelaAusente(error) ?? error
        return
      }
      const { error } = await supabase.from('comunidade_falados').delete().eq('data', data)
      if (error) throw erroDeTabelaAusente(error) ?? error
    },
    onMutate: async ({ data, subtemaId, falado }) => {
      await queryClient.cancelQueries({ queryKey: chave })
      const antes = queryClient.getQueryData<Falado[]>(chave)
      queryClient.setQueryData<Falado[]>(chave, (atual = []) => {
        const semODia = atual.filter((linha) => linha.data !== data)
        return falado ? [{ data, subtema_id: subtemaId }, ...semODia] : semODia
      })
      return { antes }
    },
    // Falhou: o check volta para onde estava. Um check que fica marcado sem
    // ter sido gravado é pior do que um que não marca.
    onError: (_erro, _variaveis, contexto) => {
      /*
       * `?? []`, e não só `contexto?.antes`.
       *
       * Quando a busca nunca deu certo (tabela ausente), não havia dado
       * nenhum antes do toque — `antes` é `undefined`. E `setQueryData` com
       * `undefined` não faz nada: o check otimista ficaria marcado para
       * sempre, dizendo "falei" sobre um dia que o banco recusou.
       */
      queryClient.setQueryData(chave, contexto?.antes ?? [])
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: chave })
    },
  })
}

type Nota = Pick<ComunidadeNotaRow, 'assunto_id' | 'texto' | 'atualizado_em'>

/**
 * As notas de todos os assuntos, de uma vez.
 *
 * Uma busca só, e não uma por assunto: a página precisa saber, para cada uma
 * das 21 linhas da semana, se ali já existe roteiro escrito — é isso que
 * acende o botão. E quando ele abre o bloco, o texto já está na mão.
 */
export function useNotasDaComunidade() {
  const { user } = useAuth()

  return useQuery({
    queryKey: queryKeys.comunidadeNotas(),
    enabled: Boolean(user),
    retry: false,
    queryFn: async (): Promise<Nota[]> => {
      const { data, error } = await supabase
        .from('comunidade_notas')
        .select('assunto_id, texto, atualizado_em')
      if (error) throw erroDeTabelaAusente(error, 'comunidade_notas') ?? error
      return (data ?? []) as Nota[]
    },
  })
}

/**
 * Grava a nota de um assunto.
 *
 * Texto vazio apaga a linha: uma nota em branco deixaria o botão aceso
 * dizendo "tem roteiro aqui" sobre um assunto que não tem nada escrito.
 *
 * Não invalida a busca depois de gravar. Ele continua digitando enquanto o
 * salvamento vai e volta, e buscar de novo traria o texto de um segundo atrás
 * para competir com o que está na tela. O cache é atualizado na mão.
 */
export function useSalvarNotaDaComunidade() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const chave = queryKeys.comunidadeNotas()

  return useMutation({
    mutationFn: async ({ assuntoId, texto }: { assuntoId: string; texto: string }) => {
      const atualizado_em = new Date().toISOString()
      if (!texto.trim()) {
        const { error } = await supabase
          .from('comunidade_notas')
          .delete()
          .eq('assunto_id', assuntoId)
        if (error) throw erroDeTabelaAusente(error, 'comunidade_notas') ?? error
        return { assuntoId, texto: '', atualizado_em }
      }
      const { error } = await supabase
        .from('comunidade_notas')
        .upsert(
          { user_id: user!.id, assunto_id: assuntoId, texto, atualizado_em },
          { onConflict: 'user_id,assunto_id' },
        )
      if (error) throw erroDeTabelaAusente(error, 'comunidade_notas') ?? error
      return { assuntoId, texto, atualizado_em }
    },
    onSuccess: ({ assuntoId, texto, atualizado_em }) => {
      queryClient.setQueryData<Nota[]>(chave, (atual = []) => {
        const semEsta = atual.filter((nota) => nota.assunto_id !== assuntoId)
        return texto ? [...semEsta, { assunto_id: assuntoId, texto, atualizado_em }] : semEsta
      })
    },
  })
}
