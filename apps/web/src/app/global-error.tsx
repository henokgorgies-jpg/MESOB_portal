'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="am">
      <body style={{ fontFamily: 'sans-serif', padding: '2rem', textAlign: 'center', backgroundColor: '#f9fafb' }}>
        <div style={{ maxWidth: '420px', margin: '4rem auto', backgroundColor: '#fff', padding: '2rem', borderRadius: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', marginBottom: '0.5rem' }}>
            ስርዓቱ ላይ ችግር ተፈጥሯል
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem' }}>
            {error?.message || 'A system error occurred. Please reload the page.'}
          </p>
          <button
            onClick={() => reset()}
            style={{
              backgroundColor: '#1B4B8A',
              color: '#fff',
              border: 'none',
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            እንደገና ይሞክሩ (Reload)
          </button>
        </div>
      </body>
    </html>
  );
}
