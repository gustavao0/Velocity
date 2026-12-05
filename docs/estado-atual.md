# Estado Atual — Velocity

## O que já funciona (Fases 1 e 2 concluídas)
- **Frontend (`client/`):** React + Vite + CSS puro com direção de arte escura, tipografia `Space Grotesk` + `Plus Jakarta Sans`, `Navbar` responsiva, `Footer` conceitual e rotas com `react-router-dom`.
- **Backend (`server/`):** API REST em Node.js + Express + CORS na porta `3001` servindo `/api/health`, `/api/brands`, `/api/vehicles` (com filtro `?brand=`) e `/api/vehicles/:slug`.
- **Catálogo oficial integrado:** 7 marcas e 8 veículos (Porsche 911 GT3, Ferrari 812 GTS, Lamborghini Aventador SVJ, Toyota SW4, Toyota GR Supra, BMW X6, Mercedes-AMG SL 63 e Audi RS 7).
- **Integração Full Stack:** `client/src/services/api.js` conecta `Collection` (filtros por marca e cartões dinâmicos) e `VehicleDetails` (busca por `slug`, estado de carregamento, erro de rede e `404`).
- **Execução unificada:** `dev.mjs` e `iniciar.bat` sobem API (`3001`) e Frontend (`5173`) juntos em um único terminal.

## Próxima entrega (Fase 3)
- Elevar a experiência visual e editorial da página do veículo (imagens reais, ritmo e animações inspiradas em vitrines automotivas de referência).
- Construir o primeiro visualizador interativo 3D / 360° (com troca de cores e controles responsivos) em 1 veículo piloto antes de replicar para os outros 7 modelos.