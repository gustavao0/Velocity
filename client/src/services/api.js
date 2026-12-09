const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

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

export async function buscarMarcas() {
  return requisitarJson(`${API_BASE}/brands`);
}

export async function buscarVeiculos(marcaSlug = '') {
  const sufixo = marcaSlug ? `?brand=${encodeURIComponent(marcaSlug)}` : '';
  return requisitarJson(`${API_BASE}/vehicles${sufixo}`);
}

export async function buscarVeiculoPorSlug(slug) {
  return requisitarJson(`${API_BASE}/vehicles/${encodeURIComponent(slug)}`);
}

export async function enviarAssetVeiculo(slug, slot, arquivo) {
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
  const query = vehicleSlug
    ? `?vehicleSlug=${encodeURIComponent(vehicleSlug)}`
    : '';
  return requisitarJson(`${API_BASE}/configurations${query}`);
}

export async function buscarConfiguracaoPorCodigo(codigo) {
  return requisitarJson(
    `${API_BASE}/configurations/${encodeURIComponent(codigo.trim())}`
  );
}

export async function salvarConfiguracao(dados) {
  return requisitarJson(`${API_BASE}/configurations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dados),
  });
}

export async function excluirConfiguracao(idOuCodigo) {
  return requisitarJson(
    `${API_BASE}/configurations/${encodeURIComponent(idOuCodigo)}`,
    {
      method: 'DELETE',
    }
  );
}