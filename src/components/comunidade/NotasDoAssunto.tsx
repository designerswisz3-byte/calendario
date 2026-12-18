import * as React from 'react'
import { Check, ChevronDown, Copy, ListPlus, LoaderCircle, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/use-toast'
import { useAreaVisivel } from '@/hooks/useAreaVisivel'
import { useSalvarNotaDaComunidade } from '@/hooks/useComunidade'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { AssuntoDoDia } from '@/lib/comunidade'
import { errorMessage } from '@/lib/supabase'
import { resumoDoRoteiro } from '@/lib/texto'
import { cn } from '@/lib/utils'

/** Quanto tempo parado de digitar até gravar sozinho. */
const ESPERA_PARA_SALVAR = 900

/*
 * O rascunho deste aparelho.
 *
 * Cada tecla vai também para o armazenamento do navegador, e só sai de lá
 * quando o banco confirma que gravou. Serve para o texto não depender da
 * rede: sinal ruim no celular, aba fechada no meio da frase, banco que ainda
 * não tem a tabela — em todos esses casos o que foi escrito volta ao abrir.
 *
 * Tudo em try/catch: em janela anônima o armazenamento pode recusar.
 */
const chaveDoRascunho = (assuntoId: string) => `comunidade:rascunho:${assuntoId}`

function lerRascunho(assuntoId: string): string | null {
  try {
    return window.localStorage.getItem(chaveDoRascunho(assuntoId))
  } catch {
    return null
  }
}

function guardarRascunho(assuntoId: string, texto: string | null) {
  try {
    if (texto === null) window.localStorage.removeItem(chaveDoRascunho(assuntoId))
    else window.localStorage.setItem(chaveDoRascunho(assuntoId), texto)
  } catch {
    /* sem armazenamento: a nota segue dependendo só do banco */
  }
}

/** O esqueleto que o botão "Começar pelos tópicos" escreve. */
function esqueleto(ideia: AssuntoDoDia): string {
  const partes = ideia.topicos.map((topico, indice) => `${indice + 1}. ${topico}\n`)
  partes.push(`Pergunta pro grupo: ${ideia.pergunta}\n`)
  return partes.join('\n')
}

function Rotulo({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </p>
  )
}

/** O assunto, para consultar enquanto escreve. */
function Referencia({ ideia }: { ideia: AssuntoDoDia }) {
  return (
    <div className="space-y-4 text-sm leading-relaxed" data-referencia>
      {ideia.topicos.length > 0 && (
        <div className="space-y-1.5">
          <Rotulo>O que falar</Rotulo>
          <ul className="space-y-1.5">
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
      <div className="space-y-1.5">
        <Rotulo>{ideia.origem === 'coringa' ? 'Ângulo do post' : 'Prova para trazer'}</Rotulo>
        <p>{ideia.prova}</p>
      </div>
      <div className="space-y-1.5">
        <Rotulo>Pergunta pro grupo</Rotulo>
        <p className="rounded-lg bg-foreground/[0.04] px-3 py-2">{ideia.pergunta}</p>
      </div>
    </div>
  )
}

type Estado = 'salvo' | 'pendente' | 'salvando' | 'erro'

interface Props {
  ideia: AssuntoDoDia
  /** O que está gravado no banco para este assunto. */
  textoSalvo: string
  /** A busca das notas ainda não voltou: o texto do banco ainda não é conhecido. */
  carregando: boolean
  /** A busca falhou (banco sem a tabela, por exemplo). A mensagem, para avisar. */
  erroAoCarregar: string | null
  onFechar: () => void
}

/**
 * O bloco de notas de um assunto da Comunidade.
 *
 * ----------------------------------------------------------------------------
 * Por que uma janela grande, e não um campo dentro do card
 * ----------------------------------------------------------------------------
 * O que se escreve aqui é o roteiro do que ele vai falar no grupo: abertura,
 * pontos na ordem, o exemplo com número, a pergunta. Isso é texto de página,
 * não de campo. Dentro do card, a nota disputaria espaço com as outras duas
 * ideias do dia e com os outros seis dias da semana — e escrever numa fresta
 * é o que faz ninguém escrever.
 *
 * A janela põe o assunto de um lado e a folha do outro. Os tópicos, a prova e
 * a pergunta ficam à vista enquanto ele escreve, que é quando são úteis.
 *
 * ----------------------------------------------------------------------------
 * Por que não tem botão de salvar
 * ----------------------------------------------------------------------------
 * Ele escreve em rajadas, entre uma coisa e outra, muitas vezes no celular.
 * Um "salvar" esquecido é um roteiro perdido. A nota grava sozinha quando ele
 * para de digitar e ao fechar; o estado ("Salvo", "Salvando…", "Não salvo")
 * fica sempre à vista para ele não precisar confiar às cegas.
 */
export function NotasDoAssunto({ ideia, textoSalvo, carregando, erroAoCarregar, onFechar }: Props) {
  const salvar = useSalvarNotaDaComunidade()
  const campo = React.useRef<HTMLTextAreaElement>(null)

  const [texto, setTexto] = React.useState(() => lerRascunho(ideia.id) ?? textoSalvo)
  const [estado, setEstado] = React.useState<Estado>('salvo')
  const [erro, setErro] = React.useState<string | null>(null)
  /** Havia, neste aparelho, um texto que o banco não tinha. */
  const [recuperado, setRecuperado] = React.useState(false)

  /** O último texto que o banco confirmou. */
  const confirmado = React.useRef(textoSalvo)
  const atual = React.useRef(texto)
  atual.current = texto
  const montado = React.useRef(true)
  /** Enquanto ele não digitou, o texto do banco ainda pode entrar na tela. */
  const mexeu = React.useRef(false)
  const pronto = React.useRef(false)

  /*
   * O texto do banco chega (ou já estava aqui).
   *
   * Roda uma vez. Depois disso `textoSalvo` muda a cada gravação — é o eco do
   * que ele mesmo escreveu — e trazê-lo de volta para a tela brigaria com a
   * digitação.
   */
  React.useEffect(() => {
    if (carregando || pronto.current) return
    pronto.current = true
    confirmado.current = textoSalvo
    const rascunho = lerRascunho(ideia.id)
    if (rascunho !== null && rascunho !== textoSalvo) {
      setRecuperado(true)
      if (!mexeu.current) setTexto(rascunho)
    } else {
      if (rascunho !== null) guardarRascunho(ideia.id, null)
      if (!mexeu.current) setTexto(textoSalvo)
    }
  }, [carregando, textoSalvo, ideia.id])

  /*
   * As gravações saem em fila, uma de cada vez.
   *
   * Duas no ar ao mesmo tempo podem chegar fora de ordem, e a mais antiga
   * gravaria por cima da mais nova: ele veria "Salvo" com o parágrafo final
   * faltando no banco.
   */
  const fila = React.useRef<Promise<void>>(Promise.resolve())
  const gravar = React.useCallback(
    (valor: string) => {
      fila.current = fila.current.then(async () => {
        if (valor === confirmado.current) return
        if (montado.current) setEstado('salvando')
        try {
          await salvar.mutateAsync({ assuntoId: ideia.id, texto: valor })
          confirmado.current = valor
          // Só está salvo de verdade se ele não digitou mais nada enquanto ia.
          if (atual.current === valor) {
            guardarRascunho(ideia.id, null)
            if (montado.current) {
              setEstado('salvo')
              setErro(null)
              setRecuperado(false)
            }
          }
        } catch (falha) {
          const mensagem = errorMessage(falha)
          if (montado.current) {
            setEstado('erro')
            setErro(mensagem)
          } else {
            // A janela já fechou: sem aviso, ele sairia achando que gravou.
            toast({
              variant: 'destructive',
              title: 'A nota não foi gravada no banco',
              description: `O texto ficou guardado neste aparelho e volta ao abrir as notas. ${mensagem}`,
            })
          }
        }
      })
      return fila.current
    },
    // `salvar.mutateAsync` é estável entre renderizações.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ideia.id],
  )

  // Parou de digitar: grava.
  React.useEffect(() => {
    if (carregando || !pronto.current) return
    if (texto === confirmado.current) return
    setEstado((antes) => (antes === 'salvando' ? antes : 'pendente'))
    const espera = window.setTimeout(() => void gravar(texto), ESPERA_PARA_SALVAR)
    return () => window.clearTimeout(espera)
  }, [texto, carregando, gravar])

  // Fechou (pelo X, pelo Esc, clicando fora ou saindo da página): grava o que faltava.
  React.useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      if (pronto.current && atual.current !== confirmado.current) void gravar(atual.current)
    }
  }, [gravar])

  function escrever(valor: string) {
    mexeu.current = true
    setTexto(valor)
    guardarRascunho(ideia.id, valor)
  }

  function comecarPelosTopicos() {
    escrever(esqueleto(ideia))
    const area = campo.current
    if (!area) return
    area.focus()
    // O cursor vai para logo depois do primeiro tópico, onde ele começa a escrever.
    requestAnimationFrame(() => {
      const fimDaPrimeiraLinha = area.value.indexOf('\n') + 1
      area.setSelectionRange(fimDaPrimeiraLinha, fimDaPrimeiraLinha)
    })
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      toast({ variant: 'success', title: 'Notas copiadas' })
    } catch {
      toast({
        variant: 'destructive',
        title: 'Não foi possível copiar',
        description: 'Selecione o texto e copie manualmente.',
      })
    }
  }

  /*
   * No celular a janela é a tela inteira, do tamanho do que está à vista.
   *
   * Com o teclado aberto sobra menos da metade da tela, e uma janela centrada
   * ficaria com o texto atrás do teclado (ver useAreaVisivel). Enquanto ele
   * digita, o assunto recolhe e a folha fica com todo o espaço.
   */
  const celular = !useMediaQuery('(min-width: 640px)')
  const lado = useMediaQuery('(min-width: 1024px)')
  const area = useAreaVisivel(celular)
  const soFolha = celular && area.tecladoAberto

  const semTexto = !texto.trim()
  const detalhe = [ideia.grupo, ideia.tema].filter(Boolean).join(' · ')

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent
        data-notas-do-assunto={ideia.id}
        style={celular ? { top: area.topo, height: area.altura } : undefined}
        onOpenAutoFocus={(evento) => {
          /*
           * No computador o cursor já começa na folha, no fim do texto. No
           * celular não: focar abriria o teclado por cima do assunto antes de
           * ele ter lido qualquer coisa.
           */
          evento.preventDefault()
          if (celular) return
          const folha = campo.current
          if (!folha) return
          folha.focus()
          folha.setSelectionRange(folha.value.length, folha.value.length)
        }}
        className={cn(
          // Sem transição: a janela segue o teclado do celular medida a medida, e
          // uma animação de posição a faria chegar sempre atrasada, balançando.
          'left-0 top-0 flex h-full w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 transition-none',
          'sm:left-1/2 sm:top-1/2 sm:h-[min(92vh,62rem)] sm:w-[calc(100%-2rem)] sm:max-w-6xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl',
          'sm:data-[state=open]:slide-in-from-left-1/2 sm:data-[state=open]:slide-in-from-top-[48%]',
        )}
      >
        {/* ---------- Cabeçalho ---------- */}
        <div className="flex shrink-0 items-start gap-3 border-b border-border/60 py-3 pl-4 pr-12 sm:py-4 sm:pl-6">
          <div className="min-w-0 flex-1 space-y-0.5">
            <Rotulo>Notas · roteiro do que falar</Rotulo>
            <DialogTitle className="text-base font-semibold leading-snug sm:text-lg">
              {ideia.assunto}
            </DialogTitle>
            <DialogDescription className={cn('text-xs', soFolha && 'sr-only')}>
              {detalhe}
              {/* No celular o cabeçalho precisa ser curto: cada linha aqui é uma a menos na folha. */}
              <span className="hidden sm:inline">
                {detalhe ? '. ' : ''}A nota é deste assunto: quando ele voltar na pauta, o texto
                estará aqui.
              </span>
            </DialogDescription>
          </div>
          <p
            className={cn(
              'mt-0.5 inline-flex shrink-0 items-center gap-1.5 text-xs tabular-nums',
              estado === 'erro' ? 'font-medium text-destructive' : 'text-muted-foreground',
            )}
            aria-live="polite"
            data-estado-da-nota={carregando ? 'carregando' : estado}
          >
            {carregando ? (
              <>
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />
                Carregando…
              </>
            ) : estado === 'erro' ? (
              <>
                <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
                Não salvo
              </>
            ) : estado === 'salvo' ? (
              !semTexto && (
                <>
                  <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} aria-hidden />
                  Salvo
                </>
              )
            ) : (
              <>
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />
                Salvando…
              </>
            )}
          </p>
        </div>

        {(erroAoCarregar || erro || recuperado) && !soFolha && (
          <div
            role={erroAoCarregar || erro ? 'alert' : 'status'}
            className="flex shrink-0 items-start gap-2.5 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm sm:px-6"
            data-aviso-da-nota
          >
            <TriangleAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden
            />
            <p className="min-w-0 flex-1">
              {erroAoCarregar ??
                (erro
                  ? `Não consegui gravar no banco. O texto está guardado neste aparelho. ${erro}`
                  : 'Recuperei um texto que tinha ficado sem gravar neste aparelho.')}
            </p>
            {erro && !erroAoCarregar && (
              <button
                type="button"
                className="shrink-0 font-medium underline-offset-2 hover:underline"
                onClick={() => void gravar(texto)}
              >
                Tentar de novo
              </button>
            )}
          </div>
        )}

        {/* ---------- O assunto de um lado, a folha do outro ---------- */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {lado ? (
            <aside className="w-[21rem] shrink-0 overflow-y-auto border-r border-border/60 px-6 py-5 scrollbar-thin xl:w-[23rem]">
              <Referencia ideia={ideia} />
            </aside>
          ) : (
            !soFolha && (
              <details className="group shrink-0 border-b border-border/60" data-assunto-recolhido>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium sm:px-6 [&::-webkit-details-marker]:hidden">
                  Ver o assunto: tópicos, prova e pergunta
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="max-h-[38vh] overflow-y-auto border-t border-border/60 px-4 py-4 scrollbar-thin sm:px-6">
                  <Referencia ideia={ideia} />
                </div>
              </details>
            )
          )}

          <div className="min-h-0 min-w-0 flex-1 bg-background/50">
            <textarea
              ref={campo}
              value={texto}
              onChange={(evento) => escrever(evento.target.value)}
              // Antes de saber o que há no banco, escrever poderia gravar por cima.
              disabled={carregando}
              aria-label={`Notas sobre: ${ideia.assunto}`}
              placeholder={
                'Escreva aqui o roteiro do que você vai falar sobre este assunto.\n\n' +
                'Um caminho: a abertura que prende, os pontos na ordem, o exemplo com número e a pergunta que fecha.'
              }
              /*
               * A largura da linha é limitada pela margem, e não pela caixa.
               *
               * Linha de 150 caracteres num monitor largo é o que torna um
               * roteiro ilegível: o olho se perde na volta. A folha ocupa a
               * área toda (a barra de rolagem fica na borda), e a margem
               * cresce para o texto nunca passar de uns 44rem.
               *
               * 16px no mínimo: abaixo disso o iPhone dá zoom ao focar.
               */
              className={cn(
                // A folha é a janela inteira: o contorno de foco em volta dela só
                // desenharia uma moldura grossa sem dizer nada que o cursor não diga.
                'block h-full w-full resize-none border-0 bg-transparent py-5 text-base leading-7 scrollbar-thin',
                'outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0',
                'px-[max(1rem,calc(50%-22rem))] sm:py-7 sm:text-[1.0625rem] sm:leading-8',
                'placeholder:text-muted-foreground/70',
              )}
            />
          </div>
        </div>

        {/* ---------- Rodapé ---------- */}
        <div
          className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/60 px-4 py-2.5 sm:px-6 sm:py-3"
          style={
            celular && !area.tecladoAberto
              ? { paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }
              : undefined
          }
        >
          <p
            className="text-xs tabular-nums text-muted-foreground"
            aria-live="polite"
            data-contagem
          >
            {resumoDoRoteiro(texto) ? `${resumoDoRoteiro(texto)} de fala` : 'Nada escrito ainda'}
          </p>
          <div className="ml-auto flex items-center gap-1.5">
            {semTexto && ideia.topicos.length > 0 && !carregando && (
              <Button variant="ghost" size="sm" onClick={comecarPelosTopicos}>
                <ListPlus className="mr-1.5 h-3.5 w-3.5" />
                Começar pelos tópicos
              </Button>
            )}
            {!semTexto && (
              <Button variant="ghost" size="sm" onClick={() => void copiar()}>
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copiar
              </Button>
            )}
            <Button size="sm" onClick={onFechar}>
              Concluir
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
