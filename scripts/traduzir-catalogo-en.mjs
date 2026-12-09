import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ARQUIVO = path.resolve('server/src/data/vehicles.json');

const TRADUCOES_EN = {
  'porsche-911-gt3': {
    highlights: [
      {
        tagEn: 'Active Aerodynamics',
        titleEn: 'Swan-Neck rear wing with Formula 1-derived DRS',
        descriptionEn: 'Top-mounted pylons keep the underside airflow clean, generating up to 860 kg of total downforce at track speed while reducing drag on straights.'
      },
      {
        tagEn: 'Motorsport Flat-Six',
        titleEn: '4.0-liter naturally aspirated boxer screaming to 9,000 rpm',
        descriptionEn: 'Equipped with six individual throttle bodies and a rigid valvetrain derived directly from the 911 GT3 Cup race car.'
      },
      {
        tagEn: 'Front Double Wishbone',
        titleEn: 'Cup-derived double-wishbone front axle geometry',
        descriptionEn: 'Aero-profiled control arms increase front downforce and maintain constant camber stiffness under extreme lateral cornering loads.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'CFRP bodywork sculpted exclusively in the wind tunnel.',
        descriptionEn: 'Doors, front fenders, roof and ventilated central radiator hood are crafted in carbon-fiber reinforced plastic (CFRP) for maximum downforce and minimal mass.',
        metricLabelEn: 'Maximum aerodynamic downforce'
      },
      chassis: {
        titleEn: 'Steering-wheel adjustable compression, rebound and differential.',
        descriptionEn: 'Four rotary dials on the steering wheel allow real-time track tuning of PASM dampers, PTV+ rear differential lock and DRS activation.',
        metricLabelEn: 'Unladen DIN curb weight'
      },
      cockpit: {
        titleEn: 'Race-focused ergonomics with Track Screen telemetry mode.',
        descriptionEn: 'At the press of a button, the side displays collapse to show only tire pressures, oil/water temperatures and sequential shift lights up to 9,000 rpm.',
        metricLabelEn: 'Naturally aspirated redline'
      }
    }
  },
  'ferrari-812-gts': {
    highlights: [
      {
        tagEn: '65° V12 Engine',
        titleEn: '800 hp naturally aspirated 6.5-liter masterpiece',
        descriptionEn: '350-bar direct injection and Formula 1-inspired variable-geometry intake tracts unleash linear power all the way to 8,900 rpm.'
      },
      {
        tagEn: 'Retractable Hardtop',
        titleEn: 'Open-sky transformation in 14 seconds up to 45 km/h',
        descriptionEn: 'Two sculptural rear buttresses house the folding hardtop mechanism without sacrificing trunk volume or aerodynamic efficiency.'
      },
      {
        tagEn: 'Virtual Short Wheelbase',
        titleEn: 'Passo Corto Virtuale 2.0 four-wheel steering',
        descriptionEn: 'Rear-wheel steering integrated with Side Slip Control 5.0 delivers mid-engine agility in a front-V12 grand tourer.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Rear buttresses and tri-plane diffuser sculpted by airflow.',
        descriptionEn: 'Redesigned rear tonneau arches channel air over the cabin without turbulence while underbody flaps compensate downforce with the roof stowed.',
        metricLabelEn: 'Hardtop deployment cycle'
      },
      chassis: {
        titleEn: 'Electric power steering paired with Side Slip Control 5.0.',
        descriptionEn: 'Ferrari Peak Performance (FPP) and Ferrari Power Oversteer (FPO) provide tactile steering feedback right at the limit of rear traction.',
        metricLabelEn: 'Specific atmospheric output'
      },
      cockpit: {
        titleEn: 'Driver-centric Manettino wheel and passenger telemetry display.',
        descriptionEn: 'An electric vertical rear glass wind-stop allows occupants to modulate the V12 exhaust crescendo inside the cabin even with the roof closed.',
        metricLabelEn: 'Maximum engine speed'
      }
    }
  },
  'lamborghini-aventador-svj': {
    highlights: [
      {
        tagEn: 'ALA 2.0 System',
        titleEn: 'Aerodinamica Lamborghini Attiva with aero vectoring',
        descriptionEn: 'Motorized flaps open or seal internal carbon ducts in under 500 ms, asymmetrically loading the inner rear wheel through high-speed corners.'
      },
      {
        tagEn: '770 hp V12',
        titleEn: 'Titanium intake valves and lightweight high-mount exhaust',
        descriptionEn: 'Sant’Agata’s iconic 6.5-liter naturally aspirated V12 fires 720 Nm across all four wheels in brutal ISR gearshifts.'
      },
      {
        tagEn: 'Carbon Monocoque',
        titleEn: 'Single-piece carbon-fiber survival cell and pushrod suspension',
        descriptionEn: 'Formula-inspired horizontal magneto-rheological pushrod dampers separate vertical wheel control from chassis roll.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Detached front splitter and omega-shaped carbon rear wing.',
        descriptionEn: 'Generates 40% more downforce than the Aventador SV while reducing aerodynamic drag coefficient by 1% in high-speed ALA stall mode.',
        metricLabelEn: 'Downforce gain over SV'
      },
      chassis: {
        titleEn: 'Four-wheel steering synchronized with Lamborghini Dinamica Veicolo Attiva 2.0.',
        descriptionEn: 'Inertial sensors coordinate Haldex IV torque split, rear-axle steering angle and active aero flaps in real time.',
        metricLabelEn: 'Power-to-weight ratio'
      },
      cockpit: {
        titleEn: 'Exposed carbon weave, Alcantara shells and fighter-jet starter guard.',
        descriptionEn: 'Flip the red anodized safety cover on the center tunnel to awaken twelve cylinders behind a TFT telemetry cluster tailored for Corsa mode.',
        metricLabelEn: 'ISR full-throttle shift time'
      }
    }
  },
  'toyota-sw4': {
    highlights: [
      {
        tagEn: '500 Nm Turbodiesel',
        titleEn: '2.8L 16V variable-geometry turbo engine with 204 hp',
        descriptionEn: 'Oversized impeller blades and optimized cooling deliver 500 Nm of pulling torque starting from low off-road RPMs.'
      },
      {
        tagEn: '4x4 Ladder Frame',
        titleEn: 'Body-on-frame steel chassis with rear differential lock',
        descriptionEn: 'Electronic 4x2, 4x4 High and 4x4 Low transfer case paired with Active Traction Control (A-TRC) conquers mud, rock and steep grades.'
      },
      {
        tagEn: 'Diamond Signature',
        titleEn: 'Two-tone roof styling, full-LED optics and JBL premium cabin',
        descriptionEn: 'Combines rugged expedition durability with ventilated perforated leather seating, 360° panoramic cameras and Toyota Safety Sense.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Commanding ground clearance and sculpted Diamond front fascia.',
        descriptionEn: 'High approach and departure angles, sequential LED turn signals and 18-inch machined alloy wheels balance executive aesthetics with trail clearance.',
        metricLabelEn: 'Peak low-end torque'
      },
      chassis: {
        titleEn: 'Double-wishbone front and 4-link coil-spring rear suspension.',
        descriptionEn: 'Heavy-duty crossmembers isolate cabin vibration on highway cruises while maintaining extreme wheel articulation off the beaten path.',
        metricLabelEn: '4WD drivetrain architecture'
      },
      cockpit: {
        titleEn: 'Seven-passenger executive cabin with ventilated front seats.',
        descriptionEn: 'Dual-zone digital climate control with dedicated ceiling vents for all three rows, wireless charging and an 11-speaker JBL soundstage.',
        metricLabelEn: 'Seating configuration'
      }
    }
  },
  'toyota-gr-supra': {
    highlights: [
      {
        tagEn: '1.55 Golden Ratio',
        titleEn: 'Short wheelbase and wide track engineered for pure agility',
        descriptionEn: 'A wheelbase shorter than the GR86 paired with a wide rear stance achieves the 1.55 golden handling ratio prized by Gazoo Racing.'
      },
      {
        tagEn: 'Inline-Six Turbo',
        titleEn: '3.0-liter twin-scroll straight-six with 387 hp and 500 Nm',
        descriptionEn: 'Peak torque arrives at just 1,800 rpm and holds flat across the rev band for immediate corner-exit thrust.'
      },
      {
        tagEn: '50:50 Balance',
        titleEn: 'Exact front-to-rear weight distribution and active differential',
        descriptionEn: 'Electronically controlled multi-plate rear differential locks from 0 to 100% seamlessly during entry and apex acceleration.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Double-bubble roof and integrated ducktail rear spoiler.',
        descriptionEn: 'Inspired by the iconic 2000GT, the double-bubble roof reduces frontal area to slice drag while providing helmet clearance on track days.',
        metricLabelEn: 'Wheelbase-to-track ratio'
      },
      chassis: {
        titleEn: 'Aluminum-steel hybrid chassis stiffer than the Lexus LFA.',
        descriptionEn: 'Adaptive Variable Suspension (AVS) and four-piston Brembo front calipers ensure razor-sharp turn-in and fade-free braking.',
        metricLabelEn: 'Static weight distribution'
      },
      cockpit: {
        titleEn: 'Asymmetric driver pod wrapping controls around the pilot.',
        descriptionEn: 'High-bolstered Alcantara sport seats, knee pads on the center console and a central digital tachometer keep the driver locked in during high-G corners.',
        metricLabelEn: 'Full-torque RPM plateau'
      }
    }
  },
  'bmw-x6': {
    highlights: [
      {
        tagEn: 'M TwinPower V8',
        titleEn: '4.4-liter cross-bank twin-turbo V8 with 530 hp',
        descriptionEn: 'Two twin-scroll turbochargers positioned inside the hot-V cylinder valley deliver instant response and 750 Nm of torque.'
      },
      {
        tagEn: 'Iconic Glow & Fastback',
        titleEn: 'Illuminated kidney grille and muscular SUV Coupé roofline',
        descriptionEn: 'Broad rear haunches, slim 3D L-shaped LED taillights and M aerodynamic intakes assert unmistakable road presence.'
      },
      {
        tagEn: 'M xDrive + Rear Steer',
        titleEn: 'Rear-biased intelligent AWD and Integral Active Steering',
        descriptionEn: 'Combines an electronically controlled M Sport rear differential with rear-wheel steering for sports-sedan agility.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Sculpted coupé silhouette with Iconic Glow illuminated grille.',
        descriptionEn: 'Air Breathers behind the front wheel arches reduce wheel-well turbulence while quad M exhaust finishers anchor the wide rear stance.',
        metricLabelEn: 'Twin-turbo V8 torque'
      },
      chassis: {
        titleEn: 'Adaptive M Suspension Professional with active roll stabilization.',
        descriptionEn: '48-volt electromechanical anti-roll bars neutralize body lean in fast chicanes without compromising plush highway ride comfort.',
        metricLabelEn: '0 to 100 km/h sprint'
      },
      cockpit: {
        titleEn: 'BMW Curved Display and CraftedClarity crystal controls.',
        descriptionEn: 'A sweeping single-glass curved cockpit unites a 12.3-inch instrument cluster and 14.9-inch control display angled ergonomically toward the driver.',
        metricLabelEn: 'Curved cockpit architecture'
      }
    }
  },
  'mercedes-amg-sl-63': {
    highlights: [
      {
        tagEn: 'Handcrafted AMG V8',
        titleEn: '4.0L biturbo V8 built under "One Man, One Engine"',
        descriptionEn: 'Assembled by a single master technician in Affalterbach, delivering 585 hp and 800 Nm with dry-sump lubrication.'
      },
      {
        tagEn: 'Bespoke Spaceframe',
        titleEn: 'Composite aluminum roadster chassis with zero shared parts',
        descriptionEn: 'Engineered from a blank sheet by Mercedes-AMG with 50% higher torsional rigidity and a lightweight Z-fold acoustic soft top.'
      },
      {
        tagEn: 'AMG ACTIVE RIDE',
        titleEn: 'Hydraulic roll stabilization and standard rear-axle steering',
        descriptionEn: 'Hydraulic elements replace mechanical anti-roll bars while variable 4MATIC+ powers the SL for the first time in its 70-year history.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Panamericana vertical grille and 5-position active rear spoiler.',
        descriptionEn: 'The three-layer fabric soft top opens or closes in 15 seconds at speeds up to 60 km/h, lowering the center of gravity by 21 kg.',
        metricLabelEn: 'Z-fold soft-top operation'
      },
      chassis: {
        titleEn: 'Fully variable AMG Performance 4MATIC+ and rear steering.',
        descriptionEn: 'Continuously distributes torque from 50:50 to 100% rear-wheel drive while pivoting the rear wheels up to 2.5 degrees.',
        metricLabelEn: 'Handcrafted V8 torque'
      },
      cockpit: {
        titleEn: '2+2 hyper-analog aviation cockpit with tilt-adjustable screen.',
        descriptionEn: 'The 11.9-inch central touchscreen tilts electrically from 12° to 32° to eliminate sun glare when driving open-top, paired with AIRSCARF neck heating.',
        metricLabelEn: 'Anti-glare display tilt'
      }
    }
  },
  'audi-rs-7': {
    highlights: [
      {
        tagEn: 'Widebody Authority',
        titleEn: '40 mm wider RS blister fenders over coupe-like four-door lines',
        descriptionEn: 'Only the hood, roof, front doors and tailgate are shared with the A7 — every other panel is bespoke widebody Audi Sport sheetmetal.'
      },
      {
        tagEn: 'Biturbo V8 Power',
        titleEn: '4.0-liter TFSI twin-turbo V8 unleashing 630 hp and 850 Nm',
        descriptionEn: 'Larger turbochargers and raised boost pressure propel the four-door grand tourer from 0 to 100 km/h in up to 3.4 seconds.'
      },
      {
        tagEn: 'quattro + DRC',
        titleEn: 'Permanent mechanical quattro with Dynamic Ride Control',
        descriptionEn: 'Diagonally cross-linked hydraulic damper lines counteract pitch and roll instantaneously without electronic delay.'
      }
    ],
    tabs: {
      exterior: {
        titleEn: 'Frameless coupe doors, frameless Singleframe grille and HD Matrix Laser LEDs.',
        descriptionEn: 'Signature blue-accented laser headlights double high-beam range while an active rear spoiler deploys automatically above 120 km/h.',
        metricLabelEn: 'RS widebody track expansion'
      },
      chassis: {
        titleEn: 'quattro sport differential and dynamic all-wheel steering.',
        descriptionEn: 'Can route up to 70% of power forward or 85% to the rear axle, actively over-speeding the outer rear wheel to eliminate understeer.',
        metricLabelEn: 'Peak twin-turbo torque'
      },
      cockpit: {
        titleEn: 'RS1 / RS2 steering-wheel modes and runway-style Virtual Cockpit.',
        descriptionEn: 'Valcona honeycomb-perforated RS sport seats and dual haptic glass touchscreens pair grand-touring luxury with instant RS drive-mode recall.',
        metricLabelEn: '0 to 100 km/h launch'
      }
    }
  }
};

async function executar() {
  const raw = (await readFile(ARQUIVO, 'utf8')).replace(/^\uFEFF/, '');
  const veiculos = JSON.parse(raw);

  for (const v of veiculos) {
    const pacote = TRADUCOES_EN[v.slug];
    if (!pacote) continue;

    if (Array.isArray(v.highlights)) {
      v.highlights = v.highlights.map((h, idx) => {
        const tr = pacote.highlights[idx] || pacote.highlights[0];
        return tr ? { ...h, ...tr } : h;
      });
    }

    if (Array.isArray(v.technicalTabs)) {
      const chavesPadrao = ['exterior', 'chassis', 'cockpit'];
      v.technicalTabs = v.technicalTabs.map((tab, idx) => {
        const chave = pacote.tabs[tab.id] ? tab.id : chavesPadrao[idx];
        const tr = pacote.tabs[chave];
        return tr ? { ...tab, ...tr } : tab;
      });
    }
  }

  await writeFile(ARQUIVO, JSON.stringify(veiculos, null, 2), 'utf8');
  console.log('✅ Traducoes tecnicas em Ingles (EN) injetadas nos 8 veiculos com sucesso!');
}

executar();
