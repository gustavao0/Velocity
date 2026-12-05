# Velocity

Plataforma automotiva digital multimarcas com apresentação editorial, catálogo alimentado por API REST e configurador visual modular.

> **Aviso conceitual:** Este é um projeto de portfólio e estudo sem fins comerciais. A Velocity não comercializa veículos reais; marcas, nomes e modelos citados pertencem a seus respectivos proprietários, sem afiliação oficial.

## Estrutura do Projeto

```text
Velocity/
├── client/          # Frontend em React + Vite + CSS puro (porta 5173)
├── server/          # Backend em Node.js + Express + dados JSON (porta 3001)
├── docs/            # Decisões técnicas, direção de arte e estado do projeto
├── dev.mjs          # Script nativo Node.js que inicia API e Frontend juntos
├── iniciar.bat      # Atalho em 1 clique no Windows para rodar o sistema completo
└── .gitignore
```

## Como Rodar Localmente (Windows)

### Pré-requisitos
- Node.js instalado (v20 ou superior)

### Instalação (apenas na primeira vez)
1. Instale as dependências do frontend:
   ```powershell
   cd client
   npm install
   ```
2. Instale as dependências do backend:
   ```powershell
   cd ..\server
   npm install
   ```

### Execução (Frontend + Backend juntos)
- **Atalho rápido:** dê dois cliques em `iniciar.bat` na raiz do projeto (inicia a API e o site em uma única janela e abre `http://localhost:5173`).
- **Pelo terminal do VS Code (na raiz `Velocity`):**
  ```powershell
  node dev.mjs
  ```
  *(Use `Ctrl + C` para encerrar os dois servidores ao mesmo tempo).*

## Rotas Principais da API (`http://localhost:3001`)
- `GET /api/health` — status de funcionamento do servidor
- `GET /api/brands` — lista das 7 fabricantes da coleção
- `GET /api/vehicles` — lista dos 8 veículos oficiais (aceita filtro `?brand=slug`)
- `GET /api/vehicles/:slug` — detalhes individuais de um veículo