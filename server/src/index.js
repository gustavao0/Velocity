import express from 'express';
import cors from 'cors';
import { readFile } from 'node:fs/promises';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Lê um arquivo JSON da pasta src/data e converte o texto em objeto JavaScript
async function lerJson(nomeArquivo) {
  const caminho = new URL(`./data/${nomeArquivo}`, import.meta.url);
  const conteudo = await readFile(caminho, 'utf-8');
  return JSON.parse(conteudo);
}

// Rota de saúde do servidor
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'velocity-api',
    phase: 2,
    timestamp: new Date().toISOString(),
  });
});

// Lista todas as marcas cadastradas
app.get('/api/brands', async (req, res) => {
  try {
    const brands = await lerJson('brands.json');
    return res.json(brands);
  } catch (erro) {
    console.error('Erro em GET /api/brands:', erro.message);
    return res.status(500).json({
      error: 'Falha ao carregar as marcas da coleção.',
    });
  }
});

// Lista todos os veículos ou filtra por marca (ex.: /api/vehicles?brand=porsche)
app.get('/api/vehicles', async (req, res) => {
  try {
    const vehicles = await lerJson('vehicles.json');
    const { brand } = req.query;

    if (brand) {
      const filtrados = vehicles.filter(
        (item) => item.brandSlug === brand.toLowerCase()
      );
      return res.json(filtrados);
    }

    return res.json(vehicles);
  } catch (erro) {
    console.error('Erro em GET /api/vehicles:', erro.message);
    return res.status(500).json({
      error: 'Falha ao carregar os veículos da coleção.',
    });
  }
});

// Busca um único veículo pelo identificador na URL (ex.: /api/vehicles/porsche-911-gt3)
app.get('/api/vehicles/:slug', async (req, res) => {
  try {
    const vehicles = await lerJson('vehicles.json');
    const veiculo = vehicles.find(
      (item) => item.slug === req.params.slug.toLowerCase()
    );

    if (!veiculo) {
      return res.status(404).json({
        error: 'Veículo não encontrado na coleção da Velocity.',
      });
    }

    return res.json(veiculo);
  } catch (erro) {
    console.error('Erro em GET /api/vehicles/:slug:', erro.message);
    return res.status(500).json({
      error: 'Falha ao carregar os detalhes do veículo.',
    });
  }
});

// Retorno padrão para rotas inexistentes
app.use((req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada na API da Velocity.',
  });
});

app.listen(PORT, () => {
  console.log(`Servidor Velocity ativo em http://localhost:${PORT}`);
  console.log(`Marcas:   http://localhost:${PORT}/api/brands`);
  console.log(`Veículos: http://localhost:${PORT}/api/vehicles`);
});