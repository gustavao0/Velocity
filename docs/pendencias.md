# Pendências — Velocity

## Pendências Estruturais do Sistema (Fases 4 e 5)
1. **Fase 4:** Criar rotas de persistência no backend para salvar configurações personalizadas de cada veículo e integrá-las ao `Configurator`.
2. **Fase 5:** Atualizar a página `About` com a arquitetura completa do projeto e seção profissional de apresentação/contato.

## Revisão Pesada de Design, Mídia e 3D Real (Pós-Configuração Geral)
1. **Substituição dos manequins 3D paramétricos:** instalar modelos `.glb` automotivos reais (ou sequências 360° oficiais de estúdio) na pasta individual de cada um dos 8 veículos (`client/public/media/<slug>/`).
2. **Curadoria de fotografia e vídeo:** substituir as fotos genéricas iniciais por recortes de estúdio em fundo transparente (`profile.png`) e vídeos curtos (`hover.mp4` / `hero.mp4`) sem cortes inadequados.
3. **Áudio real dos motores:** adicionar gravações reais (`engine.mp3`) na pasta de cada veículo, eliminando o som sintetizado provisório.
4. **Refinamento de UI e Animações (Comparativo Porsche/Ferrari):** implementar rolete mecânico real nos dígitos do odômetro e ajustar espaçamentos, tipografia e transições conforme o vídeo comparativo de revisão.