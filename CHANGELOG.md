# Changelog

Histórico de mudanças do app **Tem Flash?** · formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [0.2.1] - 2026-12-28

### Corrigido
- Reiniciar ciclo descartava o saldo restante; agora a sobra continua e a recarga soma por cima (reinícios já feitos são recalculados automaticamente)
- Cálculo de saldo num instante ignora lançamentos posteriores a ele

## [0.2.0] - 2026-12-28

Saldo flexível e recarga antecipada.

### Adicionado
- Botão "Opções" no detalhe do flash (ajustar saldo, reiniciar ciclo, editar flash)
- Reiniciar ciclo (recarga antecipada): recomeça o ciclo agora com o valor normal; a recarga do dia combinado conta como recebida
- Ajustar saldo do mês: diferença lançada como saldo flexível do ciclo (positivo ou negativo)
- Transferência entre flashes (um desce, o outro sobe no mesmo valor)
- Saldo normal × flexível no painel, na lista de flashes e no detalhe
- Histórico mostra ajustes e reinícios (tocar para excluir)

## [0.1.0] - 2026-12-13

Primeira versão (MVP offline).

### Adicionado
- PWA instalável (iPhone, Android e Mac), 100% offline depois de instalado
- Dados salvos localmente no aparelho (sem conta, sem sincronização)
- Cadastro de flashes: apelido, cor, ícone, valor do ciclo e dia da recarga
- Bateria "drink" com o saldo de cada flash em camadas e a linha do saldo ideal de hoje
- Alerta de ritmo (check verde / alerta vermelho) e "Pra fechar o ciclo" (R$/dia até a recarga)
- Lançamento rápido com teclado numérico, autocompletar de lugar e flash sugerido pelo lugar
- Sugestão do lugar pela localização (GPS)
- Crédito/bônus somando ao saldo do ciclo
- Gráfico de ritmo por flash (saldo real × ideal)
- Histórico por dia com filtro, edição, exclusão e desfazer
- Cadastro de estabelecimentos pelo nome
- Exportar/importar backup em JSON
- Tema claro, escuro ou do sistema

### Planejado
- Pin do estabelecimento no mapa
- Backend, login e sincronização entre aparelhos
