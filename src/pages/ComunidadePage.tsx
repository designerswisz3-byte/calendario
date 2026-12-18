import * as React from 'react'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  NotebookPen,
  Repeat,
  Plus,
  TriangleAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/components/ui/use-toast'
import {
  CORINGAS,
  DINAMICAS,
  EXPLICACAO_DE_IMPORTANCIA,
  FORMATO_DO_POST,
  INICIO_DO_GRUPO,
  PILARES,
  PONTOS_DE_ATENCAO,
  ROTULO_DE_IMPORTANCIA,
  assuntoPorId,
  ideiasDoDia,
  dinamicasDoDia,
  ganchoDaSemana,
  pilarDoDia,
  segundaDaSemana,
  somarDias,
  type AssuntoDoDia,
  type Importancia,
} from '@/lib/comunidade'
import { formatShortDate, todayKey } from '@/lib/date'
import { errorMessage } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { NotasDoAssunto } from '@/components/comunidade/NotasDoAssunto'
import { useMarcarFalado, useNotasDaComunidade, useTemasFalados } from '@/hooks/useComunidade'
import { contarPalavras } from '@/lib/texto'

const DIA_DA_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
/** Pelo getUTCDay: domingo = 0. */
const NOME_DO_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/** "24 a 30 de novembro" ou "30 de novembro a 6 de dezembro". */
function intervaloDaSemana(segunda: string): string {
  const domingo = somarDias(segunda, 6)
  const [, mesA, diaA] = segunda.split('-').map(Number)
  const [, mesB, diaB] = domingo.split('-').map(Number)
  return mesA === mesB
    ? `${diaA} a ${diaB} de ${MESES[mesB - 1]}`
    : `${diaA} de ${MESES[mesA - 1]} a ${diaB} de ${MESES[mesB - 1]}`
}

/*
 * A importância em três degraus, do mais forte para o mais discreto.
 *
 * Um degrau só de cor — e não vermelho, amarelo, verde — porque aqui não há
 * "ruim": o assunto médio também vale ser falado. O que muda é o peso, e peso
 * se lê em intensidade.
 */
const ESTILO_DA_IMPORTANCIA: Record<Importancia, string> = {
  5: 'border-transparent bg-primary text-primary-foreground',
  4: 'border-primary/30 bg-primary/10 text-primary',
  3: 'border-border bg-transparent text-muted-foreground',
}

function SeloDeImportancia({ nivel }: { nivel: Importancia }) {
  return (
    <span
      title={EXPLICACAO_DE_IMPORTANCIA[nivel]}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-medium leading-tight',
        ESTILO_DA_IMPORTANCIA[nivel],
      )}
    >
      {/* Três pontos: o nível também se lê sem depender da cor. */}
      <span className="flex items-center gap-0.5" aria-hidden>
        {[3, 4, 5].map((degrau) => (
          <span
            key={degrau}
            className={cn('h-1 w-1 rounded-full bg-current', degrau > nivel && 'opacity-25')}
          />
        ))}
      </span>
      <span>
        <span className="sr-only">Importância: </span>
        {ROTULO_DE_IMPORTANCIA[nivel]}
      </span>
    </span>
  )
}

function Rotulo({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </p>
  )
}

/** Uma linha da lista de troca de assunto. */
function OpcaoDeAssunto({
  codigo,
  titulo,
  detalhe,
  recorrente,
  atual,
  ultimaVez,
  onEscolher,
}: {
  codigo?: string
  titulo: string
  detalhe?: string
  recorrente?: boolean
  atual: boolean
  ultimaVez?: string
  onEscolher: () => void
}) {
  return (
    <button
      type="button"
      onClick={onEscolher}
      aria-pressed={atual}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        atual
          ? 'border-primary bg-primary/10'
          : 'border-border/60 hover:border-primary/40 hover:bg-foreground/[0.03]',
      )}
    >
      {codigo && (
        <span className="mt-0.5 w-8 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
          {codigo}
        </span>
      )}
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block font-medium leading-snug">
          {titulo}
          {recorrente && (
            <Repeat
              className="ml-1.5 inline h-3 w-3 text-muted-foreground"
              aria-label="Recorrente"
            />
          )}
        </span>
        {detalhe && <span className="block text-xs text-muted-foreground">{detalhe}</span>}
        {ultimaVez && (
          <span className="block text-xs text-primary">
            Falado em {formatShortDate(ultimaVez)}
          </span>
        )}
      </span>
      {atual && <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />}
    </button>
  )
}

/**
 * Uma ideia de assunto, fechada numa linha que abre ao toque.
 *
 * ----------------------------------------------------------------------------
 * Por que fechada
 * ----------------------------------------------------------------------------
 * São três ideias por dia, e cada uma tem tópicos, prova e pergunta. Abertas,
 * as três fariam do dia uma página inteira, e da semana, vinte e uma. Fechada,
 * a ideia é uma linha: dá para bater o olho nas três, ver qual pesa mais e
 * abrir só a que interessa.
 *
 * O cabeçalho é um botão de verdade (`aria-expanded`), e não um `<details>`:
 * quem controla o que está aberto é a página, que precisa abrir a ideia
 * sozinha quando ela acaba de ser escolhida na lista de coringas.
 */
function IdeiaDoDia({
  ideia,
  aberta,
  falada,
  escolhida,
  jaFalouEm,
  palavrasNasNotas,
  onAlternar,
  onMarcar,
  onCopiar,
  onNotas,
}: {
  ideia: AssuntoDoDia
  aberta: boolean
  /** É esta a ideia marcada como falada neste dia. */
  falada: boolean
  /** Não veio das três da pauta: ele a trouxe da lista do pilar ou dos coringas. */
  escolhida: boolean
  /** A data, se já foi falada em OUTRO dia. */
  jaFalouEm: string | null
  /** Quantas palavras ele já escreveu nas notas deste assunto. Zero = sem notas. */
  palavrasNasNotas: number
  onAlternar: () => void
  onMarcar: () => void
  onCopiar: () => void
  onNotas: () => void
}) {
  const idDoPainel = React.useId()
  const detalhe = [
    ideia.origem === 'pilar' ? ideia.tema : ideia.grupo,
    escolhida && ideia.origem === 'pilar' ? 'escolhido por você' : null,
  ].filter(Boolean)
  const temNotas = palavrasNasNotas > 0
  const dicaDasNotas = temNotas
    ? `Abrir as notas deste assunto (${palavrasNasNotas} ${palavrasNasNotas === 1 ? 'palavra' : 'palavras'})`
    : 'Escrever notas: o roteiro do que você vai falar'

  return (
    <div
      data-ideia={ideia.id}
      className={cn(
        'overflow-hidden rounded-lg border transition-colors',
        falada ? 'border-primary/50 bg-primary/[0.06]' : 'border-border/70 bg-background/40',
      )}
    >
      {/*
        O cabeçalho são dois botões lado a lado, e não um dentro do outro: a
        linha abre e fecha a ideia, e o das notas abre a folha. Assim as notas
        ficam a um toque, com a ideia aberta ou fechada.
      */}
      <div className="flex items-start">
        <button
          type="button"
          aria-expanded={aberta}
          aria-controls={idDoPainel}
          onClick={onAlternar}
          className="flex min-w-0 flex-1 items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-foreground/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <ChevronRight
            className={cn(
              'mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
              aberta && 'rotate-90',
            )}
            aria-hidden
          />
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="block text-sm font-semibold leading-snug sm:text-[0.95rem]" data-assunto>
              {ideia.assunto}
            </span>
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
              <span>{detalhe.join(' · ')}</span>
              {ideia.recorrente && (
                <span
                  className="inline-flex items-center gap-1"
                  title="O dado muda toda semana, então o assunto se renova sozinho."
                >
                  <Repeat className="h-3 w-3" aria-hidden />
                  recorrente
                </span>
              )}
              {jaFalouEm && <span className="text-primary">já falado em {formatShortDate(jaFalouEm)}</span>}
            </span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-1.5">
            {falada && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[0.7rem] font-medium text-primary-foreground">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                Falado
              </span>
            )}
            {ideia.importancia ? (
              <SeloDeImportancia nivel={ideia.importancia} />
            ) : (
              <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[0.7rem] font-medium text-amber-700 dark:text-amber-300">
                Coringa
              </span>
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={onNotas}
          aria-haspopup="dialog"
          aria-label={dicaDasNotas}
          title={dicaDasNotas}
          data-botao-de-notas
          data-tem-notas={temNotas || undefined}
          className={cn(
            'relative my-2 mr-2 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            temNotas
              ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15'
              : 'border-border/70 text-muted-foreground hover:border-primary/40 hover:text-foreground',
          )}
        >
          <NotebookPen className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden sm:inline">Notas</span>
          {/* No celular o botão é só o ícone: o ponto diz que ali já tem texto. */}
          {temNotas && (
            <span
              className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-primary sm:hidden"
              aria-hidden
            />
          )}
        </button>
      </div>

      {aberta && (
        <div id={idDoPainel} className="space-y-3 border-t border-border/60 px-3 py-3 sm:pl-[2.375rem]">
          {/*
            O que falar vem antes da prova e da pergunta, na ordem em que ele
            monta o post: primeiro decide o que vai dizer, depois separa o que
            mostrar, e fecha com a pergunta.

            São pontos curtos de propósito. Um parágrafo pronto seria lido em
            voz alta e soaria como texto de outra pessoa; o tópico só lembra o
            caminho, e as palavras são dele.
          */}
          {ideia.topicos.length > 0 && (
            <div className="space-y-1" data-topicos>
              <Rotulo>O que falar</Rotulo>
              <ul className="space-y-1 text-sm leading-relaxed">
                {ideia.topicos.map((topico) => (
                  <li key={topico} className="flex gap-2">
                    <span
                      className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-primary/70"
                      aria-hidden
                    />
                    <span>{topico}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1">
            <Rotulo>{ideia.origem === 'coringa' ? 'Ângulo do post' : 'Prova para trazer'}</Rotulo>
            <p className="text-sm leading-relaxed">{ideia.prova}</p>
          </div>

          <div className="space-y-1">
            <Rotulo>Pergunta pro grupo</Rotulo>
            <div className="flex items-start gap-2 rounded-lg bg-foreground/[0.04] px-3 py-2">
              <p className="min-w-0 flex-1 text-sm leading-relaxed">{ideia.pergunta}</p>
              <button
                type="button"
                onClick={onCopiar}
                aria-label="Copiar a pergunta"
                title="Copiar a pergunta"
                className="mt-0.5 shrink-0 rounded p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="checkbox"
              aria-checked={falada}
              onClick={onMarcar}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                falada
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background/60 text-foreground hover:border-primary/50',
              )}
            >
              <span
                className={cn(
                  'flex h-4 w-4 items-center justify-center rounded border',
                  falada ? 'border-primary-foreground/60' : 'border-muted-foreground/50',
                )}
                aria-hidden
              >
                {falada && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              Falei sobre esse tema
            </button>
            {/*
              O mesmo botão do cabeçalho, com o nome por extenso. Depois de ler
              os tópicos é aqui que o olho está, e é aqui que dá vontade de
              escrever.
            */}
            <button
              type="button"
              onClick={onNotas}
              aria-haspopup="dialog"
              data-notas-por-extenso
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                temNotas
                  ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15'
                  : 'border-border bg-background/60 text-foreground hover:border-primary/50',
              )}
            >
              <NotebookPen className="h-4 w-4" aria-hidden />
              {temNotas ? `Abrir notas · ${palavrasNasNotas} palavras` : 'Escrever notas'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ComunidadePage() {
  const hoje = todayKey()
  /*
   * A semana em tela é guardada pela SEGUNDA-FEIRA dela.
   *
   * Avançar e voltar somam e tiram sete dias de uma data que já é segunda —
   * sem recalcular "em que semana estou" a cada clique, que é onde nasceriam
   * os erros de virada de mês e de ano.
   */
  const [segunda, setSegunda] = React.useState(() => segundaDaSemana(hoje))
  /*
   * O assunto que ele trouxe de fora das três ideias, para um dia.
   *
   * Fica só nesta tela, de propósito: enquanto não foi marcado como falado, é
   * intenção, não registro. O que vai para o banco é o assunto em que ele
   * marca "falei".
   */
  const [extras, setExtras] = React.useState<Record<string, string>>({})
  /** As ideias abertas, por `data|id`. Várias podem estar abertas ao mesmo tempo. */
  const [abertas, setAbertas] = React.useState<Set<string>>(() => new Set())
  const [escolhendo, setEscolhendo] = React.useState<string | null>(null)

  /** O assunto cujo bloco de notas está aberto. */
  const [notasDe, setNotasDe] = React.useState<string | null>(null)

  const { data: falados = [], error: erroDosFalados } = useTemasFalados()
  const marcar = useMarcarFalado()
  const {
    data: notas = [],
    error: erroDasNotas,
    isLoading: carregandoNotas,
  } = useNotasDaComunidade()
  /*
   * A nota é do ASSUNTO, não do dia: o mesmo assunto volta em outras semanas,
   * e o roteiro escrito da primeira vez é o que ele quer achar na segunda.
   */
  const notaDoAssunto = React.useMemo(
    () => new Map(notas.map((nota) => [nota.assunto_id, nota.texto])),
    [notas],
  )
  const assuntoDasNotas = notasDe ? assuntoPorId(notasDe) : undefined

  const estaSemana = segunda === segundaDaSemana(hoje)
  const gancho = ganchoDaSemana(segunda)

  const faladoNoDia = React.useMemo(
    () => new Map(falados.map((f) => [f.data, f.subtema_id])),
    [falados],
  )
  /*
   * A última vez que cada assunto foi falado.
   *
   * As filas de cada pilar recomeçam, e a mesma ideia volta em outras
   * semanas. Saber que ela já foi falada — e quando — muda a escolha do dia:
   * pegar uma das outras duas, ou aprofundar em vez de repetir a abertura.
   */
  const ultimaVezDoAssunto = React.useMemo(() => {
    const mapa = new Map<string, string>()
    for (const linha of falados) {
      const anterior = mapa.get(linha.subtema_id)
      if (!anterior || linha.data > anterior) mapa.set(linha.subtema_id, linha.data)
    }
    return mapa
  }, [falados])

  const dias = Array.from({ length: 7 }, (_, indice) => {
    const data = somarDias(segunda, indice)
    const daPauta = ideiasDoDia(data)
    const gravado = faladoNoDia.get(data)
    /*
     * O que entra ALÉM das três ideias: o assunto gravado, quando não é uma
     * delas (um coringa, outro do pilar), e o que ele acabou de escolher na
     * lista. Vêm no topo — são a exceção do dia, e é para elas que ele vai
     * olhar.
     */
    const deFora: AssuntoDoDia[] = []
    for (const id of [gravado, extras[data]]) {
      if (!id || daPauta.some((ideia) => ideia.id === id) || deFora.some((i) => i.id === id)) continue
      const assunto = assuntoPorId(id)
      if (assunto) deFora.push(assunto)
    }
    const ideias = [...deFora, ...daPauta]
    return {
      data,
      indice,
      daPauta,
      deFora,
      ideias,
      gravado,
      falado: gravado !== undefined,
      /*
       * Dia marcado com um assunto que o banco de temas não conhece mais —
       * marcado numa pauta anterior, ou de um assunto retirado do documento.
       * O dia continua valendo como falado; só não há linha para mostrar.
       */
      gravadoSemAssunto: gravado !== undefined && !ideias.some((ideia) => ideia.id === gravado),
    }
  })

  const comPauta = dias.filter((dia) => dia.daPauta.length > 0)
  const feitosNaSemana = comPauta.filter((dia) => dia.falado).length
  const temLargada = dias.some((dia) => dia.daPauta.some((ideia) => ideia.origem === 'largada'))

  function alternarAberta(data: string, id: string) {
    setAbertas((atual) => {
      const proximo = new Set(atual)
      const chave = `${data}|${id}`
      if (proximo.has(chave)) proximo.delete(chave)
      else proximo.add(chave)
      return proximo
    })
  }

  /*
   * Um dia tem UM assunto falado.
   *
   * Marcar a ideia que já está marcada desmarca. Marcar outra troca o
   * registro — ele postou sobre uma coisa só, e o grupo viu uma coisa só.
   */
  async function marcarIdeia(data: string, id: string, gravado: string | undefined) {
    try {
      if (gravado === id) {
        await marcar.mutateAsync({ data, subtemaId: id, falado: false })
        return
      }
      if (gravado !== undefined) await marcar.mutateAsync({ data, subtemaId: id, falado: false })
      await marcar.mutateAsync({ data, subtemaId: id, falado: true })
    } catch (erro) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível marcar',
        description: errorMessage(erro),
      })
    }
  }

  async function desmarcarDia(data: string, gravado: string) {
    try {
      await marcar.mutateAsync({ data, subtemaId: gravado, falado: false })
    } catch (erro) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível desmarcar',
        description: errorMessage(erro),
      })
    }
  }

  /** Traz para o dia um assunto de fora das três ideias — e já o abre. */
  function trazerParaODia(data: string, id: string) {
    setEscolhendo(null)
    const dia = dias.find((d) => d.data === data)
    if (!dia) return
    if (!dia.daPauta.some((ideia) => ideia.id === id)) {
      setExtras((atual) => ({ ...atual, [data]: id }))
    }
    // Aberta de saída: quem escolheu um assunto na lista quer ler esse assunto.
    setAbertas((atual) => new Set(atual).add(`${data}|${id}`))
  }

  async function copiar(pergunta: string) {
    try {
      await navigator.clipboard.writeText(pergunta)
      toast({ variant: 'success', title: 'Pergunta copiada' })
    } catch {
      toast({
        variant: 'destructive',
        title: 'Não foi possível copiar',
        description: 'Selecione o texto e copie manualmente.',
      })
    }
  }

  const diaEscolhendo = dias.find((dia) => dia.data === escolhendo) ?? null
  const pilarEscolhendo = diaEscolhendo ? pilarDoDia(diaEscolhendo.data) : null

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Comunidade</h1>
          <p className="text-sm text-muted-foreground">
            Um pilar por dia da semana, três ideias de assunto por dia para o grupo de WhatsApp.
          </p>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSegunda((atual) => somarDias(atual, -7))}
            aria-label="Semana anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span
            className="min-w-[11rem] text-center text-sm font-medium tabular-nums"
            aria-live="polite"
            data-intervalo
          >
            {intervaloDaSemana(segunda)}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSegunda((atual) => somarDias(atual, 7))}
            aria-label="Próxima semana"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="ml-1"
            onClick={() => setSegunda(segundaDaSemana(hoje))}
            disabled={estaSemana}
          >
            Hoje
          </Button>
        </div>
      </header>

      {erroDosFalados && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>{errorMessage(erroDosFalados)}</p>
        </div>
      )}

      {/* ---------- A semana ---------- */}
      <Card className="space-y-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Rotulo>{temLargada ? 'Sequência de largada · semana da Black Friday' : 'Semana'}</Rotulo>
          {comPauta.length > 0 && (
            <p className="text-xs tabular-nums text-muted-foreground" data-progresso>
              {feitosNaSemana} de {comPauta.length} dias falados
            </p>
          )}
        </div>
        {comPauta.length > 0 && (
          <div
            className="h-1.5 overflow-hidden rounded-full bg-foreground/10"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={comPauta.length}
            aria-valuenow={feitosNaSemana}
            aria-label="Dias da semana já falados"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${(feitosNaSemana / comPauta.length) * 100}%` }}
            />
          </div>
        )}
        {/*
          O gancho do mês fica na moldura da semana, e não num dia.

          Ele não é um assunto da fila: é o que está acontecendo no calendário
          de quem vende moda. Serve para ele decidir se uma das ideias do dia
          serve ou se a data comercial pede um coringa.
        */}
        {gancho && (
          <div className="space-y-1" data-gancho>
            <p className="text-sm">
              <span className="font-medium">Gancho do mês: </span>
              {gancho.gancho}
            </p>
            <p className="text-sm text-muted-foreground">{gancho.assuntos.join(' · ')}</p>
          </div>
        )}

        <details className="group rounded-lg border border-border/60 bg-foreground/[0.02]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            Como o grupo funciona
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid gap-5 border-t border-border/60 px-3 py-4 text-sm sm:grid-cols-2">
            <section className="space-y-2">
              <Rotulo>O formato de cada post</Rotulo>
              <ol className="list-decimal space-y-1 pl-5">
                {FORMATO_DO_POST.map((bloco) => (
                  <li key={bloco.nome}>
                    <span className="font-medium">{bloco.nome}</span>{' '}
                    <span className="text-muted-foreground">{bloco.detalhe}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="space-y-2">
              <Rotulo>A rotação da semana</Rotulo>
              <ul className="space-y-1">
                {[1, 2, 3, 4, 5, 6, 0].map((dia) => {
                  const pilar = PILARES.find((p) => p.dia === dia)!
                  return (
                    <li key={dia}>
                      <span className="font-medium">{NOME_DO_DIA[dia]}:</span> {pilar.nome}
                      <span className="text-muted-foreground"> — {pilar.papel}</span>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section className="space-y-2">
              <Rotulo>Antes de postar</Rotulo>
              <ul className="list-disc space-y-1.5 pl-5">
                {PONTOS_DE_ATENCAO.map((ponto) => (
                  <li key={ponto}>{ponto}</li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <Rotulo>Dinâmicas fixas</Rotulo>
              <ul className="space-y-1.5">
                {DINAMICAS.map((dinamica) => (
                  <li key={dinamica.nome}>
                    <span className="font-medium">{dinamica.nome}</span>
                    <span className="text-muted-foreground"> ({dinamica.quando.toLowerCase()})</span>
                    : {dinamica.como}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </details>
      </Card>

      {/* ---------- Os sete dias ---------- */}
      <ol className="space-y-3">
        {dias.map(({ data, indice, daPauta, deFora, ideias, gravado, falado, gravadoSemAssunto }) => {
          const ehHoje = data === hoje
          const [, , numeroDoDia] = data.split('-').map(Number)
          const dinamicas = dinamicasDoDia(data)
          const semPauta = daPauta.length === 0

          return (
            <li key={data} data-dia={data}>
              <Card
                className={cn(
                  'flex flex-col gap-4 p-4 transition-colors sm:flex-row sm:p-5',
                  ehHoje && 'ring-2 ring-primary/50',
                )}
              >
                <div className="flex shrink-0 items-center gap-3 sm:w-14 sm:flex-col sm:items-center sm:gap-1">
                  <span
                    className={cn(
                      'text-xs font-semibold uppercase tracking-wide',
                      ehHoje ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {DIA_DA_SEMANA[indice]}
                  </span>
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full text-base font-semibold tabular-nums',
                      ehHoje ? 'bg-primary text-primary-foreground' : 'bg-foreground/5',
                    )}
                  >
                    {numeroDoDia}
                  </span>
                  {ehHoje && (
                    <span className="text-[0.7rem] font-medium text-primary" data-hoje>
                      hoje
                    </span>
                  )}
                  {falado && (
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground sm:mt-1"
                      title="Dia falado"
                      data-dia-falado
                    >
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                      <span className="sr-only">Dia falado</span>
                    </span>
                  )}
                </div>

                {semPauta ? (
                  <p className="flex-1 self-center text-sm text-muted-foreground">
                    Sem pauta: o grupo começou em {formatShortDate(INICIO_DO_GRUPO)}.
                  </p>
                ) : (
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p
                        className="text-xs font-semibold uppercase tracking-wide text-primary"
                        data-pilar
                      >
                        {pilarDoDia(data).nome}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {daPauta.length} ideias, da mais para a menos relevante
                      </p>
                    </div>

                    <div className="space-y-2">
                      {ideias.map((ideia) => {
                        const ultimaVez = ultimaVezDoAssunto.get(ideia.id)
                        return (
                          <IdeiaDoDia
                            key={ideia.id}
                            ideia={ideia}
                            aberta={abertas.has(`${data}|${ideia.id}`)}
                            falada={gravado === ideia.id}
                            escolhida={deFora.includes(ideia)}
                            /*
                             * Só quando a marcação é de OUTRO dia: a de hoje é
                             * o próprio "Falado" na linha.
                             */
                            jaFalouEm={ultimaVez && ultimaVez !== data ? ultimaVez : null}
                            onAlternar={() => alternarAberta(data, ideia.id)}
                            onMarcar={() => void marcarIdeia(data, ideia.id, gravado)}
                            onCopiar={() => void copiar(ideia.pergunta)}
                            palavrasNasNotas={contarPalavras(notaDoAssunto.get(ideia.id))}
                            onNotas={() => setNotasDe(ideia.id)}
                          />
                        )
                      })}
                    </div>

                    {gravadoSemAssunto && gravado && (
                      <p className="text-xs text-muted-foreground" data-marcacao-antiga>
                        Este dia está marcado como falado, com um assunto de uma pauta anterior.{' '}
                        <button
                          type="button"
                          className="font-medium text-foreground underline-offset-2 hover:underline"
                          onClick={() => void desmarcarDia(data, gravado)}
                        >
                          Desmarcar
                        </button>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      {dinamicas.length > 0 ? (
                        <p className="text-sm text-muted-foreground" data-dinamicas>
                          <span className="font-medium text-foreground/80">Também hoje: </span>
                          {dinamicas.join(' · ')}
                        </p>
                      ) : (
                        <span />
                      )}
                      <Button variant="ghost" size="sm" onClick={() => setEscolhendo(data)}>
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        Outro assunto ou coringa
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          )
        })}
      </ol>

      {/* ---------- O bloco de notas de um assunto ---------- */}
      {assuntoDasNotas && (
        <NotasDoAssunto
          key={assuntoDasNotas.id}
          ideia={assuntoDasNotas}
          textoSalvo={notaDoAssunto.get(assuntoDasNotas.id) ?? ''}
          carregando={carregandoNotas}
          erroAoCarregar={erroDasNotas ? errorMessage(erroDasNotas) : null}
          onFechar={() => setNotasDe(null)}
        />
      )}

      {/* ---------- Trazer um assunto de fora das três ideias ---------- */}
      {diaEscolhendo && pilarEscolhendo && (
        <Dialog open onOpenChange={(aberto) => !aberto && setEscolhendo(null)}>
          <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col gap-0 p-0">
            <DialogHeader className="shrink-0 space-y-1 border-b border-border/60 px-5 py-4 text-left">
              <DialogTitle className="pr-6 text-base">
                Outro assunto para {formatShortDate(diaEscolhendo.data)}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {NOME_DO_DIA[pilarEscolhendo.dia]} é dia de {pilarEscolhendo.nome.toLowerCase()}. Escolha
                qualquer assunto do pilar — ou um coringa, se algo aconteceu. Ele entra no topo do dia.
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto scrollbar-thin px-5 py-4">
              <section className="space-y-2">
                <Rotulo>Coringas · quando algo acontece, a realidade vence a pauta</Rotulo>
                {CORINGAS.map((coringa) => (
                  <OpcaoDeAssunto
                    key={coringa.id}
                    titulo={coringa.gatilho}
                    detalhe={coringa.angulo}
                    atual={diaEscolhendo.ideias.some((ideia) => ideia.id === coringa.id)}
                    ultimaVez={ultimaVezDoAssunto.get(coringa.id)}
                    onEscolher={() => trazerParaODia(diaEscolhendo.data, coringa.id)}
                  />
                ))}
              </section>

              <section className="space-y-2">
                <Rotulo>
                  {pilarEscolhendo.nome} · {pilarEscolhendo.assuntos.length} assuntos
                </Rotulo>
                {pilarEscolhendo.assuntos.map((opcao) => {
                  const jaEstaNoDia = diaEscolhendo.ideias.some((ideia) => ideia.id === opcao.id)
                  return (
                    <OpcaoDeAssunto
                      key={opcao.id}
                      codigo={opcao.id}
                      titulo={opcao.assunto}
                      detalhe={
                        jaEstaNoDia
                          ? `${opcao.tema} · ${ROTULO_DE_IMPORTANCIA[opcao.importancia]} · já está entre as ideias deste dia`
                          : `${opcao.tema} · ${ROTULO_DE_IMPORTANCIA[opcao.importancia]}`
                      }
                      recorrente={opcao.recorrente}
                      atual={jaEstaNoDia}
                      ultimaVez={ultimaVezDoAssunto.get(opcao.id)}
                      onEscolher={() => trazerParaODia(diaEscolhendo.data, opcao.id)}
                    />
                  )
                })}
              </section>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
