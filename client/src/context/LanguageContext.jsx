import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const LanguageContext = createContext(null);

const TRADUCOES_TERMOS = {
  'Esportivo de Pista': 'Track Sports Car',
  'Gran Turismo V12 Spider': 'V12 Spider Grand Tourer',
  'Superesportivo V12': 'V12 Supercar',
  'SUV Utilitário 4x4': '4x4 Executive SUV',
  'Cupê Esportivo': 'Sports Coupé',
  'SUV Coupé': 'Luxury SUV Coupé',
  'Roadster Esportivo': 'Performance Roadster',
  'Sportback de Alta Performance': 'High-Performance Sportback',
  'Tração Traseira (RWD)': 'Rear-Wheel Drive (RWD)',
  'Tração Integral (AWD Haldex IV)': 'All-Wheel Drive (AWD Haldex IV)',
  'Tração 4x4 com Reduzida': '4WD with Low-Range Transfer Case',
  'Tração Integral (M xDrive)': 'All-Wheel Drive (M xDrive)',
  'Tração Integral Variável (4MATIC+)': 'Variable All-Wheel Drive (4MATIC+)',
  'Tração Integral Permanente (quattro)': 'Permanent All-Wheel Drive (quattro)',
  'Sólido Esportivo': 'Sport Solid',
  'Sólido Clássico': 'Classic Solid',
  'Sólido Histórico': 'Heritage Solid',
  'Sólido Especial': 'Special Solid',
  'Sólido GR': 'GR Solid',
  'Sólido Ícone RS': 'RS Icon Solid',
  'Metálico': 'Metallic',
  'Metálico Especial': 'Special Metallic',
  'Metálico M': 'M Metallic',
  'Metálico RS': 'RS Metallic',
  'Perolizado': 'Pearl Effect',
  'Perolizado Bicolor': 'Two-Tone Pearl',
  'Tricamada': 'Triple-Layer',
  'Especial PTS': 'Paint to Sample (PTS)',
  'Fosco Magno': 'Magno Matte',
  'Acetinado Ad Personam': 'Ad Personam Satin',
  'Exterior': 'Exterior',
  'Chassi & Dinâmica': 'Chassis & Dynamics',
  'Cockpit': 'Cockpit',
};

const DOSSIE_VEICULOS_EN = {
  'porsche-911-gt3': {
    tagline: 'Active track DRS aerodynamics homologated for the road.',
    summary:
      'Powered by a 525 hp naturally aspirated 4.0-liter flat-six screaming to 9,000 rpm, Swan-Neck DRS rear wing and 860 kg of downforce, the 911 GT3 RS (992) delivers pure motorsport engineering.',
    soundCharacter:
      'Progressive metallic timbre with six individual throttle bodies derived directly from the 911 GT3 Cup race car.',
  },
  'ferrari-812-gts': {
    tagline: 'The symphony of Maranello’s naturally aspirated V12 under open skies.',
    summary:
      'Marking Ferrari’s historic return to series-production front-mounted V12 spiders after fifty years, delivering 800 hp to the rear axle at 8,900 rpm.',
    soundCharacter:
      'Unmistakable high-pitched V12 harmonics through equal-length 6-into-1 exhaust headers engineered for open-top acoustics.',
  },
  'lamborghini-aventador-svj': {
    tagline: 'Active aerodynamic supremacy and raw naturally aspirated V12 fury.',
    summary:
      'The pinnacle of the Super Veloce Jota lineage: carbon-fiber monocoque, ALA 2.0 active aero vectoring and 770 hp distributed across all four wheels.',
    soundCharacter:
      'Visceral low-backpressure V12 roar exiting through dual high-mounted tailpipes inches from the cylinder heads.',
  },
  'toyota-sw4': {
    tagline: 'Executive presence and body-on-frame toughness ready for any terrain.',
    summary:
      'The Diamond specification combines two-tone executive refinement with a 204 hp 2.8L turbodiesel powertrain, 4x4 low-range gearing and rear differential lock.',
    soundCharacter:
      'Deep low-end diesel torque pulse accompanied by the signature variable-geometry turbocharger whistle.',
  },
  'toyota-gr-supra': {
    tagline: 'Golden-ratio short wheelbase and pure 50:50 rear-drive balance.',
    summary:
      'Developed by Toyota Gazoo Racing with a long-hood, short-deck silhouette, ultra-low center of gravity and a twin-scroll turbocharged inline-six.',
    soundCharacter:
      'Silky crescendo of a turbocharged straight-six punctuated by crisp ignition burbles on Sport downshifts.',
  },
  'bmw-x6': {
    tagline: 'The pioneering SUV Coupé silhouette propelled by M TwinPower V8 force.',
    summary:
      'Combining an unmistakable fastback stance, illuminated Iconic Glow kidney grille and a 530 hp 4.4-liter V8 engineered by BMW M.',
    soundCharacter:
      'Rich cross-bank V8 bass rumble channeled through a quad-outlet M Sport active exhaust system.',
  },
  'mercedes-amg-sl-63': {
    tagline: 'The Sport Leicht legend re-engineered from the ground up in Affalterbach.',
    summary:
      'Built entirely by Mercedes-AMG on a bespoke aluminum spaceframe, featuring a classic Z-fold fabric soft top, variable 4MATIC+ and a handcrafted V8.',
    soundCharacter:
      'Signature AMG V8 thunder with active exhaust flaps shifting from refined grand-touring cruise to Race-mode crackles.',
  },
  'audi-rs-7': {
    tagline: 'Sculpted widebody shoulders, quattro precision and twin-turbo V8 devastation.',
    summary:
      'Audi Sport’s four-door gran turismo stretches 40 mm wider than the standard body, unleashing 630 hp and 850 Nm across all four wheels.',
    soundCharacter:
      'Velvety eight-cylinder V8 pulse unleashed through signature oval RS Sport tailpipes.',
  },
};

function traduzirTextoTecnico(texto = '') {
  if (!texto) return texto;
  if (TRADUCOES_TERMOS[texto]) return TRADUCOES_TERMOS[texto];

  return texto
    .replace('Aspirado', 'Naturally Aspirated')
    .replace('Dupla Embreagem', 'Dual-Clutch')
    .replace('Automatizada', 'Automated')
    .replace('Automática Sequencial', 'Sequential Automatic')
    .replace('de 7 marchas', '7-speed')
    .replace('de 8 marchas', '8-speed')
    .replace('de 9 marchas', '9-speed')
    .replace('de 6 marchas', '6-speed')
    .replace('Manual GT', 'GT Manual')
    .replace('em linha', 'Inline')
    .replace('cilindros', 'cylinders')
    .replace('Forjada', 'Forged')
    .replace('Liga Leve', 'Alloy')
    .replace('Diamantada', 'Diamond-Cut')
    .replace('Preto Brilhante', 'Gloss Black')
    .replace('Preto Acetinado', 'Satin Black')
    .replace('Fosco', 'Matte');
}

export function LanguageProvider({ children }) {
  const [idioma, setIdioma] = useState(() => {
    try {
      const salvo = localStorage.getItem('velocity_lang');
      return salvo === 'en' ? 'en' : 'pt';
    } catch {
      return 'pt';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('velocity_lang', idioma);
    } catch {
      // Ignora caso o navegador bloqueie storage
    }
    document.documentElement.setAttribute('lang', idioma === 'en' ? 'en' : 'pt-BR');
  }, [idioma]);

  const valor = useMemo(() => {
    const ehIngles = idioma === 'en';

    function tx(pt, en) {
      return ehIngles ? en : pt;
    }

    function traduzirVeiculo(veiculo) {
      if (!veiculo || !ehIngles) return veiculo;
      const extra = DOSSIE_VEICULOS_EN[veiculo.slug] || {};

      return {
        ...veiculo,
        category: traduzirTextoTecnico(veiculo.category),
        engine: traduzirTextoTecnico(veiculo.engine),
        transmission: traduzirTextoTecnico(veiculo.transmission),
        drivetrain: traduzirTextoTecnico(veiculo.drivetrain),
        tagline: extra.tagline || veiculo.tagline,
        summary: extra.summary || veiculo.summary,
        colors: (veiculo.colors || []).map((c) => ({
          ...c,
          finish: traduzirTextoTecnico(c.finish),
        })),
        wheels: (veiculo.wheels || []).map((w) => ({
          ...w,
          name: traduzirTextoTecnico(w.name),
        })),
        technicalTabs: (veiculo.technicalTabs || []).map((tab) => ({
          ...tab,
          label: traduzirTextoTecnico(tab.label),
          title: tab.titleEn || tab.title,
          description: tab.descriptionEn || tab.description,
          metricLabel: tab.metricLabelEn || tab.metricLabel,
        })),
        highlights: (veiculo.highlights || []).map((h) => ({
          ...h,
          tag: h.tagEn || h.tag,
          title: h.titleEn || h.title,
          description: h.descriptionEn || h.description,
        })),
        soundProfile: veiculo.soundProfile
          ? {
              ...veiculo.soundProfile,
              architecture: traduzirTextoTecnico(veiculo.soundProfile.architecture),
              character: extra.soundCharacter || veiculo.soundProfile.character,
            }
          : veiculo.soundProfile,
      };
    }

    return {
      idioma,
      ehIngles,
      setIdioma,
      alternarIdioma: () => setIdioma((atual) => (atual === 'pt' ? 'en' : 'pt')),
      tx,
      traduzirVeiculo,
      traduzirTextoTecnico: (t) => (ehIngles ? traduzirTextoTecnico(t) : t),
    };
  }, [idioma]);

  return (
    <LanguageContext.Provider value={valor}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const contexto = useContext(LanguageContext);
  if (!contexto) {
    return {
      idioma: 'pt',
      ehIngles: false,
      setIdioma: () => {},
      alternarIdioma: () => {},
      tx: (pt) => pt,
      traduzirVeiculo: (v) => v,
      traduzirTextoTecnico: (t) => t,
    };
  }
  return contexto;
}