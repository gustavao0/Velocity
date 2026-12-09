import { writeFile, access, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_MEDIA = path.resolve(__dirname, '../client/public/media');
const FORCAR = process.argv.includes('--force');

const CATALOGO_BUSCA = [
  {
    slug: 'porsche-911-gt3',
    nome: 'Porsche 911 GT3',
    buscas: ['"Porsche 992 GT3"', '"Porsche 911 GT3 (992)"', '"Porsche 911 GT3" 2022'],
  },
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS',
    buscas: ['"Ferrari 812 GTS"', '"Ferrari 812 Superfast" Geneva', '"Ferrari 812 Superfast"'],
  },
  {
    slug: 'lamborghini-aventador-svj',
    nome: 'Lamborghini Aventador SVJ',
    buscas: ['"Lamborghini Aventador SVJ"', '"Aventador SVJ"'],
  },
  {
    slug: 'toyota-sw4',
    nome: 'Toyota SW4',
    buscas: ['"Toyota Fortuner" 2021', '"Toyota Fortuner" AN160', '"Toyota Fortuner" Legender', '"Toyota SW4"'],
  },
  {
    slug: 'toyota-gr-supra',
    nome: 'Toyota GR Supra',
    buscas: ['"Toyota GR Supra"', '"Toyota Supra (J29)"', '"Toyota Supra" A90'],
  },
  {
    slug: 'bmw-x6',
    nome: 'BMW X6',
    buscas: ['"BMW X6 (G06)"', '"BMW X6 M" F96', '"BMW X6" xDrive'],
  },
  {
    slug: 'mercedes-amg-sl-63',
    nome: 'Mercedes-AMG SL 63',
    buscas: ['"Mercedes-AMG SL 63"', '"Mercedes-AMG R232"', '"Mercedes-AMG SL" R232'],
  },
  {
    slug: 'audi-rs-7',
    nome: 'Audi RS 7',
    buscas: ['"Audi RS 7" C8', '"Audi RS7" C8', '"Audi RS 7 Sportback"'],
  },
];

// Bloqueia protótipos camuflados alemães (Erlkönig/Tarnung), traseiras e closes de peças
const PALAVRAS_EXCLUIDAS = [
  'erlkonig',
  'tarnung',
  'prototyp',
  'prototype',
  'camouflage',
  'camo',
  'spy',
  'mule',
  'heck',
  'rear',
  'back',
  'arriere',
  'trasera',
  'interior',
  'innenraum',
  'cockpit',
  'steering',
  'engine',
  'motor',
  'wheel',
  'felge',
  'rim',
  'logo',
  'badge',
  'emblem',
  'seat',
  'wreck',
  'crash',
  'accident',
  'police',
  'polizei',
  'taxi',
];

const HEADERS = {
  'User-Agent': 'VelocityAutomotivePortfolio/1.1 (https://localhost:5173; educational portfolio)',
};

function normalizarTexto(texto = '') {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function arquivoExiste(caminho) {
  try {
    await access(caminho);
    return true;
  } catch {
    return false;
  }
}

function pontuarCandidato(tituloNorm, info) {
  let pontos = 0;
  const proporcao = info.width / Math.max(1, info.height);

  if (tituloNorm.includes('front') || tituloNorm.includes('vorderansicht') || tituloNorm.includes('3-4')) {
    pontos += 28;
  }
  if (
    tituloNorm.includes('iaa') ||
    tituloNorm.includes('geneva') ||
    tituloNorm.includes('gims') ||
    tituloNorm.includes('auto_zuerich') ||
    tituloNorm.includes('salon') ||
    tituloNorm.includes('festival')
  ) {
    pontos += 18;
  }
  if (tituloNorm.includes('side') || tituloNorm.includes('seitenansicht') || tituloNorm.includes('lateral')) {
    pontos -= 18;
  }
  if (proporcao >= 1.4 && proporcao <= 1.82) {
    pontos += 12;
  }
  if (info.width >= 1800) {
    pontos += 8;
  }

  return pontos;
}

async function buscarCandidatosWikimedia(termo) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '30',
    gsrsearch: `${termo} filetype:bitmap -camouflage -prototype -rear -heck`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '1280',
    format: 'json',
  });

  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const resposta = await fetch(url, { headers: HEADERS });
  if (!resposta.ok) return [];

  const dados = await resposta.json();
  const paginas = dados?.query?.pages ? Object.values(dados.query.pages) : [];

  return paginas
    .map((pagina) => {
      const info = pagina.imageinfo?.[0];
      const tituloNorm = normalizarTexto(pagina.title || '');
      return { pagina, info, tituloNorm };
    })
    .filter(({ info, tituloNorm }) => {
      if (!info) return false;

      const mimeValido =
        info.mime === 'image/jpeg' ||
        info.mime === 'image/png' ||
        info.mime === 'image/webp';

      const proporcao = info.width / Math.max(1, info.height);
      const enquadramentoHorizontal =
        info.width >= 1150 && proporcao >= 1.28 && proporcao <= 2.05;

      const semPalavraProibida = !PALAVRAS_EXCLUIDAS.some((p) =>
        tituloNorm.includes(p)
      );

      return mimeValido && enquadramentoHorizontal && semPalavraProibida;
    })
    .sort((a, b) => pontuarCandidato(b.tituloNorm, b.info) - pontuarCandidato(a.tituloNorm, a.info))
    .map(({ info }) => info.thumburl || info.url)
    .filter(Boolean);
}

async function baixarArquivo(url, destino) {
  const resposta = await fetch(url, { headers: HEADERS });
  if (!resposta.ok) {
    throw new Error(`HTTP ${resposta.status}`);
  }
  const bytes = Buffer.from(await resposta.arrayBuffer());
  await writeFile(destino, bytes);
}

async function processarVeiculo(item, indice) {
  const pastaDestino = path.join(PASTA_MEDIA, item.slug);
  await mkdir(pastaDestino, { recursive: true });

  const alvos = ['card.jpg', 'gallery-1.jpg', 'gallery-2.jpg'];
  const caminhoCard = path.join(pastaDestino, 'card.jpg');

  if (!FORCAR && (await arquivoExiste(caminhoCard))) {
    console.log(`[${indice + 1}/8] ${item.nome}: card.jpg mantido (use --force para substituir).`);
    return;
  }

  const urlsEncontradas = [];
  for (let i = 0; i < item.buscas.length; i += 1) {
    const lista = await buscarCandidatosWikimedia(item.buscas[i]);
    for (let j = 0; j < lista.length; j += 1) {
      if (!urlsEncontradas.includes(lista[j])) {
        urlsEncontradas.push(lista[j]);
      }
    }
    if (urlsEncontradas.length >= 4) break;
    await esperar(350);
  }

  if (urlsEncontradas.length === 0) {
    console.log(`[${indice + 1}/8] ${item.nome}: nenhuma imagem limpa encontrada.`);
    return;
  }

  let salvos = 0;
  for (let k = 0; k < alvos.length && k < urlsEncontradas.length; k += 1) {
    const destino = path.join(pastaDestino, alvos[k]);
    try {
      await baixarArquivo(urlsEncontradas[k], destino);
      salvos += 1;
    } catch {
      // Continua caso uma miniatura individual falhe
    }
  }

  console.log(
    `[${indice + 1}/8] ${item.nome}: ${salvos} foto(s) limpa(s) atualizada(s) em public/media/${item.slug}/`
  );
}

async function executar() {
  console.log('Atualizando fotografias frontais limpas dos 8 veiculos...\n');
  for (let i = 0; i < CATALOGO_BUSCA.length; i += 1) {
    await processarVeiculo(CATALOGO_BUSCA[i], i);
    await esperar(550);
  }
  console.log('\nFotografias sincronizadas com sucesso!');
}

executar();