# Chrome Prompt API Playground

Aplicacao em React com Material UI para explorar a Prompt API do Chrome em ambiente local, ajustando `temperature`, `topK` e acompanhando o estado do modelo on-device.

## Recursos

- Interface em Material UI com layout responsivo.
- Controles de `temperature` e `topK` sincronizados com os limites informados pela API.
- Streaming da resposta em tempo real.
- Monitoramento dos estados `available`, `downloadable`, `downloading` e `unavailable`.
- Download progressivo do modelo exibido na interface quando o navegador expoe progresso.
- Criacao da sessao a partir do `submit` do formulario, respeitando a exigencia de gesto do usuario.

## Stack

- React
- Vite
- Material UI
- Prompt API do Chrome

## Requisitos

- Google Chrome ou Chrome Canary com suporte aos recursos de IA on-device.
- Flags da Prompt API habilitadas no navegador. Consulte a documentacao oficial para a lista atual:
  https://developer.chrome.com/docs/ai/prompt-api

## Como executar

```bash
npm install
npm run dev
```

Abra a URL exibida pelo Vite em `localhost`.

## Observacoes

- Se o status estiver como `downloadable`, o primeiro envio pode iniciar a preparacao do modelo local.
- Se o status estiver como `downloading`, aguarde a conclusao e envie novamente.
- O projeto depende de APIs experimentais do Chrome e pode mudar conforme a evolucao da documentacao oficial.
