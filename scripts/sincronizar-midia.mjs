import { writeFile, access, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PASTA_MEDIA = path.resolve(__dirname, '../client/public/media');
const FORCAR = process.argv.includes('--force');

const CATALOGO_BUSCA = [
  { slug: 'porsche-911-gt3', nome: 'Porsche 911 GT3', buscas: ['"Porsche 992 GT3"', '"Porsche 911 GT3" 992'] },
  { slug: 'ferrari-812-gts', nome: 'Ferrari 812 GTS', buscas: ['"Ferrari 812 GTS"', '"Ferrari 812 Superfast"'] },
  { slug: 'lamborghini-aventador-svj', nome: 'Lamborghini Aventador SVJ', buscas: ['"Lamborghini Aventador SVJ"', '"Aventador SVJ"'] },
  { slug: 'toyota-sw4', nome: 'Toyota SW4', buscas: ['"Toyota Fortuner" 2021', '"Toyota Fortuner" SUV', '"Toyota SW4"'] },
  { slug: 'toyota-gr-supra', nome: 'Toyota GR Supra', buscas: ['"Toyota GR Supra"', '"Toyota Supra" A90'] },
  { slug: 'bmw-x6', nome: 'BMW X6', buscas: ['"BMW G06" X6', '"BMW X6" M50i', '"BMW X6"'] },
  { slug: 'mercedes-amg-sl-63', nome: 'Mercedes-AMG SL 63', buscas: ['"Mercedes-AMG SL 63"', '"Mercedes-AMG SL" R232'] },
  { slug: 'audi-rs-7', nome: 'Audi RS 7', buscas: ['"Audi RS 7" C8', '"Audi RS7" Sportback'] },
];

const PALAVRAS_EXCLUIDAS = ['logo', 'badge', 'emblem', 'interior', 'steering', 'wheel', 'engine', 'cockpit', 'seat'];

const HEADERS = {
  'User-Agent': 'VelocityAutomotivePortfolio/1.0 (https://localhost:5173; educational portfolio)',
};

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function arquivoExiste(caminho) {
  try {
    await access(caminho);
    return true;
  } catch {
    return false;
  }
}

async function buscarCandidatosWikimedia(termo) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '16',
    gsrsearch: `${termo} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '1600',
    format: 'json',
  });

  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const resposta = await fetch(url, { headers: HEADERS });

  if (!resposta.ok) return [];

  const dados = await resposta.json();
  const paginas = dados?.query?.pages ? Object.values(dados.query.pages) : [];

  return paginas
    .filter((pagina) => {
      const titulo = (pagina.title || '').toLowerCase();
      const info = pagina.imageinfo?.[0];
      if (!info) return false;

      const mimeValido = info.mime === 'image/jpeg' || info.mime === 'image/png' || info.mime === 'image/webp';
      const proporcaoHorizontal = info.width >= 1000 && info.width > info.height * 1.22;
      const semPalavraIndesejada = !PALAVRAS_EXCLUIDAS.some((p) => titulo.includes(p));

      return mimeValido && proporcaoHorizontal && semPalavraIndesejada;
    })
    .map((pagina) => pagina.imageinfo[0].thumburl || pagina.imageinfo[0].url)
    .filter(Boolean);
}

async function baixarArquivo(url, destino) {
  const resposta = await fetch(url, { headers: HEADERS });
  if (!resposta.ok) {
    throw new Error(`HTTP ${resposta.status}`);
  }
  const bytes = Buffer.from(await resposta.arrayBuffer());
  await writeFile(destino, bytes);
}

async function processarVeiculo(item, indice) {
  const pastaDestino = path.join(PASTA_MEDIA, item.slug);
  await mkdir(pastaDestino, { recursive: true });

  const alvos = ['card.jpg', 'gallery-1.jpg', 'gallery-2.jpg'];
  const caminhoCard = path.join(pastaDestino, 'card.jpg');

  if (!FORCAR && (await arquivoExiste(caminhoCard))) {
    console.log(`[${indice + 1}/8] ${item.nome}: card.jpg ja existe (mantido).`);
    return;
  }

  let urlsEncontradas = [];
  for (let i = 0; i < item.buscas.length; i += 1) {
    const lista = await buscarCandidatosWikimedia(item.buscas[i]);
    for (let j = 0; j < lista.length; j += 1) {
      if (!urlsEncontradas.includes(lista[j])) {
        urlsEncontradas.push(lista[j]);
      }
    }
    if (urlsEncontradas.length >= 3) break;
    await esperar(350);
  }

  if (urlsEncontradas.length === 0) {
    console.log(`[${indice + 1}/8] ${item.nome}: nenhuma imagem automatica encontrada.`);
    return;
  }

  let salvos = 0;
  for (let k = 0; k < alvos.length && k < urlsEncontradas.length; k += 1) {
    const destino = path.join(pastaDestino, alvos[k]);
    try {
      await baixarArquivo(urlsEncontradas[k], destino);
      salvos += 1;
    } catch {
      // Ignora falha individual e segue para a próxima foto
    }
  }

  console.log(`[${indice + 1}/8] ${item.nome}: ${salvos} foto(s) HD guardada(s) em public/media/${item.slug}/`);
}

async function executar() {
  console.log('Sincronizando fotografias HD iniciais dos 8 veiculos...\n');
  for (let i = 0; i < CATALOGO_BUSCA.length; i += 1) {
    await processarVeiculo(CATALOGO_BUSCA[i], i);
    await esperar(600);
  }
  console.log('\nSincronizacao concluida!');
}

executar();