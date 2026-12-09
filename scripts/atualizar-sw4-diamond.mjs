import { access, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const RAIZ = process.cwd();
const PASTA_SW4 = path.join(RAIZ, 'client/public/media/toyota-sw4');
const ARQUIVO_TOKEN = path.join(RAIZ, '.sketchfab-token');
const FORCAR = process.argv.includes('--force');

const BANIDAS = [
  'print', 'printable', '3dprint', '3d-print', 'stl', 'cnc', 'clay',
  'untextured', 'basemesh', 'base mesh', 'cartoon', 'voxel', 'lego',
  'toy', 'hotwheels', 'hot wheels', 'wreck', 'crash', 'wheel only',
  'rim', 'steering', 'interior only', 'keychain', 'emblem', 'logo',
  'white body', 'no texture', 'without texture'
];

const PROTEGIDOS = ['card.', 'gallery-', 'profile.', 'front.', 'rear.', 'hover.', 'hero.', 'engine.'];

async function existe(p) {
  try { await access(p); return true; } catch { return false; }
}

function extrairJsonGlb(buffer) {
  if (buffer.length < 24 || buffer.toString('utf8', 0, 4) !== 'glTF') return null;
  const jsonLen = buffer.readUInt32LE(12);
  if (buffer.toString('utf8', 16, 20) !== 'JSON' || 20 + jsonLen > buffer.length) return null;
  return JSON.parse(buffer.toString('utf8', 20, 20 + jsonLen));
}

function reconstruirGlbComJson(buffer, gltfJson) {
  const origJsonLen = buffer.readUInt32LE(12);
  const rest = buffer.subarray(20 + origJsonLen);
  let jsonBuf = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const pad = (4 - (jsonBuf.length % 4)) % 4;
  if (pad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad, 0x20)]);

  const header = Buffer.alloc(20);
  header.write('glTF', 0, 'utf8');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + jsonBuf.length + rest.length, 8);
  header.writeUInt32LE(jsonBuf.length, 12);
  header.write('JSON', 16, 'utf8');
  return Buffer.concat([header, jsonBuf, rest]);
}

// Converte KHR_materials_pbrSpecularGlossiness (que o Three.js moderno renderiza todo branco) para PBR padrao
function converterSpecGlossParaPbr(gltf) {
  if (!gltf) return 0;
  let convertidos = 0;

  for (const mat of gltf.materials || []) {
    const sg = mat.extensions?.KHR_materials_pbrSpecularGlossiness;
    if (!sg) continue;

    mat.pbrMetallicRoughness = mat.pbrMetallicRoughness || {};
    if (sg.diffuseFactor && !mat.pbrMetallicRoughness.baseColorFactor) {
      mat.pbrMetallicRoughness.baseColorFactor = sg.diffuseFactor;
    }
    if (sg.diffuseTexture && !mat.pbrMetallicRoughness.baseColorTexture) {
      mat.pbrMetallicRoughness.baseColorTexture = sg.diffuseTexture;
    }
    const gloss = typeof sg.glossinessFactor === 'number' ? sg.glossinessFactor : 0.5;
    if (typeof mat.pbrMetallicRoughness.roughnessFactor !== 'number') {
      mat.pbrMetallicRoughness.roughnessFactor = Math.max(0.08, Math.min(0.95, 1 - gloss));
    }
    if (typeof mat.pbrMetallicRoughness.metallicFactor !== 'number') {
      const spec = sg.specularFactor || [0.2, 0.2, 0.2];
      const maxSpec = Math.max(spec[0] || 0, spec[1] || 0, spec[2] || 0);
      mat.pbrMetallicRoughness.metallicFactor = maxSpec > 0.65 ? 0.55 : 0.12;
    }

    delete mat.extensions.KHR_materials_pbrSpecularGlossiness;
    if (Object.keys(mat.extensions).length === 0) delete mat.extensions;
    convertidos += 1;
  }

  if (Array.isArray(gltf.extensionsUsed)) {
    gltf.extensionsUsed = gltf.extensionsUsed.filter(
      (e) => e !== 'KHR_materials_pbrSpecularGlossiness'
    );
  }
  if (Array.isArray(gltf.extensionsRequired)) {
    gltf.extensionsRequired = gltf.extensionsRequired.filter(
      (e) => e !== 'KHR_materials_pbrSpecularGlossiness'
    );
  }

  return convertidos;
}

// Auditoria rigorosa: rejeita qualquer modelo clay/branco sem pneus pretos, grade e cores reais
function auditarRealismoCores(gltf) {
  if (!gltf) return { ok: false, motivo: 'cabecalho glTF invalido' };
  const mats = gltf.materials || [];
  const usados = new Set();

  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      if (typeof prim.material === 'number') usados.add(prim.material);
    }
  }

  if (usados.size < 4) {
    return { ok: false, motivo: `apenas ${usados.size} material(is) separados` };
  }

  let comTextura = 0;
  let escuros = 0;
  let brancosPuros = 0;
  const coresDistintas = new Set();

  for (const idx of usados) {
    const m = mats[idx];
    if (!m) continue;
    const pbr = m.pbrMetallicRoughness || {};
    const temTex = Boolean(pbr.baseColorTexture);
    const c = pbr.baseColorFactor || [1, 1, 1, 1];
    const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

    if (temTex) {
      comTextura += 1;
    } else {
      if (lum > 0.85) brancosPuros += 1;
      if (lum < 0.28) escuros += 1;
    }

    coresDistintas.add(
      `${Math.round(c[0] * 6)}-${Math.round(c[1] * 6)}-${Math.round(c[2] * 6)}`
    );
  }

  const ratioBranco = brancosPuros / usados.size;
  const resumo = `${usados.size} mats | ${comTextura} texturizado(s) | ${escuros} escuro(s) | ${brancosPuros} branco(s) puro(s)`;

  if (comTextura === 0 && ratioBranco > 0.42) {
    return { ok: false, motivo: `modelo clay/branco demais (${resumo})` };
  }
  if (comTextura === 0 && escuros < 2) {
    return { ok: false, motivo: `sem pneus/grades escuros reais (${resumo})` };
  }
  if (comTextura < 2 && coresDistintas.size < 3) {
    return { ok: false, motivo: `pouca variacao real de cor (${resumo})` };
  }

  return { ok: true, resumo, comTextura, escuros };
}

async function limpar3DAntigo() {
  const itens = await readdir(PASTA_SW4).catch(() => []);
  for (const nome of itens) {
    const lower = nome.toLowerCase();
    if (lower === '360' || lower === '.gitkeep' || lower === '_tmp_sw4') continue;
    if (PROTEGIDOS.some((p) => lower.startsWith(p))) continue;
    await rm(path.join(PASTA_SW4, nome), { recursive: true, force: true });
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
    execFileSync(
      'powershell',
      ['-NoProfile', '-Command', `Expand-Archive -LiteralPath "${zipPath}" -DestinationPath "${destPath}" -Force`],
      { stdio: 'ignore' }
    );
  }
}

async function repararOuDiagnosticarAtual() {
  const pGlb = path.join(PASTA_SW4, 'model.glb');
  const pGltf = path.join(PASTA_SW4, 'model.gltf');
  let uidAtual = null;

  try {
    const meta = JSON.parse((await readFile(path.join(PASTA_SW4, 'model-meta.json'), 'utf8')).replace(/^\uFEFF/, ''));
    uidAtual = meta.uid || null;
  } catch {}

  if (await existe(pGlb)) {
    const buf = await readFile(pGlb);
    const json = extrairJsonGlb(buf);
    const conv = converterSpecGlossParaPbr(json);
    const diag = auditarRealismoCores(json);
    if (conv > 0 && diag.ok && !FORCAR) {
      await writeFile(pGlb, reconstruirGlbComJson(buf, json));
      return { reparado: true, uidAtual, conv, resumo: diag.resumo };
    }
    return { reparado: false, uidAtual, motivo: `${diag.motivo || 'forcado'} (SpecGloss convertidos: ${conv})` };
  }

  if (await existe(pGltf)) {
    const json = JSON.parse((await readFile(pGltf, 'utf8')).replace(/^\uFEFF/, ''));
    const conv = converterSpecGlossParaPbr(json);
    const diag = auditarRealismoCores(json);
    if (conv > 0 && diag.ok && !FORCAR) {
      await writeFile(pGltf, JSON.stringify(json), 'utf8');
      return { reparado: true, uidAtual, conv, resumo: diag.resumo };
    }
    return { reparado: false, uidAtual, motivo: `${diag.motivo || 'forcado'} (SpecGloss convertidos: ${conv})` };
  }

  return { reparado: false, uidAtual, motivo: 'nenhum arquivo 3D atual' };
}

async function buscarCandidatos(uidDescartado) {
  const termos = [
    'Toyota Fortuner Legender',
    'Toyota Fortuner GR',
    'Toyota Fortuner 2023',
    'Toyota Fortuner 2022',
    'Toyota Fortuner 2021',
    'Toyota Fortuner 2020',
    'Toyota Fortuner',
    'Fortuner',
    'Toyota SW4'
  ];
  const mapa = new Map();

  for (const q of termos) {
    for (const sortBy of ['likeCount', 'relevance']) {
      const params = new URLSearchParams({
        type: 'models',
        downloadable: 'true',
        q,
        sort_by: sortBy,
        count: '24'
      });
      const resp = await fetch(`https://api.sketchfab.com/v3/search?${params}`);
      if (!resp.ok) continue;
      const dados = await resp.json();

      for (const m of dados.results || []) {
        if (!m?.uid || !m.isDownloadable || mapa.has(m.uid)) continue;
        if (uidDescartado && m.uid === uidDescartado) continue;
        if ((typeof m.price === 'number' && m.price > 0) || m.isStore) continue;

        const nome = (m.name || '').toLowerCase();
        const tags = (m.tags || []).map((t) => (t.name || '').toLowerCase()).join(' ');
        const texto = `${nome} ${tags}`;

        if (!texto.includes('fortuner') && !texto.includes('sw4')) continue;
        if (BANIDAS.some((b) => texto.includes(b))) continue;
        if ((m.faceCount || 0) > 0 && m.faceCount < 5000) continue;

        let score = 0;
        if (texto.includes('legender') || texto.includes('diamond') || texto.includes('gr')) score += 65;
        if (texto.includes('2024') || texto.includes('2025') || texto.includes('2023') || texto.includes('2022') || texto.includes('2021')) score += 35;
        if (m.faceCount >= 20000 && m.faceCount <= 1800000) score += 25;
        score += Math.min(50, (m.likeCount || 0) * 0.6);

        mapa.set(m.uid, { uid: m.uid, titulo: m.name, score });
      }
    }
  }

  return [...mapa.values()].sort((a, b) => b.score - a.score);
}

async function executar() {
  console.log('1. Verificando a SW4 atual (incluindo bug SpecularGlossiness do Three.js)...');
  const statusAtual = await repararOuDiagnosticarAtual();

  if (statusAtual.reparado) {
    console.log(`[OK] CORRIGIDO NA HORA! Convertidos ${statusAtual.conv} materiais SpecularGlossiness para PBR real!`);
    console.log(`     Detalhes restaurados: ${statusAtual.resumo}`);
    console.log('     Volte ao navegador e aperte Ctrl + F5 para ver a SW4 com todas as cores reais!');
    return;
  }

  console.log(`[AVISO] Modelo atual descartado: ${statusAtual.motivo}`);
  console.log('2. Buscando Toyota Fortuner / SW4 com cores e texturas reais no Sketchfab...');

  const token = (await readFile(ARQUIVO_TOKEN, 'utf8').catch(() => '')).replace(/^\uFEFF/, '').trim();
  if (!token) {
    console.error('[ERRO] Arquivo .sketchfab-token nao encontrado na raiz do projeto.');
    process.exit(1);
  }

  const candidatos = await buscarCandidatos(statusAtual.uidAtual);
  console.log(`   Encontrados ${candidatos.length} modelos gratuitos. Testando materiais reais...`);

  for (const cand of candidatos.slice(0, 40)) {
    const dlResp = await fetch(`https://api.sketchfab.com/v3/models/${cand.uid}/download`, {
      headers: { Authorization: `Token ${token}` }
    });
    if (!dlResp.ok) continue;

    const dlJson = await dlResp.json();
    const pacote = dlJson.glb?.url ? dlJson.glb : dlJson.gltf?.url ? dlJson.gltf : null;
    if (!pacote || (pacote.size && pacote.size > 160 * 1024 * 1024)) continue;

    console.log(`-> Avaliando "${cand.titulo}" [UID: ${cand.uid}]...`);
    const arqResp = await fetch(pacote.url);
    if (!arqResp.ok) continue;
    const buffer = Buffer.from(await arqResp.arrayBuffer());

    const ehGlb = buffer.length > 24 && buffer.toString('utf8', 0, 4) === 'glTF';
    const ehZip = buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

    if (ehGlb) {
      const json = extrairJsonGlb(buffer);
      const conv = converterSpecGlossParaPbr(json);
      const val = auditarRealismoCores(json);
      if (!val.ok) {
        console.log(`   Descartado: ${val.motivo}`);
        continue;
      }

      const finalBuf = conv > 0 ? reconstruirGlbComJson(buffer, json) : buffer;
      await limpar3DAntigo();
      await writeFile(path.join(PASTA_SW4, 'model.glb'), finalBuf);
      await writeFile(
        path.join(PASTA_SW4, 'model-meta.json'),
        JSON.stringify({ uid: cand.uid, titulo: cand.titulo, resumo: val.resumo, specGlossConvertidos: conv, updatedAt: new Date().toISOString() }, null, 2)
      );
      console.log(`\n[OK] SW4 REAL COLORIDA INSTALADA: "${cand.titulo}" (${val.resumo})!`);
      console.log('     Volte ao navegador e aperte Ctrl + F5!');
      return;
    } else if (ehZip) {
      const tmp = path.join(PASTA_SW4, '_tmp_sw4');
      const unzip = path.join(tmp, 'out');
      await rm(tmp, { recursive: true, force: true });
      await mkdir(unzip, { recursive: true });
      const zipFile = path.join(tmp, 'pkg.zip');
      await writeFile(zipFile, buffer);
      descompactar(zipFile, unzip);

      const { glb, gltf } = await localizarExtraido(unzip);
      let json = null;
      let bufGlb = null;
      if (glb) {
        bufGlb = await readFile(glb);
        json = extrairJsonGlb(bufGlb);
      } else if (gltf) {
        json = JSON.parse((await readFile(gltf, 'utf8')).replace(/^\uFEFF/, ''));
      }

      const conv = converterSpecGlossParaPbr(json);
      const val = auditarRealismoCores(json);
      if (!val.ok) {
        console.log(`   Descartado: ${val.motivo}`);
        await rm(tmp, { recursive: true, force: true });
        continue;
      }

      await limpar3DAntigo();
      if (glb && bufGlb) {
        const finalBuf = conv > 0 ? reconstruirGlbComJson(bufGlb, json) : bufGlb;
        await writeFile(path.join(PASTA_SW4, 'model.glb'), finalBuf);
      } else if (gltf) {
        const dirOrig = path.dirname(gltf);
        const baseOrig = path.basename(gltf);
        for (const item of await readdir(dirOrig)) {
          await cp(
            path.join(dirOrig, item),
            path.join(PASTA_SW4, item === baseOrig ? 'model.gltf' : item),
            { recursive: true }
          );
        }
        if (conv > 0) {
          await writeFile(path.join(PASTA_SW4, 'model.gltf'), JSON.stringify(json), 'utf8');
        }
      }

      await rm(tmp, { recursive: true, force: true });
      await writeFile(
        path.join(PASTA_SW4, 'model-meta.json'),
        JSON.stringify({ uid: cand.uid, titulo: cand.titulo, resumo: val.resumo, specGlossConvertidos: conv, updatedAt: new Date().toISOString() }, null, 2)
      );
      console.log(`\n[OK] SW4 REAL COLORIDA INSTALADA: "${cand.titulo}" (${val.resumo})!`);
      console.log('     Volte ao navegador e aperte Ctrl + F5!');
      return;
    }
  }

  console.log('\n[AVISO] Nenhum Fortuner gratuito no Sketchfab passou no filtro de cores reais.');
}

executar();
