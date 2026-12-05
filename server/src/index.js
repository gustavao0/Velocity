import express from 'express';
import cors from 'cors';
import { readFile, readdir } from 'node:fs/promises';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const EXT_IMAGEM = ['.webp', '.png', '.jpg', '.jpeg', '.avif'];
const EXT_VIDEO = ['.mp4', '.webm'];
const EXT_AUDIO = ['.mp3', '.wav', '.ogg'];
const EXT_MODELO_3D = ['.glb', '.gltf'];

async function lerJson(nomeArquivo) {
  const caminho = new URL(`./data/${nomeArquivo}`, import.meta.url);
  const conteudo = await readFile(caminho, 'utf-8');
  return JSON.parse(conteudo);
}

function encontrarArquivo(arquivos, prefixo, extensoes) {
  for (const ext of extensoes) {
    const alvo = `${prefixo}${ext}`;
    const encontrado = arquivos.find((item) => item.toLowerCase() === alvo);
    if (encontrado) return encontrado;
  }
  return null;
}

// Inspeciona a pasta client/public/media/<slug> para detectar mídias já instaladas daquele carro
async function inspecionarAssetsVeiculo(slug) {
  const basePublica = `/media/${slug}`;
  const pastaVeiculo = new URL(`../../client/public/media/${slug}/`, import.meta.url);

  let arquivos = [];
  try {
    arquivos = await readdir(pastaVeiculo);
  } catch {
    arquivos = [];
  }

  let quadros360 = [];
  try {
    const pasta360 = new URL(`../../client/public/media/${slug}/360/`, import.meta.url);
    const itens360 = await readdir(pasta360);
    quadros360 = itens360
      .filter((nome) => EXT_IMAGEM.some((ext) => nome.toLowerCase().endsWith(ext)))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((nome) => `${basePublica}/360/${nome}`);
  } catch {
    quadros360 = [];
  }

  const card = encontrarArquivo(arquivos, 'card', EXT_IMAGEM);
  const profile = encontrarArquivo(arquivos, 'profile', EXT_IMAGEM);
  const rear = encontrarArquivo(arquivos, 'rear', EXT_IMAGEM);
  const hoverVideo = encontrarArquivo(arquivos, 'hover', EXT_VIDEO);
  const heroVideo = encontrarArquivo(arquivos, 'hero', EXT_VIDEO);
  const engineAudio = encontrarArquivo(arquivos, 'engine', EXT_AUDIO);
  const model3d = encontrarArquivo(arquivos, 'model', EXT_MODELO_3D);

  const gallery = arquivos
    .filter(
      (nome) =>
        nome.toLowerCase().startsWith('gallery-') &&
        EXT_IMAGEM.some((ext) => nome.toLowerCase().endsWith(ext))
    )
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((nome) => `${basePublica}/${nome}`);

  return {
    basePath: basePublica,
    cardImage: card ? `${basePublica}/${card}` : null,
    profileImage: profile ? `${basePublica}/${profile}` : null,
    rearImage: rear ? `${basePublica}/${rear}` : null,
    hoverVideo: hoverVideo ? `${basePublica}/${hoverVideo}` : null,
    heroVideo: heroVideo ? `${basePublica}/${heroVideo}` : null,
    engineAudio: engineAudio ? `${basePublica}/${engineAudio}` : null,
    model3d: model3d ? `${basePublica}/${model3d}` : null,
    gallery,
    frames360: quadros360,
  };
}

async function enriquecerVeiculo(veiculo) {
  const assets = await inspecionarAssetsVeiculo(veiculo.slug);
  return {
    ...veiculo,
    assets,
  };
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'velocity-api',
    phase: 3,
    timestamp: new Date().toISOString(),
  });
});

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

app.get('/api/vehicles', async (req, res) => {
  try {
    const vehicles = await lerJson('vehicles.json');
    const { brand } = req.query;

    const selecionados = brand
      ? vehicles.filter((item) => item.brandSlug === brand.toLowerCase())
      : vehicles;

    const enriquecidos = await Promise.all(selecionados.map(enriquecerVeiculo));
    return res.json(enriquecidos);
  } catch (erro) {
    console.error('Erro em GET /api/vehicles:', erro.message);
    return res.status(500).json({
      error: 'Falha ao carregar os veículos da coleção.',
    });
  }
});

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

    const completo = await enriquecerVeiculo(veiculo);
    return res.json(completo);
  } catch (erro) {
    console.error('Erro em GET /api/vehicles/:slug:', erro.message);
    return res.status(500).json({
      error: 'Falha ao carregar os detalhes do veículo.',
    });
  }
});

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