import * as THREE from 'three';

/**
 * Mapa individual de proporções, carroceria, aerodinâmica e articulações
 * para cada um dos 8 veículos oficiais da Velocity.
 */
export const MAPAS_3D_VEICULOS = {
  'porsche-911-gt3': {
    length: 4.52,
    width: 1.9,
    groundClearance: 0.13,
    beltlineY: 0.78,
    roofY: 1.24,
    wheelbase: 2.46,
    wheelRadius: 0.35,
    wheelWidth: 0.27,
    noseX: 2.24,
    hoodEndX: 0.85,
    roofStartX: 0.15,
    roofEndX: -0.78,
    tailX: -2.24,
    archFlare: 0.08,
    doorType: 'standard',
    enginePos: 'rear',
    aeroStyle: 'gt3-swan',
    caliperHex: '#d5001c',
  },
  'ferrari-812-gts': {
    length: 4.69,
    width: 1.97,
    groundClearance: 0.12,
    beltlineY: 0.79,
    roofY: 1.23,
    wheelbase: 2.72,
    wheelRadius: 0.35,
    wheelWidth: 0.28,
    noseX: 2.33,
    hoodEndX: 0.45,
    roofStartX: -0.15,
    roofEndX: -0.95,
    tailX: -2.33,
    archFlare: 0.09,
    doorType: 'standard',
    enginePos: 'front',
    aeroStyle: 'spider-buttress',
    caliperHex: '#f2c100',
  },
  'lamborghini-aventador-svj': {
    length: 4.86,
    width: 2.06,
    groundClearance: 0.11,
    beltlineY: 0.72,
    roofY: 1.13,
    wheelbase: 2.7,
    wheelRadius: 0.36,
    wheelWidth: 0.31,
    noseX: 2.42,
    hoodEndX: 1.05,
    roofStartX: 0.25,
    roofEndX: -0.72,
    tailX: -2.42,
    archFlare: 0.1,
    doorType: 'scissor',
    enginePos: 'mid',
    aeroStyle: 'svj-ala',
    caliperHex: '#e85d0e',
  },
  'toyota-sw4': {
    length: 4.79,
    width: 1.86,
    groundClearance: 0.28,
    beltlineY: 1.14,
    roofY: 1.81,
    wheelbase: 2.75,
    wheelRadius: 0.41,
    wheelWidth: 0.26,
    noseX: 2.38,
    hoodEndX: 0.92,
    roofStartX: 0.42,
    roofEndX: -2.05,
    tailX: -2.38,
    archFlare: 0.07,
    doorType: 'standard',
    enginePos: 'front',
    aeroStyle: 'suv-4x4',
    caliperHex: '#7d848d',
  },
  'toyota-gr-supra': {
    length: 4.38,
    width: 1.86,
    groundClearance: 0.13,
    beltlineY: 0.79,
    roofY: 1.27,
    wheelbase: 2.47,
    wheelRadius: 0.34,
    wheelWidth: 0.27,
    noseX: 2.18,
    hoodEndX: 0.42,
    roofStartX: -0.1,
    roofEndX: -0.95,
    tailX: -2.18,
    archFlare: 0.09,
    doorType: 'standard',
    enginePos: 'front',
    aeroStyle: 'supra-ducktail',
    caliperHex: '#c8102e',
  },
  'bmw-x6': {
    length: 4.94,
    width: 2.0,
    groundClearance: 0.21,
    beltlineY: 1.08,
    roofY: 1.68,
    wheelbase: 2.97,
    wheelRadius: 0.41,
    wheelWidth: 0.3,
    noseX: 2.46,
    hoodEndX: 0.96,
    roofStartX: 0.28,
    roofEndX: -0.95,
    tailX: -2.46,
    archFlare: 0.08,
    doorType: 'standard',
    enginePos: 'front',
    aeroStyle: 'x6-fastback',
    caliperHex: '#17469e',
  },
  'mercedes-amg-sl-63': {
    length: 4.7,
    width: 1.92,
    groundClearance: 0.13,
    beltlineY: 0.81,
    roofY: 1.29,
    wheelbase: 2.7,
    wheelRadius: 0.35,
    wheelWidth: 0.28,
    noseX: 2.34,
    hoodEndX: 0.62,
    roofStartX: -0.05,
    roofEndX: -1.02,
    tailX: -2.34,
    archFlare: 0.07,
    doorType: 'standard',
    enginePos: 'front',
    aeroStyle: 'amg-roadster',
    caliperHex: '#e5b80b',
  },
  'audi-rs-7': {
    length: 5.0,
    width: 1.96,
    groundClearance: 0.13,
    beltlineY: 0.84,
    roofY: 1.39,
    wheelbase: 2.93,
    wheelRadius: 0.37,
    wheelWidth: 0.29,
    noseX: 2.49,
    hoodEndX: 1.02,
    roofStartX: 0.32,
    roofEndX: -1.18,
    tailX: -2.49,
    archFlare: 0.09,
    doorType: 'standard',
    enginePos: 'front',
    aeroStyle: 'rs7-sportback',
    caliperHex: '#b31921',
  },
};

/**
 * Converte o acabamento textual da tinta em parâmetros físicos reais de verniz/metal.
 */
export function aplicarAcabamentoPintura(material, corHex, acabamento = '') {
  const texto = acabamento.toLowerCase();
  material.color.set(corHex || '#d5001c');

  if (texto.includes('fosco') || texto.includes('magno') || texto.includes('matt') || texto.includes('acetinado')) {
    material.metalness = 0.48;
    material.roughness = 0.44;
    material.clearcoat = 0.22;
    material.clearcoatRoughness = 0.36;
  } else if (texto.includes('perolizado') || texto.includes('tricamada')) {
    material.metalness = 0.62;
    material.roughness = 0.18;
    material.clearcoat = 1.0;
    material.clearcoatRoughness = 0.04;
  } else if (texto.includes('metálico') || texto.includes('metalico')) {
    material.metalness = 0.78;
    material.roughness = 0.22;
    material.clearcoat = 1.0;
    material.clearcoatRoughness = 0.06;
  } else {
    // Pintura sólida de alto brilho (Guards Red, Rosso Corsa, Shark Blue, Nardo Grey)
    material.metalness = 0.18;
    material.roughness = 0.17;
    material.clearcoat = 1.0;
    material.clearcoatRoughness = 0.04;
  }

  material.needsUpdate = true;
}

/**
 * Cria textura radial suave de sombra de contato sob os pneus no piso do estúdio.
 */
export function criarTexturaSombraContato() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(128, 64, 14, 128, 64, 118);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.38)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  const textura = new THREE.CanvasTexture(canvas);
  return textura;
}

function criarRodaDetalhada(raio, largura, matRoda, matPneu, matFreio, matPinca, ladoDireito) {
  const grupo = new THREE.Group();

  // Pneu
  const geoPneu = new THREE.CylinderGeometry(raio, raio, largura, 36, 1);
  geoPneu.rotateX(Math.PI / 2);
  const pneu = new THREE.Mesh(geoPneu, matPneu);
  grupo.add(pneu);

  // Aro externo
  const raioAro = raio * 0.72;
  const geoAro = new THREE.CylinderGeometry(raioAro, raioAro * 0.94, largura * 1.01, 32, 1);
  geoAro.rotateX(Math.PI / 2);
  const aro = new THREE.Mesh(geoAro, matRoda);
  grupo.add(aro);

  // 10 raios esportivos forjados
  const deslocZ = ladoDireito ? largura * 0.36 : -largura * 0.36;
  for (let i = 0; i < 10; i += 1) {
    const angulo = (i / 10) * Math.PI * 2;
    const geoRaio = new THREE.BoxGeometry(raioAro * 0.88, 0.026, 0.032);
    const raioMesh = new THREE.Mesh(geoRaio, matRoda);
    raioMesh.position.set(
      Math.cos(angulo) * (raioAro * 0.42),
      Math.sin(angulo) * (raioAro * 0.42),
      deslocZ
    );
    raioMesh.rotation.z = angulo;
    grupo.add(raioMesh);
  }

  // Cubo central
  const geoCubo = new THREE.CylinderGeometry(raio * 0.14, raio * 0.14, largura * 1.04, 20);
  geoCubo.rotateX(Math.PI / 2);
  grupo.add(new THREE.Mesh(geoCubo, matFreio));

  // Disco de freio perfurado + pinça colorida
  const geoDisco = new THREE.CylinderGeometry(raio * 0.56, raio * 0.56, 0.035, 28);
  geoDisco.rotateX(Math.PI / 2);
  const disco = new THREE.Mesh(geoDisco, matFreio);
  disco.position.z = ladoDireito ? largura * 0.15 : -largura * 0.15;
  grupo.add(disco);

  const geoPinca = new THREE.BoxGeometry(raio * 0.24, raio * 0.42, 0.085);
  const pinca = new THREE.Mesh(geoPinca, matPinca);
  pinca.position.set(-raio * 0.36, raio * 0.12, ladoDireito ? largura * 0.18 : -largura * 0.18);
  grupo.add(pinca);

  return grupo;
}

/**
 * Constrói o modelo 3D paramétrico exclusivo de cada carro com pintura física,
 * portas articuladas, capô/cofre do motor, faróis/lanternas e rodas detalhadas.
 */
export function construirModelo3DParametrico(slug, corInicialHex, rodaInicialHex, acabamentoInicial) {
  const cfg = MAPAS_3D_VEICULOS[slug] || MAPAS_3D_VEICULOS['porsche-911-gt3'];
  const raiz = new THREE.Group();

  // Materiais compartilhados e controláveis em tempo real
  const matPintura = new THREE.MeshPhysicalMaterial({
    color: corInicialHex || '#d5001c',
    metalness: 0.65,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  aplicarAcabamentoPintura(matPintura, corInicialHex, acabamentoInicial);

  const matRoda = new THREE.MeshStandardMaterial({
    color: rodaInicialHex || '#c8cdd2',
    metalness: 0.85,
    roughness: 0.24,
  });

  const matCarbono = new THREE.MeshStandardMaterial({
    color: '#17191d',
    metalness: 0.35,
    roughness: 0.38,
  });

  const matVidro = new THREE.MeshPhysicalMaterial({
    color: '#0b0e14',
    metalness: 0.15,
    roughness: 0.06,
    transmission: 0.32,
    transparent: true,
    opacity: 0.86,
  });

  const matPneu = new THREE.MeshStandardMaterial({
    color: '#141518',
    metalness: 0.08,
    roughness: 0.82,
  });

  const matFreio = new THREE.MeshStandardMaterial({
    color: '#8e949e',
    metalness: 0.82,
    roughness: 0.3,
  });

  const matPinca = new THREE.MeshStandardMaterial({
    color: cfg.caliperHex,
    metalness: 0.4,
    roughness: 0.28,
  });

  const matInterior = new THREE.MeshStandardMaterial({
    color: '#1c1e24',
    metalness: 0.12,
    roughness: 0.72,
  });

  const matFarol = new THREE.MeshStandardMaterial({
    color: '#f4f8ff',
    emissive: '#dbe9ff',
    emissiveIntensity: 1.8,
    roughness: 0.1,
  });

  const matLanterna = new THREE.MeshStandardMaterial({
    color: '#ff1a1a',
    emissive: '#ff1111',
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });

  // 1. Silhueta inferior esculpida da carroceria (sem o teto para permitir interior e conversíveis)
  const larguraInterna = cfg.width - 0.24;
  const shapeCorpo = new THREE.Shape();
  const yChao = cfg.groundClearance;
  const yCintura = cfg.beltlineY;

  shapeCorpo.moveTo(cfg.tailX, yChao + 0.08);
  shapeCorpo.quadraticCurveTo(cfg.noseX * 0.5, yChao, cfg.noseX, yChao + 0.04);
  shapeCorpo.quadraticCurveTo(cfg.noseX + 0.06, yCintura * 0.58, cfg.noseX - 0.18, yCintura * 0.84);
  shapeCorpo.quadraticCurveTo(cfg.hoodEndX + 0.35, yCintura * 0.98, cfg.hoodEndX, yCintura);
  shapeCorpo.lineTo(cfg.roofEndX, yCintura);
  shapeCorpo.quadraticCurveTo(cfg.tailX + 0.25, yCintura * 1.03, cfg.tailX, yCintura * 0.88);
  shapeCorpo.closePath();

  const geoCorpo = new THREE.ExtrudeGeometry(shapeCorpo, {
    depth: larguraInterna,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.09,
    bevelSegments: 8,
    curveSegments: 24,
  });
  geoCorpo.translate(0, 0, -larguraInterna / 2);
  const malhaCorpo = new THREE.Mesh(geoCorpo, matPintura);
  raiz.add(malhaCorpo);

  // 2. Cabine / Greenhouse envidraçada (exceto roadster aberto)
  const ehConversivelAberto = cfg.aeroStyle === 'amg-roadster' || cfg.aeroStyle === 'spider-buttress';
  if (!ehConversivelAberto) {
    const larguraTeto = cfg.width * 0.72;
    const shapeCabine = new THREE.Shape();
    shapeCabine.moveTo(cfg.roofEndX - 0.52, yCintura - 0.02);
    shapeCabine.lineTo(cfg.hoodEndX, yCintura - 0.02);
    shapeCabine.quadraticCurveTo(cfg.roofStartX + 0.22, cfg.roofY, cfg.roofStartX, cfg.roofY);
    shapeCabine.lineTo(cfg.roofEndX, cfg.roofY * (cfg.aeroStyle === 'x6-fastback' ? 0.96 : 0.98));
    shapeCabine.quadraticCurveTo(
      cfg.roofEndX - 0.32,
      (cfg.roofY + yCintura) * 0.52,
      cfg.roofEndX - 0.52,
      yCintura - 0.02
    );

    const geoCabine = new THREE.ExtrudeGeometry(shapeCabine, {
      depth: larguraTeto,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 6,
    });
    geoCabine.translate(0, 0, -larguraTeto / 2);
    raiz.add(new THREE.Mesh(geoCabine, matVidro));

    // Capota pintada sobre o vidro
    const compTeto = Math.max(0.55, cfg.roofStartX - cfg.roofEndX);
    const geoPlacaTeto = new THREE.BoxGeometry(compTeto, 0.045, larguraTeto * 0.92);
    const placaTeto = new THREE.Mesh(
      geoPlacaTeto,
      cfg.aeroStyle === 'svj-ala' || cfg.aeroStyle === 'gt3-swan' ? matCarbono : matPintura
    );
    placaTeto.position.set((cfg.roofStartX + cfg.roofEndX) / 2, cfg.roofY + 0.04, 0);
    raiz.add(placaTeto);
  } else {
    // Para-brisa inclinado de conversível + santantônios / arcos spider
    const geoParabrisa = new THREE.BoxGeometry(0.55, 0.42, cfg.width * 0.74);
    const parabrisa = new THREE.Mesh(geoParabrisa, matVidro);
    parabrisa.position.set(cfg.hoodEndX - 0.16, yCintura + 0.18, 0);
    parabrisa.rotation.z = -0.68;
    raiz.add(parabrisa);

    if (cfg.aeroStyle === 'spider-buttress') {
      [-0.44, 0.44].forEach((posZ) => {
        const geoArco = new THREE.BoxGeometry(0.88, 0.24, 0.22);
        const arco = new THREE.Mesh(geoArco, matPintura);
        arco.position.set(cfg.roofEndX + 0.1, yCintura + 0.14, posZ);
        arco.rotation.z = 0.18;
        raiz.add(arco);
      });
    }
  }

  // 3. Cockpit interno visível (bancos concha + painel + volante)
  const grupoCockpit = new THREE.Group();
  [-0.36, 0.36].forEach((posZ) => {
    const assento = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.42), matInterior);
    assento.position.set(-0.12, yChao + 0.28, posZ);
    const encosto = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.38), matInterior);
    encosto.position.set(-0.34, yChao + 0.54, posZ);
    encosto.rotation.z = 0.22;
    grupoCockpit.add(assento, encosto);
  });

  const volante = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.022, 12, 24),
    matCarbono
  );
  volante.rotation.y = Math.PI / 2;
  volante.rotation.x = 0.3;
  volante.position.set(0.32, yCintura + 0.02, -0.36);
  grupoCockpit.add(volante);
  raiz.add(grupoCockpit);

  // 4. Para-lamas musculosos nas 4 rodas + splitter e difusor em carbono
  const eixoDiantX = cfg.wheelbase / 2;
  const eixoTrasX = -cfg.wheelbase / 2;
  const meiaLargura = cfg.width / 2;

  [eixoDiantX, eixoTrasX].forEach((posX) => {
    [-1, 1].forEach((sinalZ) => {
      const geoArcoRoda = new THREE.CylinderGeometry(
        cfg.wheelRadius * 1.15,
        cfg.wheelRadius * 1.15,
        cfg.archFlare * 2.2,
        28,
        1,
        false,
        0,
        Math.PI
      );
      geoArcoRoda.rotateX(Math.PI / 2);
      const arco = new THREE.Mesh(geoArcoRoda, matPintura);
      arco.position.set(posX, cfg.wheelRadius + 0.02, sinalZ * (meiaLargura - cfg.archFlare * 0.5));
      raiz.add(arco);
    });
  });

  // Splitter frontal e saias laterais
  const splitter = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.035, cfg.width * 0.96),
    matCarbono
  );
  splitter.position.set(cfg.noseX - 0.08, yChao - 0.01, 0);
  raiz.add(splitter);

  const difusor = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, cfg.width * 0.88),
    matCarbono
  );
  difusor.position.set(cfg.tailX + 0.1, yChao + 0.06, 0);
  raiz.add(difusor);

  // 5. Portas articuladas (Esquerda e Direita — suporta portas tesoura no SVJ!)
  const compPorta = Math.min(1.18, (cfg.hoodEndX - cfg.roofEndX) * 0.78);
  const altPorta = (yCintura - yChao) * 0.78;
  const dobradicaX = cfg.hoodEndX - 0.08;

  const pivoPortaEsq = new THREE.Group();
  pivoPortaEsq.position.set(dobradicaX, yChao + altPorta * 0.58, -meiaLargura + 0.03);
  const folhaPortaEsq = new THREE.Mesh(
    new THREE.BoxGeometry(compPorta, altPorta, 0.065),
    matPintura
  );
  folhaPortaEsq.position.set(-compPorta / 2, 0, 0);
  pivoPortaEsq.add(folhaPortaEsq);
  raiz.add(pivoPortaEsq);

  const pivoPortaDir = new THREE.Group();
  pivoPortaDir.position.set(dobradicaX, yChao + altPorta * 0.58, meiaLargura - 0.03);
  const folhaPortaDir = new THREE.Mesh(
    new THREE.BoxGeometry(compPorta, altPorta, 0.065),
    matPintura
  );
  folhaPortaDir.position.set(-compPorta / 2, 0, 0);
  pivoPortaDir.add(folhaPortaDir);
  raiz.add(pivoPortaDir);

  // 6. Capô / Tampa do motor articulada + bloco mecânico interno
  const pivoCapo = new THREE.Group();
  const motorTraseiro = cfg.enginePos === 'rear' || cfg.enginePos === 'mid';

  if (motorTraseiro) {
    pivoCapo.position.set(cfg.roofEndX - 0.05, yCintura + 0.06, 0);
    const tampaMotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.045, cfg.width * 0.68),
      cfg.aeroStyle === 'svj-ala' ? matCarbono : matPintura
    );
    tampaMotor.position.set(-0.46, 0, 0);
    pivoCapo.add(tampaMotor);

    // Bloco Boxer / V12 visível ao abrir
    const blocoMotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.22, 0.58),
      matFreio
    );
    blocoMotor.position.set(cfg.roofEndX - 0.48, yCintura - 0.1, 0);
    raiz.add(blocoMotor);
  } else {
    const compCapo = Math.max(0.85, (cfg.noseX - cfg.hoodEndX) * 0.72);
    pivoCapo.position.set(cfg.hoodEndX + 0.08, yCintura + 0.05, 0);
    const tampaCapo = new THREE.Mesh(
      new THREE.BoxGeometry(compCapo, 0.045, cfg.width * 0.74),
      matPintura
    );
    tampaCapo.position.set(compCapo / 2, -0.04, 0);
    tampaCapo.rotation.z = -0.07;
    pivoCapo.add(tampaCapo);

    const blocoMotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.24, 0.56),
      matFreio
    );
    blocoMotor.position.set(cfg.hoodEndX + 0.52, yCintura - 0.14, 0);
    raiz.add(blocoMotor);
  }
  raiz.add(pivoCapo);

  // 7. Assinaturas aerodinâmicas e grades específicas de cada modelo
  if (cfg.aeroStyle === 'gt3-swan') {
    // Asa Swan-Neck elevada do Porsche 911 GT3
    const laminaAsa = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.035, cfg.width * 0.92),
      matCarbono
    );
    laminaAsa.position.set(cfg.tailX + 0.18, yCintura + 0.36, 0);
    laminaAsa.rotation.z = 0.08;
    [-0.36, 0.36].forEach((z) => {
      const suporte = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.03), matCarbono);
      suporte.position.set(cfg.tailX + 0.24, yCintura + 0.2, z);
      raiz.add(suporte);
    });
    raiz.add(laminaAsa);
  } else if (cfg.aeroStyle === 'svj-ala') {
    // Asa ALA 2.0 + coluna central do Aventador SVJ
    const laminaAsa = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.032, cfg.width * 0.96),
      matCarbono
    );
    laminaAsa.position.set(cfg.tailX + 0.14, yCintura + 0.3, 0);
    [-0.55, 0, 0.55].forEach((z) => {
      const pilar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.028), matCarbono);
      pilar.position.set(cfg.tailX + 0.2, yCintura + 0.16, z);
      raiz.add(pilar);
    });
    raiz.add(laminaAsa);
  } else if (cfg.aeroStyle === 'supra-ducktail') {
    const ducktail = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, cfg.width * 0.82),
      matPintura
    );
    ducktail.position.set(cfg.tailX + 0.1, yCintura + 0.08, 0);
    ducktail.rotation.z = -0.35;
    raiz.add(ducktail);
  } else if (cfg.aeroStyle === 'suv-4x4') {
    // Longarinas de teto + estribos laterais da Toyota SW4
    [-0.58, 0.58].forEach((z) => {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.05), matFreio);
      rack.position.set(-0.78, cfg.roofY + 0.08, z);
      raiz.add(rack);
    });
    [-meiaLargura + 0.02, meiaLargura - 0.02].forEach((z) => {
      const estribo = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.045, 0.14), matCarbono);
      estribo.position.set(0, yChao - 0.02, z);
      raiz.add(estribo);
    });
  } else if (cfg.aeroStyle === 'x6-fastback') {
    // Duplo rim iluminado BMW X6 Iconic Glow
    [-0.24, 0.24].forEach((z) => {
      const gradeRim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.36), matFarol);
      gradeRim.position.set(cfg.noseX + 0.05, yCintura * 0.72, z);
      raiz.add(gradeRim);
    });
  } else if (cfg.aeroStyle === 'amg-roadster') {
    // Grade Panamericana vertical AMG SL 63
    const gradeBase = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.96), matCarbono);
    gradeBase.position.set(cfg.noseX + 0.05, yCintura * 0.56, 0);
    raiz.add(gradeBase);
  } else if (cfg.aeroStyle === 'rs7-sportback') {
    // Grade Singleframe larga + ponteiras ovais RS 7
    const singleframe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 1.05), matCarbono);
    singleframe.position.set(cfg.noseX + 0.05, yCintura * 0.58, 0);
    raiz.add(singleframe);
  }

  // 8. Faróis dianteiros e lanternas traseiras em LED
  [-meiaLargura * 0.68, meiaLargura * 0.68].forEach((z) => {
    const farol = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.28), matFarol);
    farol.position.set(cfg.noseX - 0.04, yCintura * 0.76, z);
    raiz.add(farol);
  });

  const barraTraseira = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.055, cfg.width * 0.84),
    matLanterna
  );
  barraTraseira.position.set(cfg.tailX - 0.04, yCintura * 0.82, 0);
  raiz.add(barraTraseira);

  // Feixes luminosos reais projetados no chão quando os faróis estão acesos
  const spotEsq = new THREE.SpotLight(0xeef5ff, 3.2, 9, 0.48, 0.65, 1.4);
  spotEsq.position.set(cfg.noseX, yCintura * 0.75, -0.55);
  spotEsq.target.position.set(cfg.noseX + 4.5, 0, -0.65);
  raiz.add(spotEsq, spotEsq.target);

  const spotDir = new THREE.SpotLight(0xeef5ff, 3.2, 9, 0.48, 0.65, 1.4);
  spotDir.position.set(cfg.noseX, yCintura * 0.75, 0.55);
  spotDir.target.position.set(cfg.noseX + 4.5, 0, 0.65);
  raiz.add(spotDir, spotDir.target);

  // 9. As 4 rodas montadas exatamente nos eixos do veículo
  const rodas = [];
  const posicoesRodas = [
    { x: eixoDiantX, z: meiaLargura - cfg.wheelWidth * 0.42, dir: true },
    { x: eixoDiantX, z: -(meiaLargura - cfg.wheelWidth * 0.42), dir: false },
    { x: eixoTrasX, z: meiaLargura - cfg.wheelWidth * 0.42, dir: true },
    { x: eixoTrasX, z: -(meiaLargura - cfg.wheelWidth * 0.42), dir: false },
  ];

  posicoesRodas.forEach((p) => {
    const roda = criarRodaDetalhada(
      cfg.wheelRadius,
      cfg.wheelWidth,
      matRoda,
      matPneu,
      matFreio,
      matPinca,
      p.dir
    );
    roda.position.set(p.x, cfg.wheelRadius, p.z);
    rodas.push(roda);
    raiz.add(roda);
  });

  return {
    root: raiz,
    doorType: cfg.doorType,
    enginePos: cfg.enginePos,
    paintMaterials: [matPintura],
    wheelMaterials: [matRoda],
    headlightMaterials: [matFarol],
    taillightMaterials: [matLanterna],
    headlightSpots: [spotEsq, spotDir],
    leftDoorPivot: pivoPortaEsq,
    rightDoorPivot: pivoPortaDir,
    hoodPivot: pivoCapo,
    wheels: rodas,
  };
}

/**
 * Prepara e normaliza qualquer modelo .glb real (Sketchfab / Blender) para usar
 * os mesmos controles de pintura, rodas, luzes e portas do estúdio.
 */
export function prepararModeloGLB(gltfCena, corHex, rodaHex, acabamento) {
  const wrapper = new THREE.Group();
  wrapper.add(gltfCena);

  // Normaliza escala (~4.6m) e alinha o eixo longitudinal com X
  const caixaInicial = new THREE.Box3().setFromObject(gltfCena);
  const tamInicial = new THREE.Vector3();
  caixaInicial.getSize(tamInicial);

  if (tamInicial.z > tamInicial.x) {
    gltfCena.rotation.y = Math.PI / 2;
  }

  const caixaRot = new THREE.Box3().setFromObject(gltfCena);
  const tam = new THREE.Vector3();
  const centro = new THREE.Vector3();
  caixaRot.getSize(tam);
  caixaRot.getCenter(centro);

  const maiorDimensao = Math.max(tam.x, tam.z, 0.001);
  const escala = 4.65 / maiorDimensao;
  gltfCena.scale.multiplyScalar(escala);

  const caixaFinal = new THREE.Box3().setFromObject(gltfCena);
  const centroFinal = new THREE.Vector3();
  caixaFinal.getCenter(centroFinal);

  gltfCena.position.x -= centroFinal.x;
  gltfCena.position.z -= centroFinal.z;
  gltfCena.position.y -= caixaFinal.min.y;

  const paintMaterials = [];
  const wheelMaterials = [];
  const candidatosMaiores = [];
  let leftDoorPivot = null;
  let rightDoorPivot = null;
  let hoodPivot = null;

  const PALAVRAS_PINTURA = ['paint', 'carpaint', 'body', 'exterior', 'coat', 'shell', 'carrosserie', 'carroceria'];
  const PALAVRAS_RODA = ['rim', 'wheel', 'alloy', 'roda'];
  const PALAVRAS_IGNORAR = ['glass', 'window', 'tire', 'tyre', 'rubber', 'interior', 'seat', 'light', 'lamp', 'chrome', 'carbon', 'brake', 'shadow', 'plate'];

  gltfCena.traverse((obj) => {
    const nomeNo = (obj.name || '').toLowerCase();

    if (!leftDoorPivot && (nomeNo.includes('door_l') || nomeNo.includes('door_fl') || nomeNo.includes('left_door'))) {
      leftDoorPivot = obj;
    }
    if (!rightDoorPivot && (nomeNo.includes('door_r') || nomeNo.includes('door_fr') || nomeNo.includes('right_door'))) {
      rightDoorPivot = obj;
    }
    if (!hoodPivot && (nomeNo.includes('hood') || nomeNo.includes('bonnet') || nomeNo.includes('engine_lid'))) {
      hoodPivot = obj;
    }

    if (!obj.isMesh || !obj.material) return;

    const listaMats = Array.isArray(obj.material) ? obj.material : [obj.material];
    listaMats.forEach((mat) => {
      const textoBusca = `${mat.name || ''} ${obj.name || ''}`.toLowerCase();
      const ignorado = PALAVRAS_IGNORAR.some((p) => textoBusca.includes(p));

      if (PALAVRAS_RODA.some((p) => textoBusca.includes(p)) && !textoBusca.includes('tire')) {
        if (!wheelMaterials.includes(mat)) wheelMaterials.push(mat);
      } else if (!ignorado && PALAVRAS_PINTURA.some((p) => textoBusca.includes(p))) {
        if (!paintMaterials.includes(mat)) paintMaterials.push(mat);
      } else if (!ignorado && !mat.transparent) {
        candidatosMaiores.push(mat);
      }
    });
  });

  if (paintMaterials.length === 0 && candidatosMaiores.length > 0) {
    paintMaterials.push(candidatosMaiores[0]);
  }

  // Converte materiais de pintura detectados para MeshPhysicalMaterial com verniz automotivo
  const materiaisConvertidos = paintMaterials.map((matAntigo) => {
    const novoMat = new THREE.MeshPhysicalMaterial({
      color: corHex || '#d5001c',
      map: matAntigo.map || null,
      normalMap: matAntigo.normalMap || null,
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

    return novoMat;
  });

  wheelMaterials.forEach((m) => {
    if (m.color && rodaHex) m.color.set(rodaHex);
  });

  return {
    root: wrapper,
    doorType: 'standard',
    enginePos: 'front',
    paintMaterials: materiaisConvertidos,
    wheelMaterials,
    headlightMaterials: [],
    taillightMaterials: [],
    headlightSpots: [],
    leftDoorPivot,
    rightDoorPivot,
    hoodPivot,
    wheels: [],
  };
}