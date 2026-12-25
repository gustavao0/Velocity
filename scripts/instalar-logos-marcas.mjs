import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const RAIZ = process.cwd();
const PASTA_BRANDS = path.join(RAIZ, 'client/public/media/brands');

const HEADERS = {
  'User-Agent':
    'VelocityAutomotiveShowroom/3.2 (http://localhost:3000; portfolio project)',
};

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const LOGOS_OFICIAIS = [
  {
    slug: 'porsche',
    nome: 'Porsche',
    fontes: [
      { wiki: 'en.wikipedia.org', title: 'File:Porsche_crest.svg' },
      { wiki: 'de.wikipedia.org', title: 'File:Porsche_Wappen.svg' },
      { wiki: 'en.wikipedia.org', search: 'Porsche crest' },
    ],
  },
  {
    slug: 'ferrari',
    nome: 'Ferrari (Scuderia Shield)',
    fontes: [
      { wiki: 'en.wikipedia.org', title: 'File:Scuderia_Ferrari_Logo.svg' },
      { wiki: 'it.wikipedia.org', title: 'File:Scuderia_Ferrari_Logo.svg' },
      { wiki: 'commons.wikimedia.org', title: 'File:Scuderia_Ferrari_Logo.svg' },
      { wiki: 'en.wikipedia.org', search: 'Scuderia Ferrari Logo' },
    ],
  },
  {
    slug: 'lamborghini',
    nome: 'Lamborghini (Bull Shield)',
    fontes: [
      { wiki: 'en.wikipedia.org', title: 'File:Lamborghini_Logo.svg' },
      { wiki: 'it.wikipedia.org', title: 'File:Lamborghini_Logo.svg' },
      { wiki: 'commons.wikimedia.org', title: 'File:Lamborghini_Logo.svg' },
      { wiki: 'en.wikipedia.org', search: 'Lamborghini Logo' },
    ],
  },
  {
    slug: 'toyota',
    nome: 'Toyota (3D Emblem)',
    fontes: [
      { wiki: 'commons.wikimedia.org', title: 'File:Toyota_EU.svg' },
      { wiki: 'commons.wikimedia.org', title: 'File:Toyota_carlogo.svg' },
      { wiki: 'en.wikipedia.org', title: 'File:Toyota_carlogo.svg' },
    ],
  },
  {
    slug: 'bmw',
    nome: 'BMW (Roundel)',
    fontes: [
      { wiki: 'commons.wikimedia.org', title: 'File:BMW.svg' },
      { wiki: 'en.wikipedia.org', title: 'File:BMW.svg' },
    ],
  },
  {
    slug: 'mercedes-amg',
    nome: 'Mercedes-Benz (3D Star)',
    fontes: [
      { wiki: 'commons.wikimedia.org', title: 'File:Mercedes-Logo.svg' },
      { wiki: 'commons.wikimedia.org', title: 'File:Mercedes-Benz_Star_2022.svg' },
      { wiki: 'en.wikipedia.org', title: 'File:Mercedes-Logo.svg' },
    ],
  },
  {
    slug: 'audi',
    nome: 'Audi (3D Four Rings)',
    fontes: [
      { wiki: 'commons.wikimedia.org', title: 'File:Audi_logo_detail.svg' },
      { wiki: 'commons.wikimedia.org', title: 'File:Audi-Logo_2016.svg' },
      { wiki: 'en.wikipedia.org', title: 'File:Audi-Logo_2016.svg' },
    ],
  },
];

async function resolverThumbPng({ wiki, title, search }) {
  const params = title
    ? new URLSearchParams({
        action: 'query',
        titles: title,
        redirects: '1',
        prop: 'imageinfo',
        iiprop: 'url|mime',
        iiurlwidth: '320',
        format: 'json',
      })
    : new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrnamespace: '6',
        gsrlimit: '5',
        gsrsearch: `${search} filetype:drawing`,
        prop: 'imageinfo',
        iiprop: 'url|mime',
        iiurlwidth: '320',
        format: 'json',
      });

  const urlApi = `https://${wiki}/w/api.php?${params.toString()}`;
  const resp = await fetch(urlApi, { headers: HEADERS });
  if (!resp.ok) return null;

  const dados = await resp.json();
  const paginas = dados?.query?.pages ? Object.values(dados.query.pages) : [];
  for (const p of paginas) {
    const info = p?.imageinfo?.[0];
    const candidato = info?.thumburl || info?.url;
    if (candidato && candidato.toLowerCase().includes('.png')) {
      return candidato;
    }
  }
  return null;
}

async function baixarPngValido(url) {
  for (let t = 0; t < 2; t += 1) {
    try {
      const resp = await fetch(url, { headers: HEADERS });
      if (resp.status === 429 || resp.status === 503) {
        await esperar(1000);
        continue;
      }
      if (!resp.ok) return null;
      const buf = Buffer.from(await resp.arrayBuffer());
      const ehPng =
        buf.length > 1000 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47;
      if (ehPng) return buf;
    } catch {
      await esperar(400);
    }
  }
  return null;
}

async function instalarEmblemas() {
  await mkdir(PASTA_BRANDS, { recursive: true });
  console.log('Baixando os 7 emblemas oficiais sem fundo (PNG transparente 320px)...\n');

  for (const marca of LOGOS_OFICIAIS) {
    let salvo = false;
    for (const fonte of marca.fontes) {
      const thumbUrl = await resolverThumbPng(fonte).catch(() => null);
      if (!thumbUrl) continue;

      const pngBuffer = await baixarPngValido(thumbUrl);
      if (!pngBuffer) continue;

      await writeFile(path.join(PASTA_BRANDS, `${marca.slug}.png`), pngBuffer);
      console.log(
        `  [OK] ${marca.nome.padEnd(28)} -> /media/brands/${marca.slug}.png (${Math.round(
          pngBuffer.length / 1024
        )} KB)`
      );
      salvo = true;
      break;
    }

    if (!salvo) {
      console.log(`  [AVISO] ${marca.nome}: usando fallback vetorial embutido.`);
    }
    await esperar(220);
  }
}

async function atualizarFiltrosHomeEColecao() {
  // 1. Home.jsx — remove o nome escrito ao lado do logo nos 7 botões de marca
  const arqHome = path.join(RAIZ, 'client/src/pages/Home.jsx');
  let homeJsx = await readFile(arqHome, 'utf8');
  const padraoHome =
    /\{marcas\.map\(\(marca\)\s*=>\s*\(\s*<button[\s\S]*?onClick=\{\(\)\s*=>\s*setMarcaAtiva\(marca\.slug\)\}\s*>[\s\S]*?<\/button>\s*\)\)\}/;

  const novoBlocoHome = `{marcas.map((marca) => (
                <button
                  key={marca.slug}
                  type="button"
                  title={marca.name}
                  aria-label={marca.name}
                  className={\`ph-brand-chip is-logo-only \${
                    marcaAtiva === marca.slug ? 'is-active' : ''
                  }\`}
                  onClick={() => setMarcaAtiva(marca.slug)}
                >
                  <BrandLogo
                    slug={marca.slug}
                    size={30}
                    className="ph-brand-chip-logo"
                  />
                </button>
              ))}`;

  if (padraoHome.test(homeJsx)) {
    homeJsx = homeJsx.replace(padraoHome, novoBlocoHome);
    await writeFile(arqHome, homeJsx, 'utf8');
    console.log('\n[OK] Home.jsx atualizado: botoes de filtro exibindo apenas os logos sem fundo.');
  }

  // 2. Collection.jsx — remove o nome escrito ao lado do logo nos 7 botões de marca
  const arqCol = path.join(RAIZ, 'client/src/pages/Collection.jsx');
  let colJsx = await readFile(arqCol, 'utf8');
  const padraoCol =
    /\{marcas\.map\(\(marca\)\s*=>\s*\(\s*<button[\s\S]*?onClick=\{\(\)\s*=>\s*setMarcaAtiva\(marca\.slug\)\}\s*>[\s\S]*?<\/button>\s*\)\)\}/;

  const novoBlocoCol = `{marcas.map((marca) => (
              <button
                key={marca.slug}
                type="button"
                title={marca.name}
                aria-label={marca.name}
                className={\`p-filter-pill is-logo-only \${
                  marcaAtiva === marca.slug ? 'is-active' : ''
                }\`}
                aria-pressed={marcaAtiva === marca.slug}
                onClick={() => setMarcaAtiva(marca.slug)}
              >
                <BrandLogo
                  slug={marca.slug}
                  size={29}
                  className="p-filter-brand-logo"
                />
              </button>
            ))}`;

  if (padraoCol.test(colJsx)) {
    colJsx = colJsx.replace(padraoCol, novoBlocoCol);
    await writeFile(arqCol, colJsx, 'utf8');
    console.log('[OK] Collection.jsx atualizado: botoes de filtro exibindo apenas os logos sem fundo.');
  }

  // 3. Home.css — dimensionamento equilibrado dos botões com logo puro
  const arqHomeCss = path.join(RAIZ, 'client/src/pages/Home.css');
  let homeCss = await readFile(arqHomeCss, 'utf8');
  if (!homeCss.includes('.ph-brand-chip.is-logo-only')) {
    homeCss += `
/* Botões de filtro apenas com o emblema oficial sem fundo */
.ph-brand-chip {
  min-height: 48px;
}

.ph-brand-chip.is-logo-only {
  min-width: 78px;
  height: 48px;
  padding: 0 1.05rem;
  justify-content: center;
  border-radius: 8px;
  background-color: #ffffff;
  border: 1.5px solid rgba(14, 15, 18, 0.14);
  box-shadow: 0 4px 12px rgba(10, 12, 16, 0.04);
}

.ph-brand-chip.is-logo-only:hover {
  border-color: rgba(14, 15, 18, 0.45);
  box-shadow: 0 8px 18px rgba(10, 12, 16, 0.09);
  transform: translateY(-2px);
}

.ph-brand-chip.is-logo-only.is-active {
  background-color: #ffffff;
  color: #0e0f12;
  border-color: #0e0f12;
  box-shadow: 0 0 0 1.5px #0e0f12, 0 10px 22px rgba(10, 12, 16, 0.14);
  transform: translateY(-2px);
}
`;
    await writeFile(arqHomeCss, homeCss, 'utf8');
    console.log('[OK] Home.css atualizado para os novos botoes de emblemas.');
  }

  // 4. Collection.css — contraste limpo dos emblemas sem fundo no cabeçalho escuro
  const arqColCss = path.join(RAIZ, 'client/src/pages/Collection.css');
  let colCss = await readFile(arqColCss, 'utf8');
  if (!colCss.includes('.p-filter-pill.is-logo-only')) {
    colCss += `
/* Botões de filtro apenas com o emblema oficial sem fundo */
.p-filter-pill {
  min-height: 46px;
}

.p-filter-pill.is-logo-only {
  min-width: 74px;
  height: 46px;
  padding: 0 1rem;
  justify-content: center;
  border-radius: 8px;
  background-color: rgba(255, 255, 255, 0.92);
  border: 1.5px solid rgba(255, 255, 255, 0.25);
  color: #0e0f12;
}

.p-filter-pill.is-logo-only:hover {
  background-color: #ffffff;
  border-color: #ffffff;
  transform: translateY(-2px);
}

.p-filter-pill.is-logo-only.is-active {
  background-color: #ffffff;
  color: #0e0f12;
  border-color: #ffffff;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.42), 0 10px 24px rgba(0, 0, 0, 0.35);
  transform: translateY(-2px);
}
`;
    await writeFile(arqColCss, colCss, 'utf8');
    console.log('[OK] Collection.css atualizado para os novos botoes de emblemas.');
  }
}

async function main() {
  await instalarEmblemas();
  await atualizarFiltrosHomeEColecao();
}

main();
