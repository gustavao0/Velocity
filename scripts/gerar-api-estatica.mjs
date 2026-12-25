import { readFile, readdir, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(__dirname, '..');
const PASTA_DATA = path.join(RAIZ, 'server/src/data');
const PASTA_MEDIA_PUBLICA = path.join(RAIZ, 'client/public/media');
const PASTA_SAIDA = path.join(RAIZ, 'client/public/static-api');

const EXT_IMAGEM = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
const EXT_AUDIO = ['.mp3', '.wav', '.ogg', '.oga', '.m4a'];
const EXT_MODELO_3D = ['.glb', '.gltf'];

async function lerJson(nomeArquivo) {
  const conteudo = (await readFile(path.join(PASTA_DATA, nomeArquivo), 'utf-8')).replace(/^\uFEFF/, '');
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

async function montarUrlComVersao(pastaVeiculo, baseRelativa, nomeArquivo) {
  if (!nomeArquivo) return null;
  try {
    const info = await stat(path.join(pastaVeiculo, nomeArquivo));
    return `${baseRelativa}/${nomeArquivo}?v=${Math.round(info.mtimeMs)}`;
  } catch {
    return `${baseRelativa}/${nomeArquivo}`;
  }
}

async function inspecionarAssetsVeiculo(slug) {
  const baseRelativa = `media/${slug}`;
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
      montarUrlComVersao(pastaVeiculo, baseRelativa, nome)
    )
  );

  return {
    basePath: baseRelativa,
    heroImage: await montarUrlComVersao(pastaVeiculo, baseRelativa, hero),
    cardImage: await montarUrlComVersao(pastaVeiculo, baseRelativa, card),
    profileImage: await montarUrlComVersao(pastaVeiculo, baseRelativa, profile),
    frontImage: await montarUrlComVersao(pastaVeiculo, baseRelativa, front),
    rearImage: await montarUrlComVersao(pastaVeiculo, baseRelativa, rear),
    engineAudio: await montarUrlComVersao(pastaVeiculo, baseRelativa, engineAudio),
    model3d: await montarUrlComVersao(pastaVeiculo, baseRelativa, model3d),
    gallery,
  };
}

async function main() {
  const [brands, vehicles] = await Promise.all([
    lerJson('brands.json'),
    lerJson('vehicles.json'),
  ]);

  const enriquecidos = await Promise.all(
    vehicles.map(async (veiculo) => ({
      ...veiculo,
      assets: await inspecionarAssetsVeiculo(veiculo.slug),
    }))
  );

  await mkdir(PASTA_SAIDA, { recursive: true });
  await writeFile(
    path.join(PASTA_SAIDA, 'brands.json'),
    JSON.stringify(brands, null, 2),
    'utf-8'
  );
  await writeFile(
    path.join(PASTA_SAIDA, 'vehicles.json'),
    JSON.stringify(enriquecidos, null, 2),
    'utf-8'
  );

  console.log(
    `[static-api] Gerado com sucesso: ${brands.length} marcas e ${enriquecidos.length} veículos em client/public/static-api/`
  );
}

main().catch((err) => {
  console.error('[static-api] Erro:', err);
  process.exit(1);
});
