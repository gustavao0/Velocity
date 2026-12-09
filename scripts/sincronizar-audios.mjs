import { writeFile, readdir, mkdir, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_MEDIA = path.resolve(__dirname, '../client/public/media');
const FORCAR = process.argv.includes('--force');

const CATALOGO_AUDIO = [
  {
    slug: 'porsche-911-gt3',
    nome: 'Porsche 911 GT3 RS',
    buscas: [
      'Porsche GT3',
      'Porsche RSR',
      'Porsche 911 sound',
      'Porsche 911 exhaust',
      'Porsche Carrera GT',
      'Porsche engine',
      'flat-6',
    ],
  },
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS',
    buscas: [
      'Ferrari V12',
      'Ferrari F12',
      'Ferrari FXX',
      'Ferrari 458',
      'Ferrari exhaust',
      'Ferrari sound',
      'Ferrari engine',
    ],
  },
  {
    slug: 'lamborghini-aventador-svj',
    nome: 'Lamborghini Aventador SVJ',
    buscas: [
      'Lamborghini Aventador',
      'Lamborghini V12',
      'Lamborghini Huracan',
      'Lamborghini Gallardo',
      'Lamborghini sound',
      'Lamborghini engine',
      'V12 engine',
    ],
  },
  {
    slug: 'toyota-sw4',
    nome: 'Toyota SW4 Diamond',
    buscas: [
      'turbodiesel',
      'diesel acceleration',
      'diesel exhaust',
      'Dieselmotor',
      'diesel engine',
      'Toyota engine',
      '4x4 engine',
    ],
  },
  {
    slug: 'toyota-gr-supra',
    nome: 'Toyota GR Supra',
    buscas: [
      'Toyota Supra',
      'Toyota GR',
      'Toyota TS050',
      'Toyota race',
      'Toyota engine',
      'turbo exhaust',
      'rally car',
    ],
  },
  {
    slug: 'bmw-x6',
    nome: 'BMW X6',
    buscas: [
      'BMW M8',
      'BMW M4',
      'BMW M3',
      'BMW Z4',
      'BMW V8',
      'BMW sound',
      'BMW engine',
    ],
  },
  {
    slug: 'mercedes-amg-sl-63',
    nome: 'Mercedes-AMG SL 63',
    buscas: [
      'Mercedes AMG',
      'SLS AMG',
      'Mercedes-Benz SLS',
      'Mercedes V8',
      'Mercedes-Benz engine',
      'Mercedes race',
      'V8 engine',
    ],
  },
  {
    slug: 'audi-rs-7',
    nome: 'Audi RS 7',
    buscas: [
      'Audi R8',
      'Audi RS',
      'Audi quattro',
      'Audi V8',
      'Audi V10',
      'Audi sound',
      'Audi engine',
    ],
  },
];

// Reserva universal de automobilismo caso alguma busca específica sofra limite de rede
const BUSCAS_RESERVA_MOTORSPORT = [
  'Goodwood Festival of Speed',
  'race car engine',
  'sports car exhaust',
  'supercar',
];

const EXTENSOES_VALIDAS = ['.ogg', '.oga', '.mp3', '.wav'];

const PALAVRAS_BANIDAS = [
  'train',
  'locomotive',
  'railway',
  'railroad',
  'steam',
  'aircraft',
  'airplane',
  'aeroplane',
  'aviation',
  'helicopter',
  'luftwaffe',
  'spitfire',
  'messerschmitt',
  'tractor',
  'traktor',
  'lanz',
  'bulldog',
  'ship',
  'boat',
  'marine',
  'ferry',
  'submarine',
  'siren',
  'horn',
  'klaxon',
  'alarm',
  'bell',
  'chime',
  'clock',
  'pronunciation',
  'aussprache',
  'prononciation',
  'uttal',
  'wymowa',
  'uitspraak',
  'spoken',
  'gesprochen',
  'wikipedia',
  'interview',
  'speech',
  'voice',
  'podcast',
  'lecture',
  'music',
  'song',
  'anthem',
  'symphony',
  'piano',
  'guitar',
  'organ',
  'chainsaw',
  'lawnmower',
  'motorcycle',
  'motorbike',
  'harley',
  'ducati',
  'yamaha',
  'kawasaki',
  'suzuki',
  'scooter',
  'moped',
  'vespa',
  'tram',
  'streetcar',
  'bus',
  'omnibus',
  'blinker',
  'indicator',
  'wiper',
  'door',
  'seatbelt',
];

const PALAVRAS_ALTA_ENERGIA = [
  'accelerat',
  'rev',
  'exhaust',
  'auspuff',
  'pass',
  'flyby',
  'drive',
  'race',
  'racing',
  'gt3',
  'rsr',
  'gte',
  'goodwood',
  'nurburgring',
  'le mans',
  'rally',
  'sound',
  'klang',
  'v12',
  'v10',
  'v8',
  'turbo',
  'amg',
  'engine',
  'motor',
];

// Bloqueia arquivos de dicionário falado do tipo "File:De-Porsche.ogg" ou "File:En-Ferrari.ogg"
const REGEX_DICIONARIO_FALADO =
  /^file:(en|de|fr|it|es|nl|pt|ru|pl|cs|sv|ja|zh|ar|ko|uk|ca)[-_\s]/i;

const HEADERS = {
  'User-Agent':
    'VelocityAutomotivePortfolio/2.0 (https://localhost:5173; automotive portfolio)',
};

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extrairExtensaoAudio(titulo = '') {
  const limpo = titulo.toLowerCase().trim();
  for (const ext of EXTENSOES_VALIDAS) {
    if (limpo.endsWith(ext)) return ext === '.oga' ? '.ogg' : ext;
  }
  return null;
}

function bufferAudioValido(buffer) {
  if (!buffer || buffer.length < 45000) return false;
  const assinatura4 = buffer.toString('utf8', 0, 4);
  if (assinatura4 === 'OggS' || assinatura4 === 'RIFF') return true;
  if (buffer.toString('utf8', 0, 3) === 'ID3') return true;
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return true;
  return false;
}

function pontuarAudio(tituloLower, size) {
  let score = 0;
  for (const palavra of PALAVRAS_ALTA_ENERGIA) {
    if (tituloLower.includes(palavra)) score += 18;
  }
  if (tituloLower.includes('idle') || tituloLower.includes('leerlauf')) {
    score -= 14;
  }
  // Faixa ideal de gravação automotiva curta e intensa (120 KB a 3.5 MB)
  if (size >= 120000 && size <= 3500000) {
    score += 24;
  }
  return score;
}

async function buscarAudiosWikimedia(termo) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '30',
    gsrsearch: `${termo} filetype:audio`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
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
      const tituloOriginal = pagina.title || '';
      const titulo = tituloOriginal.toLowerCase();
      const ext = extrairExtensaoAudio(titulo);
      return { tituloOriginal, titulo, info, ext };
    })
    .filter(({ tituloOriginal, titulo, info, ext }) => {
      if (!info || !ext || !info.url) return false;
      // Mínimo de 65 KB elimina 100% das pronúncias curtas de 1 segundo; máximo 12 MB evita podcasts
      if (info.size < 65000 || info.size > 12000000) return false;
      if (REGEX_DICIONARIO_FALADO.test(tituloOriginal)) return false;
      if (PALAVRAS_BANIDAS.some((p) => titulo.includes(p))) return false;
      return true;
    })
    .sort(
      (a, b) =>
        pontuarAudio(b.titulo, b.info.size) -
        pontuarAudio(a.titulo, a.info.size)
    )
    .map(({ info, ext, tituloOriginal }) => ({
      url: info.url,
      ext,
      size: info.size,
      titulo: tituloOriginal.replace(/^File:/i, ''),
    }));
}

async function encontrarAudioAtual(pasta) {
  try {
    const itens = await readdir(pasta);
    return (
      itens.find((nome) =>
        ['.mp3', '.wav', '.ogg', '.oga', '.m4a'].some(
          (ext) => nome.toLowerCase() === `engine${ext}`
        )
      ) || null
    );
  } catch {
    return null;
  }
}

async function removerAudiosAntigos(pasta) {
  const itens = await readdir(pasta).catch(() => []);
  for (const nome of itens) {
    const lower = nome.toLowerCase();
    if (
      ['.mp3', '.wav', '.ogg', '.oga', '.m4a'].some(
        (ext) => lower === `engine${ext}`
      )
    ) {
      await unlink(path.join(pasta, nome)).catch(() => {});
    }
  }
}

async function executar() {
  console.log(
    `Sincronizando os 8 sons reais de motores (${
      FORCAR ? 'substituicao completa --force' : 'completando ausentes'
    })...\n`
  );

  const urlsJaUsadas = new Set();
  let totalProntos = 0;

  for (let i = 0; i < CATALOGO_AUDIO.length; i += 1) {
    const item = CATALOGO_AUDIO[i];
    const pastaVeiculo = path.join(PASTA_MEDIA, item.slug);
    await mkdir(pastaVeiculo, { recursive: true });

    const existente = await encontrarAudioAtual(pastaVeiculo);
    if (!FORCAR && existente) {
      console.log(
        `[${i + 1}/8] ${item.nome.padEnd(26)} : mantido (${existente})`
      );
      totalProntos += 1;
      continue;
    }

    const filaTermos = [...item.buscas, ...BUSCAS_RESERVA_MOTORSPORT];
    let instalado = false;

    for (const termo of filaTermos) {
      const candidatos = await buscarAudiosWikimedia(termo);
      const disponiveis = candidatos.filter((c) => !urlsJaUsadas.has(c.url));

      for (const cand of disponiveis.slice(0, 4)) {
        try {
          const resp = await fetch(cand.url, { headers: HEADERS });
          if (!resp.ok) continue;

          const buffer = Buffer.from(await resp.arrayBuffer());
          if (!bufferAudioValido(buffer)) continue;

          await removerAudiosAntigos(pastaVeiculo);
          const nomeArquivo = `engine${cand.ext}`;
          await writeFile(path.join(pastaVeiculo, nomeArquivo), buffer);

          urlsJaUsadas.add(cand.url);
          const kb = Math.round(buffer.length / 1024);
          console.log(
            `[${i + 1}/8] ${item.nome.padEnd(26)} : OK -> ${nomeArquivo} (${kb} KB) | "${cand.titulo}"`
          );
          instalado = true;
          totalProntos += 1;
          break;
        } catch {
          // Tenta o próximo candidato
        }
      }

      if (instalado) break;
      await esperar(280);
    }

    if (!instalado) {
      console.log(
        `[${i + 1}/8] ${item.nome.padEnd(26)} : falha de rede ao buscar audio`
      );
    }

    await esperar(350);
  }

  console.log(
    `\nResultado final: ${totalProntos}/8 veiculos equipados com gravacoes reais de motor!`
  );
}

executar();