# Estado Atual — Velocity

## O que já funciona (Fases 1, 2 e 3 concluídas)
- **Catálogo Full Stack (8 veículos / 7 marcas):** API Express (`porta 3001`) enriquecida com telemetria real, cores originais de fábrica, opções de rodas, destaques técnicos, abas de engenharia e inspeção automática da pasta `client/public/media/<slug>/`.
- **Motor de Atmosfera e Coreografia:** alternância automática de tema (`dark`, `light`, `graphite`) durante o scroll, revelação progressiva de seções e Navbar adaptativa.
- **Páginas Principais Operacionais:**
  - `Home`: palco rotativo com lineup dos 8 veículos em conjunto, vitrine filtrável e carrossel horizontal de engenharia.
  - `Collection`: filtros por fabricante e cartões interativos com telemetria, troca rápida de cor e suporte a vídeo no hover.
  - `VehicleDetails`: sub-barra fixa (`sticky`), hero com marca d'água monumental, telemetria, abas técnicas, módulo acústico interativo, estúdio 3D embutido e comparador direto entre modelos.
  - `Configurator`: estúdio WebGL em tempo real (`Three.js`) com giro orbital 360°, presets de câmera, troca física de pintura/rodas, abertura de portas/capô, faróis LED e leitor de arquivos `.glb`.

## Próxima entrega (Fase 4)
- Conectar o Configurador ao backend (`POST` e `GET /api/configurations`) para salvar, listar e recuperar especificações personalizadas dos 8 veículos.