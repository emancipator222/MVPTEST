# TV Chart

Mini template local para visualizar gráficos do TradingView e testar ideias rápidas de UI.

## Requisitos

- Node.js 18 ou superior.

## Como rodar

```bash
cd tv-chart
npm start
# abrir http://localhost:3000
```

## Controles

- **Símbolo**: digite o código no formato `EXCHANGE:TICKER` (ex.: `BINANCE:BTCUSDT`) e pressione Enter ou clique em **Aplicar**.
- **Intervalos**: escolha entre 1, 5, 15, 60 minutos ou Diário (`D`).
- **Tema**: alterne entre claro e escuro com o botão de tema.
- **Menu lateral**: use **TV Charts** para exibir o gráfico e **SWPE** (placeholder) para reservar espaço para outras ferramentas.
- O último símbolo carregado é salvo automaticamente no `localStorage`.

## Observações

- O servidor usa apenas módulos nativos (`http` e `fs`) para servir os arquivos estáticos em `http://localhost:3000`.
- O gráfico é fornecido pelo script oficial do TradingView (`tv.js`) e requer conexão com a internet para carregar o widget.
