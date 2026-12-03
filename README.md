# Velocity

Plataforma automotiva digital multimarcas com apresentação editorial, exploração de modelos e configurador visual modular.

> **Aviso conceitual:** Este é um projeto de portfólio e estudo sem fins comerciais. A Velocity não comercializa veículos reais; marcas, nomes e modelos citados pertencem a seus respectivos proprietários, sem afiliação oficial.

## Estrutura do Projeto

```text
Velocity/
├── client/          # Frontend em React + Vite + CSS puro
├── server/          # Backend em Node.js + Express (a partir da Fase 2)
├── docs/            # Decisões técnicas, direção de arte e estado do projeto
├── iniciar.bat      # Atalho para iniciar o frontend no Windows
└── .gitignore
```

## Como Rodar Localmente (Windows)

### Pré-requisitos
- Node.js instalado (v20 ou superior)

### Passo a passo
1. Entre na pasta do frontend e instale as dependências (apenas na primeira vez):
   ```powershell
   cd client
   npm install
   ```
2. Inicie o servidor de desenvolvimento:
   ```powershell
   npm run dev
   ```
   *(Alternativa rápida: dê dois cliques no arquivo `iniciar.bat` na raiz do projeto).*
3. Acesse no navegador: `http://localhost:5173`