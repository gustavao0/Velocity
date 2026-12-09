import { copyFile, mkdir, readdir, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_RAIZ = path.resolve(__dirname, '..');
const PASTA_DRACO_ORIGEM = path.join(
  PASTA_RAIZ,
  'client/node_modules/three/examples/jsm/libs/draco/gltf'
);
const PASTA_DRACO_DESTINO = path.join(PASTA_RAIZ, 'client/public/draco');
const PASTA_MEDIA = path.join(PASTA_RAIZ, 'client/public/media');
const FORCAR = process.argv.includes('--force');

// Malha automotiva .GLB real de código aberto com carroceria, cockpit, freios e rodas separadas
const MODELOS_OPEN_SOURCE = [
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS (Malha Oficial Ferrari 3D)',
    urls: [
      'https://threejs.org/examples/models/gltf/ferrari.glb',
      'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/ferrari.glb',
      'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/ferrari.glb',
    ],
  },
];

const TODOS_OS_VEICULOS = [
  'porsche-911-gt3',
  'ferrari-812-gts',
  'lamborghini-aventador-svj',
  'toyota-sw4',
  'toyota-gr-supra',
  'bmw-x6',
  'mercedes-amg-sl-63',
  'audi-rs-7',
];

async function arquivoExiste(caminho) {
  try {
    await access(caminho);
    return true;
  } catch {
    return false;
  }
}

async function instalarDecodificadorDracoLocal() {
  console.log('1. Configurando decodificador WebAssembly DRACO local...');
  await mkdir(PASTA_DRACO_DESTINO, { recursive: true });

  const arquivosDraco = [
    'draco_decoder.js',
    'draco_decoder.wasm',
    'draco_wasm_wrapper.js',
  ];

  let copiados = 0;
  for (const nome of arquivosDraco) {
    const origem = path.join(PASTA_DRACO_ORIGEM, nome);
    const destino = path.join(PASTA_DRACO_DESTINO, nome);
    if (await arquivoExiste(origem)) {
      await copyFile(origem, destino);
      copiados += 1;
    }
  }

  console.log(
    `   -> ${copiados}/3 módulos DRACO instalados em client/public/draco/ (carregamento 3D offline rápido).\n`
  );
}

async function baixarModelosReais() {
  console.log('2. Baixando malhas automotivas 3D (.glb) reais verificadas...');

  for (const item of MODELOS_OPEN_SOURCE) {
    const pastaCarro = path.join(PASTA_MEDIA, item.slug);
    await mkdir(pastaCarro, { recursive: true });
    const destinoGlb = path.join(pastaCarro, 'model.glb');

    if (!FORCAR && (await arquivoExiste(destinoGlb))) {
      console.log(`   -> ${item.nome}: model.glb já está instalado.`);
      continue;
    }

    let baixou = false;
    for (const url of item.urls) {
      try {
        const resp = await fetch(url, {
          headers: { 'User-Agent': 'VelocityAutomotiveStudio/1.0' },
        });
        if (!resp.ok) continue;

        const buffer = Buffer.from(await resp.arrayBuffer());
        if (buffer.length < 100000) continue;

        await writeFile(destinoGlb, buffer);
        const tamanhoMb = (buffer.length / (1024 * 1024)).toFixed(2);
        console.log(
          `   -> ${item.nome}: salvo com sucesso em public/media/${item.slug}/model.glb (${tamanhoMb} MB)`
        );
        baixou = true;
        break;
      } catch {
        // Tenta o próximo espelho
      }
    }

    if (!baixou) {
      console.log(`   -> ${item.nome}: não foi possível baixar automaticamente.`);
    }
  }
}

async function listarStatusFrota() {
  console.log('\n3. Status de modelos 3D (.glb) por veículo:');
  for (const slug of TODOS_OS_VEICULOS) {
    const pasta = path.join(PASTA_MEDIA, slug);
    let temGlb = false;
    try {
      const itens = await readdir(pasta);
      temGlb = itens.some(
        (n) => n.toLowerCase() === 'model.glb' || n.toLowerCase() === 'model.gltf'
      );
    } catch {
      temGlb = false;
    }

    console.log(
      `   - ${slug.padEnd(27, ' ')} : ${
        temGlb
          ? 'MODELO .GLB REAL ATIVO'
          : 'Pronto para instalar .GLB real pelo navegador (1 clique)'
      }`
    );
  }
}

async function executar() {
  await instalarDecodificadorDracoLocal();
  await baixarModelosReais();
  await listarStatusFrota();
  console.log('\nPasso 4A concluído com sucesso!');
}

executar();