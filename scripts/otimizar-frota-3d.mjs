import { access, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const PASTA_MEDIA = path.resolve('client/public/media');
const VEICULOS = [
  'porsche-911-gt3',
  'ferrari-812-gts',
  'lamborghini-aventador-svj',
  'toyota-sw4',
  'toyota-gr-supra',
  'bmw-x6',
  'mercedes-amg-sl-63',
  'audi-rs-7',
];

async function existe(p) {
  try { await access(p); return true; } catch { return false; }
}

function extrairJsonGlb(buffer) {
  if (buffer.length < 24 || buffer.toString('utf8', 0, 4) !== 'glTF') return null;
  const jsonLen = buffer.readUInt32LE(12);
  if (buffer.toString('utf8', 16, 20) !== 'JSON' || 20 + jsonLen > buffer.length) return null;
  return JSON.parse(buffer.toString('utf8', 20, 20 + jsonLen));
}

function reconstruirGlb(buffer, gltfJson) {
  const origLen = buffer.readUInt32LE(12);
  const binChunk = buffer.subarray(20 + origLen);
  let jsonBuf = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const pad = (4 - (jsonBuf.length % 4)) % 4;
  if (pad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad, 0x20)]);

  const header = Buffer.alloc(20);
  header.write('glTF', 0, 'utf8');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + jsonBuf.length + binChunk.length, 8);
  header.writeUInt32LE(jsonBuf.length, 12);
  header.write('JSON', 16, 'utf8');
  return Buffer.concat([header, jsonBuf, binChunk]);
}

function normalizarMateriaisGltf(gltf) {
  if (!gltf) return 0;
  let reparos = 0;

  for (const img of gltf.images || []) {
    if (img.uri && img.uri.includes('\\')) {
      img.uri = img.uri.replace(/\\/g, '/');
      reparos += 1;
    }
  }

  for (const mat of gltf.materials || []) {
    const sg = mat.extensions?.KHR_materials_pbrSpecularGlossiness;
    if (sg) {
      mat.pbrMetallicRoughness = mat.pbrMetallicRoughness || {};
      if (sg.diffuseFactor && !mat.pbrMetallicRoughness.baseColorFactor) {
        mat.pbrMetallicRoughness.baseColorFactor = sg.diffuseFactor;
      }
      if (sg.diffuseTexture && !mat.pbrMetallicRoughness.baseColorTexture) {
        mat.pbrMetallicRoughness.baseColorTexture = sg.diffuseTexture;
      }
      const gloss = typeof sg.glossinessFactor === 'number' ? sg.glossinessFactor : 0.6;
      mat.pbrMetallicRoughness.roughnessFactor = Math.max(0.08, Math.min(0.92, 1 - gloss));
      const spec = sg.specularFactor || [0.2, 0.2, 0.2];
      mat.pbrMetallicRoughness.metallicFactor = Math.max(spec[0] || 0, spec[1] || 0, spec[2] || 0) > 0.6 ? 0.55 : 0.15;
      delete mat.extensions.KHR_materials_pbrSpecularGlossiness;
      reparos += 1;
    }

    if (mat.extensions?.KHR_materials_unlit) {
      delete mat.extensions.KHR_materials_unlit;
      reparos += 1;
    }

    if (mat.extensions && Object.keys(mat.extensions).length === 0) {
      delete mat.extensions;
    }
  }

  const removerExt = (lista) =>
    Array.isArray(lista)
      ? lista.filter((e) => e !== 'KHR_materials_pbrSpecularGlossiness' && e !== 'KHR_materials_unlit')
      : lista;

  if (gltf.extensionsUsed) gltf.extensionsUsed = removerExt(gltf.extensionsUsed);
  if (gltf.extensionsRequired) gltf.extensionsRequired = removerExt(gltf.extensionsRequired);

  return reparos;
}

async function executar() {
  console.log('Inspecionando e otimizando materiais PBR dos 8 modelos 3D...\n');

  for (const slug of VEICULOS) {
    const pasta = path.join(PASTA_MEDIA, slug);
    const pGlb = path.join(pasta, 'model.glb');
    const pGltf = path.join(pasta, 'model.gltf');

    if (await existe(pGlb)) {
      const buf = await readFile(pGlb);
      const json = extrairJsonGlb(buf);
      const rep = normalizarMateriaisGltf(json);
      if (rep > 0) await writeFile(pGlb, reconstruirGlb(buf, json));
      const mb = (buf.length / (1024 * 1024)).toFixed(1);
      console.log(`- ${slug.padEnd(26)} | GLB (${mb.padStart(5)} MB) | ${(json?.materials || []).length} mats | ${rep > 0 ? `${rep} reparo(s) PBR aplicado(s)` : 'PBR OK'}`);
    } else if (await existe(pGltf)) {
      const raw = (await readFile(pGltf, 'utf8')).replace(/^\uFEFF/, '');
      const json = JSON.parse(raw);
      const rep = normalizarMateriaisGltf(json);
      if (rep > 0) await writeFile(pGltf, JSON.stringify(json), 'utf8');
      const itens = await readdir(pasta);
      let bytes = 0;
      for (const n of itens) {
        const st = await stat(path.join(pasta, n)).catch(() => null);
        if (st?.isFile()) bytes += st.size;
      }
      const mb = (bytes / (1024 * 1024)).toFixed(1);
      console.log(`- ${slug.padEnd(26)} | GLTF (${mb.padStart(4)} MB) | ${(json?.materials || []).length} mats | ${rep > 0 ? `${rep} reparo(s) PBR aplicado(s)` : 'PBR OK'}`);
    } else {
      console.log(`- ${slug.padEnd(26)} | Sem arquivo 3D instalado`);
    }
  }

  console.log('\n[OK] Frota 3D revisada e pronta!');
}

executar();
