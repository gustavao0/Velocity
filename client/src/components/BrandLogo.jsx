function BrandLogo({ slug = '', size = 20, className = '' }) {
  const chave = String(slug).toLowerCase();

  if (chave.includes('porsche')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 28"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M3 2.5h18v11.2c0 6.5-4.2 10.6-9 12.3-4.8-1.7-9-5.8-9-12.3V2.5z"
          fill="#14161b"
          stroke="#d4af37"
          strokeWidth="1.7"
        />
        <path d="M12 3.4h8.1v9.5H12z" fill="#b5121b" opacity="0.9" />
        <path d="M3.9 12.9H12v8.8c-4.1-1.7-7.5-4.6-8.1-8.8z" fill="#b5121b" opacity="0.9" />
        <path
          d="M9.1 8.8h5.8v5.8c0 1.9-1.3 3.2-2.9 3.8-1.6-.6-2.9-1.9-2.9-3.8V8.8z"
          fill="#d4af37"
        />
        <circle cx="12" cy="12.2" r="1.35" fill="#14161b" />
      </svg>
    );
  }

  if (chave.includes('ferrari')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 28"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M3.2 2.5h17.6v11.4c0 6.3-4.1 10.3-8.8 12.1-4.7-1.8-8.8-5.8-8.8-12.1V2.5z"
          fill="#f6d000"
          stroke="#14161b"
          strokeWidth="1.5"
        />
        <rect x="4" y="3.2" width="16" height="1.5" fill="#009246" />
        <rect x="4" y="4.7" width="16" height="1.3" fill="#ffffff" />
        <rect x="4" y="6.0" width="16" height="1.5" fill="#ce2b37" />
        <path
          d="M13.6 9.2c-1.8.4-3.1 2-3.3 4.1l-1.5 1.8 1.2.9 1.3-1.2.5 4.2h2.2l-.3-3.7 2.1-1.9-.9-1.1-1.4 1.1c.2-1.3.9-2.3 1.8-2.9l-1.7-1.3z"
          fill="#111317"
        />
      </svg>
    );
  }

  if (chave.includes('lamborghini')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 28"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M3 2.5h18v11c0 6.6-4.2 10.7-9 12.5-4.8-1.8-9-5.9-9-12.5v-11z"
          fill="#101216"
          stroke="#d4af37"
          strokeWidth="1.7"
        />
        <rect x="5.4" y="5.1" width="13.2" height="1.7" rx="0.6" fill="#d4af37" />
        <path
          d="M7.6 15.8c1.3-2.5 3.4-4 6.2-4.2l2.6-1.9.8 1.2-1.9 1.6 1.6 2.3-1.4 1.1-1.7-1.6-2.7 1.3-1.8 2.2-1.7-2z"
          fill="#d4af37"
        />
      </svg>
    );
  }

  if (chave.includes('toyota')) {
    return (
      <svg
        width={Math.round(size * 1.32)}
        height={size}
        viewBox="0 0 32 22"
        className={className}
        aria-hidden="true"
      >
        <ellipse
          cx="16"
          cy="11"
          rx="14"
          ry="9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <ellipse
          cx="16"
          cy="11.2"
          rx="4.1"
          ry="8.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <ellipse
          cx="16"
          cy="7.3"
          rx="9.7"
          ry="3.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        />
      </svg>
    );
  }

  if (chave.includes('bmw')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="10.4"
          fill="#111318"
          stroke="#cfd5df"
          strokeWidth="1.4"
        />
        <circle cx="12" cy="12" r="6.8" fill="#ffffff" />
        <path d="M12 5.2A6.8 6.8 0 0 0 5.2 12H12V5.2z" fill="#0066b1" />
        <path d="M12 18.8A6.8 6.8 0 0 0 18.8 12H12v6.8z" fill="#0066b1" />
      </svg>
    );
  }

  if (chave.includes('mercedes')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="10.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
        />
        <polygon
          points="12,2.5 13.4,10.7 20.3,16.8 12,13.4 3.7,16.8 10.6,10.7"
          fill="currentColor"
        />
      </svg>
    );
  }

  if (chave.includes('audi')) {
    return (
      <svg
        width={Math.round(size * 1.85)}
        height={size}
        viewBox="0 0 42 16"
        className={className}
        aria-hidden="true"
      >
        <circle cx="8.2" cy="8" r="5.3" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="16.1" cy="8" r="5.3" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="24.0" cy="8" r="5.3" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="31.9" cy="8" r="5.3" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
    );
  }

  return null;
}

export default BrandLogo;