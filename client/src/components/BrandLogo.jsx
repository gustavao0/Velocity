import { useEffect, useState } from 'react';

function normalizarSlugMarca(slug = '') {
  const chave = String(slug).toLowerCase();
  if (chave.includes('porsche')) return 'porsche';
  if (chave.includes('ferrari')) return 'ferrari';
  if (chave.includes('lamborghini')) return 'lamborghini';
  if (chave.includes('toyota')) return 'toyota';
  if (chave.includes('bmw')) return 'bmw';
  if (chave.includes('mercedes')) return 'mercedes-amg';
  if (chave.includes('audi')) return 'audi';
  return '';
}

function obterAlturaOptica(marca, size) {
  if (marca === 'audi') return Math.max(13, Math.round(size * 0.72));
  if (marca === 'toyota') return Math.max(15, Math.round(size * 0.86));
  return size;
}

function BrandLogo({ slug = '', size = 20, className = '' }) {
  const marca = normalizarSlugMarca(slug);
  const [usarFallbackVetorial, setUsarFallbackVetorial] = useState(false);

  useEffect(() => {
    setUsarFallbackVetorial(false);
  }, [marca]);

  if (!marca) return null;

  const altura = obterAlturaOptica(marca, size);
  const larguraMax =
    marca === 'audi'
      ? Math.round(size * 2.35)
      : marca === 'toyota'
        ? Math.round(size * 1.65)
        : Math.round(size * 1.25);

  if (!usarFallbackVetorial) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}media/brands/${marca}.png?v=1798206408874`}
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setUsarFallbackVetorial(true)}
        className={className}
        style={{
          height: `${altura}px`,
          width: 'auto',
          maxWidth: `${larguraMax}px`,
          objectFit: 'contain',
          display: 'block',
          flexShrink: 0,
          userSelect: 'none',
        }}
      />
    );
  }

  // Fallback vetorial caso a imagem PNG local ainda não tenha sido baixada
  if (marca === 'porsche') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 28" className={className} aria-hidden="true">
        <path
          d="M3 2.2h18v11.4c0 6.6-4.2 10.7-9 12.4-4.8-1.7-9-5.8-9-12.4V2.2z"
          fill="#d4af37"
          stroke="#14161b"
          strokeWidth="1.4"
        />
        <path d="M12 3.3h7.8v9.4H12z" fill="#b5121b" />
        <path d="M4.2 12.7H12v9c-4.1-1.7-7.2-4.7-7.8-9z" fill="#b5121b" />
        <path d="M4.2 5.4H12v1.5H4.2zm0 3.2H12v1.5H4.2zm7.8 6.4h7.5v1.5H12zm0 3.1h6.2v1.5H12z" fill="#14161b" />
        <path
          d="M8.9 8.6h6.2v6c0 2-1.4 3.3-3.1 4-1.7-.7-3.1-2-3.1-4v-6z"
          fill="#d4af37"
          stroke="#14161b"
          strokeWidth="0.9"
        />
        <path d="M11 11.1l1.2-1.1 1 1.2-.5 3.6h-1.5l-.2-3.7z" fill="#14161b" />
      </svg>
    );
  }

  if (marca === 'ferrari') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 28" className={className} aria-hidden="true">
        <path
          d="M3.2 2.4h17.6v11.5c0 6.3-4.1 10.3-8.8 12.1-4.7-1.8-8.8-5.8-8.8-12.1V2.4z"
          fill="#fff200"
          stroke="#111317"
          strokeWidth="1.5"
        />
        <rect x="4" y="3.1" width="16" height="1.4" fill="#009246" />
        <rect x="4" y="4.5" width="16" height="1.3" fill="#ffffff" />
        <rect x="4" y="5.8" width="16" height="1.4" fill="#ce2b37" />
        <path
          d="M13.5 9c-1.8.5-3 2-3.2 4.1l-1.5 1.8 1.2.9 1.3-1.2.5 4.3h2.3l-.3-3.8 2.1-1.9-.9-1.1-1.4 1.1c.2-1.3.9-2.2 1.8-2.8L13.5 9z"
          fill="#111317"
        />
      </svg>
    );
  }

  if (marca === 'lamborghini') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 28" className={className} aria-hidden="true">
        <path
          d="M3 2.4h18v11.1c0 6.6-4.2 10.7-9 12.5-4.8-1.8-9-5.9-9-12.5V2.4z"
          fill="#0d0f13"
          stroke="#d4af37"
          strokeWidth="1.7"
        />
        <rect x="5.3" y="5" width="13.4" height="1.7" rx="0.6" fill="#d4af37" />
        <path
          d="M7.5 15.8c1.3-2.5 3.4-4 6.2-4.2l2.6-1.9.8 1.2-1.9 1.6 1.6 2.3-1.4 1.1-1.7-1.6-2.7 1.3-1.8 2.2-1.7-2z"
          fill="#d4af37"
        />
      </svg>
    );
  }

  if (marca === 'toyota') {
    return (
      <svg width={Math.round(altura * 1.45)} height={altura} viewBox="0 0 32 22" className={className} aria-hidden="true">
        <ellipse cx="16" cy="11" rx="14" ry="9" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <ellipse cx="16" cy="11.2" rx="4.2" ry="8.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <ellipse cx="16" cy="7.3" rx="9.8" ry="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  if (marca === 'bmw') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10.5" fill="#111318" stroke="#cfd5df" strokeWidth="1.4" />
        <circle cx="12" cy="12" r="6.8" fill="#ffffff" />
        <path d="M12 5.2A6.8 6.8 0 0 0 5.2 12H12V5.2z" fill="#0066b1" />
        <path d="M12 18.8A6.8 6.8 0 0 0 18.8 12H12v6.8z" fill="#0066b1" />
      </svg>
    );
  }

  if (marca === 'mercedes-amg') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <polygon points="12,2.4 13.5,10.6 20.4,16.8 12,13.5 3.6,16.8 10.5,10.6" fill="currentColor" />
      </svg>
    );
  }

  if (marca === 'audi') {
    return (
      <svg width={Math.round(altura * 2.6)} height={altura} viewBox="0 0 44 16" className={className} aria-hidden="true">
        <circle cx="8.5" cy="8" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="16.4" cy="8" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="24.3" cy="8" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="32.2" cy="8" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  return null;
}

export default BrandLogo;