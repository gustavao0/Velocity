import crypto from 'node:crypto';
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_MEDIA = path.resolve(__dirname, '../client/public/media');

const CATALOGO_FOTOS = [
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS',
    incluiHero: true,
    buscas: [
      'Ferrari 812 GTS',
      'Ferrari 812 Competizione',
      'Ferrari 812 Superfast',
    ],
    banidas: [],
  },
  {
    slug: 'porsche-911-gt3',
    nome: 'Porsche 911 GT3 RS',
    incluiHero: false,
    buscas: [
      'Porsche 992 GT3 RS',
      'Porsche 911 GT3 RS 992',
      'Porsche 992 GT3',
    ],
    banidas: ['996', '997', '991'],
  },
  {
    slug: 'lamborghini-aventador-svj',
    nome: 'Lamborghini Aventador SVJ',
    incluiHero: false,
    buscas: [
      'Lamborghini Aventador SVJ',
      'Lamborghini Aventador LP 770-4',
      'Lamborghini Aventador S',
    ],
    banidas: [],
  },
  {
    slug: 'toyota-gr-supra',
    nome: 'Toyota GR Supra',
    incluiHero: false,
    buscas: [
      'Toyota GR Supra',
      'Toyota Supra J29',
      'Toyota Supra A90',
    ],
    banidas: ['a70', 'a80', 'mk3', 'mk4', 'celica', '198', '199', '2000', '2001', '2002'],
  },
  {
    slug: 'bmw-x6',
    nome: 'BMW X6',
    incluiHero: false,
    buscas: [
      'BMW G06',
      'BMW F96',
      'BMW X6 G06',
      'BMW X6 M F96',
    ],
    banidas: [
      'e71', 'e72', 'f16', 'f86',
      '2007', '2008', '2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017', '2018',
    ],
  },
  {
    slug: 'mercedes-amg-sl-63',
    nome: 'Mercedes-AMG SL 63',
    incluiHero: false,
    buscas: [
      'Mercedes-AMG R232',
      'Mercedes-Benz R232',
      'Mercedes-AMG SL 63',
    ],
    banidas: ['r107', 'r129', 'r230', 'r231', 'w113', '199', '200', '201'],
  },
  {
    slug: 'audi-rs-7',
    nome: 'Audi RS 7',
    incluiHero: false,
    buscas: [
      'Audi RS 7 C8',
      'Audi RS7 C8',
      'Audi RS 7 Sportback C8',
      'Audi RS7 Sportback',
    ],
    banidas: ['c7', '4g8', '2013', '2014', '2015', '2016', '2017'],
  },
];

const BANIDAS_GERAIS = [
  'lego', 'toy', 'scale', 'hot wheels', 'minichamps', 'diecast', 'drawing',
  'sketch', 'render', 'logo', 'badge', 'emblem', 'crest', 'schriftzug',
  'interior', 'cockpit', 'dashboard', 'lenkrad', 'steering', 'seat',
  'wheel', 'rim', 'felge', 'caliper', 'engine', 'motor', 'headlight',
  'taillight', 'wreck', 'crash', 'accident', 'camouflage', ' Erlkönig',
];

const HEADERS = {
  'User-Agent':
    'VelocityAutomotiveShowroom/3.0 (https://localhost:3000; portfolio project)',
};

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function pontuarFoto(tituloLower, largura, altura) {
  let score = 0;
  const ratio = largura / Math.max(1, altura);
  if (ratio >= 1.35 && ratio <= 1.95) score += 25;
  if (largura >= 2200) score += 20;

  if (/front|vorne|img_|1x7a|iaa|geneva|genf|goodwood|salon|monza|festival/i.test(tituloLower)) {
    score += 18;
  }
  // Empurra fotos traseiras para o fim da fila (assim card.jpg prioriza frente / 3-4 dianteira)
  if (/rear|heck|back|arriere|arrière|tail/i.test(tituloLower)) {
    score -= 38;
  }
  return score;
}

async function buscarFotosWikimedia(termo, banidasExtras = []) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '35',
    gsrsearch: `${termo} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    iiurlwidth: '1280',
    format: 'json',
  });

  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const resp = await fetch(url, { headers: HEADERS });
  if (!resp.ok) return [];

  const dados = await resp.json();
  const paginas = dados?.query?.pages ? Object.values(dados.query.pages) : [];
  const todasBanidas = [...BANIDAS_GERAIS, ...banidasExtras];

  return paginas
    .map((p) => {
      const info = p.imageinfo?.[0];
      const titulo = (p.title || '').toLowerCase();
      return { tituloOriginal: p.title || '', titulo, info };
    })
    .filter(({ titulo, info }) => {
      if (!info) return false;
      const mime = (info.mime || '').toLowerCase();
      if (!mime.includes('jpeg') && !mime.includes('jpg') && !mime.includes('png')) {
        return false;
      }
      if ((info.width || 0) < 1100 || (info.height || 0) < 600) return false;
      if (info.width / info.height < 1.22 || info.width / info.height > 2.35) return false;
      if (todasBanidas.some((b) => titulo.includes(b.toLowerCase()))) return false;
      return true;
    })
    .sort(
      (a, b) =>
        pontuarFoto(b.titulo, b.info.width, b.info.height) -
        pontuarFoto(a.titulo, a.info.width, a.info.height)
    )
    .map(({ tituloOriginal, info }) => ({
      titulo: tituloOriginal.replace(/^File:/i, ''),
      downloadUrl: info.thumburl || info.url,
      fallbackUrl: info.url,
      sizeOrig: info.size || 0,
    }));
}

async function baixarImagemComRetry(cand) {
  const urls = [cand.downloadUrl];
  if (cand.fallbackUrl && cand.fallbackUrl !== cand.downloadUrl && cand.sizeOrig < 5500000) {
    urls.push(cand.fallbackUrl);
  }

  for (const u of urls) {
    for (let tent = 0; tent < 2; tent += 1) {
      try {
        const resp = await fetch(u, { headers: HEADERS });
        if (resp.status === 429 || resp.status === 503) {
          await esperar(1400);
          continue;
        }
        if (!resp.ok) break;
        const buf = Buffer.from(await resp.arrayBuffer());
        // Valida assinatura JPEG (FF D8) ou PNG (89 50 4E 47)
        const ehJpg = buf.length > 18000 && buf[0] === 0xff && buf[1] === 0xd8;
        const ehPng = buf.length > 18000 && buf[0] === 0x89 && buf[1] === 0x50;
        if (ehJpg || ehPng) {
          return { buffer: buf, ext: ehPng ? '.png' : '.jpg' };
        }
      } catch {
        await esperar(500);
      }
    }
  }
  return null;
}

async function limparSlotFotografico(pasta, slot) {
  const existentes = await readdir(pasta).catch(() => []);
  for (const nome of existentes) {
    const lower = nome.toLowerCase();
    if (
      ['.jpg', '.jpeg', '.png', '.webp', '.avif'].some(
        (ext) => lower === `${slot}${ext}`
      )
    ) {
      await unlink(path.join(pasta, nome)).catch(() => {});
    }
  }
}

async function executar() {
  console.log('Baixando fotografias reais modernas para os 7 veiculos...\n');
  const hashesUsados = new Set();
  const urlsUsadas = new Set();

  for (let i = 0; i < CATALOGO_FOTOS.length; i += 1) {
    const carro = CATALOGO_FOTOS[i];
    const pasta = path.join(PASTA_MEDIA, carro.slug);
    await mkdir(pasta, { recursive: true });

    const slotsAlvo = carro.incluiHero
      ? ['card', 'hero', 'gallery-1', 'gallery-2', 'gallery-3']
      : ['card', 'gallery-1', 'gallery-2', 'gallery-3'];

    const poolCandidatos = [];
    for (const q of carro.buscas) {
      const achados = await buscarFotosWikimedia(q, carro.banidas);
      for (const item of achados) {
        if (!urlsUsadas.has(item.downloadUrl) && !poolCandidatos.some((p) => p.downloadUrl === item.downloadUrl)) {
          poolCandidatos.push(item);
        }
      }
      if (poolCandidatos.length >= 14) break;
      await esperar(260);
    }

    let gravadas = 0;
    for (const cand of poolCandidatos) {
      if (gravadas >= slotsAlvo.length) break;
      if (urlsUsadas.has(cand.downloadUrl)) continue;

      const resultado = await baixarImagemComRetry(cand);
      if (!resultado) continue;

      const hash = crypto.createHash('sha256').update(resultado.buffer).digest('hex');
      if (hashesUsados.has(hash)) continue;

      const slotAtual = slotsAlvo[gravadas];
      await limparSlotFotografico(pasta, slotAtual);
      await writeFile(path.join(pasta, `${slotAtual}${resultado.ext}`), resultado.buffer);

      hashesUsados.add(hash);
      urlsUsadas.add(cand.downloadUrl);
      gravadas += 1;
      await esperar(240);
    }

    console.log(
      `[${i + 1}/7] ${carro.nome.padEnd(26)} -> ${gravadas}/${slotsAlvo.length} fotografias reais instaladas (${slotsAlvo.slice(0, gravadas).join(', ')})`
    );
  }

  console.log('\n[OK] Fotografias reais atualizadas nos 7 veiculos (recortes profile.png/front.png e modelos 3D preservados)!');
}

executar();
