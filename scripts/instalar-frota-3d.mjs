import {
  access,
  cp,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_RAIZ = path.resolve(__dirname, '..');
const PASTA_MEDIA = path.join(PASTA_RAIZ, 'client/public/media');
const ARQUIVO_TOKEN = path.join(PASTA_RAIZ, '.sketchfab-token');

const FORCAR = process.argv.includes('--force');
const FILTRO_CARRO = process.argv
  .find((arg) => arg.startsWith('--car='))
  ?.split('=')[1];

// Catálogo oficial dos 8 veículos com UIDs verificados + busca automática de backup
const FROTA_3D = [
  {
    slug: 'porsche-911-gt3',
    nome: 'Porsche 911 GT3 (992)',
    uidsPreferidos: [
      '2243987bc291432fa0ddef2443507916',
      'cc60bd1f41a94d51a36ea170021e542a',
      '5fd62615f72a4012a5ebc15cd4c64461',
    ],
    buscas: ['Porsche 911 GT3 992', 'Porsche 911 GT3'],
    obrigatorias: ['porsche', 'gt3'],
  },
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS',
    uidsPreferidos: [
      '3c78386e088748daab9b0dae1ca0675d',
      '98652e975cdb4772aaf4e3dba9ffe712',
    ],
    buscas: ['Ferrari 812 GTS', 'Ferrari 812 Superfast'],
    obrigatorias: ['ferrari', '812'],
  },
  {
    slug: 'lamborghini-aventador-svj',
    nome: 'Lamborghini Aventador SVJ',
    uidsPreferidos: [
      'c72c5d1192ea49919922f03ea67f64ab',
      '7fc25aa2e7a24e28be35829d635e93fa',
    ],
    buscas: ['Lamborghini Aventador SVJ', 'Aventador SVJ'],
    obrigatorias: ['aventador'],
  },
  {
    slug: 'toyota-sw4',
    nome: 'Toyota SW4 / Fortuner',
    uidsPreferidos: [],
    buscas: [
      'Toyota Fortuner',
      'Toyota SW4',
      'Fortuner Legender',
      'Toyota Land Cruiser Prado',
    ],
    obrigatorias: ['toyota'],
  },
  {
    slug: 'toyota-gr-supra',
    nome: 'Toyota GR Supra (A90)',
    uidsPreferidos: [
      'af0dd0555a674c97823fcaa057ec730e',
      'ae0a20032b5845e09f449f45a7ddad67',
      'fd34bade3ddf4df39a00fd87ae9c49ff',
    ],
    buscas: ['Toyota GR Supra', 'Toyota Supra A90', 'Toyota Supra 2020'],
    obrigatorias: ['supra'],
  },
  {
    slug: 'bmw-x6',
    nome: 'BMW X6 (G06)',
    uidsPreferidos: [
      '58585e8286a7496b8f68b4006f8f407e',
      '0b2e230f932b404a98fb8c7f84d65b15',
      '260361fd3ab34913851e279da4746674',
    ],
    buscas: ['BMW X6 G06', 'BMW X6 2020', 'BMW X6 M'],
    obrigatorias: ['bmw', 'x6'],
  },
  {
    slug: 'mercedes-amg-sl-63',
    nome: 'Mercedes-AMG SL 63',
    uidsPreferidos: [
      '312ab6595d3e4ebd8ee1c18ff25fa048',
      '9d8d7cdcb7fd46df83cf859aeca180a8',
    ],
    buscas: ['Mercedes AMG SL 63', 'Mercedes SL63 AMG', 'Mercedes AMG SL'],
    obrigatorias: ['sl'],
  },
  {
    slug: 'audi-rs-7',
    nome: 'Audi RS 7 Sportback',
    uidsPreferidos: ['004d2550d534425faa2fddf8a8dcdd09'],
    buscas: ['Audi RS 7 Sportback', 'Audi RS7 2020', 'Audi RS7'],
    obrigatorias: ['audi', 'rs'],
  },
];

const PALAVRAS_EXCLUIDAS = [
  'wheel only',
  'forged wheels',
  'rims',
  'tire',
  'steering wheel',
  'badge',
  'emblem',
  'logo',
  'keychain',
  'wreck',
  'crashed',
  'destroyed',
  'burned',
  'cartoon',
  'chibi',
  'lego',
  'voxel',
];

// Mantém fotos, recortes, vídeos e áudios intactos ao atualizar o modelo 3D
const PREFIXOS_MIDIA_PROTEGIDOS = [
  'card.',
  'gallery-',
  'profile.',
  'front.',
  'rear.',
  'hover.',
  'hero.',
  'engine.',
];

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function existe(caminho) {
  try {
    await access(caminho);
    return true;
  } catch {
    return false;
  }
}

async function obterToken() {
  const argToken = process.argv
    .slice(2)
    .find((a) => !a.startsWith('--') && a.length >= 20);

  if (argToken) {
    await writeFile(ARQUIVO_TOKEN, argToken.trim(), 'utf-8');
    return argToken.trim();
  }

  if (process.env.SKETCHFAB_TOKEN) {
    return process.env.SKETCHFAB_TOKEN.trim();
  }

  if (await existe(ARQUIVO_TOKEN)) {
    const salvo = (await readFile(ARQUIVO_TOKEN, 'utf-8')).trim();
    if (salvo.length >= 20) return salvo;
  }

  return null;
}

async function limparModelo3DAnterior(pastaCarro) {
  const itens = await readdir(pastaCarro).catch(() => []);
  for (const nome of itens) {
    const lower = nome.toLowerCase();
    if (lower === '360' || lower === '.gitkeep') continue;
    if (PREFIXOS_MIDIA_PROTEGIDOS.some((pref) => lower.startsWith(pref))) {
      continue;
    }
    await rm(path.join(pastaCarro, nome), { recursive: true, force: true });
  }
}

async function buscarCandidatosApi(termo, obrigatorias) {
  const params = new URLSearchParams({
    type: 'models',
    categories: 'cars-vehicles',
    downloadable: 'true',
    q: termo,
    count: '24',
  });

  const resp = await fetch(
    `https://api.sketchfab.com/v3/search?${params.toString()}`
  );
  if (!resp.ok) return [];

  const dados = await resp.json();
  const lista = dados?.results || [];

  return lista
    .filter((m) => {
      if (!m?.uid || !m?.isDownloadable) return false;
      const nome = (m.name || '').toLowerCase();
      if (PALAVRAS_EXCLUIDAS.some((p) => nome.includes(p))) return false;
      if (
        obrigatorias.length > 0 &&
        !obrigatorias.every((ob) => nome.includes(ob))
      ) {
        return false;
      }
      const faces = m.faceCount || 0;
      if (faces > 0 && faces < 8000) return false;
      return true;
    })
    .sort((a, b) => {
      const score = (m) => {
        const faces = m.faceCount || 50000;
        const faixaIdeal = faces >= 30000 && faces <= 1400000 ? 50 : 0;
        const likes = Math.min(40, (m.likeCount || 0) * 0.5);
        return faixaIdeal + likes;
      };
      return score(b) - score(a);
    })
    .map((m) => ({ uid: m.uid, titulo: m.name }));
}

async function requisitarLinkDownload(uid, token) {
  const resp = await fetch(
    `https://api.sketchfab.com/v3/models/${uid}/download`,
    {
      headers: {
        Authorization: `Token ${token}`,
      },
    }
  );

  if (resp.status === 401 || resp.status === 403) {
    const texto = await resp.text().catch(() => '');
    if (resp.status === 401) {
      throw new Error('TOKEN_INVALIDO');
    }
    return { erro: `Acesso restrito neste modelo (${resp.status}): ${texto}` };
  }

  if (!resp.ok) {
    return { erro: `HTTP ${resp.status}` };
  }

  const json = await resp.json();
  // Prioriza arquivo único .GLB; se não houver, usa o pacote .GLTF (.zip)
  const pacote = json.glb?.url
    ? { formato: 'glb', ...json.glb }
    : json.gltf?.url
      ? { formato: 'gltf', ...json.gltf }
      : null;

  if (!pacote) return { erro: 'Sem formato GLB/GLTF disponível' };

  // Evita arquivos gigantescos (> 95 MB) que deixariam o carregamento lento
  if (pacote.size && pacote.size > 95 * 1024 * 1024) {
    return { erro: 'Arquivo acima de 95 MB (buscando versão mais otimizada)' };
  }

  return { pacote };
}

async function localizarArquivo3DExtraido(pastaBase) {
  const fila = [pastaBase];
  let glbEncontrado = null;
  let gltfEncontrado = null;

  while (fila.length > 0) {
    const atual = fila.shift();
    const entradas = await readdir(atual, { withFileTypes: true });

    for (const ent of entradas) {
      const completo = path.join(atual, ent.name);
      if (ent.isDirectory()) {
        fila.push(completo);
      } else if (ent.isFile()) {
        const lower = ent.name.toLowerCase();
        if (lower.endsWith('.glb') && !glbEncontrado) {
          glbEncontrado = completo;
        } else if (lower.endsWith('.gltf') && !gltfEncontrado) {
          gltfEncontrado = completo;
        }
      }
    }
  }

  return { glbEncontrado, gltfEncontrado };
}

function extrairZipWindows(caminhoZip, pastaDestino) {
  try {
    execFileSync('tar', ['-xf', caminhoZip, '-C', pastaDestino], {
      stdio: 'ignore',
    });
  } catch {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Expand-Archive -LiteralPath "${caminhoZip}" -DestinationPath "${pastaDestino}" -Force`,
      ],
      { stdio: 'ignore' }
    );
  }
}

async function instalarPacoteNoVeiculo(pastaCarro, buffer, metaInfo) {
  const ehGlbBinario =
    buffer.length > 12 && buffer.toString('utf8', 0, 4) === 'glTF';
  const ehArquivoZip =
    buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

  if (!ehGlbBinario && !ehArquivoZip) {
    throw new Error('Formato inesperado recebido no download.');
  }

  await limparModelo3DAnterior(pastaCarro);

  if (ehGlbBinario) {
    await writeFile(path.join(pastaCarro, 'model.glb'), buffer);
  } else {
    const pastaTmp = path.join(pastaCarro, '_tmp_extract');
    const pastaUnzip = path.join(pastaTmp, 'unzipped');
    const arquivoZip = path.join(pastaTmp, 'pacote.zip');

    await mkdir(pastaUnzip, { recursive: true });
    await writeFile(arquivoZip, buffer);
    extrairZipWindows(arquivoZip, pastaUnzip);

    const { glbEncontrado, gltfEncontrado } =
      await localizarArquivo3DExtraido(pastaUnzip);

    if (glbEncontrado) {
      await cp(glbEncontrado, path.join(pastaCarro, 'model.glb'));
    } else if (gltfEncontrado) {
      const dirOrigemGltf = path.dirname(gltfEncontrado);
      const nomeGltfOriginal = path.basename(gltfEncontrado);
      const itensOrigem = await readdir(dirOrigemGltf);

      for (const item of itensOrigem) {
        const orig = path.join(dirOrigemGltf, item);
        const dest =
          item === nomeGltfOriginal
            ? path.join(pastaCarro, 'model.gltf')
            : path.join(pastaCarro, item);
        await cp(orig, dest, { recursive: true });
      }
    } else {
      await rm(pastaTmp, { recursive: true, force: true });
      throw new Error('Nenhum arquivo .glb ou .gltf dentro do pacote ZIP.');
    }

    await rm(pastaTmp, { recursive: true, force: true });
  }

  await writeFile(
    path.join(pastaCarro, 'model-meta.json'),
    JSON.stringify(
      {
        ...metaInfo,
        installedAt: new Date().toISOString(),
      },
      null,
      2
    ),
    'utf-8'
  );
}

async function processarVeiculo(carro, indice, total, token) {
  const pastaCarro = path.join(PASTA_MEDIA, carro.slug);
  await mkdir(pastaCarro, { recursive: true });

  const caminhoMeta = path.join(pastaCarro, 'model-meta.json');
  const temGlbOuGltf =
    (await existe(path.join(pastaCarro, 'model.glb'))) ||
    (await existe(path.join(pastaCarro, 'model.gltf')));

  // Se não tem model-meta.json (como a Ferrari F8 antiga), substitui automaticamente!
  if (!FORCAR && temGlbOuGltf && (await existe(caminhoMeta))) {
    const meta = JSON.parse(await readFile(caminhoMeta, 'utf-8'));
    console.log(
      `[${indice + 1}/${total}] ${carro.nome}: já instalado (${meta.titulo || meta.uid}).`
    );
    return true;
  }

  console.log(`\n[${indice + 1}/${total}] Buscando malha 3D real: ${carro.nome}...`);

  const candidatos = carro.uidsPreferidos.map((uid) => ({
    uid,
    titulo: `${carro.nome} (Verificado)`,
  }));

  for (const termo of carro.buscas) {
    const achados = await buscarCandidatosApi(termo, carro.obrigatorias);
    for (const item of achados) {
      if (!candidatos.some((c) => c.uid === item.uid)) {
        candidatos.push(item);
      }
    }
    if (candidatos.length >= 6) break;
    await esperar(250);
  }

  for (const cand of candidatos.slice(0, 6)) {
    const infoDl = await requisitarLinkDownload(cand.uid, token);
    if (infoDl.erro) continue;

    try {
      console.log(`   -> Baixando "${cand.titulo}" [UID: ${cand.uid}]...`);
      const respArq = await fetch(infoDl.pacote.url);
      if (!respArq.ok) continue;

      const buffer = Buffer.from(await respArq.arrayBuffer());
      if (buffer.length < 50000) continue;

      await instalarPacoteNoVeiculo(pastaCarro, buffer, {
        uid: cand.uid,
        titulo: cand.titulo,
      });

      const mb = (buffer.length / (1024 * 1024)).toFixed(2);
      console.log(
        `   ✅ Instalado com sucesso em public/media/${carro.slug}/ (${mb} MB)`
      );
      return true;
    } catch (err) {
      console.log(`   -> Tentando próximo candidato (${err.message})...`);
    }
  }

  console.log(`   ⚠️ Não foi possível baixar automaticamente para ${carro.nome}.`);
  return false;
}

async function executar() {
  const token = await obterToken();

  if (!token) {
    console.log('==============================================================');
    console.log(' FALTA APENAS O SEU TOKEN GRATUITO DO SKETCHFAB (30 SEGUNDOS)');
    console.log('==============================================================');
    console.log('1. Acesse e faça login gratuito: https://sketchfab.com/settings/password');
    console.log('2. Role até a seção "API Token" e clique em Copy.');
    console.log('3. Rode no terminal:');
    console.log('   node scripts/instalar-frota-3d.mjs COLE_SEU_TOKEN_AQUI');
    console.log('==============================================================');
    process.exit(1);
  }

  const listaAlvo = FILTRO_CARRO
    ? FROTA_3D.filter((c) => c.slug === FILTRO_CARRO)
    : FROTA_3D;

  console.log(
    `Iniciando instalação automática dos ${listaAlvo.length} veículos 3D reais...`
  );

  let instalados = 0;
  for (let i = 0; i < listaAlvo.length; i += 1) {
    try {
      const ok = await processarVeiculo(listaAlvo[i], i, listaAlvo.length, token);
      if (ok) instalados += 1;
    } catch (err) {
      if (err.message === 'TOKEN_INVALIDO') {
        console.error(
          '\n❌ O Token do Sketchfab informado é inválido. Copie novamente em https://sketchfab.com/settings/password'
        );
        process.exit(1);
      }
      console.error(`Erro em ${listaAlvo[i].nome}:`, err.message);
    }
    await esperar(450);
  }

  console.log(
    `\nConcluído! ${instalados}/${listaAlvo.length} veículos com modelos 3D reais prontos no Estúdio.`
  );
}

executar();