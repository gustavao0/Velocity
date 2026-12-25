import * as THREE from 'three';

function luminanciaCor(cor) {
  if (!cor) return 1;
  return 0.299 * cor.r + 0.587 * cor.g + 0.114 * cor.b;
}

function otimizarTexturaGpu(tex, limiteMax = 1024) {
  if (!tex || !tex.image) return;
  const img = tex.image;
  const w = img.width || img.naturalWidth || 0;
  const h = img.height || img.naturalHeight || 0;
  if (!w || !h || (w <= limiteMax && h <= limiteMax)) return;

  try {
    const escala = limiteMax / Math.max(w, h);
    const nw = Math.max(1, Math.round(w * escala));
    const nh = Math.max(1, Math.round(h * escala));
    const canvas = document.createElement('canvas');
    canvas.width = nw;
    canvas.height = nh;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, nw, nh);
    if (typeof img.close === 'function') {
      img.close();
    }
    tex.image = canvas;
    tex.needsUpdate = true;
  } catch {
    // Mantem textura original caso o navegador bloqueie leitura de canvas
  }
}

function criarMapaLuminanciaNeutro(texOriginal) {
  if (!texOriginal || !texOriginal.image) return null;
  const img = texOriginal.image;
  const wOrig = img.width || img.naturalWidth || 0;
  const hOrig = img.height || img.naturalHeight || 0;
  if (!wOrig || !hOrig) return null;

  try {
    const limite = 512;
    const escala = Math.min(1, limite / Math.max(wOrig, hOrig));
    const w = Math.max(1, Math.round(wOrig * escala));
    const h = Math.max(1, Math.round(hOrig * escala));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const dados = imgData.data;
    const totalPixels = w * h;
    const passoAmostra = Math.max(1, Math.floor(totalPixels / 4096));

    const amostras = [];
    let soma = 0;

    for (let i = 0; i < totalPixels; i += passoAmostra) {
      const idx = i * 4;
      if (dados[idx + 3] < 16) continue;
      const lum = 0.299 * dados[idx] + 0.587 * dados[idx + 1] + 0.114 * dados[idx + 2];
      if (lum > 4) {
        amostras.push(lum);
        soma += lum;
      }
    }

    if (amostras.length < 16) return null;

    const media = soma / amostras.length;
    let somaVar = 0;
    for (let i = 0; i < amostras.length; i += 1) {
      const d = amostras[i] - media;
      somaVar += d * d;
    }
    const desvioPadrao = Math.sqrt(somaVar / amostras.length);

    if (desvioPadrao < 11) {
      return null;
    }

    amostras.sort((a, b) => a - b);
    const p85 = amostras[Math.floor(amostras.length * 0.85)] || 220;
    const fator = 244 / Math.max(28, p85);

    for (let p = 0; p < dados.length; p += 4) {
      const lum = 0.299 * dados[p] + 0.587 * dados[p + 1] + 0.114 * dados[p + 2];
      const norm = Math.min(252, Math.max(34, Math.round(lum * fator)));
      dados[p] = norm;
      dados[p + 1] = norm;
      dados[p + 2] = norm;
    }

    ctx.putImageData(imgData, 0, 0);

    const novaTex = new THREE.CanvasTexture(canvas);
    novaTex.flipY = texOriginal.flipY;
    novaTex.wrapS = texOriginal.wrapS;
    novaTex.wrapT = texOriginal.wrapT;
    novaTex.repeat.copy(texOriginal.repeat);
    novaTex.offset.copy(texOriginal.offset);
    if (texOriginal.colorSpace) {
      novaTex.colorSpace = texOriginal.colorSpace;
    }
    novaTex.needsUpdate = true;
    return novaTex;
  } catch {
    return null;
  }
}

export function aplicarAcabamentoPintura(material, corHex, acabamento = '') {
  if (!material) return;
  const texto = String(acabamento || '').toLowerCase();
  if (material.color && corHex) {
    material.color.set(corHex);
  }

  const corClara = luminanciaCor(material.color) > 0.72;

  if (
    texto.includes('fosco') ||
    texto.includes('magno') ||
    texto.includes('matt') ||
    texto.includes('satin') ||
    texto.includes('acetinado')
  ) {
    material.metalness = 0.34;
    material.roughness = 0.42;
    material.clearcoat = 0.18;
    material.clearcoatRoughness = 0.36;
  } else if (
    texto.includes('perolizado') ||
    texto.includes('pearl') ||
    texto.includes('tricamada') ||
    texto.includes('triple')
  ) {
    material.metalness = corClara ? 0.24 : 0.48;
    material.roughness = corClara ? 0.20 : 0.16;
    material.clearcoat = 0.94;
    material.clearcoatRoughness = 0.06;
  } else if (
    texto.includes('met\u00e1lico') ||
    texto.includes('metalico') ||
    texto.includes('metallic')
  ) {
    material.metalness = corClara ? 0.34 : 0.58;
    material.roughness = corClara ? 0.20 : 0.18;
    material.clearcoat = 0.96;
    material.clearcoatRoughness = 0.05;
  } else {
    material.metalness = 0.16;
    material.roughness = 0.15;
    material.clearcoat = 0.98;
    material.clearcoatRoughness = 0.04;
  }

  material.envMapIntensity = corClara ? 0.82 : 1.18;
  material.needsUpdate = true;
}

export function criarTexturaSombraContato() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(128, 64, 16, 128, 64, 118);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
  grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.38)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  return new THREE.CanvasTexture(canvas);
}

export function construirModelo3DParametrico() {
  return {
    root: new THREE.Group(),
    paintMaterials: [],
    wheelMaterials: [],
    headlightMaterials: [],
    taillightMaterials: [],
    headlightSpots: [],
    wheels: [],
  };
}

function calcularCaixaVisivel(raiz) {
  raiz.updateMatrixWorld(true);
  const boxTotal = new THREE.Box3();
  const boxTemp = new THREE.Box3();

  function percorrer(no) {
    if (!no.visible) return;
    if (no.isMesh && no.geometry) {
      if (!no.geometry.boundingBox) {
        no.geometry.computeBoundingBox();
      }
      if (no.geometry.boundingBox) {
        boxTemp.copy(no.geometry.boundingBox).applyMatrix4(no.matrixWorld);
        boxTotal.union(boxTemp);
      }
    }
    for (const filho of no.children) {
      percorrer(filho);
    }
  }

  percorrer(raiz);
  return boxTotal.isEmpty() ? new THREE.Box3().setFromObject(raiz) : boxTotal;
}

function ocultarCenarioExternoDoModelo(gltfCena) {
  gltfCena.updateMatrixWorld(true);

  const NOMES_CENARIO = [
    'floor',
    'ground',
    'studio',
    'backdrop',
    'background',
    'skybox',
    'garage',
    'podium',
    'pedestal',
    'turntable',
    'shadow_plane',
    'shadowplane',
    'ao_plane',
    'road',
    'asphalt',
    'stage_mesh',
    'wall_mesh',
  ];

  const malhas = [];
  gltfCena.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const matNome = Array.isArray(obj.material)
      ? obj.material.map((m) => m?.name || '').join(' ')
      : obj.material?.name || '';
    const contexto = ((obj.name || '') + ' ' + (obj.parent?.name || '') + ' ' + matNome).toLowerCase();

    if (NOMES_CENARIO.some((p) => contexto.includes(p))) {
      obj.visible = false;
      return;
    }

    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    const box = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const spanHorizontal = Math.max(sz.x, sz.z);
    if (spanHorizontal > 0.001) {
      malhas.push({ obj, sz, spanHorizontal });
    }
  });

  if (malhas.length >= 4) {
    const ordenadas = [...malhas].sort((a, b) => b.spanHorizontal - a.spanHorizontal);
    const referenciaCarro = ordenadas[2].spanHorizontal;

    ordenadas.forEach(({ obj, sz, spanHorizontal }) => {
      const muitoPlano = sz.y < spanHorizontal * 0.05;
      if (
        (spanHorizontal > referenciaCarro * 2.05 && muitoPlano) ||
        spanHorizontal > referenciaCarro * 3.1
      ) {
        obj.visible = false;
      }
    });
  }
}

function identificarModeloDedicado(gltfCena, slug = '') {
  const s = String(slug || '').toLowerCase();
  if (
    s === 'ferrari-812-gts' ||
    s === 'audi-rs-7' ||
    s === 'lamborghini-aventador-svj' ||
    s === 'mercedes-amg-sl-63'
  ) {
    return s;
  }

  let detectado = null;
  gltfCena.traverse((obj) => {
    if (detectado || !obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      const n = m?.name || '';
      if (n.includes('Ferrari_812GTSRewardRecycled_')) {
        detectado = 'ferrari-812-gts';
        break;
      }
      if (n.includes('AAudi_RS7SportbackRewardRecycled_')) {
        detectado = 'audi-rs-7';
        break;
      }
      if (n.startsWith('SL63MI_')) {
        detectado = 'mercedes-amg-sl-63';
        break;
      }
      if (n === 'CARROSSERIE' || n === 'pneu.005') {
        detectado = 'lamborghini-aventador-svj';
        break;
      }
    }
  });

  return detectado;
}

/**
 * Separa geometricamente Pneu (borracha preta fosca) e Aro (roda metalica personalizavel)
 * em modelos Forza onde ambos compartilham um unico material 3DWheel.
 */
function separarPneuEAroPorGeometria(gltfCena, predicadoMatRoda, rodaHex, wheelMaterials) {
  gltfCena.updateMatrixWorld(true);
  const malhasAlvo = [];
  let matReferencia = null;

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.geometry || !obj.material) return;
    if (Array.isArray(obj.material)) return;
    if (predicadoMatRoda(obj.material.name || '')) {
      malhasAlvo.push(obj);
      if (!matReferencia) matReferencia = obj.material;
    }
  });

  if (!malhasAlvo.length || !matReferencia) return;

  const quadrantes = {};
  const vTemp = new THREE.Vector3();

  for (const obj of malhasAlvo) {
    const pos = obj.geometry.attributes?.position;
    if (!pos) continue;
    const passo = Math.max(1, Math.floor(pos.count / 120));

    for (let i = 0; i < pos.count; i += passo) {
      vTemp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      const qKey = (vTemp.x >= 0 ? 'F_' : 'R_') + (vTemp.z >= 0 ? 'R' : 'L');
      if (!quadrantes[qKey]) {
        quadrantes[qKey] = {
          minX: Infinity,
          maxX: -Infinity,
          minY: Infinity,
          maxY: -Infinity,
        };
      }
      const q = quadrantes[qKey];
      if (vTemp.x < q.minX) q.minX = vTemp.x;
      if (vTemp.x > q.maxX) q.maxX = vTemp.x;
      if (vTemp.y < q.minY) q.minY = vTemp.y;
      if (vTemp.y > q.maxY) q.maxY = vTemp.y;
    }
  }

  Object.values(quadrantes).forEach((q) => {
    q.cx = (q.minX + q.maxX) * 0.5;
    q.cy = (q.minY + q.maxY) * 0.5;
    q.rOuter = Math.max(0.22, Math.max(q.maxX - q.minX, q.maxY - q.minY) * 0.5);
  });

  const matRoda = new THREE.MeshPhysicalMaterial({
    name: (matReferencia.name || 'wheel') + '_velocity_rim',
    color: rodaHex || '#cfd4d9',
    map: null,
    normalMap: matReferencia.normalMap || null,
    metalness: 0.85,
    roughness: 0.20,
    clearcoat: 0.58,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.28,
    side: THREE.DoubleSide,
    vertexColors: false,
  });
  wheelMaterials.push(matRoda);

  const matPneu = new THREE.MeshPhysicalMaterial({
    name: (matReferencia.name || 'wheel') + '_velocity_tire',
    color: '#16181d',
    map: null,
    normalMap: matReferencia.normalMap || null,
    metalness: 0.05,
    roughness: 0.86,
    clearcoat: 0.04,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.52,
    side: THREE.DoubleSide,
    vertexColors: false,
  });

  const boxObj = new THREE.Box3();
  const ctrObj = new THREE.Vector3();

  for (const obj of malhasAlvo) {
    const geo = obj.geometry;
    const pos = geo.attributes?.position;
    if (!pos || pos.count < 3) continue;

    boxObj.setFromObject(obj);
    boxObj.getCenter(ctrObj);
    const qKey = (ctrObj.x >= 0 ? 'F_' : 'R_') + (ctrObj.z >= 0 ? 'R' : 'L');
    const q = quadrantes[qKey];
    if (!q) {
      obj.material = matRoda;
      continue;
    }

    const raiosVert = new Float32Array(pos.count);
    let minR = Infinity;
    let maxR = -Infinity;

    for (let i = 0; i < pos.count; i += 1) {
      vTemp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      const r = Math.hypot(vTemp.x - q.cx, vTemp.y - q.cy);
      raiosVert[i] = r;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
    }

    const limiarAro = q.rOuter * 0.848;

    // 1. Malha inteiramente dentro do diametro do aro (raios, cubo, calota, parafusos)
    if (maxR <= limiarAro) {
      obj.material = matRoda;
      continue;
    }

    // 2. Malha inteiramente no anel externo da borracha (blocos da banda de rodagem / carcaca)
    if (minR >= q.rOuter * 0.70) {
      obj.material = matPneu;
      continue;
    }

    // 3. Malha mista: separa ilhas conectadas de triangulos entre Aro e Pneu
    const idxAttr = geo.index;
    const totalIndices = idxAttr ? idxAttr.count : pos.count;
    const totalTris = Math.floor(totalIndices / 3);

    const pai = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i += 1) pai[i] = i;

    function acharRaiz(x) {
      let r = x;
      while (pai[r] !== r) r = pai[r];
      let c = x;
      while (c !== r) {
        const prox = pai[c];
        pai[c] = r;
        c = prox;
      }
      return r;
    }

    function unir(a, b) {
      const ra = acharRaiz(a);
      const rb = acharRaiz(b);
      if (ra !== rb) pai[rb] = ra;
    }

    for (let t = 0; t < totalTris; t += 1) {
      const base = t * 3;
      const a = idxAttr ? idxAttr.getX(base) : base;
      const b = idxAttr ? idxAttr.getX(base + 1) : base + 1;
      const c = idxAttr ? idxAttr.getX(base + 2) : base + 2;
      unir(a, b);
      unir(b, c);
    }

    const compMinR = new Float32Array(pos.count).fill(Infinity);
    const compMaxR = new Float32Array(pos.count).fill(0);

    for (let i = 0; i < pos.count; i += 1) {
      const r = acharRaiz(i);
      const rv = raiosVert[i];
      if (rv < compMinR[r]) compMinR[r] = rv;
      if (rv > compMaxR[r]) compMaxR[r] = rv;
    }

    const indicesRoda = [];
    const indicesPneu = [];

    for (let t = 0; t < totalTris; t += 1) {
      const base = t * 3;
      const a = idxAttr ? idxAttr.getX(base) : base;
      const b = idxAttr ? idxAttr.getX(base + 1) : base + 1;
      const c = idxAttr ? idxAttr.getX(base + 2) : base + 2;

      const raiz = acharRaiz(a);
      let ehPneu = false;

      if (compMaxR[raiz] <= limiarAro) {
        ehPneu = false;
      } else if (compMinR[raiz] >= q.rOuter * 0.68) {
        ehPneu = true;
      } else {
        const rMedio = (raiosVert[a] + raiosVert[b] + raiosVert[c]) / 3;
        ehPneu = rMedio > q.rOuter * 0.805;
      }

      if (ehPneu) {
        indicesPneu.push(a, b, c);
      } else {
        indicesRoda.push(a, b, c);
      }
    }

    if (indicesPneu.length === 0) {
      obj.material = matRoda;
    } else if (indicesRoda.length === 0) {
      obj.material = matPneu;
    } else {
      const geoNova = geo.clone();
      const totalNovo = indicesRoda.length + indicesPneu.length;
      const ArrTipo = pos.count <= 65535 ? Uint16Array : Uint32Array;
      const bufferIndices = new ArrTipo(totalNovo);
      bufferIndices.set(indicesRoda, 0);
      bufferIndices.set(indicesPneu, indicesRoda.length);

      geoNova.setIndex(new THREE.BufferAttribute(bufferIndices, 1));
      geoNova.clearGroups();
      geoNova.addGroup(0, indicesRoda.length, 0);
      geoNova.addGroup(indicesRoda.length, indicesPneu.length, 1);

      obj.geometry = geoNova;
      obj.material = [matRoda, matPneu];
    }
  }
}

function substituirMateriaisNaCena(gltfCena, substituidor) {
  const cache = new Map();

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.material) return;

    const mapear = (mat) => {
      if (!mat) return mat;
      if (cache.has(mat)) return cache.get(mat);
      const res = substituidor(mat, obj) || mat;
      cache.set(mat, res);
      return res;
    };

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(mapear);
    } else {
      obj.material = mapear(obj.material);
    }
  });
}

function aplicarPerfil4ModelosDedicados(modeloId, gltfCena, corHex, rodaHex, acabamento) {
  const paintMaterials = [];
  const wheelMaterials = [];
  const headlightMaterials = [];
  const taillightMaterials = [];
  let baseYaw = 0;

  function criarPinturaCarroceria(matAntigo) {
    const novo = new THREE.MeshPhysicalMaterial({
      name: (matAntigo.name || 'body') + '_velocity_paint',
      color: corHex || '#d5001c',
      map: null,
      normalMap: matAntigo.normalMap || null,
      aoMap: matAntigo.aoMap || null,
      aoMapIntensity: matAntigo.aoMapIntensity ?? 1,
      side: THREE.DoubleSide,
      vertexColors: false,
    });
    aplicarAcabamentoPintura(novo, corHex, acabamento);
    paintMaterials.push(novo);
    return novo;
  }

  function criarVidroEscuro(nome, opacidade = 0.74) {
    return new THREE.MeshPhysicalMaterial({
      name: nome + '_velocity_glass',
      color: '#0a0e15',
      metalness: 0.18,
      roughness: 0.04,
      transparent: true,
      opacity: opacidade,
      envMapIntensity: 1.35,
      side: THREE.DoubleSide,
      vertexColors: false,
    });
  }

  if (modeloId === 'ferrari-812-gts') {
    baseYaw = Math.PI;
    separarPneuEAroPorGeometria(
      gltfCena,
      (nome) => nome.includes('3DWheel'),
      rodaHex,
      wheelMaterials
    );

    substituirMateriaisNaCena(gltfCena, (mat) => {
      const n = mat.name || '';
      if (n.endsWith('_velocity_rim') || n.endsWith('_velocity_tire')) return mat;

      if (n.includes('2020Paint_Material')) {
        return criarPinturaCarroceria(mat);
      }

      if (n.includes('2020Coloured_Material')) {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#111318',
          metalness: 0.22,
          roughness: 0.24,
          clearcoat: 0.45,
          clearcoatRoughness: 0.18,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n.includes('2020Base_Material') || n.includes('SeatBelt_Material')) {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: '#0c0d11',
          metalness: 0.06,
          roughness: 0.86,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n.includes('LicensePlateDefaultA')) {
        mat.transparent = true;
        mat.opacity = 0;
        mat.depthWrite = false;
        mat.vertexColors = false;
        return mat;
      }

      if (n.includes('Window_Material') || n.includes('WindowInside_Material')) {
        return criarVidroEscuro(n, n.includes('Inside') ? 0.45 : 0.74);
      }

      if (n.includes('Calliper')) {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#f2ae00',
          metalness: 0.22,
          roughness: 0.14,
          clearcoat: 0.9,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n.includes('LightA_Material')) {
        mat.vertexColors = false;
        if ('metalness' in mat) mat.metalness = 0.16;
        if ('roughness' in mat) mat.roughness = 0.15;
        return mat;
      }

      if (n.includes('LightEmissiveA')) {
        mat.vertexColors = false;
        mat.depthWrite = false;
        return mat;
      }

      mat.vertexColors = false;
      return mat;
    });
  } else if (modeloId === 'audi-rs-7') {
    baseYaw = 0;
    separarPneuEAroPorGeometria(
      gltfCena,
      (nome) => nome.includes('3DWheel'),
      rodaHex,
      wheelMaterials
    );

    substituirMateriaisNaCena(gltfCena, (mat) => {
      const n = mat.name || '';
      if (n.endsWith('_velocity_rim') || n.endsWith('_velocity_tire')) return mat;

      if (n.includes('2020Paint_Material')) {
        return criarPinturaCarroceria(mat);
      }

      if (n.includes('2020Coloured_Material')) {
        if ('metalness' in mat) mat.metalness = 0.42;
        if ('roughness' in mat) mat.roughness = 0.22;
        return mat;
      }

      if (n === 'red_glass') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#9e000a',
          metalness: 0.08,
          roughness: 0.05,
          transparent: true,
          opacity: 0.56,
          envMapIntensity: 1.3,
          side: THREE.DoubleSide,
        });
      }

      if (n.includes('Window_Material')) {
        return criarVidroEscuro(n, 0.76);
      }

      if (n.includes('LightA_Material')) {
        if ('metalness' in mat) mat.metalness = 0.18;
        if ('roughness' in mat) mat.roughness = 0.15;
        return mat;
      }

      if (n.includes('CalliperG_')) {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#c90a14',
          metalness: 0.25,
          roughness: 0.16,
          clearcoat: 0.88,
          side: THREE.DoubleSide,
        });
      }

      if ('metalness' in mat && mat.map && mat.metalness > 0.48) {
        mat.metalness = 0.36;
      }
      return mat;
    });
  } else if (modeloId === 'lamborghini-aventador-svj') {
    baseYaw = Math.PI;

    substituirMateriaisNaCena(gltfCena, (mat) => {
      const n = mat.name || '';

      if (n === 'CARROSSERIE') {
        return criarPinturaCarroceria(mat);
      }

      if (n === 'Rim_Texture') {
        const matRoda = new THREE.MeshPhysicalMaterial({
          name: 'svj_velocity_wheel',
          color: rodaHex || '#191b20',
          map: null,
          metalness: 0.85,
          roughness: 0.20,
          clearcoat: 0.58,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.28,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
        wheelMaterials.push(matRoda);
        return matRoda;
      }

      if (n === 'pneu.005') {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: '#15171c',
          metalness: 0.04,
          roughness: 0.88,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n === 'PZEO') {
        mat.vertexColors = false;
        if ('metalness' in mat) mat.metalness = 0.05;
        if ('roughness' in mat) mat.roughness = 0.76;
        return mat;
      }

      // Substitui os filetes vermelhos fixos por carbono acetinado escuro que combina com qualquer cor
      if (n === 'BLEU_DETAILS') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#16181e',
          metalness: 0.28,
          roughness: 0.34,
          clearcoat: 0.35,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      // Veda frestas internas com preto fosco absorvente (sem reflexo cinza de HDRI)
      if (
        n === 'PRFD_LBACK' ||
        n === 'MetalDark' ||
        n === 'BLACK' ||
        n === 'Black_Texture.001' ||
        n === 'Black_Texture.002' ||
        n === 'Material.044' ||
        n === 'Material.005' ||
        n === 'Material.068'
      ) {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: '#060709',
          metalness: 0.04,
          roughness: 0.92,
          envMapIntensity: 0.08,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n === 'CARBONE') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#14161b',
          metalness: 0.32,
          roughness: 0.34,
          clearcoat: 0.4,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n === 'GLASS') {
        return criarVidroEscuro(n, 0.86);
      }

      if (n === 'GlassLights') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#eef4ff',
          metalness: 0.05,
          roughness: 0.03,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n === 'HdLightsLens' || n === 'LightEmissiveWhite' || n === 'GlassWhite') {
        const luz = new THREE.MeshStandardMaterial({
          name: n,
          color: '#f2f6ff',
          emissive: new THREE.Color('#e6f0ff'),
          emissiveIntensity: 0.72,
          metalness: 0.1,
          roughness: 0.16,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
        headlightMaterials.push(luz);
        return luz;
      }

      if (n === 'GlassRedLights' || n === 'Material.006') {
        const lanterna = new THREE.MeshStandardMaterial({
          name: n,
          color: '#b8000e',
          emissive: new THREE.Color('#ff141c'),
          emissiveIntensity: 0.95,
          metalness: 0.1,
          roughness: 0.18,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
        taillightMaterials.push(lanterna);
        return lanterna;
      }

      if (n === 'GlassOrangeLights') {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: '#d45500',
          metalness: 0.1,
          roughness: 0.16,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n === 'Chrome' || n === 'Aluminum' || n === 'MetalExhaustTextured') {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: n === 'MetalExhaustTextured' ? '#7a808c' : '#bfc6d0',
          metalness: 0.88,
          roughness: 0.22,
          side: THREE.DoubleSide,
          vertexColors: false,
        });
      }

      if (n === 'material') {
        mat.vertexColors = false;
        mat.side = THREE.DoubleSide;
        if ('metalness' in mat) mat.metalness = 0.24;
        if ('roughness' in mat) mat.roughness = 0.46;
        return mat;
      }

      mat.vertexColors = false;
      mat.side = THREE.DoubleSide;
      return mat;
    });
  } else if (modeloId === 'mercedes-amg-sl-63') {
    baseYaw = 0;

    substituirMateriaisNaCena(gltfCena, (mat) => {
      const n = mat.name || '';

      // Unico material da lataria externa da SL 63
      if (n === 'Material') {
        return criarPinturaCarroceria(mat);
      }

      // Rodas AMG
      if (n === 'SL63MI_ChangeA_Rim1') {
        const mapaNeutro = criarMapaLuminanciaNeutro(mat.map);
        const matRoda = new THREE.MeshPhysicalMaterial({
          name: 'sl63_velocity_wheel',
          color: rodaHex || '#cfd4d9',
          map: mapaNeutro,
          normalMap: mat.normalMap || null,
          metalness: 0.85,
          roughness: 0.21,
          clearcoat: 0.55,
          clearcoatRoughness: 0.14,
          envMapIntensity: 1.28,
          side: THREE.DoubleSide,
        });
        wheelMaterials.push(matRoda);
        return matRoda;
      }

      // Pneus de borracha fosca (corrige metalness=1.0 original)
      if (n === 'SL63MI_Tyre_02') {
        if ('metalness' in mat) mat.metalness = 0.06;
        if ('roughness' in mat) mat.roughness = 0.85;
        return mat;
      }

      // Grade frontal Panamericana, colmeias inferiores e entradas de ar (nunca pintadas da cor do carro!)
      if (
        n === 'Material.001' ||
        n === 'Material.004' ||
        n === 'Material.003' ||
        n === 'Material.011'
      ) {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: '#15181f',
          metalness: 0.34,
          roughness: 0.40,
          envMapIntensity: 0.92,
          side: THREE.DoubleSide,
        });
      }

      if (n === 'Material.005') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#0b0c10',
          metalness: 0.2,
          roughness: 0.08,
          clearcoat: 0.9,
          side: THREE.DoubleSide,
        });
      }

      // Estrela Mercedes frontal na grade + frisos cromados + espelhos
      if (
        n === 'badge' ||
        n === 'Material.012' ||
        n === 'Material.013' ||
        n === 'SL63MI_Mirror1'
      ) {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#e8edf5',
          metalness: 0.95,
          roughness: 0.08,
          clearcoat: 0.6,
          envMapIntensity: 1.5,
          side: THREE.DoubleSide,
        });
      }

      // Aletas verticais cromadas da grade, emblemas e ponteiras AMG
      if (n === 'SL63MI_Exhaust1') {
        if ('metalness' in mat) mat.metalness = 0.86;
        if ('roughness' in mat) mat.roughness = 0.19;
        mat.envMapIntensity = 1.38;
        return mat;
      }

      if (n === 'SL63MI_Logo1') {
        if ('metalness' in mat) mat.metalness = 0.45;
        if ('roughness' in mat) mat.roughness = 0.24;
        return mat;
      }

      // Capota conversivel de lona preta (preserva trama normalMap, nunca pintada)
      if (n === 'SL63MI_Roof_Cloth1') {
        return new THREE.MeshStandardMaterial({
          name: n,
          color: '#15161b',
          normalMap: mat.normalMap || null,
          metalness: 0.03,
          roughness: 0.90,
          side: THREE.DoubleSide,
        });
      }

      if (n === 'SL63MI_Carbon_A1') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#17191f',
          normalMap: mat.normalMap || null,
          metalness: 0.35,
          roughness: 0.28,
          clearcoat: 0.65,
          side: THREE.DoubleSide,
        });
      }

      // Lente cristalina dos farois (remove pelicula preta de 46% que apagava os farois)
      if (n === 'SL63MI_Glass_Light1') {
        return new THREE.MeshPhysicalMaterial({
          name: n,
          color: '#f4f8ff',
          metalness: 0.04,
          roughness: 0.03,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
          envMapIntensity: 1.4,
          side: THREE.DoubleSide,
        });
      }

      if (n === 'SL63MI_Light1') {
        if ('metalness' in mat) mat.metalness = 0.20;
        if ('roughness' in mat) mat.roughness = 0.14;
        return mat;
      }

      if (n === 'SL63MI_Glass1') {
        return criarVidroEscuro(n, 0.72);
      }

      if (n === 'Material.010') {
        mat.transparent = true;
        mat.opacity = 0;
        mat.depthWrite = false;
        return mat;
      }

      if (n === 'Material.009') {
        const lanterna = new THREE.MeshStandardMaterial({
          name: n,
          color: '#990008',
          emissive: new THREE.Color('#e6121a'),
          emissiveIntensity: 0.95,
          metalness: 0.1,
          roughness: 0.2,
          side: THREE.DoubleSide,
        });
        taillightMaterials.push(lanterna);
        return lanterna;
      }

      return mat;
    });
  }

  return {
    baseYaw,
    paintMaterials,
    wheelMaterials,
    headlightMaterials,
    taillightMaterials,
  };
}

export function prepararModeloGLB(
  gltfCena,
  corHex,
  rodaHex,
  acabamento,
  animacoes = [],
  slug = ''
) {
  const wrapper = new THREE.Group();
  const grupoOrientacao = new THREE.Group();
  grupoOrientacao.add(gltfCena);
  wrapper.add(grupoOrientacao);

  // 1. Limpa cenarios externos e normaliza orientacao/escala (4.65m apoiado em Y = 0)
  ocultarCenarioExternoDoModelo(gltfCena);

  const caixaInicial = calcularCaixaVisivel(gltfCena);
  const tamInicial = new THREE.Vector3();
  caixaInicial.getSize(tamInicial);

  if (tamInicial.z > tamInicial.x) {
    gltfCena.rotation.y = -Math.PI / 2;
  }

  const caixaRot = calcularCaixaVisivel(gltfCena);
  const tam = new THREE.Vector3();
  caixaRot.getSize(tam);

  const maiorDimensao = Math.max(tam.x, tam.z, 0.001);
  gltfCena.scale.multiplyScalar(4.65 / maiorDimensao);

  const caixaFinal = calcularCaixaVisivel(gltfCena);
  const centroFinal = new THREE.Vector3();
  const tamFinal = new THREE.Vector3();
  caixaFinal.getCenter(centroFinal);
  caixaFinal.getSize(tamFinal);

  gltfCena.position.x -= centroFinal.x;
  gltfCena.position.z -= centroFinal.z;
  gltfCena.position.y -= caixaFinal.min.y;
  gltfCena.updateMatrixWorld(true);

  const modeloDedicado = identificarModeloDedicado(gltfCena, slug);
  const limiteTexBase = modeloDedicado ? 1024 : 2048;

  // 2. Otimiza texturas pesadas na GPU e converte materiais Unlit para PBR real
  const texturasProcessadas = new Set();
  const basicConvertidos = new Map();

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.material) return;

    const converterSeBasic = (mat) => {
      if (!mat) return mat;
      if (mat.map && !texturasProcessadas.has(mat.map)) {
        texturasProcessadas.add(mat.map);
        otimizarTexturaGpu(mat.map, limiteTexBase);
      }
      ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach((k) => {
        if (mat[k] && !texturasProcessadas.has(mat[k])) {
          texturasProcessadas.add(mat[k]);
          otimizarTexturaGpu(mat[k], 1024);
        }
      });

      if (mat.isMeshBasicMaterial) {
        if (!basicConvertidos.has(mat)) {
          const novo = new THREE.MeshStandardMaterial({
            name: mat.name,
            color: mat.color ? mat.color.clone() : new THREE.Color('#ffffff'),
            map: mat.map || null,
            transparent: mat.transparent,
            opacity: mat.opacity,
            side: mat.side,
            roughness: 0.35,
            metalness: 0.2,
          });
          basicConvertidos.set(mat, novo);
        }
        return basicConvertidos.get(mat);
      }
      return mat;
    };

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(converterSeBasic);
    } else {
      obj.material = converterSeBasic(obj.material);
    }
  });

  // =========================================================
  // ROTA DEDICADA: FERRARI 812 GTS, AUDI RS 7, SVJ E AMG SL 63
  // =========================================================
  if (modeloDedicado) {
    const dedicado = aplicarPerfil4ModelosDedicados(
      modeloDedicado,
      gltfCena,
      corHex,
      rodaHex,
      acabamento
    );

    grupoOrientacao.rotation.y = dedicado.baseYaw;

    const sinalFrente = dedicado.baseYaw ? -1 : 1;
    const frenteX = tamFinal.x * 0.47 * sinalFrente;
    const alvoFrenteX = (tamFinal.x * 0.47 + 4.5) * sinalFrente;
    const alturaFarolY = Math.max(0.42, tamFinal.y * 0.48);
    const afastamentoZ = Math.max(0.45, tamFinal.z * 0.32);

    const spotEsq = new THREE.SpotLight(0xeef5ff, 2.4, 9, 0.48, 0.7, 1.4);
    spotEsq.position.set(frenteX, alturaFarolY, -afastamentoZ);
    spotEsq.target.position.set(alvoFrenteX, 0, -afastamentoZ * 1.12);
    grupoOrientacao.add(spotEsq, spotEsq.target);

    const spotDir = new THREE.SpotLight(0xeef5ff, 2.4, 9, 0.48, 0.7, 1.4);
    spotDir.position.set(frenteX, alturaFarolY, afastamentoZ);
    spotDir.target.position.set(alvoFrenteX, 0, afastamentoZ * 1.12);
    grupoOrientacao.add(spotDir, spotDir.target);

    return {
      root: wrapper,
      orientationGroup: grupoOrientacao,
      baseYaw: dedicado.baseYaw,
      dimensions: tamFinal,
      animations: animacoes,
      paintMaterials: dedicado.paintMaterials,
      wheelMaterials: dedicado.wheelMaterials,
      headlightMaterials: dedicado.headlightMaterials,
      taillightMaterials: dedicado.taillightMaterials,
      headlightSpots: [spotEsq, spotDir],
      wheels: [],
    };
  }

  // =========================================================
  // ROTA ORIGINAL INTOCADA: PORSCHE 911 GT3 RS, GR SUPRA E BMW X6
  // =========================================================
  const REGEX_LUZ =
    /\b(headlight|headlights|taillight|taillights|rearlight|brakelight|foglight|drl|farol|farois|lanterna|lamp|lamps|blinker|indicator|turnsignal)\b|head_light|tail_light|brake_light|rear_light|fog_light/i;
  const REGEX_LENTE_FAROL =
    /(headlight|lamp|light|farol|lanterna).*(glass|lens|cover|clear)|(glass|lens|cover).*(headlight|lamp|light|farol)/i;
  const REGEX_VIDRO =
    /\b(glass|window|windows|windshield|windscreen|vidro|vidros|vitre|vitres|glas|parabrisa|sunroof|panoramic)\b|window_glass|car_glass|wind_shield/i;
  const REGEX_PNEU =
    /\b(tire|tires|tyre|tyres|rubber|pneu|pneus|tread|sidewall|michelin|pirelli|bridgestone|goodyear|continental|dunlop|yokohama|toyo)\b|tire_|_tire|tyre_|_tyre/i;
  const REGEX_FREIO =
    /\b(brake|brakes|caliper|calipers|disc|discs|disk|rotor|rotors|brembo|pinca|pad|pads)\b|brake_|_brake|caliper_|_caliper/i;
  const REGEX_RODA_SEMANTICO =
    /\b(rim|rims|alloy|spoke|spokes|jante|jantes|felge|felgen|llanta|llantas|roda|rodas|wheel|wheels|whl|centerlock|hubcap|mag)\b|rim_|_rim|wheel_|_wheel|wheels_|_wheels/i;
  const REGEX_NAO_RODA =
    /steering|volante|arch|well|liner|house|housing|fender|mudflap|splash|bolt_black|nut_black/i;
  const REGEX_TRIM_PROTEGIDO =
    /\b(interior|cockpit|cabin|seat|seats|leather|alcantara|dashboard|dash|steering|carpet|grill|grille|carbon|chrome|exhaust|muffler|tailpipe|underbody|underside|underfloor|suspension|engine|motor|wiper|wipers|plate|license|badge|emblem|logo|crest|radiator|intercooler|diffuser|splitter|plastic|seal|trim|mirror_glass|sidestep|estribo|vent|intake)\b|black_plastic|matte_black|piano_black|carbon_|_carbon|chrome_|_chrome|interior_|_interior|trim_|_trim|grill_|_grill/i;
  const REGEX_PINTURA_EXPLICITA =
    /\b(carpaint|paint|bodypaint|carroceria|carrosserie|bodywork|vernice|lack|farbe|coat)\b|car_paint|body_paint|paint_body|exterior_paint|main_paint|primary_color|main_color|body_color|car_color|car_body|mat_body|^body($|_[0-9a-z]+)/i;
  const REGEX_PAINEL_CARROCERIA =
    /\b(body|door|doors|hood|bonnet|bumper|fender|quarter|roof|trunk|boot|skirt|sideskirt|tailgate)\b/i;

  const registrosMalha = [];
  const todosMateriais = new Set();
  const statsMaterial = new Map();
  let maxDiametroZonaRoda = 0;

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.material || !obj.geometry) return;

    const box = new THREE.Box3().setFromObject(obj);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);

    const area = 2 * (sz.x * sz.y + sz.x * sz.z + sz.y * sz.z);
    const maxSpan = Math.max(sz.x, sz.y, sz.z);
    const diamXY = Math.max(sz.x, sz.y);

    const naZonaRodaIndividual =
      Math.abs(ctr.x) > 0.72 &&
      Math.abs(ctr.x) < 2.02 &&
      Math.abs(ctr.z) > 0.38 &&
      ctr.y < 1.08 &&
      sz.x < 1.22 &&
      sz.y < 1.22 &&
      sz.z < 0.76 &&
      Math.abs(sz.x - sz.y) < 0.34;

    const pareceQuatroArosUnidos =
      box.min.y >= 0.045 &&
      box.min.y <= 0.27 &&
      box.max.y >= 0.43 &&
      box.max.y <= tamFinal.y * 0.62 &&
      sz.x >= tamFinal.x * 0.55 &&
      sz.x <= tamFinal.x * 0.87 &&
      sz.z >= tamFinal.z * 0.82;

    if (naZonaRodaIndividual && diamXY > maxDiametroZonaRoda) {
      maxDiametroZonaRoda = diamXY;
    }

    const cadeiaNomes = [
      obj.name || '',
      obj.parent?.name || '',
      obj.parent?.parent?.name || '',
    ]
      .join(' ')
      .toLowerCase();

    registrosMalha.push({
      obj,
      box,
      sz,
      ctr,
      area,
      maxSpan,
      diamXY,
      naZonaRodaIndividual,
      pareceQuatroArosUnidos,
      cadeiaNomes,
    });

    const listaMats = Array.isArray(obj.material) ? obj.material : [obj.material];
    listaMats.forEach((mat) => {
      if (!mat) return;
      todosMateriais.add(mat);
      if (!statsMaterial.has(mat)) {
        statsMaterial.set(mat, {
          areaTotal: 0,
          areaForaRoda: 0,
          areaZonaRoda: 0,
          maxSpan: 0,
          nomesMalhas: [],
        });
      }
      const st = statsMaterial.get(mat);
      st.areaTotal += area;
      if (naZonaRodaIndividual || pareceQuatroArosUnidos) {
        st.areaZonaRoda += area;
      } else {
        st.areaForaRoda += area;
      }
      if (maxSpan > st.maxSpan) st.maxSpan = maxSpan;
      st.nomesMalhas.push(cadeiaNomes);
    });
  });

  const ehModeloMultimaterial = todosMateriais.size >= 3;

  const wheelMaterials = [];
  const cacheClonesRoda = new Map();
  const materiaisRodaOriginais = new Set();

  function obterCloneMaterialRoda(matAntigo) {
    if (cacheClonesRoda.has(matAntigo)) return cacheClonesRoda.get(matAntigo);

    const mapaNeutro = ehModeloMultimaterial
      ? criarMapaLuminanciaNeutro(matAntigo.map)
      : matAntigo.map || null;

    const matRoda = new THREE.MeshPhysicalMaterial({
      name: (matAntigo.name || 'rim') + '_velocity_wheel',
      color: rodaHex || '#cfd4d9',
      map: mapaNeutro,
      normalMap: matAntigo.normalMap || null,
      roughnessMap: matAntigo.roughnessMap || null,
      aoMap: matAntigo.aoMap || null,
      metalness: 0.84,
      roughness: 0.21,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.25,
      vertexColors: false,
    });

    cacheClonesRoda.set(matAntigo, matRoda);
    wheelMaterials.push(matRoda);
    materiaisRodaOriginais.add(matAntigo);
    return matRoda;
  }

  registrosMalha.forEach((reg) => {
    const { obj, cadeiaNomes, naZonaRodaIndividual, pareceQuatroArosUnidos } = reg;

    const substituirSeAro = (mat) => {
      if (!mat) return mat;
      const nomeMat = (mat.name || '').toLowerCase();
      const ctx = nomeMat + ' ' + cadeiaNomes;

      if (
        REGEX_PNEU.test(ctx) ||
        REGEX_FREIO.test(ctx) ||
        REGEX_VIDRO.test(ctx) ||
        REGEX_LUZ.test(ctx) ||
        REGEX_NAO_RODA.test(ctx)
      ) {
        return mat;
      }

      const nomeMatEhRoda = REGEX_RODA_SEMANTICO.test(nomeMat);
      const nomeNoEhRoda = REGEX_RODA_SEMANTICO.test(cadeiaNomes);
      const st = statsMaterial.get(mat);
      const exclusivoDaRoda = st ? st.areaForaRoda < st.areaTotal * 0.15 : true;

      if (
        nomeMatEhRoda ||
        (nomeNoEhRoda && (naZonaRodaIndividual || pareceQuatroArosUnidos || exclusivoDaRoda))
      ) {
        return obterCloneMaterialRoda(mat);
      }
      return mat;
    };

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(substituirSeAro);
    } else {
      obj.material = substituirSeAro(obj.material);
    }
  });

  if (wheelMaterials.length === 0 && ehModeloMultimaterial) {
    const diamRef = maxDiametroZonaRoda || 0.72;

    registrosMalha.forEach((reg) => {
      const { obj, diamXY, naZonaRodaIndividual, pareceQuatroArosUnidos, cadeiaNomes } = reg;
      if (!naZonaRodaIndividual && !pareceQuatroArosUnidos) return;

      const ehDiametroDeAro = naZonaRodaIndividual
        ? diamXY >= diamRef * 0.56 && diamXY <= diamRef * 0.91
        : true;
      if (!ehDiametroDeAro) return;

      const aplicarFallbackRoda = (mat) => {
        if (!mat) return mat;
        const ctx = (mat.name || '').toLowerCase() + ' ' + cadeiaNomes;
        if (
          REGEX_PNEU.test(ctx) ||
          REGEX_FREIO.test(ctx) ||
          REGEX_VIDRO.test(ctx) ||
          REGEX_LUZ.test(ctx)
        ) {
          return mat;
        }
        const st = statsMaterial.get(mat);
        if (st && st.areaForaRoda > st.areaZonaRoda * 0.25) return mat;

        const lum = luminanciaCor(mat.color);
        if (!mat.map && lum < 0.16 && (mat.metalness ?? 0) < 0.25 && diamXY > diamRef * 0.86) {
          return mat;
        }

        return obterCloneMaterialRoda(mat);
      };

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(aplicarFallbackRoda);
      } else {
        obj.material = aplicarFallbackRoda(obj.material);
      }
    });
  }

  const headlightMaterials = [];
  const taillightMaterials = [];
  const materiaisNaoPintaveis = new Set([...wheelMaterials, ...materiaisRodaOriginais]);
  const paintSourceMaterials = new Set();
  const candidatosCarroceria = [];

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.material) return;
    const nomeNo = ((obj.name || '') + ' ' + (obj.parent?.name || '')).toLowerCase();

    const processarMaterial = (mat) => {
      if (!mat || wheelMaterials.includes(mat)) return mat;
      const nomeMat = (mat.name || '').toLowerCase();
      const ctx = nomeMat + ' ' + nomeNo;

      if (REGEX_LENTE_FAROL.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        const lente = new THREE.MeshPhysicalMaterial({
          color: '#eef4ff',
          metalness: 0.05,
          roughness: 0.04,
          transparent: true,
          opacity: 0.34,
          envMapIntensity: 1.35,
        });
        materiaisNaoPintaveis.add(lente);
        return lente;
      }

      if (REGEX_LUZ.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        if (
          ctx.includes('red') ||
          ctx.includes('tail') ||
          ctx.includes('rear') ||
          ctx.includes('brake')
        ) {
          if (mat.emissive) {
            mat.emissive.set('#ff1a1a');
            mat.emissiveIntensity = 1.25;
            if (!taillightMaterials.includes(mat)) taillightMaterials.push(mat);
          }
        } else if (mat.emissive) {
          mat.emissive.set('#eef5ff');
          mat.emissiveIntensity = 1.35;
          if (!headlightMaterials.includes(mat)) headlightMaterials.push(mat);
        }
        return mat;
      }

      if (REGEX_VIDRO.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        const matVidro = new THREE.MeshPhysicalMaterial({
          color: '#0c1017',
          metalness: 0.2,
          roughness: 0.05,
          transparent: true,
          opacity: 0.8,
          envMapIntensity: 1.3,
        });
        materiaisNaoPintaveis.add(matVidro);
        return matVidro;
      }

      if (REGEX_PNEU.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        if (!mat.map && mat.color && luminanciaCor(mat.color) > 0.28) {
          mat.color.set('#17191e');
        }
        if ('roughness' in mat) mat.roughness = 0.85;
        if ('metalness' in mat) mat.metalness = 0.05;
        return mat;
      }

      if (REGEX_FREIO.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        return mat;
      }

      if (/\b(chrome|cromado)\b|chrome_|_chrome/i.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        if (!mat.map && mat.color) {
          mat.color.set('#dce1e8');
          if ('metalness' in mat) mat.metalness = 0.93;
          if ('roughness' in mat) mat.roughness = 0.11;
        }
        return mat;
      }

      if (REGEX_TRIM_PROTEGIDO.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        if (!mat.map && mat.color && luminanciaCor(mat.color) > 0.68) {
          mat.color.set('#1c1f26');
          if ('roughness' in mat) mat.roughness = 0.54;
          if ('metalness' in mat) mat.metalness = 0.18;
        }
        return mat;
      }

      return mat;
    };

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(processarMaterial);
    } else {
      obj.material = processarMaterial(obj.material);
    }
  });

  statsMaterial.forEach((st, mat) => {
    if (materiaisNaoPintaveis.has(mat) || mat.transparent) return;
    if (st.areaForaRoda <= 0.05) return;

    const nomeMat = (mat.name || '').toLowerCase();
    const nomesJuntos = st.nomesMalhas.join(' ');
    const ehPinturaExplicita =
      (REGEX_PINTURA_EXPLICITA.test(nomeMat) ||
        (st.nomesMalhas.length > 0 &&
          st.nomesMalhas.every((n) => REGEX_PINTURA_EXPLICITA.test(n)))) &&
      !/interior|caliper|wheel|rim|trim|plastic|underbody|glass|engine/i.test(nomeMat);

    if (ehPinturaExplicita) {
      paintSourceMaterials.add(mat);
    }

    candidatosCarroceria.push({
      mat,
      area: st.areaForaRoda,
      maxSpan: st.maxSpan,
      temNomePainel: REGEX_PAINEL_CARROCERIA.test(nomeMat + ' ' + nomesJuntos),
    });
  });

  candidatosCarroceria.sort((a, b) => {
    const pesoA = a.area * (a.temNomePainel ? 1.35 : 1) * (a.maxSpan > 1.3 ? 1.25 : 0.7);
    const pesoB = b.area * (b.temNomePainel ? 1.35 : 1) * (b.maxSpan > 1.3 ? 1.25 : 0.7);
    return pesoB - pesoA;
  });

  if (paintSourceMaterials.size === 0 && candidatosCarroceria.length > 0) {
    paintSourceMaterials.add(candidatosCarroceria[0].mat);
  }

  const matReferencia = [...paintSourceMaterials][0];
  if (matReferencia?.color && candidatosCarroceria.length > 1) {
    const stRef = statsMaterial.get(matReferencia);
    const areaRef = stRef?.areaForaRoda || 1;

    candidatosCarroceria.forEach(({ mat, area, temNomePainel }) => {
      if (paintSourceMaterials.has(mat) || !mat.color) return;
      const distCor =
        Math.abs(mat.color.r - matReferencia.color.r) +
        Math.abs(mat.color.g - matReferencia.color.g) +
        Math.abs(mat.color.b - matReferencia.color.b);

      if (distCor < 0.09 && (area >= areaRef * 0.14 || temNomePainel)) {
        paintSourceMaterials.add(mat);
      }
    });
  }

  const paintMaterials = [];
  paintSourceMaterials.forEach((matAntigo) => {
    const mapaPintura = ehModeloMultimaterial
      ? criarMapaLuminanciaNeutro(matAntigo.map)
      : matAntigo.map || null;

    const novoMat = new THREE.MeshPhysicalMaterial({
      name: (matAntigo.name || 'body') + '_velocity_paint',
      color: corHex || '#d5001c',
      map: mapaPintura,
      normalMap: matAntigo.normalMap || null,
      aoMap: matAntigo.aoMap || null,
      aoMapIntensity: matAntigo.aoMapIntensity ?? 1,
      roughnessMap: matAntigo.roughnessMap || null,
      vertexColors: false,
    });
    aplicarAcabamentoPintura(novoMat, corHex, acabamento);

    gltfCena.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.material === matAntigo) {
        obj.material = novoMat;
      } else if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => (m === matAntigo ? novoMat : m));
      }
    });

    paintMaterials.push(novoMat);
  });

  const frenteX = tamFinal.x * 0.47;
  const alturaFarolY = Math.max(0.42, tamFinal.y * 0.48);
  const afastamentoZ = Math.max(0.45, tamFinal.z * 0.32);

  const spotEsq = new THREE.SpotLight(0xeef5ff, 2.4, 9, 0.48, 0.7, 1.4);
  spotEsq.position.set(frenteX, alturaFarolY, -afastamentoZ);
  spotEsq.target.position.set(frenteX + 4.5, 0, -afastamentoZ * 1.12);
  grupoOrientacao.add(spotEsq, spotEsq.target);

  const spotDir = new THREE.SpotLight(0xeef5ff, 2.4, 9, 0.48, 0.7, 1.4);
  spotDir.position.set(frenteX, alturaFarolY, afastamentoZ);
  spotDir.target.position.set(frenteX + 4.5, 0, afastamentoZ * 1.12);
  grupoOrientacao.add(spotDir, spotDir.target);

  return {
    root: wrapper,
    orientationGroup: grupoOrientacao,
    baseYaw: 0,
    dimensions: tamFinal,
    animations: animacoes,
    paintMaterials,
    wheelMaterials,
    headlightMaterials,
    taillightMaterials,
    headlightSpots: [spotEsq, spotDir],
    wheels: [],
  };
}
