import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const RAIZ = process.cwd();
const PASTA_PORSCHE = path.join(RAIZ, 'client/public/media/porsche-911-gt3');
const ARQUIVO_VEHICLES = path.join(RAIZ, 'server/src/data/vehicles.json');
const ARQUIVO_TOKEN = path.join(RAIZ, '.sketchfab-token');

const BANIDAS = [
  'print', 'printable', '3dprint', '3d-print', 'stl', 'cnc', 'solid', 'clay',
  'untextured', 'basemesh', 'base mesh', 'lowpoly', 'low-poly', 'low poly',
  'cartoon', 'voxel', 'lego', 'toy', 'hotwheels', 'hot wheels', 'wreck',
  'crash', 'wheel only', 'rim', 'spoiler', 'wing only', 'steering', 'bodykit'
];

const PROTEGIDOS = ['card.', 'gallery-', 'profile.', 'front.', 'rear.', 'hover.', 'hero.', 'engine.'];

function extrairJsonGlb(buffer) {
  if (buffer.length < 24 || buffer.toString('utf8', 0, 4) !== 'glTF') return null;
  const jsonLen = buffer.readUInt32LE(12);
  if (buffer.toString('utf8', 16, 20) !== 'JSON' || 20 + jsonLen > buffer.length) return null;
  return JSON.parse(buffer.toString('utf8', 20, 20 + jsonLen));
}

function validarMultimaterialReal(gltf) {
  if (!gltf) return { ok: false, motivo: 'cabeçalho glTF inválido' };
  const mats = gltf.materials || [];
  if (mats.length < 6) {
    return { ok: false, motivo: `apenas ${mats.length} material(is) — molde inteiriço descartado` };
  }

  const usados = new Set();
  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      if (typeof prim.material === 'number') usados.add(prim.material);
    }
  }
  if (usados.size < 5) {
    return { ok: false, motivo: `apenas ${usados.size} partes separadas` };
  }

  const regexVidro = /glass|window|windshield|windscreen|vitre|vidro|glas|parabrisa/i;
  const nomesNos = (gltf.nodes || []).map((n) => n.name || '').join(' ');
  const temVidro =
    regexVidro.test(nomesNos) ||
    mats.some((m) => {
      const alpha = m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1;
      return (
        regexVidro.test(m.name || '') ||
        m.alphaMode === 'BLEND' ||
        alpha < 0.95 ||
        Boolean(m.extensions?.KHR_materials_transmission)
      );
    });

  if (!temVidro) return { ok: false, motivo: 'sem vidros separados da carroceria' };
  return { ok: true, qtdMateriais: mats.length };
}

async function limpar3DAntigo() {
  const itens = await readdir(PASTA_PORSCHE).catch(() => []);
  for (const nome of itens) {
    const lower = nome.toLowerCase();
    if (lower === '360' || lower === '.gitkeep' || lower === '_tmp_gt3rs') continue;
    if (PROTEGIDOS.some((p) => lower.startsWith(p))) continue;
    await rm(path.join(PASTA_PORSCHE, nome), { recursive: true, force: true });
  }
}

async function localizarExtraido(pastaBase) {
  const fila = [pastaBase];
  let glb = null;
  let gltf = null;
  while (fila.length) {
    const atual = fila.shift();
    for (const ent of await readdir(atual, { withFileTypes: true })) {
      const full = path.join(atual, ent.name);
      if (ent.isDirectory()) fila.push(full);
      else if (ent.name.toLowerCase().endsWith('.glb') && !glb) glb = full;
      else if (ent.name.toLowerCase().endsWith('.gltf') && !gltf) gltf = full;
    }
  }
  return { glb, gltf };
}

function descompactar(zipPath, destPath) {
  try {
    execFileSync('tar', ['-xf', zipPath, '-C', destPath], { stdio: 'ignore' });
  } catch {
    execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath "${zipPath}" -DestinationPath "${destPath}" -Force`], { stdio: 'ignore' });
  }
}

async function buscarCandidatosGt3Rs() {
  const termos = ['Porsche 911 GT3 RS 992', 'Porsche 992 GT3 RS', 'Porsche 911 GT3 RS'];
  const mapa = new Map();

  for (const q of termos) {
    const params = new URLSearchParams({
      type: 'models',
      categories: 'cars-vehicles',
      downloadable: 'true',
      q,
      count: '24'
    });
    const resp = await fetch(`https://api.sketchfab.com/v3/search?${params}`);
    if (!resp.ok) continue;
    const dados = await resp.json();

    for (const m of dados.results || []) {
      if (!m?.uid || !m.isDownloadable || mapa.has(m.uid)) continue;
      const nome = (m.name || '').toLowerCase();
      const tags = (m.tags || []).map((t) => (t.name || '').toLowerCase()).join(' ');
      const texto = `${nome} ${tags}`;

      if (!nome.includes('gt3') || !nome.includes('rs')) continue;
      if (BANIDAS.some((b) => texto.includes(b))) continue;
      if ((m.faceCount || 0) > 0 && m.faceCount < 15000) continue;

      const eh992 = texto.includes('992') ? 45 : 0;
      const faixaFaces = m.faceCount >= 40000 && m.faceCount <= 1600000 ? 35 : 0;
      const likes = Math.min(45, (m.likeCount || 0) * 0.4);
      mapa.set(m.uid, { uid: m.uid, titulo: m.name, score: eh992 + faixaFaces + likes });
    }
  }

  return [...mapa.values()].sort((a, b) => b.score - a.score);
}

async function atualizarCatalogoEFotos() {
  const raw = (await readFile(ARQUIVO_VEHICLES, 'utf8')).replace(/^\uFEFF/, '');
  const lista = JSON.parse(raw);
  const idx = lista.findIndex((v) => v.slug === 'porsche-911-gt3');

  if (idx >= 0) {
    lista[idx].name = '911 GT3 RS';
    lista[idx].heroBadge = 'GT3 RS';
    lista[idx].tagline = 'Aerodinâmica ativa com DRS de pista homologada para as ruas.';
    lista[idx].summary = 'Com motor Boxer 4.0 aspirado de 525 cv a 9.000 rpm, sistema DRS na asa Swan-Neck e 860 kg de downforce, o 911 GT3 RS (992) entrega engenharia direta das pistas.';
    lista[idx].telemetry = {
      ...lista[idx].telemetry,
      powerCv: 525,
      torqueNm: 465,
      zeroToHundred: 3.2,
      topSpeedKmh: 296,
      maxRpm: 9000
    };
    await writeFile(ARQUIVO_VEHICLES, JSON.stringify(lista, null, 2), 'utf8');
    console.log('✅ Ficha técnica atualizada para Porsche 911 GT3 RS (525 cv)!');
  }

  try {
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrnamespace: '6',
      gsrlimit: '15',
      gsrsearch: '"Porsche 992 GT3 RS" filetype:bitmap -rear -heck -interior',
      prop: 'imageinfo',
      iiprop: 'url|mime|size',
      iiurlwidth: '1280',
      format: 'json'
    });
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { 'User-Agent': 'VelocityAutomotivePortfolio/1.3' }
    });
    const d = await r.json();
    const urls = Object.values(d?.query?.pages || {})
      .map((p) => p.imageinfo?.[0])
      .filter((i) => i && i.width >= 1150 && i.width / Math.max(1, i.height) >= 1.3)
      .map((i) => i.thumburl || i.url);

    const alvos = ['card.jpg', 'gallery-1.jpg', 'gallery-2.jpg'];
    for (let i = 0; i < alvos.length && i < urls.length; i++) {
      const imgResp = await fetch(urls[i], { headers: { 'User-Agent': 'VelocityAutomotivePortfolio/1.3' } });
      if (imgResp.ok) {
        await writeFile(path.join(PASTA_PORSCHE, alvos[i]), Buffer.from(await imgResp.arrayBuffer()));
      }
    }
    if (urls.length) console.log('✅ Fotografias atualizadas para o 911 GT3 RS!');
  } catch {}
}

async function executar() {
  const token = (await readFile(ARQUIVO_TOKEN, 'utf8').catch(() => '')).replace(/^\uFEFF/, '').trim();
  if (!token) {
    console.error('❌ Arquivo .sketchfab-token não encontrado na raiz do projeto.');
    process.exit(1);
  }

  await mkdir(PASTA_PORSCHE, { recursive: true });
  console.log('Buscando malhas 3D detalhadas do Porsche 911 GT3 RS (com vidros, faróis e rodas separados)...');
  const candidatos = await buscarCandidatosGt3Rs();

  let instalado = false;
  for (const cand of candidatos.slice(0, 14)) {
    const dlResp = await fetch(`https://api.sketchfab.com/v3/models/${cand.uid}/download`, {
      headers: { Authorization: `Token ${token}` }
    });
    if (!dlResp.ok) continue;

    const dlJson = await dlResp.json();
    const pacote = dlJson.glb?.url ? dlJson.glb : dlJson.gltf?.url ? dlJson.gltf : null;
    if (!pacote || (pacote.size && pacote.size > 95 * 1024 * 1024)) continue;

    console.log(`-> Testando "${cand.titulo}" [UID: ${cand.uid}]...`);
    const arqResp = await fetch(pacote.url);
    if (!arqResp.ok) continue;
    const buffer = Buffer.from(await arqResp.arrayBuffer());

    const ehGlb = buffer.length > 24 && buffer.toString('utf8', 0, 4) === 'glTF';
    const ehZip = buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

    if (ehGlb) {
      const val = validarMultimaterialReal(extrairJsonGlb(buffer));
      if (!val.ok) {
        console.log(`   Pulando: ${val.motivo}`);
        continue;
      }
      await limpar3DAntigo();
      await writeFile(path.join(PASTA_PORSCHE, 'model.glb'), buffer);
      console.log(`✅ Malha 3D real instalada: "${cand.titulo}" (${val.qtdMateriais} materiais separados)!`);
      instalado = true;
      break;
    } else if (ehZip) {
      const tmp = path.join(PASTA_PORSCHE, '_tmp_gt3rs');
      const unzip = path.join(tmp, 'out');
      await rm(tmp, { recursive: true, force: true });
      await mkdir(unzip, { recursive: true });
      const zipFile = path.join(tmp, 'pkg.zip');
      await writeFile(zipFile, buffer);
      descompactar(zipFile, unzip);

      const { glb, gltf } = await localizarExtraido(unzip);
      let gltfJson = null;
      if (glb) gltfJson = extrairJsonGlb(await readFile(glb));
      else if (gltf) gltfJson = JSON.parse((await readFile(gltf, 'utf8')).replace(/^\uFEFF/, ''));

      const val = validarMultimaterialReal(gltfJson);
      if (!val.ok) {
        console.log(`   Pulando: ${val.motivo}`);
        await rm(tmp, { recursive: true, force: true });
        continue;
      }

      await limpar3DAntigo();
      if (glb) {
        await cp(glb, path.join(PASTA_PORSCHE, 'model.glb'));
      } else if (gltf) {
        const dirOrig = path.dirname(gltf);
        const baseOrig = path.basename(gltf);
        for (const item of await readdir(dirOrig)) {
          await cp(
            path.join(dirOrig, item),
            path.join(PASTA_PORSCHE, item === baseOrig ? 'model.gltf' : item),
            { recursive: true }
          );
        }
      }
      await rm(tmp, { recursive: true, force: true });
      console.log(`✅ Malha 3D real instalada: "${cand.titulo}" (${val.qtdMateriais} materiais separados)!`);
      instalado = true;
      break;
    }
  }

  if (!instalado) {
    console.log('⚠️ Nenhum candidato multimaterial passou no filtro automático.');
    process.exit(1);
  }

  await writeFile(
    path.join(PASTA_PORSCHE, 'model-meta.json'),
    JSON.stringify({ model: 'Porsche 911 GT3 RS', updatedAt: new Date().toISOString() }, null, 2)
  );
  await atualizarCatalogoEFotos();
  console.log('\n🏁 Porsche 911 GT3 RS atualizado por completo!');
}

executar();
