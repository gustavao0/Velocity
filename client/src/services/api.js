const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Função auxiliar que faz a requisição HTTP e converte a resposta JSON
async function requisitar(caminho) {
  const resposta = await fetch(`${API_BASE_URL}${caminho}`);

  if (!resposta.ok) {
    throw new Error(`Erro HTTP: ${resposta.status}`);
  }

  return resposta.json();
}

export function buscarMarcas() {
  return requisitar('/brands');
}

export function buscarVeiculos(brandSlug = '') {
  const filtro = brandSlug ? `?brand=${encodeURIComponent(brandSlug)}` : '';
  return requisitar(`/vehicles${filtro}`);
}

export function buscarVeiculoPorSlug(slug) {
  return requisitar(`/vehicles/${encodeURIComponent(slug)}`);
}