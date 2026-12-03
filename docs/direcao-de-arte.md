# Direção de Arte — Velocity

## Conceito
Vitrine digital automotiva escura, cinematográfica e contida. O carro é sempre o protagonista; a interface cria respiro, contraste e precisão técnica sem competir com a fotografia.

## Paleta Base
- **Fundo principal (`--color-bg`):** `#080808` (preto profundo, menos agressivo que o preto absoluto)
- **Superfície / painéis (`--color-surface`):** `#151515` (grafite escuro para menus, barras e seletores)
- **Superfície elevada (`--color-surface-elevated`):** `#1E1E1E` (hover e estados ativos)
- **Texto principal (`--color-text`):** `#F5F5F5` (contraste alto sem ofuscar)
- **Texto secundário (`--color-text-muted`):** `#A0A0A0` (legendas, rótulos técnicos e textos de apoio)
- **Acento (`--color-accent`):** `#C8102E` (vermelho usado com moderação: indicadores ativos, foco editorial e ações principais)
- **Bordas sutis (`--color-border`):** `rgba(255, 255, 255, 0.10)`

## Tipografia (status: provisória — licença livre via Google Fonts)
- **Títulos e números técnicos (`--font-display`):** `Space Grotesk` — traço geométrico e contemporâneo, lembra instrumentação automotiva.
- **Corpo e interface (`--font-body`):** `Plus Jakarta Sans` — excelente leitura em telas escuras e tamanhos menores.

## Geometria e Ritmo
- Cantos quase retos (`2px` a `4px`), evitando aparência arredondada genérica de aplicativos comuns.
- Muito respiro entre seções e largura máxima controlada (`1360px`) para leitura confortável em monitores grandes.

## Regras de Movimento e Desempenho
- Animar apenas `transform` e `opacity` (leves para a placa de vídeo e para 8 GB de RAM).
- Toda animação precisa ter propósito (feedback de clique, revelação suave ou troca de estado).
- Respeitar obrigatoriamente `@media (prefers-reduced-motion: reduce)`.