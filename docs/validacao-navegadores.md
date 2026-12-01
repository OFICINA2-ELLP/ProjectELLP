# Matriz de validação: toque, teclado e diálogos (issue #44)

Registro de onde o jogo foi verificado. Cada linha diz o navegador, o dispositivo, **se o ambiente é emulado ou real** e o resultado de cada ponto. Linhas **Pendente** precisam ser preenchidas por quem tiver o aparelho ou o navegador.

Legenda: ✅ passou · ❌ falhou · — não se aplica · ⏳ pendente

## O que é verificado

| Ponto | Como verificar |
| --- | --- |
| **Teclado** | Setas e WASD movem; duas teclas andam na diagonal; `R` reinicia. |
| **Toque** | Cada botão do direcional anda enquanto segurado e para ao soltar; dois botões juntos andam na diagonal. |
| **Diálogo** | Ao pegar a moeda, a pergunta abre em tela cheia, com as 4 respostas visíveis (rolando, se preciso), foco na 1ª e fecha ao responder. |
| **Canvas e HUD** | O mapa cabe na tela sem rolagem horizontal; o HUD (Fase / Moedas / Mortes) fica em uma linha. |

O direcional só aparece em telas de toque (`pointer: coarse`). Com mouse ele fica escondido.

## Resultados

Validação em Chromium 158 com emulação de dispositivo (tamanho de tela, toque e `pointer: coarse`), em 30/11/2026. O toque foi enviado pelo protocolo do Chrome (`Input.dispatchTouchEvent`), e a posição do jogador foi lida dos pixels do canvas. Para chegar à pergunta, o teste joga de verdade até a moeda, usando o próprio direcional.

> **Reprodutibilidade:** esta execução foi local e o script não está versionado; não há suíte Playwright no repositório nem no CI. Os ✅ abaixo registram o resultado daquela execução, mas não são reproduzíveis automaticamente — refaça a lista de "Como registrar uma linha nova" a cada mudança de toque, layout ou diálogo.

| Navegador | Dispositivo / tela | Ambiente | Teclado | Toque | Diálogo | Canvas e HUD | Observações |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Chromium 158 | Pixel 7 (412×839) | Emulado | — | ✅ | ✅ | ✅ | |
| Chromium 158 | iPhone 13 (390×664) | Emulado | — | ✅ | ✅ | ✅ | Motor Chromium, não Safari |
| Chromium 158 | iPhone SE (320×568) | Emulado | — | ✅ | ✅ | ✅ | Botões reduzidos para 56 px para o direcional caber na tela |
| Chromium 158 | 320×568 (menor largura comum) | Emulado | — | ✅ | ✅ | ✅ | |
| Chromium 158 | iPad Mini (768×1024) | Emulado | — | ✅ | ✅ | ✅ | |
| Chromium 158 | iPhone 13 deitado (750×342) | Emulado | — | ✅ | ✅ | ✅ | Direcional fica ao lado do mapa; mapa reduzido para caber na altura |
| Chromium 158 | Desktop 1280×720 | Emulado (mouse + teclado) | ✅ | — | ✅ | ✅ | Direcional escondido, como esperado |
| Chrome (versão atual) | Desktop | Real | ⏳ | — | ⏳ | ⏳ | |
| Edge | Desktop | Real | ⏳ | — | ⏳ | ⏳ | |
| Firefox | Desktop | Real | ⏳ | — | ⏳ | ⏳ | |
| Safari | macOS | Real | ⏳ | — | ⏳ | ⏳ | |
| Safari | iPhone (iOS) | Real | — | ⏳ | ⏳ | ⏳ | Conferir também a barra de endereço e a altura da tela (`dvh`) |
| Chrome | Android | Real | — | ⏳ | ⏳ | ⏳ | |

## Limitações do que foi testado

- Tudo acima é **Chromium emulado**. Isso não substitui Safari/WebKit nem Firefox, nem aparelhos reais, que têm diferenças próprias de toque, rolagem e barra do navegador.
- A maior preocupação em aparelhos reais é o iOS: confirmar que o direcional não rola nem dá zoom na página ao ser segurado, e que o toque longo não abre menu.
- O teste de vitória e de salvamento do progresso (#40) não faz parte desta matriz.

## Como registrar uma linha nova

1. Abra o jogo e entre na Fase 1.
2. Teclado (desktop): mova com as setas e com WASD; pressione `R`.
3. Toque (celular): segure cada botão; segure dois juntos; solte e confirme que para.
4. Pegue a moeda: confirme que a pergunta abre inteira, que dá para responder e que o jogo continua.
5. Gire o aparelho e confirme que o mapa e o direcional continuam visíveis.
6. Preencha a linha com navegador, versão, aparelho e o resultado.
