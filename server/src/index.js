import express from 'express';
import cors from 'cors';
import http from 'node:http';
import crypto from 'node:crypto';
import {
  readFile,
  readdir,
  writeFile,
  mkdir,
  unlink,
  stat,
} from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_DATA = path.resolve(__dirname, './data');
const PASTA_STORAGE = path.resolve(__dirname, '../storage');
const ARQUIVO_CONFIGS = path.join(PASTA_STORAGE, 'configurations.json');
const PASTA_CLIENTE = path.resolve(__dirname, '../../client');
const PASTA_MEDIA_PUBLICA = path.join(PASTA_CLIENTE, 'public/media');

const PORT = Number(process.env.PORT) || 3000;
const MODO_PRODUCAO =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

const app = express();
const httpServer = http.createServer(app);

app.use(cors());
app.use(express.json());

const EXT_IMAGEM = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
const EXT_AUDIO = ['.mp3', '.wav', '.ogg', '.oga', '.m4a'];
const EXT_MODELO_3D = ['.glb', '.gltf'];

const SLOTS_PERMITIDOS = {
  model: EXT_MODELO_3D,
  hero: EXT_IMAGEM,
  profile: EXT_IMAGEM,
  front: EXT_IMAGEM,
  rear: EXT_IMAGEM,
  card: EXT_IMAGEM,
  'gallery-1': EXT_IMAGEM,
  'gallery-2': EXT_IMAGEM,
  'gallery-3': EXT_IMAGEM,
  engine: EXT_AUDIO,
};

async function lerJson(nomeArquivo) {
  const caminho = path.join(PASTA_DATA, nomeArquivo);
  const conteudo = (await readFile(caminho, 'utf-8')).replace(/^\uFEFF/, '');
  return JSON.parse(conteudo);
}

async function lerConfiguracoesSalvas() {
  try {
    const bruto = (await readFile(ARQUIVO_CONFIGS, 'utf-8')).replace(/^\uFEFF/, '');
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

async function gravarConfiguracoesSalvas(lista) {
  await mkdir(PASTA_STORAGE, { recursive: true });
  await writeFile(ARQUIVO_CONFIGS, JSON.stringify(lista, null, 2), 'utf-8');
}

function gerarVelocityCode(veiculo) {
  const base =
    String(veiculo.heroBadge || veiculo.name || 'CAR')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'SPEC';
  const sufixo = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `VEL-${base}-${sufixo}`;
}

function encontrarArquivo(arquivos, prefixo, extensoes) {
  for (const ext of extensoes) {
    const alvo = `${prefixo}${ext}`;
    const encontrado = arquivos.find((item) => item.toLowerCase() === alvo);
    if (encontrado) return encontrado;
  }
  return null;
}

async function montarUrlComVersao(pastaVeiculo, basePublica, nomeArquivo) {
  if (!nomeArquivo) return null;
  try {
    const info = await stat(path.join(pastaVeiculo, nomeArquivo));
    return `${basePublica}/${nomeArquivo}?v=${Math.round(info.mtimeMs)}`;
  } catch {
    return `${basePublica}/${nomeArquivo}`;
  }
}

async function inspecionarAssetsVeiculo(slug) {
  const basePublica = `/media/${slug}`;
  const pastaVeiculo = path.join(PASTA_MEDIA_PUBLICA, slug);

  let arquivos = [];
  try {
    arquivos = await readdir(pastaVeiculo);
  } catch {
    arquivos = [];
  }

  const hero = encontrarArquivo(arquivos, 'hero', EXT_IMAGEM);
  const card = encontrarArquivo(arquivos, 'card', EXT_IMAGEM);
  const profile = encontrarArquivo(arquivos, 'profile', EXT_IMAGEM);
  const front = encontrarArquivo(arquivos, 'front', EXT_IMAGEM);
  const rear = encontrarArquivo(arquivos, 'rear', EXT_IMAGEM);
  const engineAudio = encontrarArquivo(arquivos, 'engine', EXT_AUDIO);
  const model3d = encontrarArquivo(arquivos, 'model', EXT_MODELO_3D);

  const nomesGaleria = arquivos
    .filter(
      (nome) =>
        nome.toLowerCase().startsWith('gallery-') &&
        EXT_IMAGEM.some((ext) => nome.toLowerCase().endsWith(ext))
    )
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const gallery = await Promise.all(
    nomesGaleria.map((nome) =>
      montarUrlComVersao(pastaVeiculo, basePublica, nome)
    )
  );

  return {
    basePath: basePublica,
    heroImage: await montarUrlComVersao(pastaVeiculo, basePublica, hero),
    cardImage: await montarUrlComVersao(pastaVeiculo, basePublica, card),
    profileImage: await montarUrlComVersao(pastaVeiculo, basePublica, profile),
    frontImage: await montarUrlComVersao(pastaVeiculo, basePublica, front),
    rearImage: await montarUrlComVersao(pastaVeiculo, basePublica, rear),
    engineAudio: await montarUrlComVersao(pastaVeiculo, basePublica, engineAudio),
    model3d: await montarUrlComVersao(pastaVeiculo, basePublica, model3d),
    gallery,
  };
}

async function enriquecerVeiculo(veiculo) {
  const assets = await inspecionarAssetsVeiculo(veiculo.slug);
  return {
    ...veiculo,
    assets,
  };
}

// =========================================================
// ROTAS DA API (/api/*)
// =========================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'velocity-unified-server',
    mode: MODO_PRODUCAO ? 'production' : 'development',
    port: PORT,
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

app.get('/api/configurations', async (req, res) => {
  try {
    const lista = await lerConfiguracoesSalvas();
    const { vehicleSlug } = req.query;
    const filtradas = vehicleSlug
      ? lista.filter(
          (item) => item.vehicleSlug === String(vehicleSlug).toLowerCase()
        )
      : lista;
    return res.json(filtradas);
  } catch (erro) {
    console.error('Erro em GET /api/configurations:', erro.message);
    return res.status(500).json({
      error: 'Falha ao listar as configurações salvas.',
    });
  }
});

app.get('/api/configurations/:code', async (req, res) => {
  try {
    const alvo = String(req.params.code || '').trim().toUpperCase();
    const lista = await lerConfiguracoesSalvas();
    const encontrada = lista.find(
      (item) =>
        item.code?.toUpperCase() === alvo || item.id === req.params.code
    );

    if (!encontrada) {
      return res.status(404).json({
        error: 'Código de configuração não encontrado.',
      });
    }

    return res.json(encontrada);
  } catch (erro) {
    console.error('Erro em GET /api/configurations/:code:', erro.message);
    return res.status(500).json({
      error: 'Falha ao buscar o código da configuração.',
    });
  }
});

app.post('/api/configurations', async (req, res) => {
  try {
    const { vehicleSlug, colorId, wheelId, customLabel } = req.body || {};
    if (!vehicleSlug) {
      return res.status(400).json({
        error: 'Informe o veículo para salvar a configuração.',
      });
    }

    const vehicles = await lerJson('vehicles.json');
    const veiculo = vehicles.find(
      (v) => v.slug === String(vehicleSlug).toLowerCase()
    );

    if (!veiculo) {
      return res.status(404).json({
        error: 'Veículo inválido para configuração.',
      });
    }

    const cor =
      (veiculo.colors || []).find((c) => c.id === colorId) ||
      veiculo.colors?.[0] ||
      null;
    const roda =
      (veiculo.wheels || []).find((w) => w.id === wheelId) ||
      veiculo.wheels?.[0] ||
      null;

    const atuais = await lerConfiguracoesSalvas();
    let code = gerarVelocityCode(veiculo);
    while (atuais.some((item) => item.code === code)) {
      code = gerarVelocityCode(veiculo);
    }

    const tituloLimpo = String(customLabel || '').trim().slice(0, 48);

    const novaConfig = {
      id: crypto.randomUUID(),
      code,
      customLabel: tituloLimpo || `${veiculo.name} Specification`,
      vehicleSlug: veiculo.slug,
      brandSlug: veiculo.brandSlug,
      brandName: veiculo.brandName,
      vehicleName: veiculo.name,
      generation: veiculo.generation,
      colorId: cor?.id || null,
      colorName: cor?.name || 'OEM Paint',
      colorHex: cor?.hex || '#d5001c',
      colorFinish: cor?.finish || 'Metallic',
      wheelId: roda?.id || null,
      wheelName: roda?.name || 'OEM Wheel',
      wheelHex: roda?.hex || '#cfd4d9',
      wheelSize: roda?.size || '20"',
      powerCv: veiculo.telemetry?.powerCv || null,
      createdAt: new Date().toISOString(),
    };

    const atualizadas = [novaConfig, ...atuais].slice(0, 50);
    await gravarConfiguracoesSalvas(atualizadas);

    return res.status(201).json(novaConfig);
  } catch (erro) {
    console.error('Erro em POST /api/configurations:', erro.message);
    return res.status(500).json({
      error: 'Falha ao gravar a configuração no servidor.',
    });
  }
});

app.delete('/api/configurations/:idOrCode', async (req, res) => {
  try {
    const chave = String(req.params.idOrCode || '').trim();
    const atuais = await lerConfiguracoesSalvas();
    const filtradas = atuais.filter(
      (item) =>
        item.id !== chave && item.code?.toUpperCase() !== chave.toUpperCase()
    );

    await gravarConfiguracoesSalvas(filtradas);
    return res.json({
      removed: atuais.length - filtradas.length,
      configurations: filtradas,
    });
  } catch (erro) {
    console.error('Erro em DELETE /api/configurations:', erro.message);
    return res.status(500).json({
      error: 'Falha ao remover a configuração.',
    });
  }
});

app.post(
  '/api/vehicles/:slug/asset',
  express.raw({ type: 'application/octet-stream', limit: '250mb' }),
  async (req, res) => {
    try {
      const slug = req.params.slug.toLowerCase();
      const slot = String(req.query.slot || 'model').toLowerCase();
      const extBruta = String(req.headers['x-file-ext'] || '.glb').toLowerCase();
      const ext = extBruta.startsWith('.') ? extBruta : `.${extBruta}`;

      const extensoesValidas = SLOTS_PERMITIDOS[slot];
      if (!extensoesValidas || !extensoesValidas.includes(ext)) {
        return res.status(400).json({
          error: `Formato ${ext} inválido para o slot "${slot}".`,
        });
      }

      if (!Buffer.isBuffer(req.body) || req.body.length < 64) {
        return res.status(400).json({
          error: 'Arquivo vazio ou inválido enviado ao servidor.',
        });
      }

      const vehicles = await lerJson('vehicles.json');
      const veiculo = vehicles.find((item) => item.slug === slug);
      if (!veiculo) {
        return res.status(404).json({
          error: 'Veículo não encontrado para instalação de mídia.',
        });
      }

      const pastaVeiculo = path.join(PASTA_MEDIA_PUBLICA, slug);
      await mkdir(pastaVeiculo, { recursive: true });

      const existentes = await readdir(pastaVeiculo);
      for (const nomeAtual of existentes) {
        const lower = nomeAtual.toLowerCase();
        if (extensoesValidas.some((e) => lower === `${slot}${e}`)) {
          await unlink(path.join(pastaVeiculo, nomeAtual)).catch(() => {});
        }
      }

      const nomeFinal = `${slot}${ext}`;
      await writeFile(path.join(pastaVeiculo, nomeFinal), req.body);

      const atualizado = await enriquecerVeiculo(veiculo);
      return res.json({
        message: `Arquivo ${nomeFinal} gravado em ${veiculo.name}.`,
        savedPath: `/media/${slug}/${nomeFinal}`,
        vehicle: atualizado,
      });
    } catch (erro) {
      console.error('Erro em POST /api/vehicles/:slug/asset:', erro.message);
      return res.status(500).json({
        error: 'Falha ao gravar o arquivo na pasta do veículo.',
      });
    }
  }
);

// velocity-fast-3d-static: entrega acelerada para WebAssembly DRACO e malhas .GLB
app.use(
  '/draco',
  express.static(path.join(PASTA_CLIENTE, 'public/draco'), {
    maxAge: '7d',
    immutable: true,
  })
);

app.use(
  '/media',
  (req, res, next) => {
    if (req.query && req.query.v) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    } else {
      res.setHeader('Cache-Control', 'public, no-cache');
    }
    next();
  },
  express.static(PASTA_MEDIA_PUBLICA, {
    etag: true,
    lastModified: true,
  })
);

// 404 exclusivo para rotas /api inexistentes
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada na API da Velocity.',
  });
});

// =========================================================
// INTEGRAÇÃO UNIFICADA DO FRONT-END NO MESMO LOCALHOST
// =========================================================
async function iniciarServidorUnificado() {
  if (!MODO_PRODUCAO) {
    const vitePkgPath = path.join(
      PASTA_CLIENTE,
      'node_modules/vite/package.json'
    );
    const vitePkg = JSON.parse(await readFile(vitePkgPath, 'utf-8'));
    const exportRoot = vitePkg.exports?.['.'];
    const relEntry =
      typeof exportRoot === 'string'
        ? exportRoot
        : exportRoot?.import?.default ||
          exportRoot?.import ||
          vitePkg.module ||
          './dist/node/index.js';

    const viteModuleUrl = pathToFileURL(
      path.resolve(PASTA_CLIENTE, 'node_modules/vite', relEntry)
    ).href;

    const { createServer: createViteServer } = await import(viteModuleUrl);
    const vite = await createViteServer({
      root: PASTA_CLIENTE,
      configFile: path.join(PASTA_CLIENTE, 'vite.config.js'),
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  } else {
    const pastaDist = path.join(PASTA_CLIENTE, 'dist');
    app.use(express.static(pastaDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(pastaDist, 'index.html'));
    });
  }

  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `\n[ERRO] A porta ${PORT} já está em uso por outra janela. Feche os terminais antigos e tente novamente.\n`
      );
      process.exit(1);
    }
    console.error('Erro no servidor HTTP:', err);
  });

  httpServer.listen(PORT, () => {
    console.log('==========================================================');
    console.log(` VELOCITY UNIFICADO (FRONT-END + API) ATIVO!`);
    console.log(` Site Principal : http://localhost:${PORT}`);
    console.log(` API Veículos   : http://localhost:${PORT}/api/vehicles`);
    console.log(` Configurações  : http://localhost:${PORT}/api/configurations`);
    console.log('==========================================================');
  });
}

iniciarServidorUnificado();