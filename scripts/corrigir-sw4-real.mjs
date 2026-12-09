import { access, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const RAIZ = process.cwd();
const PASTA_SW4 = path.join(RAIZ, 'client/public/media/toyota-sw4');
const ARQUIVO_TOKEN = path.join(RAIZ, '.sketchfab-token');

const BANIDAS = [
  'print', 'printable', '3dprint', '3d-print', 'stl', 'cnc', 'clay',
  'untextured', 'basemesh', 'base mesh', 'cartoon', 'voxel', 'lego',
  'toy', 'hotwheels', 'wreck', 'crash', 'wheel only', 'rim', 'steering',
  'interior only', 'keychain', 'emblem', 'logo', 'white body', 'no texture'
];

const PROTEGIDOS = ['card.', 'gallery-', 'profile.', 'front.', 'rear.', 'hover.', 'hero.', 'engine.'];

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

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
    gltf.extensionsUsed = gltf.extensionsUsed.filter((e) => e !== 'KHR_materials_pbrSpecularGlossiness');
  }
  if (Array.isArray(gltf.extensionsRequired)) {
    gltf.extensionsRequired = gltf.extensionsRequired.filter((e) => e !== 'KHR_materials_pbrSpecularGlossiness');
  }

  return convertidos;
}

function auditarCoresEstrito(gltf) {
  if (!gltf) return { ok: false, motivo: 'glTF invalido' };
  const mats = gltf.materials || [];
  const usados = new Set();

  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      if (typeof prim.material === 'number') usados.add(prim.material);
    }
  }

  if (usados.size < 4) {
    return { ok: false, motivo: `apenas ${usados.size} materiais usados` };
  }

  let comTextura = 0;
  let escuros = 0;
  let brancosPuros = 0;
  const coresNaoBrancas = new Set();

  for (const idx of usados) {
    const m = mats[idx];
    if (!m) continue;
    const pbr = m.pbrMetallicRoughness || {};
    const temTex = Boolean(pbr.baseColorTexture);
    const c = pbr.baseColorFactor || [1, 1, 1, 1];
    const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

    if (temTex) {
      comTextura += 1;
      coresNaoBrancas.add(`tex-${idx}`);
    } else if (lum > 0.85) {
      brancosPuros += 1;
    } else {
      if (lum < 0.30) escuros += 1;
      coresNaoBrancas.add(`${Math.round(c[0] * 6)}-${Math.round(c[1] * 6)}-${Math.round(c[2] * 6)}`);
    }
  }

  const ratioBranco = brancosPuros / usados.size;
  const resumo = `${usados.size} mats | ${comTextura} tex | ${escuros} escuros | ${brancosPuros} brancos`;

  if (comTextura < 3 && ratioBranco > 0.30) {
    return { ok: false, motivo: `demasiado branco (${resumo})` };
  }
  if (comTextura < 2 && escuros < 3) {
    return { ok: false, motivo: `faltam pneus/grelha/interior escuros (${resumo})` };
  }
  if (coresNaoBrancas.size < 3) {
    return { ok: false, motivo: `pouca variedade de cores (${resumo})` };
  }

  return { ok: true, resumo };
}

async function diagnosticarAtual() {
  const pGlb = path.join(PASTA_SW4, 'model.glb');
  const pGltf = path.join(PASTA_SW4, 'model.gltf');
  let uidAtual = null;

  try {
    const meta = JSON.parse((await readFile(path.join(PASTA_SW4, 'model-meta.json'), 'utf8')).replace(/^\uFEFF/, ''));
    uidAtual = meta.uid || null;
  } catch {}

  let json = null;
  let tipo = null;
  if (await existe(pGlb)) {
    json = extrairJsonGlb(await readFile(pGlb));
    tipo = 'model.glb';
  } else if (await existe(pGltf)) {
    json = JSON.parse((await readFile(pGltf, 'utf8')).replace(/^\uFEFF/, ''));
    tipo = 'model.gltf';
  }

  if (!json) {
    console.log('1. Nenhum modelo atual encontrado na pasta da SW4.');
    return { uidAtual };
  }

  console.log(`1. Diagnostico do ficheiro atual (${tipo}, UID: ${uidAtual || 'desconhecido'}):`);
  const mats = json.materials || [];
  console.log(`   Total de materiais: ${mats.length} | Imagens declaradas: ${(json.images || []).length}`);
  mats.slice(0, 15).forEach((m, i) => {
    const pbr = m.pbrMetallicRoughness || {};
    const c = (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 3).map((v) => Number(v.toFixed(2))).join(',');
    const tex = pbr.baseColorTexture ? 'COM_TEXTURA' : 'sem_tex';
    console.log(`   - [${i}] "${m.name || 'sem_nome'}" | cor:[${c}] | ${tex}`);
  });

  if (tipo === 'model.gltf' && Array.isArray(json.images)) {
    let faltando = 0;
    for (const img of json.images) {
      if (img.uri && !img.uri.startsWith('data:')) {
        const caminhoImg = path.join(PASTA_SW4, decodeURIComponent(img.uri));
        if (!(await existe(caminhoImg))) faltando += 1;
      }
    }
    if (faltando > 0) {
      console.log(`   [ALERTA] ${faltando} ficheiro(s) de textura em falta na pasta!`);
    }
  }

  return { uidAtual };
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

async function buscarCandidatos(token, uidAtual) {
  const termos = ['Toyota Fortuner', 'Fortuner Legender', 'Fortuner', 'Toyota SW4'];
  const mapa = new Map();

  for (const q of termos) {
    const params = new URLSearchParams({
      type: 'models',
      downloadable: 'true',
      q,
      count: '24'
    });
    const url = `https://api.sketchfab.com/v3/search?${params}`;
    const resp = await fetch(url, { headers: { Authorization: `Token ${token}` } });

    if (!resp.ok) {
      console.log(`   [HTTP ${resp.status}] na pesquisa "${q}"`);
      await esperar(600);
      continue;
    }

    const dados = await resp.json();
    const resultados = dados.results || [];
    console.log(`   Pesquisa "${q}": ${resultados.length} resultado(s) bruto(s)`);

    for (const m of resultados) {
      if (!m?.uid || !m.isDownloadable || mapa.has(m.uid)) continue;
      if (uidAtual && m.uid === uidAtual) continue;
      if (m.price && m.price > 0) continue;

      const nome = (m.name || '').toLowerCase();
      const tags = (m.tags || []).map((t) => (t.name || '').toLowerCase()).join(' ');
      const texto = `${nome} ${tags}`;

      if (!texto.includes('fortuner') && !texto.includes('sw4')) continue;
      if (BANIDAS.some((b) => texto.includes(b))) continue;
      if ((m.faceCount || 0) > 0 && m.faceCount < 4000) continue;

      let score = 0;
      if (texto.includes('legender') || texto.includes('diamond') || texto.includes('gr')) score += 60;
      if (texto.includes('2024') || texto.includes('2023') || texto.includes('2022') || texto.includes('2021')) score += 35;
      score += Math.min(50, (m.likeCount || 0) * 0.8);

      mapa.set(m.uid, { uid: m.uid, titulo: m.name, likes: m.likeCount || 0, score });
    }

    await esperar(450);
  }

  return [...mapa.values()].sort((a, b) => b.score - a.score);
}

async function executar() {
  const { uidAtual } = await diagnosticarAtual();

  const token = (await readFile(ARQUIVO_TOKEN, 'utf8').catch(() => '')).replace(/^\uFEFF/, '').trim();
  if (!token) {
    console.error('[ERRO] Ficheiro .sketchfab-token nao encontrado.');
    process.exit(1);
  }

  console.log('\n2. A pesquisar Toyota Fortuner / SW4 gratuitos no Sketchfab...');
  const candidatos = await buscarCandidatos(token, uidAtual);
  console.log(`   Total de candidatos gratuitos para validar: ${candidatos.length}\n`);

  for (const cand of candidatos.slice(0, 25)) {
    const dlResp = await fetch(`https://api.sketchfab.com/v3/models/${cand.uid}/download`, {
      headers: { Authorization: `Token ${token}` }
    });
    if (!dlResp.ok) {
      console.log(`   Pulando "${cand.titulo}" (HTTP ${dlResp.status})`);
      continue;
    }

    const dlJson = await dlResp.json();
    const pacote = dlJson.glb?.url ? dlJson.glb : dlJson.gltf?.url ? dlJson.gltf : null;
    if (!pacote || (pacote.size && pacote.size > 160 * 1024 * 1024)) continue;

    console.log(`-> A testar "${cand.titulo}" [UID: ${cand.uid}]...`);
    const arqResp = await fetch(pacote.url);
    if (!arqResp.ok) continue;
    const buffer = Buffer.from(await arqResp.arrayBuffer());

    const ehGlb = buffer.length > 24 && buffer.toString('utf8', 0, 4) === 'glTF';
    const ehZip = buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;

    if (ehGlb) {
      const json = extrairJsonGlb(buffer);
      const conv = converterSpecGlossParaPbr(json);
      const val = auditarCoresEstrito(json);
      if (!val.ok) {
        console.log(`   Descartado: ${val.motivo}`);
        continue;
      }

      const finalBuf = conv > 0 ? reconstruirGlbComJson(buffer, json) : buffer;
      await limpar3DAntigo();
      await writeFile(path.join(PASTA_SW4, 'model.glb'), finalBuf);
      await writeFile(
        path.join(PASTA_SW4, 'model-meta.json'),
        JSON.stringify({ uid: cand.uid, titulo: cand.titulo, resumo: val.resumo, updatedAt: new Date().toISOString() }, null, 2)
      );
      console.log(`\n[OK] SW4 COLORIDA INSTALADA: "${cand.titulo}" (${val.resumo})!`);
      console.log('     Volta ao navegador e prime Ctrl + F5!');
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
      const val = auditarCoresEstrito(json);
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
        JSON.stringify({ uid: cand.uid, titulo: cand.titulo, resumo: val.resumo, updatedAt: new Date().toISOString() }, null, 2)
      );
      console.log(`\n[OK] SW4 COLORIDA INSTALADA: "${cand.titulo}" (${val.resumo})!`);
      console.log('     Volta ao navegador e prime Ctrl + F5!');
      return;
    }
  }

  console.log('\n[INFO] Nenhum outro Fortuner gratuito passou no filtro estrito. Envia um print deste terminal para colorirmos diretamente os materiais listados acima.');
}

executar();
