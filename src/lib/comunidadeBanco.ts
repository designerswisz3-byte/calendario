/*
 * GERADO por scripts/gerar-banco-comunidade.mjs — não edite à mão.
 *
 * A fonte é scripts/comunidade/banco-temas.md (o texto) e
 * scripts/comunidade/importancia.json (o nível de cada assunto). Para mudar
 * um assunto, edite lá e rode o script: o que for digitado aqui some na
 * próxima geração.
 */

export type Importancia = 3 | 4 | 5

export interface AssuntoDoBanco {
  /** Estável: é o que fica gravado quando ele marca "falei sobre esse tema". */
  id: string
  /** A categoria dentro do pilar (ex.: "Fechamento", "Curva ABC"). */
  tema: string
  assunto: string
  /** O que ele precisa trazer para o post: print, foto, conta, caso. */
  prova: string
  pergunta: string
  /** O dado muda toda semana, então o assunto se renova sozinho. */
  recorrente: boolean
  importancia: Importancia
  /** O que dá para falar sobre o assunto, em poucos pontos. Um norte, não um roteiro. */
  topicos: string[]
}

export interface Pilar {
  letra: string
  /** Dia da semana, como em Date.getUTCDay(): domingo = 0. */
  dia: number
  nome: string
  /** O papel do pilar na semana do grupo. */
  papel: string
  assuntos: AssuntoDoBanco[]
}

export interface AssuntoDaLargada {
  id: string
  data: string
  assunto: string
  prova: string
  pergunta: string
  importancia: Importancia
  /** O que dá para falar sobre o assunto, em poucos pontos. Um norte, não um roteiro. */
  topicos: string[]
}

export interface Coringa {
  id: string
  gatilho: string
  angulo: string
  pergunta: string
  /** O que dá para falar sobre o assunto, em poucos pontos. Um norte, não um roteiro. */
  topicos: string[]
}

export interface Dinamica {
  quando: string
  nome: string
  como: string
}

export interface GanchoDoMes {
  gancho: string
  assuntos: string[]
}

/** 138 assuntos em 7 pilares. */
export const PILARES: Pilar[] = [
  {
    "letra": "N",
    "dia": 1,
    "nome": "Números da operação",
    "papel": "Abre a semana com prova real",
    "assuntos": [
      {
        "id": "N01",
        "tema": "Fechamento",
        "assunto": "O número da semana que mais surpreendeu e o porquê dele",
        "prova": "Print do painel com o número marcado",
        "pergunta": "Qual número da sua semana te surpreendeu?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "Qual era a expectativa e por que o número fugiu dela",
          "A causa: o que mudou na operação, no canal ou no produto",
          "O que esse número muda na decisão da próxima semana"
        ]
      },
      {
        "id": "N02",
        "tema": "Fechamento",
        "assunto": "A semana que vendeu mais e lucrou menos",
        "prova": "Duas semanas lado a lado: faturamento x margem",
        "pergunta": "Você fecha a semana olhando faturamento ou margem?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "De onde veio a venda extra: desconto, anúncio, campanha ou mix",
          "Onde a margem escorreu: comissão, frete, desconto ou devolução",
          "A regra que fica: olhar a margem antes de comemorar o faturamento"
        ]
      },
      {
        "id": "N03",
        "tema": "Fechamento",
        "assunto": "Divisão das vendas por canal e o canal que mais mexeu",
        "prova": "% por marketplace",
        "pergunta": "Qual canal mais cresceu pra você nos últimos 30 dias?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "Quanto cada canal representa hoje e como era há um mês",
          "O que explica o movimento: campanha, reputação, estoque ou preço",
          "O risco de concentração: quanto a operação depende do maior canal"
        ]
      },
      {
        "id": "N04",
        "tema": "Indicadores",
        "assunto": "Os 5 números que o Raphael olha toda segunda antes de qualquer reunião",
        "prova": "Lista + onde cada um fica no painel",
        "pergunta": "Quais são os 3 números que você olha toda segunda?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Quais são os cinco e que decisão cada um destrava",
          "A ordem em que olha, e por que margem vem antes de venda",
          "O que faz quando um deles sai do esperado"
        ]
      },
      {
        "id": "N05",
        "tema": "Indicadores",
        "assunto": "Ticket médio: o que fez subir ou cair",
        "prova": "Evolução de 4 semanas + causa",
        "pergunta": "Que ação de ticket médio funciona na sua loja?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "A causa do movimento: mix, kit, frete grátis ou desconto",
          "Por que ticket maior dilui frete e embalagem por pedido",
          "A ação que pretende repetir ou cortar"
        ]
      },
      {
        "id": "N06",
        "tema": "Indicadores",
        "assunto": "Devolução da semana e o motivo número 1",
        "prova": "% de devolução + motivo",
        "pergunta": "Enquete: tamanho, qualidade, expectativa ou arrependimento?",
        "recorrente": true,
        "importancia": 5,
        "topicos": [
          "O motivo campeão e em qual produto ele se concentra",
          "Quanto custa cada devolução além da venda perdida",
          "O que foi corrigido: tabela de medidas, foto, modelagem ou descrição"
        ]
      },
      {
        "id": "N07",
        "tema": "Indicadores",
        "assunto": "Ruptura da semana: SKUs sem estoque e a venda que ficou na mesa",
        "prova": "Nº de SKUs + estimativa de venda perdida",
        "pergunta": "Você mede quanto perde com ruptura?",
        "recorrente": true,
        "importancia": 5,
        "topicos": [
          "Quais SKUs faltaram e de que curva eles são",
          "Como estimar a venda que ficou na mesa",
          "Onde a ruptura nasceu: compra, produção ou previsão"
        ]
      },
      {
        "id": "N08",
        "tema": "Indicadores",
        "assunto": "Produção da semana por etapa: corte, costura, acabamento",
        "prova": "Números por etapa",
        "pergunta": "Quem produz: qual etapa é seu gargalo hoje?",
        "recorrente": true,
        "importancia": 3,
        "topicos": [
          "Onde o fluxo travou na semana e por quê",
          "Como o gargalo de uma etapa vira atraso no anúncio",
          "O que foi feito para destravar"
        ]
      },
      {
        "id": "N09",
        "tema": "Metas",
        "assunto": "Meta x realizado: onde bateu e onde ficou para trás",
        "prova": "Quadro de metas",
        "pergunta": "Você trabalha com meta semanal ou só mensal?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "Onde bateu e o que explica",
          "Onde ficou para trás e a causa real, não a desculpa",
          "O ajuste para a semana seguinte"
        ]
      },
      {
        "id": "N10",
        "tema": "Metas",
        "assunto": "Como a meta do mês vira meta por semana, canal e SKU",
        "prova": "Planilha de desdobramento",
        "pergunta": "Sua meta é feita por conta ou por feeling?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Por que a meta só mensal chega tarde demais para corrigir",
          "O caminho: do mês para a semana, o canal e o SKU",
          "Como cada pessoa do time enxerga a parte dela"
        ]
      },
      {
        "id": "N11",
        "tema": "Leitura de dados",
        "assunto": "O número bonito que escondia um problema",
        "prova": "Caso real (canal crescendo com margem caindo, SKU vendendo com devolução alta)",
        "pergunta": "Já comemorou um número que depois virou problema?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O número que parecia vitória",
          "O que estava por trás: margem, devolução ou concentração",
          "Qual segundo número passou a olhar junto"
        ]
      },
      {
        "id": "N12",
        "tema": "Leitura de dados",
        "assunto": "Visita, conversão e venda: em que etapa o anúncio quebrou",
        "prova": "Métricas de um anúncio",
        "pergunta": "Você acompanha conversão por anúncio?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O funil em três números: visita, conversão e venda",
          "Como saber se o problema é tráfego ou é a página",
          "O que mudar em cada caso: exposição, ou foto e preço"
        ]
      },
      {
        "id": "N13",
        "tema": "Leitura de dados",
        "assunto": "A média engana: o SKU que puxa a média e esconde 20 que não vendem",
        "prova": "Distribuição de vendas por SKU",
        "pergunta": "Quantos SKUs seus não venderam nada no último mês?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Como poucos SKUs carregam a média da loja inteira",
          "O custo de manter os que não vendem: estoque e atenção",
          "O que fazer com a cauda: liquidar, reposicionar ou tirar de linha"
        ]
      },
      {
        "id": "N14",
        "tema": "Comparativo",
        "assunto": "Mesma semana do ano passado: o que mudou na operação para o número mudar",
        "prova": "Comparativo + 2 ou 3 mudanças estruturais",
        "pergunta": "O que você faz hoje que não fazia há um ano?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que mudou na estrutura, e não só no número",
          "As duas ou três decisões que explicam a diferença",
          "O que ainda precisa mudar para o próximo degrau"
        ]
      },
      {
        "id": "N15",
        "tema": "Comparativo",
        "assunto": "Cada degrau de faturamento e o sistema implantado antes dele",
        "prova": "Gráfico mês a mês com marcos",
        "pergunta": "Qual mudança mais fez sua loja crescer?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Crescimento vem depois do sistema, não antes dele",
          "Os marcos: o que foi implantado antes de cada salto",
          "Qual sistema falta para o próximo degrau"
        ]
      },
      {
        "id": "N16",
        "tema": "Painel",
        "assunto": "Como é montado o painel da Swisz e de onde vem cada dado",
        "prova": "Print do painel",
        "pergunta": "Você acompanha venda por planilha, ERP ou painel?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "De onde vem cada dado: ERP, marketplace ou planilha",
          "Com que frequência atualiza e quem alimenta",
          "A diferença entre ter dado e ter painel que gera decisão"
        ]
      },
      {
        "id": "N17",
        "tema": "Painel",
        "assunto": "O indicador que a Swisz parou de olhar e por quê",
        "prova": "Exemplo",
        "pergunta": "Qual métrica você acompanha que não muda nenhuma decisão?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Qual era o indicador e por que parecia importante",
          "O teste: se o número muda, alguma decisão muda?",
          "O que entrou no lugar dele"
        ]
      },
      {
        "id": "N18",
        "tema": "Produtividade",
        "assunto": "Pedidos por colaborador: quanto a operação entrega por pessoa",
        "prova": "Pedidos ou peças por pessoa",
        "pergunta": "Você sabe quantos pedidos cada pessoa da equipe processa?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Como calcula e o que entra na conta",
          "O que faz o número subir: processo, layout ou sistema",
          "Quando contratar e quando melhorar o processo"
        ]
      }
    ]
  },
  {
    "letra": "P",
    "dia": 2,
    "nome": "Produto e curva ABC",
    "papel": "O que vender, repor e matar",
    "assuntos": [
      {
        "id": "P01",
        "tema": "Campeão",
        "assunto": "O produto que mais vendeu na semana e os 3 motivos de ele vender",
        "prova": "Foto + unidades + motivo (preço, modelagem, foto, tendência)",
        "pergunta": "Qual é seu campeão hoje e por que ele vende?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "Os três motivos: preço, modelagem, foto ou tendência",
          "Como saber se é onda passageira ou produto de linha",
          "O que ele ensina para o próximo lançamento"
        ]
      },
      {
        "id": "P02",
        "tema": "Campeão",
        "assunto": "Como identificar um campeão nos primeiros 7 dias de anúncio",
        "prova": "Critérios: visita, conversão, velocidade",
        "pergunta": "Em quantos dias você decide se um produto deu certo?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Os sinais: visita, conversão e velocidade de venda",
          "O que é ruído de lançamento e o que é sinal de verdade",
          "A decisão que sai disso: repor, esperar ou cortar"
        ]
      },
      {
        "id": "P03",
        "tema": "Campeão",
        "assunto": "O campeão de vendas que era o pior em margem",
        "prova": "Conta do SKU",
        "pergunta": "Você sabe o lucro líquido por peça do seu mais vendido?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "A conta do SKU, do preço ao lucro líquido",
          "Por que volume alto multiplica a margem ruim",
          "As saídas: subir preço, baixar custo ou limitar a exposição"
        ]
      },
      {
        "id": "P04",
        "tema": "Campeão",
        "assunto": "Quando acelerar a produção do campeão e quando segurar",
        "prova": "Regra de reposição da curva A",
        "pergunta": "Já perdeu a onda de um produto por falta de estoque?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O sinal para acelerar: giro, margem e fôlego de caixa",
          "O risco de produzir no pico e sobrar na queda",
          "A regra de reposição da curva A"
        ]
      },
      {
        "id": "P05",
        "tema": "Curva ABC",
        "assunto": "Quantos SKUs fazem 80% do faturamento da Swisz",
        "prova": "% de SKUs na curva A",
        "pergunta": "Enquete: quantos SKUs fazem 80% do seu faturamento?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A concentração: poucos produtos carregam a loja",
          "O que isso muda em compra, estoque e anúncio",
          "O perigo de depender demais de um único SKU"
        ]
      },
      {
        "id": "P06",
        "tema": "Curva ABC",
        "assunto": "Curva de faturamento x curva de lucro: as listas não batem",
        "prova": "As duas listas lado a lado",
        "pergunta": "Você monta sua curva por faturamento ou por margem?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Por que as duas listas não coincidem",
          "O produto que fatura muito e deixa pouco",
          "Qual curva usar para decidir o que repor e o que anunciar"
        ]
      },
      {
        "id": "P07",
        "tema": "Curva ABC",
        "assunto": "Curva C: matar, liquidar ou reposicionar",
        "prova": "2 ou 3 decisões recentes",
        "pergunta": "Qual foi o último produto que você tirou de linha?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O critério para cada destino: matar, liquidar ou reposicionar",
          "Quanto custa manter: capital, espaço e atenção",
          "Uma decisão recente e o que ela liberou"
        ]
      },
      {
        "id": "P08",
        "tema": "Curva ABC",
        "assunto": "Estoque parado: quanto capital está em produto sem giro há 60 dias",
        "prova": "% do estoque parado",
        "pergunta": "Enquete: quanto do seu estoque está parado há mais de 60 dias?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Quanto dinheiro está preso e o que ele poderia estar fazendo",
          "Por que parou: grade, preço, foto ou momento",
          "O plano em degraus: ação, desconto, liquidação"
        ]
      },
      {
        "id": "P09",
        "tema": "Lançamento",
        "assunto": "O lançamento da semana e por que ele foi escolhido",
        "prova": "Foto + racional",
        "pergunta": "Quantos lançamentos você faz por mês?",
        "recorrente": true,
        "importancia": 3,
        "topicos": [
          "O racional: de onde veio a aposta",
          "Que lacuna do mix ele preenche",
          "Como vai medir se deu certo, e em quantos dias"
        ]
      },
      {
        "id": "P10",
        "tema": "Lançamento",
        "assunto": "Lote piloto: quantas peças produzir antes de validar",
        "prova": "Regra de lote inicial",
        "pergunta": "Qual o tamanho do seu primeiro lote?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Por que testar pequeno custa mais por peça e menos por erro",
          "A regra do lote inicial",
          "O gatilho que libera o segundo lote"
        ]
      },
      {
        "id": "P11",
        "tema": "Lançamento",
        "assunto": "O lançamento que flopou e o que ele ensinou",
        "prova": "Números + diagnóstico",
        "pergunta": "Qual foi seu maior flop?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que os números mostraram e quando",
          "O diagnóstico: produto, preço, foto ou momento",
          "O que fez com o estoque e o que mudou no processo"
        ]
      },
      {
        "id": "P12",
        "tema": "Tendência",
        "assunto": "Como nasce um produto na Swisz: de onde vem a ideia",
        "prova": "Fontes de pesquisa",
        "pergunta": "Onde você pesquisa tendência hoje?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "As fontes de pesquisa e o peso de cada uma",
          "O filtro: cabe no público, na margem e na fábrica?",
          "As etapas do desenho ao anúncio"
        ]
      },
      {
        "id": "P13",
        "tema": "Tendência",
        "assunto": "Sempre cria, nunca copia: vender o ciclo inteiro antes da cópia chegar",
        "prova": "Produto copiado + o que já estava no próximo",
        "pergunta": "O que você faz quando te copiam?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Por que a cópia sempre chega depois do pico",
          "O ciclo: lançar, vender e já estar no próximo",
          "O que protege a marca é velocidade, não processo judicial"
        ]
      },
      {
        "id": "P14",
        "tema": "Tendência",
        "assunto": "O produto que viralizou na rede e não vendeu no marketplace",
        "prova": "Caso real",
        "pergunta": "Já produziu algo que bombou no Instagram e encalhou?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Quem curte na rede e quem compra no marketplace não são o mesmo público",
          "Curtida não é intenção de compra",
          "Como validar antes de produzir em volume"
        ]
      },
      {
        "id": "P15",
        "tema": "Mix",
        "assunto": "Quantos SKUs a loja precisa: foco para validar, portfólio para escalar",
        "prova": "Evolução do nº de SKUs ativos",
        "pergunta": "Você está na fase de focar ou de ampliar?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Fase de validar: foco em poucos produtos",
          "Fase de escalar: portfólio para diluir o risco",
          "O custo escondido de cada SKU a mais"
        ]
      },
      {
        "id": "P16",
        "tema": "Grade",
        "assunto": "Grade de tamanhos: como é definida a distribuição P, M, G, GG",
        "prova": "% de venda por tamanho",
        "pergunta": "Sua grade é definida por dado ou por costume?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "A grade vem da venda por tamanho, não do costume",
          "O tamanho que sempre sobra e o que sempre falta",
          "Como a grade errada gera estoque parado e ruptura ao mesmo tempo"
        ]
      },
      {
        "id": "P17",
        "tema": "Grade",
        "assunto": "A cor que encalha: quando a variação ajuda e quando só multiplica estoque",
        "prova": "Cor que vende x cor que encalha",
        "pergunta": "Qual cor sempre sobra no seu estoque?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Cada cor multiplica estoque e risco",
          "Como decidir a cartela: dado de venda, não gosto",
          "Quando uma cor nova ajuda e quando só divide a venda"
        ]
      },
      {
        "id": "P18",
        "tema": "Produto",
        "assunto": "A reclamação de tamanho que virou ajuste de modelagem",
        "prova": "Caso + foto",
        "pergunta": "Você revisa modelagem com base em avaliação?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Como a reclamação chegou e como foi rastreada",
          "O ajuste feito na modelagem",
          "O efeito em devolução e em avaliação"
        ]
      },
      {
        "id": "P19",
        "tema": "Ficha técnica",
        "assunto": "Ficha técnica completa: o documento que protege a margem antes do produto existir",
        "prova": "Foto de uma ficha (sem dado sensível)",
        "pergunta": "Todos os seus produtos têm ficha técnica?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que não pode faltar: consumo, aviamento, tempo e custo",
          "Como ela protege a margem antes de a peça existir",
          "O que acontece com quem precifica sem ficha"
        ]
      },
      {
        "id": "P20",
        "tema": "Foto",
        "assunto": "Essa foto vende, essa não vende: o que muda na primeira imagem",
        "prova": "Comparativo + conversão",
        "pergunta": "Quem faz suas fotos: estúdio, equipe ou o dono?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que a primeira imagem precisa mostrar",
          "O que muda a conversão: fundo, enquadramento, peça no corpo",
          "Como testar uma foto contra a outra"
        ]
      }
    ]
  },
  {
    "letra": "M",
    "dia": 3,
    "nome": "Margem, preço e caixa",
    "papel": "A conta que separa faturamento de resultado",
    "assuntos": [
      {
        "id": "M01",
        "tema": "Precificação",
        "assunto": "A conta completa do produto no marketplace, do custo ao lucro líquido",
        "prova": "Conta real: custo R$ 22, venda R$ 59,90, 18% de taxa e imposto, R$ 7 de tarifa, R$ 20,11 líquidos",
        "pergunta": "Qual margem líquida você considera saudável?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Linha por linha: custo, comissão, imposto, tarifa e frete",
          "O que sobra por peça, em reais e em percentual",
          "Onde a maioria erra: esquecer o imposto e a tarifa fixa"
        ]
      },
      {
        "id": "M02",
        "tema": "Precificação",
        "assunto": "Preço mínimo: a linha abaixo da qual a Swisz não vende",
        "prova": "Como é calculado por canal",
        "pergunta": "Você tem preço mínimo definido por SKU?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O que entra na conta do piso",
          "Por que o piso muda de um canal para o outro",
          "O que fazer quando a campanha pede preço abaixo dele"
        ]
      },
      {
        "id": "M03",
        "tema": "Precificação",
        "assunto": "Mesmo produto, preço diferente por canal",
        "prova": "Comissão e preço por canal",
        "pergunta": "Você pratica o mesmo preço em todos os canais?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O custo de cada canal entra no preço daquele canal",
          "O cuidado com a paridade e com o cliente que compara",
          "Onde vale ter o melhor preço"
        ]
      },
      {
        "id": "M04",
        "tema": "Precificação",
        "assunto": "Guerra de preço: quando entrar e quando sair",
        "prova": "Caso real de concorrente derrubando preço",
        "pergunta": "O que você faz quando o concorrente derruba o preço?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Quando entrar: custo menor ou necessidade de girar estoque",
          "Quando sair: o concorrente está queimando margem",
          "O que fazer em vez de baixar: foto, kit, prazo"
        ]
      },
      {
        "id": "M05",
        "tema": "Precificação",
        "assunto": "Frete: quanto o subsídio come da margem",
        "prova": "Conta do impacto",
        "pergunta": "Você embute o frete ou absorve?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Quem paga o frete grátis é a margem",
          "A conta do subsídio por pedido",
          "Como usar o piso de frete grátis para subir o ticket"
        ]
      },
      {
        "id": "M06",
        "tema": "Custo invisível",
        "assunto": "Os custos que não aparecem no extrato no mesmo dia",
        "prova": "Lista: devolução, retrabalho, avaria, peça perdida",
        "pergunta": "Qual custo invisível você descobriu tarde demais?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A lista: devolução, retrabalho, avaria e peça perdida",
          "Por que aparecem tarde e somem na média",
          "Como trazer cada um para a conta do produto"
        ]
      },
      {
        "id": "M07",
        "tema": "Custo invisível",
        "assunto": "Quanto custa de verdade uma peça devolvida",
        "prova": "Conta: frete de volta, taxa, peça avariada",
        "pergunta": "Você sabe o custo de cada devolução?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Frete de volta, taxa e a peça que não volta ao estoque",
          "Quantas vendas boas são necessárias para pagar uma devolução",
          "O que reduz na origem: medida, foto e descrição"
        ]
      },
      {
        "id": "M08",
        "tema": "Custo invisível",
        "assunto": "Peça manchada e peça perdida: o prejuízo de um mês sem controle de qualidade",
        "prova": "Peças descartadas ou retrabalhadas",
        "pergunta": "Você mede quantas peças perde por mês?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Onde as perdas acontecem: corte, costura, acabamento ou transporte",
          "Quanto somam ao fim de um mês",
          "O controle que estanca: conferência por etapa"
        ]
      },
      {
        "id": "M09",
        "tema": "Ads",
        "assunto": "Quanto do faturamento vai para ads e qual é o teto",
        "prova": "% de ads sobre faturamento",
        "pergunta": "Enquete: quanto % você investe em ads?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O percentual de hoje e o teto definido",
          "Por que o teto vem da margem, não da vontade de crescer",
          "O que faz quando passa do teto"
        ]
      },
      {
        "id": "M10",
        "tema": "Ads",
        "assunto": "ROAS de equilíbrio: a conta que diz se a campanha se paga",
        "prova": "Fórmula aplicada a um SKU",
        "pergunta": "Você sabe seu ROAS de equilíbrio?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "A fórmula e de onde vem cada número",
          "Por que ele muda de SKU para SKU",
          "O que pausar quando a campanha fica abaixo dele"
        ]
      },
      {
        "id": "M11",
        "tema": "Campanhas",
        "assunto": "Campanha do marketplace: quando participar e quando ficar de fora",
        "prova": "Critério + caso",
        "pergunta": "Você entra em todas as campanhas?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O critério: sobra margem depois do desconto e da comissão?",
          "O ganho indireto: posição no canal e giro de estoque",
          "Quando ficar de fora é a decisão certa"
        ]
      },
      {
        "id": "M12",
        "tema": "Caixa",
        "assunto": "Faturamento não é caixa: o mês que vendeu muito e faltou dinheiro",
        "prova": "Caso real (pode ser em %)",
        "pergunta": "Já viveu mês de venda alta e caixa apertado?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Por que vender muito pode esvaziar o caixa",
          "Prazo de recebimento contra prazo de pagamento",
          "O que mudou na gestão depois daquele mês"
        ]
      },
      {
        "id": "M13",
        "tema": "Caixa",
        "assunto": "A fábrica comporta X, o caixa permite Y",
        "prova": "Capacidade instalada x produção atual",
        "pergunta": "Enquete: o que trava mais seu crescimento hoje: caixa, produção ou venda?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "A capacidade instalada e o que o caixa consegue financiar",
          "O crescimento que cabe sem estourar o capital de giro",
          "O que destrava: prazo, antecipação ou reinvestimento"
        ]
      },
      {
        "id": "M14",
        "tema": "Caixa",
        "assunto": "Prazo de recebimento dos marketplaces e o dinheiro que fica no caminho",
        "prova": "Prazo médio por canal",
        "pergunta": "Quanto tempo leva da venda ao dinheiro na conta?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O prazo de cada canal, da venda ao dinheiro na conta",
          "Quanto de capital fica parado esperando liberação",
          "Como isso entra na escolha de canal"
        ]
      },
      {
        "id": "M15",
        "tema": "Caixa",
        "assunto": "Antecipação de recebíveis: quando vale e quando é armadilha",
        "prova": "Critério de decisão",
        "pergunta": "Enquete: você antecipa recebíveis?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Quanto custa de verdade, em percentual da margem",
          "Quando vale: comprar com desconto ou aproveitar um pico",
          "A armadilha: antecipar todo mês para fechar a conta"
        ]
      },
      {
        "id": "M16",
        "tema": "Caixa",
        "assunto": "Comprar tecido sem travar o fluxo de caixa",
        "prova": "Regra de compra (lote, prazo com fornecedor)",
        "pergunta": "Qual prazo você consegue com fornecedor?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Lote, prazo e frequência de compra",
          "Comprar para a venda prevista, não para o desconto",
          "O que negociar com o fornecedor além de preço"
        ]
      },
      {
        "id": "M17",
        "tema": "Financeiro",
        "assunto": "DRE mensal: a planilha que diz se a empresa ganhou dinheiro",
        "prova": "Estrutura (sem valores)",
        "pergunta": "Você fecha DRE todo mês?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "As linhas: receita, custos variáveis, custos fixos e resultado",
          "A diferença entre DRE e extrato bancário",
          "A decisão que só o DRE permite tomar"
        ]
      },
      {
        "id": "M18",
        "tema": "Financeiro",
        "assunto": "Pró-labore: separar o dinheiro do dono do dinheiro da empresa",
        "prova": "Como o Raphael faz",
        "pergunta": "Enquete: você tem pró-labore fixo?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Por que conta misturada esconde o resultado",
          "Como definiu o valor fixo",
          "O que mudou na leitura da empresa"
        ]
      },
      {
        "id": "M19",
        "tema": "Financeiro",
        "assunto": "Onde reinvestir o lucro: estoque, máquina, gente ou ads",
        "prova": "Regra de alocação",
        "pergunta": "Onde você reinvestiria hoje?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "As quatro opções e o retorno esperado de cada uma",
          "A regra: resolver primeiro o gargalo",
          "Quando não reinvestir e formar reserva"
        ]
      },
      {
        "id": "M20",
        "tema": "Margem",
        "assunto": "O canal que mais vende nem sempre é o que mais lucra",
        "prova": "Ranking por margem x por faturamento",
        "pergunta": "Seu canal mais lucrativo é o que mais vende?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O ranking por faturamento e o ranking por margem",
          "Por que diferem: comissão, frete, anúncio e devolução",
          "Onde pôr energia depois de ver as duas listas"
        ]
      }
    ]
  },
  {
    "letra": "C",
    "dia": 4,
    "nome": "Marketplaces e anúncios",
    "papel": "Algoritmo, canais, reputação, ads",
    "assuntos": [
      {
        "id": "C01",
        "tema": "Algoritmo",
        "assunto": "O que faz um anúncio ganhar relevância na prática",
        "prova": "Fatores observados na operação",
        "pergunta": "O que você sente que mais pesa na relevância?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Os fatores observados: venda, conversão, prazo e reputação",
          "O que é fato medido e o que é hipótese",
          "O que está no controle do vendedor para melhorar"
        ]
      },
      {
        "id": "C02",
        "tema": "Algoritmo",
        "assunto": "O anúncio que caiu de posição: diagnóstico passo a passo",
        "prova": "Métricas antes e depois + causa",
        "pergunta": "Seu anúncio já caiu do nada? O que era?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que olhar primeiro: estoque, preço, reputação e concorrente",
          "A ordem do diagnóstico",
          "O que recuperou a posição"
        ]
      },
      {
        "id": "C03",
        "tema": "Anúncio",
        "assunto": "As regras de título da Swisz por canal",
        "prova": "Regras reais: ML entre 58 e 60 caracteres, sem cor, fechando com estilo ou ocasião",
        "pergunta": "Você escreve título diferente para cada canal?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A regra de cada canal e o porquê dela",
          "O que não entra no título",
          "Como testar uma mudança de título"
        ]
      },
      {
        "id": "C04",
        "tema": "Anúncio",
        "assunto": "O teste de primeira foto que mudou a conversão",
        "prova": "Antes e depois + conversão",
        "pergunta": "Qual teste de foto deu mais resultado pra você?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que foi testado e por quanto tempo",
          "O resultado em conversão",
          "Como montar um teste limpo, mudando uma coisa só"
        ]
      },
      {
        "id": "C05",
        "tema": "Anúncio",
        "assunto": "Vídeo no anúncio: vale a produção?",
        "prova": "Anúncios com e sem vídeo",
        "pergunta": "Enquete: seus anúncios têm vídeo?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que o vídeo mostra que a foto não mostra: o caimento",
          "O custo de produzir contra o ganho em conversão",
          "Em quais produtos priorizar"
        ]
      },
      {
        "id": "C06",
        "tema": "Anúncio",
        "assunto": "A descrição que reduz pergunta e devolução",
        "prova": "Template de descrição",
        "pergunta": "Qual pergunta de cliente mais se repete?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "As perguntas que mais se repetem viram texto do anúncio",
          "Medidas, tecido e caimento sem ambiguidade",
          "O modelo de descrição que usa"
        ]
      },
      {
        "id": "C07",
        "tema": "Esteira",
        "assunto": "Um SKU, 14 contas, uma planilha: a esteira de publicação",
        "prova": "Print da planilha de status por canal",
        "pergunta": "Quanto tempo leva do produto pronto ao anúncio no ar?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "As etapas, do produto pronto ao anúncio no ar",
          "Onde o tempo se perde",
          "Como a planilha de status evita anúncio esquecido"
        ]
      },
      {
        "id": "C08",
        "tema": "Canais",
        "assunto": "O mesmo produto no Mercado Livre e na Shopee: comportamentos diferentes",
        "prova": "Comparativo de um SKU",
        "pergunta": "Enquete: qual é seu canal principal?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Público e ticket diferentes em cada canal",
          "O que muda em preço, foto e campanha",
          "Por que o mesmo SKU tem desempenho diferente"
        ]
      },
      {
        "id": "C09",
        "tema": "Canais",
        "assunto": "O que a Swisz aprendeu em Shein, Temu e TikTok Shop",
        "prova": "1 aprendizado por canal",
        "pergunta": "Quem já está no TikTok Shop? Como está?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Um aprendizado por canal",
          "As exigências e o custo de operar cada um",
          "Para quem vale e para quem não vale"
        ]
      },
      {
        "id": "C10",
        "tema": "Canais",
        "assunto": "Checklist antes de abrir um canal novo",
        "prova": "Checklist",
        "pergunta": "Qual canal você pensa em abrir em 2027?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A margem na conta do canal, antes de abrir",
          "Capacidade de estoque e de atendimento",
          "O que precisa estar pronto no primeiro dia"
        ]
      },
      {
        "id": "C11",
        "tema": "Canais",
        "assunto": "Mais de uma conta no mesmo marketplace: quando faz sentido",
        "prova": "Estratégia de contas",
        "pergunta": "Enquete: você opera mais de uma conta?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Quando faz sentido: público, linha de produto ou risco",
          "O custo de gerir várias contas",
          "O cuidado com as regras da plataforma"
        ]
      },
      {
        "id": "C12",
        "tema": "Logística",
        "assunto": "Full ou envio próprio: o critério de decisão",
        "prova": "Impacto em venda",
        "pergunta": "Quanto do seu volume vai pelo Full?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O ganho em exposição e em prazo",
          "O custo do estoque parado fora de casa",
          "Quais SKUs mandar e quais manter"
        ]
      },
      {
        "id": "C13",
        "tema": "Reputação",
        "assunto": "O que derruba a reputação e como recuperar",
        "prova": "Caso real + plano",
        "pergunta": "Já tomou queda de reputação?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O que derruba: atraso, cancelamento e reclamação",
          "O plano de recuperação, passo a passo",
          "O que mudou no processo para não repetir"
        ]
      },
      {
        "id": "C14",
        "tema": "Reputação",
        "assunto": "A avaliação recorrente que virou mudança no produto",
        "prova": "Print da avaliação + ação",
        "pergunta": "Você lê avaliações toda semana?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Como ler avaliação como pesquisa de produto",
          "O padrão que se repetiu",
          "A mudança feita e o efeito dela"
        ]
      },
      {
        "id": "C15",
        "tema": "Ads",
        "assunto": "Como as campanhas de ads são organizadas",
        "prova": "Estrutura (por curva, por canal)",
        "pergunta": "Você separa campanha por curva ABC?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A estrutura: por curva, por canal e por objetivo",
          "Por que separar campeão de teste",
          "O que olha para decidir a verba"
        ]
      },
      {
        "id": "C16",
        "tema": "Ads",
        "assunto": "Quando desligar um anúncio patrocinado",
        "prova": "Critério",
        "pergunta": "Qual seu critério para pausar?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O critério: retorno abaixo do ponto de equilíbrio por tempo suficiente",
          "Anúncio que vende sozinho não precisa de verba",
          "Pausar não é desistir: é realocar"
        ]
      },
      {
        "id": "C17",
        "tema": "Campanhas",
        "assunto": "Oferta relâmpago: escada de venda ou queima de margem",
        "prova": "Resultado de uma relâmpago",
        "pergunta": "Relâmpago compensa pra você?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que ela dá: volume, posição e giro",
          "O que ela custa: margem e cliente acostumado a desconto",
          "Em quais produtos faz sentido"
        ]
      },
      {
        "id": "C18",
        "tema": "Afiliados",
        "assunto": "Afiliados e creators: o canal que pouca gente mede",
        "prova": "Resultado",
        "pergunta": "Enquete: você trabalha com afiliados?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Como funciona a comissão e quem paga",
          "Como medir o que veio do afiliado",
          "O que funciona: produto certo com criador certo"
        ]
      },
      {
        "id": "C19",
        "tema": "Regras",
        "assunto": "Mudou a regra ou a taxa do marketplace: como a Swisz reage",
        "prova": "Caso recente",
        "pergunta": "Como você fica sabendo das mudanças?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Como fica sabendo e em quanto tempo reage",
          "O primeiro passo: refazer a conta do produto",
          "O que repassar ao preço e o que absorver"
        ]
      },
      {
        "id": "C20",
        "tema": "Site",
        "assunto": "Site próprio e marketplace: o papel de cada um",
        "prova": "Participação do site",
        "pergunta": "Quanto o site representa nas suas vendas?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O marketplace traz tráfego; o site constrói base",
          "A participação de cada um hoje",
          "Como um alimenta o outro"
        ]
      }
    ]
  },
  {
    "letra": "O",
    "dia": 5,
    "nome": "Fábrica, estoque e operação",
    "papel": "Bastidor da estrutura",
    "assuntos": [
      {
        "id": "O01",
        "tema": "Fábrica",
        "assunto": "Um minuto dentro de um setor e o indicador que ele persegue",
        "prova": "Vídeo curto do setor",
        "pergunta": "Qual setor mais te preocupa hoje?",
        "recorrente": true,
        "importancia": 3,
        "topicos": [
          "O que o setor faz e o que entrega para o próximo",
          "O indicador que ele persegue",
          "O que acontece no resto da fábrica quando ele atrasa"
        ]
      },
      {
        "id": "O02",
        "tema": "Corte",
        "assunto": "Encaixe no CAD e desperdício de tecido",
        "prova": "Foto do risco + % de aproveitamento",
        "pergunta": "Você mede aproveitamento de tecido?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Por que o encaixe define o custo do tecido por peça",
          "Como mede o aproveitamento",
          "O que melhora: o risco, a largura do tecido e a grade"
        ]
      },
      {
        "id": "O03",
        "tema": "Costura",
        "assunto": "Facção: como acompanhar prazo e qualidade de quem costura fora",
        "prova": "Relatório de envio e retorno de costura",
        "pergunta": "Qual sua maior dor com facção?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Como acompanha o prazo: envio, retorno e atraso",
          "Como confere a qualidade na volta",
          "O que combinar antes para não discutir depois"
        ]
      },
      {
        "id": "O04",
        "tema": "Costura",
        "assunto": "Romaneio: onde a peça some entre envio e retorno",
        "prova": "Processo de conferência",
        "pergunta": "Já sumiu peça na facção?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que o romaneio registra na ida e na volta",
          "Onde a peça costuma sumir",
          "Como a conferência fecha a conta"
        ]
      },
      {
        "id": "O05",
        "tema": "Acabamento",
        "assunto": "Produtividade por pessoa no acabamento e embalagem",
        "prova": "Métrica do setor",
        "pergunta": "Você mede produtividade individual?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A métrica do setor",
          "O que faz variar de uma pessoa para a outra",
          "Como usar o número sem virar pressão cega"
        ]
      },
      {
        "id": "O06",
        "tema": "Qualidade",
        "assunto": "O defeito mais recorrente do mês e a causa",
        "prova": "Foto + % de reprovação",
        "pergunta": "Qual defeito mais aparece na sua produção?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "O defeito e em que etapa ele nasce",
          "A causa raiz, não o sintoma",
          "O que mudou no processo"
        ]
      },
      {
        "id": "O07",
        "tema": "Qualidade",
        "assunto": "A mancha que derrubou um anúncio: qualidade e algoritmo andam juntos",
        "prova": "Caso real",
        "pergunta": "Você revisa peça a peça ou por amostragem?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Como um defeito vira avaliação ruim e queda de posição",
          "O custo que não aparece: o anúncio perdido",
          "O ponto de inspeção que foi criado"
        ]
      },
      {
        "id": "O08",
        "tema": "PPCP",
        "assunto": "Como se decide o que entra na produção da semana",
        "prova": "Critério de prioridade (ruptura, curva A, giro)",
        "pergunta": "Como você decide o que produzir?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Os critérios de prioridade: ruptura, curva A e giro",
          "Quem decide e com que dado",
          "O que fica para depois, e por quê"
        ]
      },
      {
        "id": "O09",
        "tema": "Estoque",
        "assunto": "Ponto de reposição: a conta que evita ruptura",
        "prova": "Venda média diária x lead time + estoque de segurança",
        "pergunta": "Você tem ponto de reposição por SKU?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "A conta: venda diária × prazo de reposição + estoque de segurança",
          "Por que cada SKU tem o seu",
          "O que acontece sem ele: ruptura ou excesso"
        ]
      },
      {
        "id": "O10",
        "tema": "Estoque",
        "assunto": "O relatório de ruptura por SKU pai e como ele é lido",
        "prova": "Print",
        "pergunta": "Com que frequência você olha ruptura?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que o relatório mostra e como é lido",
          "A frequência de leitura",
          "A ação que cada linha dispara"
        ]
      },
      {
        "id": "O11",
        "tema": "Estoque",
        "assunto": "Ruptura ainda acontece na escala: o caso desta semana",
        "prova": "Caso real + o que foi feito",
        "pergunta": "Qual foi sua última ruptura que doeu?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O que faltou e por quanto tempo ficou fora",
          "A causa: previsão, produção ou insumo",
          "O que foi feito e o que muda no processo"
        ]
      },
      {
        "id": "O12",
        "tema": "Estoque",
        "assunto": "Inventário: a diferença entre o sistema e a prateleira",
        "prova": "% de divergência + causa",
        "pergunta": "Quando foi seu último inventário?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A diferença entre o sistema e a prateleira",
          "De onde ela vem: erro de bipagem, perda ou devolução mal lançada",
          "A rotina de contagem"
        ]
      },
      {
        "id": "O13",
        "tema": "Estoque",
        "assunto": "Endereçamento: como o estoque é organizado para separar rápido",
        "prova": "Foto do estoque",
        "pergunta": "Seu estoque é endereçado?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A lógica de organizar por giro",
          "O ganho em tempo de separação",
          "Como começar de forma simples"
        ]
      },
      {
        "id": "O14",
        "tema": "Expedição",
        "assunto": "Dia de pico na expedição: pedidos, pessoas e processo",
        "prova": "Números do dia + vídeo",
        "pergunta": "Quantos pedidos por dia sua equipe aguenta?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O volume do dia e o tamanho do time",
          "O que foi preparado antes",
          "Onde quase quebrou"
        ]
      },
      {
        "id": "O15",
        "tema": "Expedição",
        "assunto": "Erro de envio: troca de tamanho e cor, e a bipagem que evita",
        "prova": "Processo",
        "pergunta": "Qual seu índice de erro de envio?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Os erros mais comuns: tamanho e cor",
          "Como a bipagem trava o erro na origem",
          "Quanto custa cada erro: reenvio e reputação"
        ]
      },
      {
        "id": "O16",
        "tema": "Sistema",
        "assunto": "O erro de integração que vendeu o que não existia",
        "prova": "Caso real",
        "pergunta": "Enquete: qual ERP você usa?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que aconteceu e como foi percebido",
          "O custo: cancelamento e reputação",
          "A conferência que passou a existir"
        ]
      },
      {
        "id": "O17",
        "tema": "Automação",
        "assunto": "A tarefa manual que virou automação",
        "prova": "Exemplo: card automático no Trello com foto do Drive",
        "pergunta": "Qual tarefa repetitiva você automatizaria?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A tarefa e o tempo que ela tomava",
          "Como foi automatizada",
          "O critério para escolher a próxima"
        ]
      },
      {
        "id": "O18",
        "tema": "Processo",
        "assunto": "O processo escrito depois de dar errado três vezes",
        "prova": "Exemplo de procedimento",
        "pergunta": "Seus processos estão escritos ou na cabeça de alguém?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O erro que se repetiu",
          "O que entrou no procedimento",
          "Como garantir que ele seja seguido"
        ]
      },
      {
        "id": "O19",
        "tema": "Compras",
        "assunto": "A ruptura que começou 40 dias antes, na compra do tecido",
        "prova": "Linha do tempo da compra ao anúncio",
        "pergunta": "Qual é o lead time do seu produto?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "A linha do tempo: compra, corte, costura e anúncio",
          "Onde o atraso nasceu",
          "Por que planejar pelo prazo total, e não só pelo da produção"
        ]
      },
      {
        "id": "O20",
        "tema": "Pós-venda",
        "assunto": "A reclamação investigada que evitou as próximas",
        "prova": "Caso + ação no lote",
        "pergunta": "Você investiga o lote quando chega reclamação?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Da reclamação ao lote: como rastrear",
          "O que foi encontrado",
          "A ação que evitou as próximas"
        ]
      }
    ]
  },
  {
    "letra": "G",
    "dia": 6,
    "nome": "Pessoas, cultura e liderança",
    "papel": "Time, papel do dono, gestão",
    "assuntos": [
      {
        "id": "G01",
        "tema": "Papel do dono",
        "assunto": "Onde foi o tempo do Raphael nesta semana",
        "prova": "Print da agenda",
        "pergunta": "Quanto do seu tempo vai para operação e quanto para estratégia?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A divisão do tempo entre operação, gestão e estratégia",
          "O que surpreendeu ao olhar a agenda",
          "O que pretende mudar"
        ]
      },
      {
        "id": "G02",
        "tema": "Papel do dono",
        "assunto": "A tarefa que o Raphael deixou de fazer e quem assumiu",
        "prova": "Caso real",
        "pergunta": "Qual tarefa você ainda faz e já deveria ter delegado?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Por que era difícil soltar",
          "Como passou adiante: processo, treino e acompanhamento",
          "O que ganhou com o tempo liberado"
        ]
      },
      {
        "id": "G03",
        "tema": "Papel do dono",
        "assunto": "Se o dono sumir uma semana, o que para?",
        "prova": "Reflexão + exemplo",
        "pergunta": "O que para na sua empresa se você sumir 7 dias?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "O que para e o que continua funcionando",
          "O que isso revela sobre dependência do dono",
          "O primeiro processo a tirar das próprias mãos"
        ]
      },
      {
        "id": "G04",
        "tema": "Contratação",
        "assunto": "A ordem das contratações: quem entra primeiro",
        "prova": "Linha do tempo de contratações",
        "pergunta": "Qual foi sua melhor contratação?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Quem entrou primeiro e por quê",
          "O critério: tirar o dono do gargalo",
          "O que faria em outra ordem"
        ]
      },
      {
        "id": "G05",
        "tema": "Contratação",
        "assunto": "Teste antes de efetivar: como o RH avalia freelancer na fábrica",
        "prova": "Processo do RH",
        "pergunta": "Você testa antes de contratar?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Como é o teste na prática",
          "O que se observa além da técnica",
          "Por que isso reduz o erro de contratação"
        ]
      },
      {
        "id": "G06",
        "tema": "Contratação",
        "assunto": "Atitude ou técnica: o que pesa mais",
        "prova": "Visão do Raphael",
        "pergunta": "Enquete: atitude ou técnica?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que dá para treinar e o que não dá",
          "Onde a técnica é inegociável",
          "Um caso que formou essa visão"
        ]
      },
      {
        "id": "G07",
        "tema": "Gestão",
        "assunto": "Avaliação de desempenho na produção: os 12 critérios",
        "prova": "Formulário (sem nomes)",
        "pergunta": "Você avalia desempenho formalmente?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Por que avaliar formalmente na produção",
          "Como os critérios foram escolhidos",
          "O que acontece depois da avaliação"
        ]
      },
      {
        "id": "G08",
        "tema": "Gestão",
        "assunto": "A reunião semanal de gestão: pauta e números",
        "prova": "Estrutura da reunião",
        "pergunta": "Como é sua reunião semanal com o time?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "A pauta fixa e os números que entram",
          "Quem participa e quanto dura",
          "O que sai dela: responsável e prazo"
        ]
      },
      {
        "id": "G09",
        "tema": "Gestão",
        "assunto": "Meta por setor: como cada área sabe se ganhou a semana",
        "prova": "Exemplo de meta",
        "pergunta": "Seu time sabe a meta dele de cabeça?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Uma meta que o próprio setor controla",
          "Como ela fica visível no dia a dia",
          "A ligação com a meta da empresa"
        ]
      },
      {
        "id": "G10",
        "tema": "Gestão",
        "assunto": "Feedback difícil sem perder a pessoa",
        "prova": "Caso real (sem expor ninguém)",
        "pergunta": "Como você dá feedback negativo?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A estrutura: o fato, o impacto e o próximo passo",
          "Em particular, e perto do acontecido",
          "O que não fazer"
        ]
      },
      {
        "id": "G11",
        "tema": "Cultura",
        "assunto": "Manual do colaborador: por que escrever a cultura",
        "prova": "Trecho do manual",
        "pergunta": "Sua cultura está escrita?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Por que escrever o que parecia óbvio",
          "O que entra no manual",
          "Como ele é usado na entrada de gente nova"
        ]
      },
      {
        "id": "G12",
        "tema": "Cultura",
        "assunto": "O comportamento que não é tolerado na Swisz",
        "prova": "Exemplo",
        "pergunta": "Qual comportamento você não tolera no time?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Qual é o comportamento e por que ele não passa",
          "Como isso é dito desde o primeiro dia",
          "O que acontece quando ocorre"
        ]
      },
      {
        "id": "G13",
        "tema": "Cultura",
        "assunto": "Bonificação e reconhecimento na produção: o que funciona",
        "prova": "Modelo real",
        "pergunta": "Enquete: você tem bonificação por meta?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O modelo: meta, critério e valor",
          "O que funcionou e o que não funcionou",
          "O risco de premiar volume e perder qualidade"
        ]
      },
      {
        "id": "G14",
        "tema": "Cultura",
        "assunto": "NR-1 e riscos psicossociais: o que a Swisz fez",
        "prova": "Avaliação aplicada pelo RH",
        "pergunta": "Você já sabe o que a NR-1 exige da sua empresa?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que a norma pede sobre riscos psicossociais",
          "O que foi feito na prática",
          "Por onde uma empresa pequena pode começar"
        ]
      },
      {
        "id": "G15",
        "tema": "Liderança",
        "assunto": "O líder que começou na base",
        "prova": "História real",
        "pergunta": "Já promoveu alguém da operação para liderança?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A trajetória da pessoa",
          "O que ela mostrou antes de ser promovida",
          "O que isso sinaliza para o resto do time"
        ]
      },
      {
        "id": "G16",
        "tema": "Liderança",
        "assunto": "O erro de transformar o melhor operador em líder",
        "prova": "Reflexão",
        "pergunta": "Já errou numa promoção?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Operar bem e liderar bem são habilidades diferentes",
          "O que se perde: um bom operador, e ganha-se um líder ruim",
          "Como avaliar potencial de liderança antes de promover"
        ]
      },
      {
        "id": "G17",
        "tema": "Retenção",
        "assunto": "Quanto custa perder um colaborador treinado",
        "prova": "Estimativa de custo",
        "pergunta": "Qual sua maior dificuldade para reter gente?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que entra na conta: recrutamento, treino e queda de produção",
          "O motivo real da saída",
          "O que retém além de salário"
        ]
      },
      {
        "id": "G18",
        "tema": "Treinamento",
        "assunto": "Os primeiros 7 dias de um colaborador novo",
        "prova": "Checklist de onboarding",
        "pergunta": "Você tem onboarding estruturado?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que a pessoa precisa saber no primeiro dia",
          "Quem acompanha e como",
          "O que se avalia ao fim da semana"
        ]
      },
      {
        "id": "G19",
        "tema": "Família",
        "assunto": "Regras para trabalhar com família na empresa",
        "prova": "Visão do Raphael",
        "pergunta": "Trabalha com família? Qual a regra número 1?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A regra número um",
          "Como separar o papel na empresa do papel em casa",
          "O que fazer quando há conflito"
        ]
      },
      {
        "id": "G20",
        "tema": "Rotina",
        "assunto": "A primeira hora do dia do Raphael",
        "prova": "Rotina real",
        "pergunta": "Como é sua primeira hora do dia?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que faz e o que não faz nessa hora",
          "Por que nessa ordem",
          "O que mudou desde que adotou a rotina"
        ]
      }
    ]
  },
  {
    "letra": "V",
    "dia": 0,
    "nome": "Visão, decisões e lições",
    "papel": "Reflexão, aquisições, erros, próximos passos",
    "assuntos": [
      {
        "id": "V01",
        "tema": "Aquisição",
        "assunto": "A nova aquisição: o que foi comprado, que gargalo resolve, em quanto tempo se paga",
        "prova": "Foto + racional + payback",
        "pergunta": "Qual foi o melhor investimento que você fez na operação?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "O gargalo que a aquisição resolve",
          "A conta do retorno: em quanto tempo se paga",
          "O que foi considerado e descartado"
        ]
      },
      {
        "id": "V02",
        "tema": "Aquisição",
        "assunto": "Máquina ou pessoa: quando automatizar",
        "prova": "Caso",
        "pergunta": "O que você automatizaria se tivesse caixa?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O critério: volume, repetição e custo",
          "O que a máquina não resolve",
          "Um caso real da operação"
        ]
      },
      {
        "id": "V03",
        "tema": "Aquisição",
        "assunto": "O investimento que não se pagou e onde o racional falhou",
        "prova": "Caso real",
        "pergunta": "Qual investimento você se arrepende de ter feito?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O racional na época",
          "Onde a conta falhou",
          "O que passou a perguntar antes de investir"
        ]
      },
      {
        "id": "V04",
        "tema": "Decisão",
        "assunto": "A decisão difícil da semana e os critérios usados",
        "prova": "Caso + hierarquia: margem, crescimento, operação, velocidade, posicionamento",
        "pergunta": "Qual decisão você está adiando?",
        "recorrente": true,
        "importancia": 5,
        "topicos": [
          "As opções que estavam na mesa",
          "Os critérios, na ordem: margem, crescimento, operação, velocidade e posicionamento",
          "O que decidiu e do que abriu mão"
        ]
      },
      {
        "id": "V05",
        "tema": "Decisão",
        "assunto": "A oportunidade que a Swisz recusou",
        "prova": "Caso",
        "pergunta": "Qual oportunidade você recusou e não se arrepende?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que era e por que parecia boa",
          "O motivo do não",
          "O que teria custado dizer sim"
        ]
      },
      {
        "id": "V06",
        "tema": "Linha do tempo",
        "assunto": "A operação neste mesmo mês em 2020, 2022 e hoje",
        "prova": "Fotos lado a lado",
        "pergunta": "Manda uma foto do começo da sua operação",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Como era a operação em cada momento",
          "A mudança mais importante de um para o outro",
          "O que continua igual"
        ]
      },
      {
        "id": "V07",
        "tema": "Linha do tempo",
        "assunto": "O primeiro funcionário, o primeiro galpão, o primeiro marco",
        "prova": "História",
        "pergunta": "Qual marco você lembra até hoje?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "A história de cada marco",
          "O medo de dar cada passo",
          "O que cada um destravou"
        ]
      },
      {
        "id": "V08",
        "tema": "Lição",
        "assunto": "O erro mais caro da trajetória",
        "prova": "História + quanto custou",
        "pergunta": "Qual foi o erro mais caro do seu negócio?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que aconteceu",
          "Quanto custou, em dinheiro e em tempo",
          "A regra que nasceu dele"
        ]
      },
      {
        "id": "V09",
        "tema": "Lição",
        "assunto": "O que o Raphael faria diferente se começasse hoje",
        "prova": "Lista curta",
        "pergunta": "E você, o que faria diferente?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O que faria antes",
          "O que não faria",
          "O que faria igual"
        ]
      },
      {
        "id": "V10",
        "tema": "Mercado",
        "assunto": "A notícia da semana e o impacto prático para quem vende moda",
        "prova": "Notícia + leitura",
        "pergunta": "Isso afeta sua operação? Como?",
        "recorrente": true,
        "importancia": 4,
        "topicos": [
          "O fato em uma frase",
          "O que muda na conta ou na operação de quem vende moda",
          "O que fazer agora"
        ]
      },
      {
        "id": "V11",
        "tema": "Mercado",
        "assunto": "Shein e Temu: concorrente ou canal",
        "prova": "Visão + experiência real nos dois",
        "pergunta": "Enquete: concorrente ou canal?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Onde competem com a marca nacional",
          "O que ensinam quando usados como canal",
          "Onde a marca nacional leva vantagem"
        ]
      },
      {
        "id": "V12",
        "tema": "Mercado",
        "assunto": "O que o seller vai precisar ter em 2027 que não tem hoje",
        "prova": "Visão",
        "pergunta": "O que você muda em 2027?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "As mudanças que já estão a caminho",
          "O que vai deixar de funcionar",
          "O que começar a construir agora"
        ]
      },
      {
        "id": "V13",
        "tema": "Visão",
        "assunto": "O que está sendo construído agora na Swisz",
        "prova": "Bastidor do projeto",
        "pergunta": "Qual é seu próximo grande passo?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O projeto e o problema que ele resolve",
          "Em que fase está",
          "O que espera dele"
        ]
      },
      {
        "id": "V14",
        "tema": "Visão",
        "assunto": "Vender produto ou construir marca dentro do marketplace",
        "prova": "Visão",
        "pergunta": "Você vende marca ou vende produto?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "Vender produto: a disputa é por preço",
          "Construir marca: ser procurado pelo nome",
          "O que dá para fazer dentro do marketplace"
        ]
      },
      {
        "id": "V15",
        "tema": "Reflexão",
        "assunto": "O teto invisível de quem cresce faturamento sem estrutura",
        "prova": "Reflexão + exemplo",
        "pergunta": "Onde você sente que bateu no teto?",
        "recorrente": false,
        "importancia": 5,
        "topicos": [
          "Os sinais de que a operação bateu no teto",
          "O que falta: processo, gente ou caixa",
          "O que precisou mudar no próprio dono"
        ]
      },
      {
        "id": "V16",
        "tema": "Reflexão",
        "assunto": "Competir sem se comparar: com quem o Raphael aprende hoje",
        "prova": "Referências",
        "pergunta": "Com quem você aprende hoje?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Com quem aprende e o que pega de cada um",
          "A diferença entre referência e comparação",
          "Como filtra o que serve para a própria operação"
        ]
      },
      {
        "id": "V17",
        "tema": "Reflexão",
        "assunto": "Constância: o hábito de gestão que não falha há 12 meses",
        "prova": "Hábito + resultado",
        "pergunta": "Qual hábito de gestão você mantém toda semana?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O hábito e como ele é feito",
          "Por que não falha: está na agenda, não na vontade",
          "O resultado depois de doze meses"
        ]
      },
      {
        "id": "V18",
        "tema": "Bastidor",
        "assunto": "Visita, feira ou viagem de pesquisa: 3 coisas que voltaram para a operação",
        "prova": "Fotos + aprendizados",
        "pergunta": "Qual evento realmente valeu pra você?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "Três coisas que voltaram para a operação",
          "O que viu e não serve para a própria realidade",
          "Como decide a qual evento ir"
        ]
      },
      {
        "id": "V19",
        "tema": "Bastidor",
        "assunto": "A conversa com um fornecedor ou especialista que mudou uma decisão",
        "prova": "Resumo",
        "pergunta": "Qual parceiro mais te ensinou?",
        "recorrente": false,
        "importancia": 3,
        "topicos": [
          "O que foi dito na conversa",
          "A decisão que mudou",
          "Por que vale perguntar a quem enxerga muitas operações"
        ]
      },
      {
        "id": "V20",
        "tema": "Case",
        "assunto": "Case de mentorado: o problema, a mudança e o resultado",
        "prova": "Case autorizado com número real",
        "pergunta": "Quem aqui vive o mesmo problema?",
        "recorrente": false,
        "importancia": 4,
        "topicos": [
          "O ponto de partida e o problema",
          "A mudança feita",
          "O resultado, e o que ainda falta"
        ]
      }
    ]
  }
]

export const LARGADA: AssuntoDaLargada[] = [
  {
    "id": "L-2026-11-25",
    "data": "2026-11-25",
    "assunto": "Boas-vindas: por que o grupo existe e como funciona a rotação da semana",
    "prova": "Áudio do Raphael",
    "pergunta": "Enquete de apresentação: canal principal e maior gargalo hoje",
    "importancia": 4,
    "topicos": [
      "Por que o grupo existe e para quem ele é",
      "A rotação: um pilar para cada dia da semana",
      "O combinado: todo mundo responde, ninguém só assiste",
      "O que não entra no grupo"
    ]
  },
  {
    "id": "L-2026-11-26",
    "data": "2026-11-26",
    "assunto": "Véspera da Black Friday na Swisz: estoque, preço mínimo e o que foi produzido a mais",
    "prova": "Foto do estoque pronto",
    "pergunta": "O que você preparou diferente este ano?",
    "importancia": 5,
    "topicos": [
      "O que foi produzido a mais, e com base em quê",
      "O preço mínimo por SKU para a data",
      "O plano da expedição para o pico"
    ]
  },
  {
    "id": "L-2026-11-27",
    "data": "2026-11-27",
    "assunto": "Black Friday ao vivo: parciais de manhã, tarde e noite",
    "prova": "Prints ao longo do dia + vídeo da expedição",
    "pergunta": "Como está seu dia até agora?",
    "importancia": 5,
    "topicos": [
      "Parcial da manhã: o que abriu bem",
      "Parcial da tarde: o que foi ajustado no caminho",
      "Parcial da noite: o que surpreendeu",
      "O bastidor da expedição"
    ]
  },
  {
    "id": "L-2026-11-28",
    "data": "2026-11-28",
    "assunto": "Resultado da Black Friday e o sistema que permitiu o número",
    "prova": "Print do fechamento",
    "pergunta": "Enquete: sua BF foi boa em faturamento, em margem ou nos dois?",
    "importancia": 5,
    "topicos": [
      "O número, e o que ele significa em margem — não só em venda",
      "O sistema por trás: estoque, preço e operação",
      "O que se repetiu do ano passado e o que foi novo"
    ]
  },
  {
    "id": "L-2026-11-29",
    "data": "2026-11-29",
    "assunto": "O que deu errado na Black Friday e o que muda para 2027",
    "prova": "Caso real",
    "pergunta": "Qual foi seu maior aprendizado da data?",
    "importancia": 4,
    "topicos": [
      "O que falhou e quando foi percebido",
      "Quanto custou",
      "O que muda no plano de 2027"
    ]
  },
  {
    "id": "L-2026-11-30",
    "data": "2026-11-30",
    "assunto": "Cyber Monday e o destino do estoque que sobrou",
    "prova": "Estoque remanescente por curva",
    "pergunta": "O que você faz com o que sobrou da BF?",
    "importancia": 5,
    "topicos": [
      "O que sobrou, por curva",
      "O destino de cada grupo: repor, segurar ou liquidar",
      "O que não queimar: a curva A"
    ]
  },
  {
    "id": "L-2026-12-01",
    "data": "2026-12-01",
    "assunto": "Dezembro: Natal, 12.12 e pico de verão. O plano do mês",
    "prova": "Plano de produção e campanhas",
    "pergunta": "Qual é sua maior data de dezembro?",
    "importancia": 4,
    "topicos": [
      "As datas do mês e o prazo de produção para cada uma",
      "O limite de envio para chegar antes do Natal",
      "O que muda no mix: festa, branco e verão"
    ]
  }
]

export const CORINGAS: Coringa[] = [
  {
    "id": "coringa-recorde",
    "gatilho": "Recorde de venda, produção ou pedidos",
    "angulo": "O recorde e o sistema que permitiu",
    "pergunta": "Qual foi seu último recorde e o que estava diferente?",
    "topicos": [
      "O número e o contexto dele",
      "O que estava diferente na operação",
      "O que precisa virar rotina para repetir"
    ]
  },
  {
    "id": "coringa-crise",
    "gatilho": "Crise: conta suspensa, anúncio derrubado, ruptura grave, atraso de facção, falha de integração",
    "angulo": "O que aconteceu, como foi tratado, o que muda",
    "pergunta": "Já passou por isso? Como resolveu?",
    "topicos": [
      "O que aconteceu, sem dourar",
      "Como foi tratado nas primeiras horas",
      "O que muda para não repetir"
    ]
  },
  {
    "id": "coringa-aquisicao",
    "gatilho": "Nova aquisição: máquina, sistema, galpão, pessoa-chave",
    "angulo": "Gargalo que resolve + payback",
    "pergunta": "Qual seria sua próxima aquisição?",
    "topicos": [
      "O gargalo que resolve",
      "Em quanto tempo se paga",
      "O que muda na rotina do time"
    ]
  },
  {
    "id": "coringa-regra-de-marketplace",
    "gatilho": "Mudança de regra ou taxa de marketplace",
    "angulo": "O impacto na conta do produto",
    "pergunta": "Como isso mexe na sua margem?",
    "topicos": [
      "O que mudou e a partir de quando",
      "A conta do produto antes e depois",
      "O que repassar ao preço e o que absorver"
    ]
  },
  {
    "id": "coringa-noticia",
    "gatilho": "Notícia de mercado (tributação, importação, plataformas)",
    "angulo": "Leitura prática para o seller",
    "pergunta": "Você já está se preparando?",
    "topicos": [
      "O fato em uma frase",
      "Quem é afetado, e como",
      "O que dá para fazer desde já"
    ]
  },
  {
    "id": "coringa-data-comercial",
    "gatilho": "Data comercial a 7 dias",
    "angulo": "O plano de preparação da Swisz",
    "pergunta": "O que você já deixou pronto?",
    "topicos": [
      "O que precisa estar pronto, e até que dia",
      "Estoque, preço mínimo e expedição",
      "O que aprendeu na mesma data do ano passado"
    ]
  },
  {
    "id": "coringa-pergunta-de-membro",
    "gatilho": "Pergunta forte de um membro",
    "angulo": "Vira o tema do dia (com permissão)",
    "pergunta": "Quem mais vive isso?",
    "topicos": [
      "A pergunta, com a permissão de quem fez",
      "A resposta com um exemplo da própria operação",
      "O convite para quem vive o mesmo contar como resolveu"
    ]
  },
  {
    "id": "coringa-mentorado",
    "gatilho": "Resultado de mentorado",
    "angulo": "Case com número real (com autorização)",
    "pergunta": "Quem tem o mesmo gargalo?",
    "topicos": [
      "O ponto de partida",
      "A mudança feita",
      "O resultado, com número autorizado"
    ]
  }
]

export const DINAMICAS: Dinamica[] = [
  {
    "quando": "Toda segunda",
    "nome": "Enquete do painel",
    "como": "Enquete rápida ligada ao número do dia"
  },
  {
    "quando": "Segunda a sexta",
    "nome": "Desafio da semana",
    "como": "Lança na segunda, fecha na sexta. Ex.: calcular a margem líquida dos 3 mais vendidos; revisar o título dos 5 principais anúncios; medir devolução do mês por motivo; listar SKUs sem venda há 60 dias"
  },
  {
    "quando": "Quarta, quinzenal",
    "nome": "Hot seat",
    "como": "Um membro traz um problema real, o Raphael responde em áudio e o grupo contribui"
  },
  {
    "quando": "Toda sexta",
    "nome": "Erro da semana",
    "como": "Cada um conta um erro e o que mudou depois dele"
  },
  {
    "quando": "Mensal",
    "nome": "Q&A ao vivo",
    "como": "Perguntas acumuladas no mês respondidas ao vivo"
  },
  {
    "quando": "Entrada de membro",
    "nome": "Apresentação padrão",
    "como": "Nome, loja, canal principal, maior gargalo hoje"
  },
  {
    "quando": "Fim do mês",
    "nome": "Curadoria",
    "como": "As 5 melhores trocas do grupo no mês"
  }
]

/** Chave `AAAA-MM`. */
export const SAZONAL: Record<string, GanchoDoMes> = {
  "2026-12": {
    "gancho": "12.12, Natal, Réveillon",
    "assuntos": [
      "Prazo de produção e envio para o Natal",
      "branco e festa para o Réveillon",
      "retrospectiva 2026 em números",
      "planejamento 2027"
    ]
  },
  "2027-01": {
    "gancho": "Liquidação de verão, virada do ano",
    "assuntos": [
      "Queima da curva C",
      "DRE do ano",
      "metas 2027 desdobradas",
      "reposição de verão"
    ]
  },
  "2027-02": {
    "gancho": "Carnaval (6 a 9/02)",
    "assuntos": [
      "Produto de Carnaval: lote curto ou ficar de fora",
      "compra de tecido para outono e inverno"
    ]
  },
  "2027-03": {
    "gancho": "Dia da Mulher (08/03), Dia do Consumidor (15/03)",
    "assuntos": [
      "Lançamento de outono",
      "precificação da coleção nova",
      "campanha do consumidor: entrar ou não"
    ]
  },
  "2027-04": {
    "gancho": "Entressafra",
    "assuntos": [
      "Produção de inverno em ritmo",
      "ficha técnica de inverno revisada",
      "preparação para o Dia das Mães"
    ]
  },
  "2027-05": {
    "gancho": "Dia das Mães (09/05)",
    "assuntos": [
      "Kits e presente",
      "a maior data do semestre",
      "expedição de pico"
    ]
  },
  "2027-06": {
    "gancho": "Dia dos Namorados (12/06), festa junina, inverno",
    "assuntos": [
      "Pico de inverno",
      "looks de festa junina",
      "reposição de inverno sem sobrar"
    ]
  },
  "2027-07": {
    "gancho": "Liquidação de inverno, meio do ano",
    "assuntos": [
      "Balanço do semestre",
      "o que sobrou do inverno",
      "plano do segundo semestre"
    ]
  },
  "2027-08": {
    "gancho": "Virada de coleção",
    "assuntos": [
      "Compra de tecido de verão",
      "lançamento primavera e verão",
      "Dia dos Pais (08/08) só para quem vende masculino"
    ]
  },
  "2027-09": {
    "gancho": "9.9, primavera",
    "assuntos": [
      "Lançamento de verão",
      "início do planejamento da Black Friday"
    ]
  },
  "2027-10": {
    "gancho": "10.10",
    "assuntos": [
      "Produção antecipada para a BF",
      "preço mínimo por SKU",
      "estoque de segurança"
    ]
  },
  "2027-11": {
    "gancho": "11.11, Black Friday (26/11)",
    "assuntos": [
      "Semana da BF ao vivo",
      "pós-BF",
      "o ciclo recomeça"
    ]
  }
}
