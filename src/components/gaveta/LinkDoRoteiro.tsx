import * as React from 'react'
import { Check, ChevronRight, Copy, History, Link2, Link2Off, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/use-toast'
import { errorMessage } from '@/lib/supabase'
import { compararRoteiros, resumoDoRoteiro } from '@/lib/texto'
import { cn } from '@/lib/utils'
import {
  enderecoDoLink,
  useCriarLinkDoRoteiro,
  useLinkDoRoteiro,
  useRevogarLinkDoRoteiro,
  useUsarVersaoDoRoteiro,
  useVersoesDoRoteiro,
} from '@/hooks/useLinksDeRoteiro'
import type { CalendarItemWithRelations, RoteiroVersaoRow } from '@/types/database'

function Rotulo({ icone: Icone, children }: { icone: typeof Link2; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      <Icone className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {children}
    </h3>
  )
}

/** "03/12 às 14:20" — o dia e a hora em que a versão chegou. */
function quando(carimbo: string): string {
  const data = new Date(carimbo)
  const dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${dia} às ${hora}`
}

/**
 * Uma versão, numa linha que abre para mostrar o texto e o que mudou.
 */
function Versao({
  versao,
  original,
  aberta,
  onAlternar,
  onUsar,
  usando,
}: {
  versao: RoteiroVersaoRow
  /** O roteiro que está no item agora — é contra ele que a versão é comparada. */
  original: string
  aberta: boolean
  onAlternar: () => void
  onUsar: () => void
  usando: boolean
}) {
  const idDoPainel = React.useId()
  const comparacao = React.useMemo(
    () => compararRoteiros(original, versao.roteiro),
    [original, versao.roteiro],
  )
  const doLink = versao.origem === 'link'
  const novas = comparacao.linhas.filter((linha) => linha.nova).length

  return (
    <div
      data-versao={versao.id}
      className="overflow-hidden rounded-lg border border-border/70 bg-background/40"
    >
      <button
        type="button"
        aria-expanded={aberta}
        aria-controls={idDoPainel}
        onClick={onAlternar}
        className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-foreground/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <ChevronRight
          className={cn(
            'mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
            aberta && 'rotate-90',
          )}
          aria-hidden
        />
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block text-sm font-medium leading-snug">
            {doLink
              ? versao.autor
                ? `Versão de ${versao.autor}`
                : 'Versão recebida pelo link'
              : 'Seu roteiro anterior'}
          </span>
          <span className="block text-xs text-muted-foreground">
            {quando(versao.criado_em)} · {resumoDoRoteiro(versao.roteiro)}
            {!doLink && ' · guardado quando você passou a usar outra versão'}
          </span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {comparacao.igual
            ? 'igual ao atual'
            : `${novas} ${novas === 1 ? 'linha nova' : 'linhas novas'} · ${comparacao.retiradas.length} ${comparacao.retiradas.length === 1 ? 'retirada' : 'retiradas'}`}
        </span>
      </button>

      {aberta && (
        <div id={idDoPainel} className="space-y-3 border-t border-border/60 px-3 py-3">
          {/*
            O texto inteiro da versão, com o que não estava no original
            marcado por uma barra à esquerda. Marcar a linha, e não pintar o
            fundo: o roteiro continua legível como roteiro, e o olho acha a
            mudança sem ter de ler tudo duas vezes.
          */}
          <div className="rounded-md bg-foreground/[0.035] py-2 text-sm leading-relaxed" data-texto-da-versao>
            {comparacao.linhas.map((linha, indice) => (
              <p
                key={indice}
                data-nova={linha.nova || undefined}
                className={cn(
                  'min-h-[1.5em] whitespace-pre-wrap break-words border-l-2 px-3',
                  linha.nova ? 'border-primary bg-primary/[0.07]' : 'border-transparent',
                )}
              >
                {linha.texto}
              </p>
            ))}
          </div>

          {comparacao.retiradas.length > 0 && (
            <div className="space-y-1" data-retiradas>
              <p className="text-xs font-medium text-muted-foreground">
                Saiu do seu roteiro nesta versão:
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {comparacao.retiradas.map((linha, indice) => (
                  <li key={indice} className="border-l-2 border-border px-3 line-through">
                    {linha}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!comparacao.igual && (
            <Button size="sm" variant="outline" onClick={onUsar} loading={usando}>
              <Check className="mr-1.5 h-3.5 w-3.5" />
              Usar esta versão
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * O link de edição de um roteiro e as versões que chegaram por ele.
 *
 * ----------------------------------------------------------------------------
 * O que o link faz — e o que não faz
 * ----------------------------------------------------------------------------
 * Quem recebe o link abre o roteiro, edita e salva, sem login. O que ela salva
 * NÃO substitui o roteiro dele: vira uma versão, listada aqui. O original só
 * muda se ele clicar em "Usar esta versão" — e, nesse caso, o texto que estava
 * antes é guardado como versão também, para a troca ter volta.
 *
 * É por isso que dá para mandar o link para qualquer pessoa: o pior que um
 * link vazado consegue é empilhar versões, e revogar o link corta isso.
 */
export function LinkDoRoteiro({
  item,
  parte,
  onVerVersoes,
}: {
  item: CalendarItemWithRelations
  /*
   * O bloco é montado em dois lugares da janela, de propósito.
   *
   *   link    — no TOPO, antes do roteiro. A primeira versão punha tudo no
   *             fim do conteúdo, e num roteiro de dois minutos o botão de
   *             criar o link só aparecia depois de rolar a janela inteira:
   *             para quem abria o item, a função simplesmente não existia.
   *   versoes — DEPOIS do roteiro. É a ordem de leitura: primeiro o original,
   *             depois o que mudaram nele.
   */
  parte: 'link' | 'versoes'
  /** Leva até a lista de versões, que fica abaixo do roteiro. */
  onVerVersoes?: () => void
}) {
  const roteiro = item.roteiro?.trim() ?? ''
  const { data: link, error: erroDoLink, isLoading } = useLinkDoRoteiro(item.id)
  const { data: versoes = [] } = useVersoesDoRoteiro(item.id)
  const criar = useCriarLinkDoRoteiro()
  const revogar = useRevogarLinkDoRoteiro()
  const usar = useUsarVersaoDoRoteiro()
  const [abertas, setAbertas] = React.useState<Set<string>>(() => new Set())
  const [copiado, setCopiado] = React.useState(false)

  /*
   * Fora dos roteiros prontos, o bloco só aparece se já houver o que mostrar.
   *
   * O link nasce nos roteiros prontos. Mas um item que saiu de lá — voltou
   * para as ideias, por exemplo — não pode esconder o link que continua
   * valendo nem as versões que já chegaram.
   */
  const temOQueMostrar = Boolean(link) || versoes.length > 0
  if (item.gaveta !== 'roteiros' && !temOQueMostrar) return null

  const endereco = link ? enderecoDoLink(link.token) : ''

  async function criarLink() {
    try {
      await criar.mutateAsync(item.id)
    } catch (erro) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível criar o link',
        description: errorMessage(erro),
      })
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      toast({
        variant: 'destructive',
        title: 'Não foi possível copiar',
        description: 'Selecione o endereço e copie manualmente.',
      })
    }
  }

  async function revogarLink() {
    if (!link) return
    if (
      !window.confirm(
        'Desativar este link? Quem o recebeu não consegue mais abrir nem salvar. As versões que já chegaram continuam aqui.',
      )
    ) {
      return
    }
    try {
      await revogar.mutateAsync(link)
      toast({ variant: 'success', title: 'Link desativado' })
    } catch (erro) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível desativar',
        description: errorMessage(erro),
      })
    }
  }

  async function usarVersao(versao: RoteiroVersaoRow) {
    if (
      !window.confirm(
        'Passar a usar esta versão como o roteiro? O roteiro atual fica guardado na lista de versões.',
      )
    ) {
      return
    }
    try {
      await usar.mutateAsync({ itemId: item.id, roteiroAtual: item.roteiro ?? '', versao })
      toast({
        variant: 'success',
        title: 'Roteiro atualizado',
        description: 'O texto anterior ficou guardado nas versões.',
      })
    } catch (erro) {
      toast({
        variant: 'destructive',
        title: 'Não foi possível usar a versão',
        description: errorMessage(erro),
      })
    }
  }

  function alternar(id: string) {
    setAbertas((atual) => {
      const proximo = new Set(atual)
      if (proximo.has(id)) proximo.delete(id)
      else proximo.add(id)
      return proximo
    })
  }

  if (parte === 'versoes') {
    if (versoes.length === 0) return null
    return (
      <section className="space-y-2 border-t border-border/60 pt-5" data-versoes>
        <Rotulo icone={History}>Versões · {versoes.length}</Rotulo>
        <p className="text-xs text-muted-foreground">
          O original é o roteiro acima. Abaixo, o que chegou pelo link — abra para ler, com o que
          mudou em destaque.
        </p>
        {versoes.map((versao) => (
          <Versao
            key={versao.id}
            versao={versao}
            original={item.roteiro ?? ''}
            aberta={abertas.has(versao.id)}
            onAlternar={() => alternar(versao.id)}
            onUsar={() => void usarVersao(versao)}
            usando={usar.isPending}
          />
        ))}
      </section>
    )
  }

  return (
    <div
      className="space-y-2 rounded-lg border border-border/60 bg-foreground/[0.025] p-3"
      data-link-do-roteiro
    >
      <section className="space-y-2">
        <Rotulo icone={Link2}>Link para outra pessoa editar</Rotulo>

        {erroDoLink ? (
          <p className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            {errorMessage(erroDoLink)}
          </p>
        ) : link ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                readOnly
                value={endereco}
                aria-label="Endereço do link"
                onFocus={(evento) => evento.currentTarget.select()}
                className="h-9 min-w-0 flex-1 basis-56 rounded-lg border border-input bg-background/70 px-3 text-sm text-muted-foreground"
              />
              <Button size="sm" onClick={() => void copiar()}>
                {copiado ? (
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                ) : (
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                )}
                {copiado ? 'Copiado' : 'Copiar link'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void revogarLink()}
                loading={revogar.isPending}
                className="text-muted-foreground hover:text-destructive"
              >
                <Link2Off className="mr-1.5 h-3.5 w-3.5" />
                Desativar
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Quem abrir este link lê e edita este roteiro, sem login. O que a pessoa salvar chega
              aqui como versão — o seu roteiro não muda sozinho.
            </p>
          </div>
        ) : !roteiro ? (
          <p className="text-sm text-muted-foreground">
            Escreva o roteiro antes de criar o link: não há o que a outra pessoa editar.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Crie um link só deste roteiro. Quem receber edita e salva sem login, e a versão dela
              aparece aqui, ao lado do seu original.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void criarLink()}
              loading={criar.isPending}
              disabled={isLoading}
            >
              <Link2 className="mr-1.5 h-3.5 w-3.5" />
              Criar link de edição
            </Button>
          </div>
        )}
      </section>

      {versoes.length > 0 && (
        <button
          type="button"
          onClick={onVerVersoes}
          data-atalho-das-versoes
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <History className="h-3.5 w-3.5" aria-hidden />
          {versoes.length === 1 ? '1 versão recebida' : `${versoes.length} versões recebidas`} — ver
          abaixo do roteiro
        </button>
      )}
    </div>
  )
}
