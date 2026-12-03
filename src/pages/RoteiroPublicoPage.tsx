import * as React from 'react'
import { useParams } from 'react-router-dom'
import { Check, Loader2, RotateCcw, SearchX, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { resumoDoRoteiro } from '@/lib/texto'
import { cn } from '@/lib/utils'
import { errorMessage } from '@/lib/supabase'
import { useRoteiroPublico, useSalvarVersaoPublica } from '@/hooks/useLinksDeRoteiro'

const CHAVE_DO_NOME = 'roteiro-publico:nome'

/** O nome digitado da última vez, se o navegador deixar lembrar. */
function nomeLembrado(): string {
  try {
    return window.localStorage.getItem(CHAVE_DO_NOME) ?? ''
  } catch {
    // Janela anônima ou armazenamento bloqueado: a página funciona sem lembrar.
    return ''
  }
}

/**
 * Tela pública de edição de um roteiro: /roteiro/:token
 *
 * Quem chega aqui recebeu um link e, quase sempre, está no celular. Não tem
 * conta, não conhece o app e não precisa conhecer: a tela é o título, o texto
 * e um botão de salvar.
 *
 * ----------------------------------------------------------------------------
 * O que ela promete a quem edita
 * ----------------------------------------------------------------------------
 * Que salvar não destrói nada. O texto salvo aqui vira uma VERSÃO; o roteiro
 * de quem mandou o link continua como estava, e é ele quem decide se usa. Isso
 * está escrito na tela de propósito: quem recebe um texto de outra pessoa para
 * mexer edita com mais liberdade quando sabe que não está apagando o original.
 */
export default function RoteiroPublicoPage() {
  const { token } = useParams<{ token: string }>()
  const { data, isLoading, error } = useRoteiroPublico(token)
  const salvar = useSalvarVersaoPublica(token)

  const [texto, setTexto] = React.useState('')
  const [nome, setNome] = React.useState(nomeLembrado)
  /** O último texto que o banco confirmou — é contra ele que "há alteração" é medido. */
  const [salvo, setSalvo] = React.useState('')
  const [salvoEm, setSalvoEm] = React.useState<string | null>(null)
  const [erroAoSalvar, setErroAoSalvar] = React.useState<string | null>(null)
  const campo = React.useRef<HTMLTextAreaElement>(null)

  // O texto chega uma vez. Depois disso, quem manda no campo é quem digita.
  const carregado = React.useRef(false)
  React.useEffect(() => {
    if (!data || carregado.current) return
    carregado.current = true
    setTexto(data.roteiro)
    setSalvo(data.roteiro)
    setSalvoEm(data.ultima_em)
  }, [data])

  /*
   * O campo cresce com o texto, e quem rola é a PÁGINA.
   *
   * Um campo de altura fixa com rolagem própria é ruim no celular: são duas
   * rolagens uma dentro da outra, e com o teclado aberto o navegador não sabe
   * qual delas mover para manter o cursor à vista. Com o campo do tamanho do
   * texto, a rolagem é a nativa da página, que o navegador já cuida.
   */
  React.useLayoutEffect(() => {
    const elemento = campo.current
    if (!elemento) return
    elemento.style.height = 'auto'
    elemento.style.height = `${elemento.scrollHeight}px`
  }, [texto, data])

  const haAlteracao = texto !== salvo
  const diferenteDoOriginal = Boolean(data) && texto !== data!.original

  // Fechar a aba com texto não salvo pede confirmação do próprio navegador.
  React.useEffect(() => {
    if (!haAlteracao) return
    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault()
      evento.returnValue = ''
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [haAlteracao])

  async function enviar() {
    if (salvar.isPending || !texto.trim()) return
    setErroAoSalvar(null)
    try {
      const quando = await salvar.mutateAsync({ roteiro: texto, autor: nome })
      setSalvo(texto)
      setSalvoEm(quando)
      try {
        window.localStorage.setItem(CHAVE_DO_NOME, nome.trim())
      } catch {
        // Sem armazenamento, o nome só não é lembrado na próxima visita.
      }
    } catch (erro) {
      setErroAoSalvar(errorMessage(erro))
    }
  }

  function voltarAoOriginal() {
    if (!data) return
    if (haAlteracao && !window.confirm('Trocar o texto pelo original? O que você escreveu e não salvou se perde.')) {
      return
    }
    setTexto(data.original)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="sr-only">Carregando o roteiro…</span>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-foreground/10 text-muted-foreground">
          <SearchX className="h-6 w-6" />
        </span>
        <h1 className="text-lg font-semibold">Link indisponível</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {error ? errorMessage(error) : 'Este link não existe ou foi desativado por quem o enviou.'}
        </p>
      </div>
    )
  }

  const horaDoSalvamento = salvoEm
    ? new Date(salvoEm).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="min-h-screen">
      {/*
        O salvar fica GRUDADO NO TOPO, não no rodapé.

        No celular, o rodapé é onde o teclado abre: um botão ali some
        justamente enquanto a pessoa escreve. No topo ele está sempre à vista,
        com ou sem teclado.
      */}
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-2.5">
          <p
            className={cn(
              'min-w-0 flex-1 truncate text-xs',
              erroAoSalvar ? 'text-destructive' : 'text-muted-foreground',
            )}
            aria-live="polite"
            data-estado
          >
            {erroAoSalvar
              ? erroAoSalvar
              : haAlteracao
                ? 'Alterações não salvas'
                : horaDoSalvamento
                  ? `Versão salva em ${horaDoSalvamento}`
                  : 'Nada alterado ainda'}
          </p>
          <Button
            size="sm"
            onClick={() => void enviar()}
            loading={salvar.isPending}
            disabled={!haAlteracao || !texto.trim()}
          >
            <Check className="mr-1.5 h-3.5 w-3.5" />
            Salvar versão
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl space-y-5 px-4 pb-24 pt-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Roteiro para revisão
          </p>
          <h1 className="text-2xl font-semibold leading-tight tracking-tight">{data.titulo}</h1>
          <p className="text-sm text-muted-foreground">
            Edite o texto e toque em <span className="font-medium text-foreground">Salvar versão</span>.
            O roteiro de quem te enviou não é apagado: a sua versão chega para a pessoa ao lado do
            original.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="roteiro-publico-nome">Seu nome (opcional)</Label>
          <Input
            id="roteiro-publico-nome"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            maxLength={80}
            placeholder="Para quem enviou saber de quem é a versão"
            autoComplete="name"
            // 16px: abaixo disso o iPhone amplia a página ao focar o campo.
            className="text-base"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="roteiro-publico-texto">Roteiro</Label>
            <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
              {resumoDoRoteiro(texto) || 'vazio'}
            </span>
          </div>
          <textarea
            ref={campo}
            id="roteiro-publico-texto"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            onKeyDown={(evento) => {
              // Ctrl/⌘ + Enter salva: Enter sozinho é quebra de linha.
              if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
                evento.preventDefault()
                void enviar()
              }
            }}
            rows={8}
            spellCheck
            className="block min-h-[40vh] w-full resize-none overflow-hidden rounded-lg border border-input bg-background/70 px-4 py-3 text-base leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        {erroAoSalvar && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            {erroAoSalvar}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={voltarAoOriginal}
            disabled={!diferenteDoOriginal}
            className="text-muted-foreground"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Voltar ao texto original
          </Button>
          {data.versoes > 0 && (
            <p className="text-xs text-muted-foreground">
              Você está continuando da última versão salva por este link.
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
