# Registro de Decisões — Velocity

Status possíveis: `confirmada` | `provisória` | `aberta`

## Arquitetura e Tecnologia
- **Frontend em React + Vite + JavaScript:** `confirmada` — leve, rápido e claro para aprendizado full stack.
- **Estilização em CSS puro com variáveis globais:** `confirmada` — sem Tailwind ou Bootstrap.
- **Roteamento com `react-router-dom`:** `confirmada` — operando em todas as rotas.
- **Estrutura separada (`client/` e `server/`):** `confirmada` — mantida (descartada migração para Next.js).
- **Backend em Node.js + Express + CORS:** `confirmada` — servindo JSON local na Fase 2, preparado para migrar ao PostgreSQL na Fase 7.
- **Inicializador unificado (`dev.mjs` + `iniciar.bat`):** `confirmada` — sobe front e back em um único terminal sem pacotes extras.
- **Banco de dados futuro (PostgreSQL):** `confirmada` — reservado para a Fase 7.
- **Visualizador interativo 3D / 360° (estratégia híbrida):** `provisória` — carregar no máximo 1 modelo por vez sob demanda para preservar 8 GB de RAM; bibliotecas 3D (como Three.js) exigem autorização explícita na Fase 3.

## Identidade e Fluxo de Trabalho
- **Tipografia (`Space Grotesk` + `Plus Jakarta Sans`):** `confirmada`.
- **Idioma da interface:** `confirmada` — Português do Brasil (PT-BR).
- **Padrão de commits:** `confirmada` — Português com prefixos (`feat:`, `fix:`, `style:`, `docs:`, `chore:`).

## Produto e Coleção
- **Catálogo oficial (8 veículos / 7 marcas):** `confirmada` — Porsche 911 GT3 (992), Ferrari 812 GTS, Lamborghini Aventador SVJ, Toyota SW4, Toyota GR Supra (A90), BMW X6 (G06), Mercedes-AMG SL 63 (R232) e Audi RS 7 (C8).
- **Veículo piloto (Fase 3):** `aberta` — escolher 1 dos 8 modelos oficiais para estrear a experiência visual, animações e visualizador interativo.
- **Fontes de mídia e modelos 3D legítimos:** `aberta` — reunir imagens com licença livre/oficial e modelos `.glb` leves (< 15 MB) ou sequências 360°.