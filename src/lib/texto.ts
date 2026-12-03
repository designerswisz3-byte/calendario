/**
 * Contagem de palavras e tempo de fala do roteiro.
 *
 * A mesma conta aparecia em três lugares (formulário, painel do dia e bloco de
 * notas) — e três cópias da mesma regra é uma discordância esperando acontecer.
 */

/** 150 palavras por minuto: ritmo de fala gravada, não de leitura silenciosa. */
const PALAVRAS_POR_MINUTO = 150

export function contarPalavras(texto: string | null | undefined) {
  const limpo = texto?.trim() ?? ''
  return limpo ? limpo.split(/\s+/).length : 0
}

export function minutosDeFala(palavras: number) {
  return Math.max(1, Math.round(palavras / PALAVRAS_POR_MINUTO))
}

/** "312 palavras · ~2 min" — vazio quando não há texto, para não poluir a UI. */
export function resumoDoRoteiro(texto: string | null | undefined) {
  const palavras = contarPalavras(texto)
  if (!palavras) return ''
  return `${palavras} palavras · ~${minutosDeFala(palavras)} min`
}

/**
 * Primeira linha com conteúdo de um texto — o "nome" que a pessoa escreveu.
 *
 * Usa a primeira linha NÃO VAZIA, não a primeira linha: um briefing que começa
 * com uma quebra de linha renderizaria um título em branco.
 */
export function primeiraLinha(texto: string | null | undefined, limite = 90) {
  const linha = texto?.split('\n').find((l) => l.trim())?.trim() ?? ''
  if (!linha) return ''
  return linha.length > limite ? `${linha.slice(0, limite - 1).trimEnd()}…` : linha
}

/**
 * Como o item se chama no calendário, na lista e na agenda.
 *
 * A primeira linha do briefing vem SEMPRE na frente — inclusive depois de o
 * conteúdo ser criado. Antes, assim que existia um preview, o card passava a
 * mostrar o nome do expert: o mesmo item mudava de nome no meio do fluxo, e
 * uma agenda com cinco conteúdos do mesmo expert virava cinco cards iguais.
 * O expert é quem grava, não o que é gravado.
 */
export function tituloDoItem(
  item: { notas?: string | null; preview?: { nome_expert: string } | null },
  reserva: string,
) {
  return primeiraLinha(item.notas) || item.preview?.nome_expert || reserva
}

/**
 * O briefing SEM a linha que já virou título.
 *
 * `tituloDoItem` usa a primeira linha não vazia do briefing como nome do item.
 * Numa tela que mostra os dois — o título no cabeçalho e o briefing no corpo —
 * essa linha aparecia duas vezes, uma embaixo da outra. Pior: num briefing de
 * uma linha só, que é o caso mais comum quando a ideia nasce de um impulso, o
 * corpo inteiro era a repetição do cabeçalho.
 *
 * Devolve string vazia quando não sobra nada — e aí quem chama diz que não há
 * briefing escrito, que é a verdade.
 */
export function briefingSemOTitulo(notas: string | null | undefined) {
  const texto = notas ?? ''
  const linhas = texto.split('\n')
  const primeira = linhas.findIndex((linha) => linha.trim())
  if (primeira === -1) return ''
  return linhas.slice(primeira + 1).join('\n').trim()
}

// ---------------------------------------------------------------------------
// O que mudou entre o original e uma versão
// ---------------------------------------------------------------------------

export interface LinhaDeVersao {
  texto: string
  /** A linha não existe no original: foi escrita ou reescrita por quem editou. */
  nova: boolean
}

export interface ComparacaoDeRoteiro {
  /** A versão, linha a linha, com as novas marcadas. */
  linhas: LinhaDeVersao[]
  /** Linhas do original que não estão mais na versão. */
  retiradas: string[]
  /** Nenhuma linha nova e nenhuma retirada. */
  igual: boolean
}

/**
 * Compara uma versão com o original, linha a linha.
 *
 * Roteiro é escrito em linhas curtas — uma frase por linha, um parágrafo por
 * respiro. A linha é a unidade em que ele pensa e em que a outra pessoa mexe:
 * "ela trocou a abertura", "cortou a terceira frase". Comparar palavra por
 * palavra daria um texto pontilhado de marcações, mais difícil de ler do que
 * os dois roteiros lado a lado.
 *
 * Uma linha conta como a mesma se o texto bate depois de aparar os espaços —
 * recuo e espaço no fim não são mudança. Linha repetida é contada: se o
 * original tem "Olha só." uma vez e a versão tem duas, a segunda é nova.
 */
export function compararRoteiros(original: string, versao: string): ComparacaoDeRoteiro {
  const restantes = new Map<string, number>()
  for (const linha of original.split('\n')) {
    const chave = linha.trim()
    if (chave) restantes.set(chave, (restantes.get(chave) ?? 0) + 1)
  }

  const linhas: LinhaDeVersao[] = versao.split('\n').map((texto) => {
    const chave = texto.trim()
    if (!chave) return { texto, nova: false }
    const sobra = restantes.get(chave) ?? 0
    if (sobra > 0) {
      restantes.set(chave, sobra - 1)
      return { texto, nova: false }
    }
    return { texto, nova: true }
  })

  // O que sobrou no mapa são as linhas do original que a versão não usou.
  const retiradas: string[] = []
  for (const linha of original.split('\n')) {
    const chave = linha.trim()
    const sobra = restantes.get(chave) ?? 0
    if (chave && sobra > 0) {
      retiradas.push(chave)
      restantes.set(chave, sobra - 1)
    }
  }

  return { linhas, retiradas, igual: retiradas.length === 0 && !linhas.some((l) => l.nova) }
}
