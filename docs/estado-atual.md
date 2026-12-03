# Estado Atual — Velocity

## O que já funciona (Fase 1 concluída)
- Aplicação React + Vite configurada em `client/` e iniciável via `npm run dev` ou `iniciar.bat`.
- Direção de arte documentada (`docs/direcao-de-arte.md`) e variáveis CSS globais ativas (`client/src/styles/variables.css`).
- Tipografia gratuita carregada (`Space Grotesk` + `Plus Jakarta Sans`).
- `Navbar` responsiva (desktop e mobile), `Footer` conceitual e rotas reais com `react-router-dom` (`/`, `/collection`, `/vehicle/:slug`, `/configurator`, `/about` e página 404).

## Próxima entrega (Fase 2)
- Criar o servidor backend mínimo em `server/` com Node.js + Express.
- Servir marcas e veículos iniciais via API REST lendo JSON local.
- Conectar a página `Collection` do frontend à API.