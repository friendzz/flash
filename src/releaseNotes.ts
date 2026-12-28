/** Notas de versão exibidas em Ajustes → Novidades. Mais recente primeiro. Manter em sincronia com CHANGELOG.md */
export const RELEASE_NOTES: { version: string; date: string; title: string; items: string[] }[] = [
  {
    version: '0.2.1',
    date: '2026-12-28',
    title: 'Correção: sobra no reinício',
    items: [
      'Reiniciar ciclo agora mantém o saldo que sobrou e soma a recarga por cima',
      'Reinícios já feitos são corrigidos automaticamente',
      'A sobra aparece como "Sobra do ciclo anterior" no detalhe do flash e no painel',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-28',
    title: 'Saldo flexível e recarga antecipada',
    items: [
      'Novo botão "Opções" no detalhe do flash',
      'Reiniciar ciclo: recebeu antes do dia combinado? O ciclo recomeça na hora com o valor cheio (dá pra escolher os 2 flashes de uma vez)',
      'Ajustar saldo do mês: digite o saldo que o flash tem agora e a diferença vira saldo flexível só neste ciclo',
      'Transferência entre flashes: baixe um e suba o outro no mesmo valor',
      'Saldo normal (recarga) e saldo flexível (bônus + ajustes) aparecem separados no painel e no detalhe',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-13',
    title: 'Primeira versão (MVP offline)',
    items: [
      'Instalável como app (iPhone, Android e Mac) e funciona 100% offline depois de instalado',
      'Dados salvos só neste aparelho, sem conta e sem sincronização',
      'Cadastro de flashes com apelido, cor, ícone, valor e dia da recarga',
      'Bateria "drink" com o saldo de cada flash em camadas e a linha do saldo ideal de hoje',
      'Alerta de ritmo: check verde quando está no caminho, alerta vermelho quando está acima do ideal',
      '"Pra fechar o ciclo": quanto dá pra gastar por dia até a próxima recarga',
      'Lançamento rápido: teclado numérico, lugar com autocompletar e flash sugerido pelo lugar',
      'Sugestão do lugar pela localização (quando o GPS está disponível)',
      'Crédito/bônus que soma ao saldo do ciclo',
      'Gráfico de ritmo por flash (saldo real × ideal)',
      'Histórico por dia com filtro por flash; editar e excluir com desfazer',
      'Cadastro de estabelecimentos pelo nome',
      'Exportar e importar backup em JSON',
      'Tema claro, escuro ou do sistema',
    ],
  },
]
