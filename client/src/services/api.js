const API_BASE = import.meta.env.VITE_API_URL || '/api';
const BASE_URL = import.meta.env.BASE_URL || '/';
const MODO_ESTATICO = import.meta.env.VITE_STATIC_API === 'true';
const CHAVE_STORAGE_CONFIGS = 'velocity_saved_configurations_v1';

let cacheVeiculosEstaticos = null;
let cacheMarcasEstaticas = null;

function prefixarBase(url) {
  if (!url || typeof url !== 'string') return url;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const limpa = url.replace(/^\/+/, '');
  const baseNormalizada = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  return `${baseNormalizada}${limpa}`;
}

function normalizarAssetsVeiculo(veiculo) {
  if (!veiculo?.assets) return veiculo;
  const a = veiculo.assets;
  return {
    ...veiculo,
    assets: {
      ...a,
      basePath: prefixarBase(a.basePath),
      heroImage: prefixarBase(a.heroImage),
      cardImage: prefixarBase(a.cardImage),
      profileImage: prefixarBase(a.profileImage),
      frontImage: prefixarBase(a.frontImage),
      rearImage: prefixarBase(a.rearImage),
      engineAudio: prefixarBase(a.engineAudio),
      model3d: prefixarBase(a.model3d),
      gallery: Array.isArray(a.gallery) ? a.gallery.map(prefixarBase) : [],
    },
  };
}

async function requisitarJson(url, opcoes = {}) {
  const resposta = await fetch(url, opcoes);

  if (!resposta.ok) {
    let mensagem = `Erro HTTP ${resposta.status}`;
    try {
      const corpo = await resposta.json();
      if (corpo?.error) mensagem = corpo.error;
    } catch {
      // Mantém mensagem padrão com código HTTP
    }
    throw new Error(mensagem);
  }

  return resposta.json();
}

async function carregarMarcasEstaticas() {
  if (!cacheMarcasEstaticas) {
    cacheMarcasEstaticas = await requisitarJson(
      prefixarBase('static-api/brands.json')
    );
  }
  return cacheMarcasEstaticas;
}

async function carregarVeiculosEstaticos() {
  if (!cacheVeiculosEstaticos) {
    const lista = await requisitarJson(
      prefixarBase('static-api/vehicles.json')
    );
    cacheVeiculosEstaticos = Array.isArray(lista)
      ? lista.map(normalizarAssetsVeiculo)
      : [];
  }
  return cacheVeiculosEstaticos;
}

function lerConfigsLocais() {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE_CONFIGS);
    const lista = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

function gravarConfigsLocais(lista) {
  try {
    localStorage.setItem(CHAVE_STORAGE_CONFIGS, JSON.stringify(lista));
  } catch {
    // Ignora bloqueio de localStorage
  }
}

function gerarVelocityCodeLocal(veiculo) {
  const base =
    String(veiculo.heroBadge || veiculo.name || 'CAR')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'SPEC';
  const bytes = new Uint8Array(2);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    bytes[0] = Math.floor(Math.random() * 256);
    bytes[1] = Math.floor(Math.random() * 256);
  }
  const sufixo = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `VEL-${base}-${sufixo}`;
}

export async function buscarMarcas() {
  if (MODO_ESTATICO) return carregarMarcasEstaticas();
  return requisitarJson(`${API_BASE}/brands`);
}

export async function buscarVeiculos(marcaSlug = '') {
  if (MODO_ESTATICO) {
    const todos = await carregarVeiculosEstaticos();
    return marcaSlug
      ? todos.filter((item) => item.brandSlug === marcaSlug.toLowerCase())
      : todos;
  }
  const sufixo = marcaSlug ? `?brand=${encodeURIComponent(marcaSlug)}` : '';
  return requisitarJson(`${API_BASE}/vehicles${sufixo}`);
}

export async function buscarVeiculoPorSlug(slug) {
  if (MODO_ESTATICO) {
    const todos = await carregarVeiculosEstaticos();
    const encontrado = todos.find(
      (item) => item.slug === String(slug || '').toLowerCase()
    );
    if (!encontrado) {
      throw new Error('Veículo não encontrado na coleção da Velocity.');
    }
    return encontrado;
  }
  return requisitarJson(`${API_BASE}/vehicles/${encodeURIComponent(slug)}`);
}

export async function enviarAssetVeiculo(slug, slot, arquivo) {
  if (MODO_ESTATICO) {
    throw new Error(
      'O envio direto de arquivos para o disco está disponível apenas no servidor local (localhost:3000).'
    );
  }

  const nome = arquivo?.name || 'model.glb';
  const pontoIdx = nome.lastIndexOf('.');
  const extensao = pontoIdx >= 0 ? nome.slice(pontoIdx).toLowerCase() : '.glb';
  const bytes = await arquivo.arrayBuffer();

  const url = `${API_BASE}/vehicles/${encodeURIComponent(slug)}/asset?slot=${encodeURIComponent(slot)}`;
  return requisitarJson(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'x-file-ext': extensao,
    },
    body: bytes,
  });
}

export async function listarConfiguracoes(vehicleSlug = '') {
  if (MODO_ESTATICO) {
    const lista = lerConfigsLocais();
    return vehicleSlug
      ? lista.filter(
          (item) => item.vehicleSlug === String(vehicleSlug).toLowerCase()
        )
      : lista;
  }

  const query = vehicleSlug
    ? `?vehicleSlug=${encodeURIComponent(vehicleSlug)}`
    : '';
  return requisitarJson(`${API_BASE}/configurations${query}`);
}

export async function buscarConfiguracaoPorCodigo(codigo) {
  if (MODO_ESTATICO) {
    const alvo = String(codigo || '').trim().toUpperCase();
    const encontrada = lerConfigsLocais().find(
      (item) => item.code?.toUpperCase() === alvo || item.id === codigo
    );
    if (!encontrada) {
      throw new Error('Código de configuração não encontrado neste navegador.');
    }
    return encontrada;
  }

  return requisitarJson(
    `${API_BASE}/configurations/${encodeURIComponent(codigo.trim())}`
  );
}

export async function salvarConfiguracao(dados) {
  if (MODO_ESTATICO) {
    const { vehicleSlug, colorId, wheelId, customLabel } = dados || {};
    if (!vehicleSlug) {
      throw new Error('Informe o veículo para salvar a configuração.');
    }

    const todos = await carregarVeiculosEstaticos();
    const veiculo = todos.find(
      (v) => v.slug === String(vehicleSlug).toLowerCase()
    );
    if (!veiculo) {
      throw new Error('Veículo inválido para configuração.');
    }

    const cor =
      (veiculo.colors || []).find((c) => c.id === colorId) ||
      veiculo.colors?.[0] ||
      null;
    const roda =
      (veiculo.wheels || []).find((w) => w.id === wheelId) ||
      veiculo.wheels?.[0] ||
      null;

    const atuais = lerConfigsLocais();
    let code = gerarVelocityCodeLocal(veiculo);
    while (atuais.some((item) => item.code === code)) {
      code = gerarVelocityCodeLocal(veiculo);
    }

    const tituloLimpo = String(customLabel || '').trim().slice(0, 48);
    const id = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const novaConfig = {
      id,
      code,
      customLabel: tituloLimpo || `${veiculo.name} Specification`,
      vehicleSlug: veiculo.slug,
      brandSlug: veiculo.brandSlug,
      brandName: veiculo.brandName,
      vehicleName: veiculo.name,
      generation: veiculo.generation,
      colorId: cor?.id || null,
      colorName: cor?.name || 'OEM Paint',
      colorHex: cor?.hex || '#d5001c',
      colorFinish: cor?.finish || 'Metallic',
      wheelId: roda?.id || null,
      wheelName: roda?.name || 'OEM Wheel',
      wheelHex: roda?.hex || '#cfd4d9',
      wheelSize: roda?.size || '20"',
      powerCv: veiculo.telemetry?.powerCv || null,
      createdAt: new Date().toISOString(),
    };

    const atualizadas = [novaConfig, ...atuais].slice(0, 50);
    gravarConfigsLocais(atualizadas);
    return novaConfig;
  }

  return requisitarJson(`${API_BASE}/configurations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dados),
  });
}

export async function excluirConfiguracao(idOuCodigo) {
  if (MODO_ESTATICO) {
    const chave = String(idOuCodigo || '').trim();
    const atuais = lerConfigsLocais();
    const filtradas = atuais.filter(
      (item) =>
        item.id !== chave && item.code?.toUpperCase() !== chave.toUpperCase()
    );
    gravarConfigsLocais(filtradas);
    return {
      removed: atuais.length - filtradas.length,
      configurations: filtradas,
    };
  }

  return requisitarJson(
    `${API_BASE}/configurations/${encodeURIComponent(idOuCodigo)}`,
    {
      method: 'DELETE',
    }
  );
}
