import * as THREE from 'three';

function luminanciaCor(cor) {
  if (!cor) return 1;
  return 0.299 * cor.r + 0.587 * cor.g + 0.114 * cor.b;
}

/**
 * Reduz texturas 4K/8K exageradas antes do upload para a GPU,
 * eliminando travamentos de 3 a 5 segundos ao abrir ou trocar veículos.
 */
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
    // Mantém textura original caso o navegador bloqueie leitura de canvas
  }
}

/**
 * Remove cores assadas na textura (ex.: verde nas rodas do 911 GT3 RS, vermelho fixo
 * na carroceria ou preto travado nas rodas da X6), preservando frestas, sombras AO e decalques.
 * Se a textura for apenas um quadrado de cor chapada sem sombras reais, retorna null.
 */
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

    // Textura de cor sólida chapada (sem AO nem decalques): usar material físico puro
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
  const texto = acabamento.toLowerCase();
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
    material.metalness = 0.36;
    material.roughness = 0.43;
    material.clearcoat = 0.18;
    material.clearcoatRoughness = 0.38;
  } else if (
    texto.includes('perolizado') ||
    texto.includes('pearl') ||
    texto.includes('tricamada') ||
    texto.includes('triple')
  ) {
    material.metalness = corClara ? 0.28 : 0.56;
    material.roughness = corClara ? 0.22 : 0.17;
    material.clearcoat = 0.92;
    material.clearcoatRoughness = 0.07;
  } else if (
    texto.includes('metálico') ||
    texto.includes('metalico') ||
    texto.includes('metallic')
  ) {
    material.metalness = corClara ? 0.42 : 0.72;
    material.roughness = corClara ? 0.22 : 0.19;
    material.clearcoat = 0.96;
    material.clearcoatRoughness = 0.05;
  } else {
    material.metalness = 0.18;
    material.roughness = 0.17;
    material.clearcoat = 0.96;
    material.clearcoatRoughness = 0.04;
  }

  material.envMapIntensity = corClara ? 0.76 : 1.18;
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
    const contexto = `${obj.name || ''} ${obj.parent?.name || ''} ${matNome}`.toLowerCase();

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

export function prepararModeloGLB(
  gltfCena,
  corHex,
  rodaHex,
  acabamento,
  animacoes = []
) {
  const wrapper = new THREE.Group();
  const grupoOrientacao = new THREE.Group();
  grupoOrientacao.add(gltfCena);
  wrapper.add(grupoOrientacao);

  // 1. Limpa cenários externos e normaliza orientação/escala (4.65m apoiado em Y = 0)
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

  // 2. Otimiza texturas pesadas na GPU e converte materiais Unlit (MeshBasicMaterial) para PBR real
  const texturasProcessadas = new Set();
  const basicConvertidos = new Map();

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.material) return;

    const converterSeBasic = (mat) => {
      if (!mat) return mat;
      if (mat.map && !texturasProcessadas.has(mat.map)) {
        texturasProcessadas.add(mat.map);
        otimizarTexturaGpu(mat.map, 2048);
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

  // 3. Passagem 1: Analisa geometria, posição espacial (zonas das 4 rodas) e materiais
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

    // Zona geométrica individual das 4 rodas (para carro normalizado em 4.65m)
    const naZonaRodaIndividual =
      Math.abs(ctr.x) > 0.72 &&
      Math.abs(ctr.x) < 2.02 &&
      Math.abs(ctr.z) > 0.38 &&
      ctr.y < 1.08 &&
      sz.x < 1.22 &&
      sz.y < 1.22 &&
      sz.z < 0.76 &&
      Math.abs(sz.x - sz.y) < 0.34;

    // Zona geométrica para malhas onde os 4 aros foram unidos em 1 único objeto 3D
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

  // 4. Classificação de Rodas (Semântica + Fallback Espacial nas 4 zonas de roda)
  const wheelMaterials = [];
  const cacheClonesRoda = new Map();
  const materiaisRodaOriginais = new Set();

  function obterCloneMaterialRoda(matAntigo) {
    if (cacheClonesRoda.has(matAntigo)) return cacheClonesRoda.get(matAntigo);

    const mapaNeutro = ehModeloMultimaterial
      ? criarMapaLuminanciaNeutro(matAntigo.map)
      : matAntigo.map || null;

    const matRoda = new THREE.MeshPhysicalMaterial({
      name: `${matAntigo.name || 'rim'}_velocity_wheel`,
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

  // 4A. Detecção semântica de aros de roda
  registrosMalha.forEach((reg) => {
    const { obj, cadeiaNomes, naZonaRodaIndividual, pareceQuatroArosUnidos } = reg;

    const substituirSeAro = (mat) => {
      if (!mat) return mat;
      const nomeMat = (mat.name || '').toLowerCase();
      const ctx = `${nomeMat} ${cadeiaNomes}`;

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

  // 4B. Fallback espacial caso o artista tenha nomeado tudo como Object_1 / Material.001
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
        const ctx = `${(mat.name || '').toLowerCase()} ${cadeiaNomes}`;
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

        // Evita confundir pneu preto fosco externo com o aro caso tenham o mesmo diâmetro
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

  // 5. Acabamento físico de Vidros, Faróis, Pneus, Grades/Trim e seleção da Pintura da Carroceria
  const headlightMaterials = [];
  const taillightMaterials = [];
  const materiaisNaoPintaveis = new Set([...wheelMaterials, ...materiaisRodaOriginais]);
  const paintSourceMaterials = new Set();
  const candidatosCarroceria = [];

  gltfCena.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.material) return;
    const nomeNo = `${obj.name || ''} ${obj.parent?.name || ''}`.toLowerCase();

    const processarMaterial = (mat) => {
      if (!mat || wheelMaterials.includes(mat)) return mat;
      const nomeMat = (mat.name || '').toLowerCase();
      const ctx = `${nomeMat} ${nomeNo}`;

      // Lentes transparentes de faróis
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

      // Faróis e lanternas (acesos suavemente em padrão de showroom)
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

      // Vidros automotivos fumê realistas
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

      // Pneus de borracha fosca escura
      if (REGEX_PNEU.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        if (!mat.map && mat.color && luminanciaCor(mat.color) > 0.28) {
          mat.color.set('#17191e');
        }
        if ('roughness' in mat) mat.roughness = 0.85;
        if ('metalness' in mat) mat.metalness = 0.05;
        return mat;
      }

      // Freios e pinças
      if (REGEX_FREIO.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        return mat;
      }

      // Cromados
      if (/\b(chrome|cromado)\b|chrome_|_chrome/i.test(ctx)) {
        materiaisNaoPintaveis.add(mat);
        if (!mat.map && mat.color) {
          mat.color.set('#dce1e8');
          if ('metalness' in mat) mat.metalness = 0.93;
          if ('roughness' in mat) mat.roughness = 0.11;
        }
        return mat;
      }

      // Grades, interior, carbono, plásticos e chassi inferior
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

  // 6. Identificação precisa da Pintura Principal + Painéis Irmãos (portas, para-choques, capô)
  statsMaterial.forEach((st, mat) => {
    if (materiaisNaoPintaveis.has(mat) || mat.transparent) return;
    if (st.areaForaRoda <= 0.05) return;

    const nomeMat = (mat.name || '').toLowerCase();
    const nomesJuntos = st.nomesMalhas.join(' ');
    const ehPinturaExplicita =
      (REGEX_PINTURA_EXPLICITA.test(nomeMat) ||
        ( st.nomesMalhas.length > 0 &&
          st.nomesMalhas.every((n) => REGEX_PINTURA_EXPLICITA.test(n)))) &&
      !/interior|caliper|wheel|rim|trim|plastic|underbody|glass|engine/i.test(nomeMat);

    if (ehPinturaExplicita) {
      paintSourceMaterials.add(mat);
    }

    candidatosCarroceria.push({
      mat,
      area: st.areaForaRoda,
      maxSpan: st.maxSpan,
      temNomePainel: REGEX_PAINEL_CARROCERIA.test(`${nomeMat} ${nomesJuntos}`),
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

  // Agrupa painéis irmãos (ex.: para-choques/portas separados com a mesma cor base da carroceria)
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
      name: `${matAntigo.name || 'body'}_velocity_paint`,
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

  // Feixes sutis frontais fixos de showroom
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