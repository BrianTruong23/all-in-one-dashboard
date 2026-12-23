export function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="7.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 2v6m10-6v6M3 11h18m-13 4h1m3 0h1m3 0h1m-9 3h1m3 0h1" />
      </>
    ),
    calculator: (
      <>
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <path d="M8 6h8M8 10h1m6 0h1m-8 4h1m6 0h1m-8 4h1m6 0h1" />
      </>
    ),
    bank: (
      <>
        <path d="m2 7 10-5 10 5H2Zm2 14h16M3 18h18M6 10v6m6-6v6m6-6v6" />
      </>
    ),
    shield: (
      <>
        <path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z" />
        <path d="m8 11 3 3 5-6" />
      </>
    ),
    play: <path d="m6 3 15 9-15 9V3Z" />,
    wallet: (
      <>
        <path d="M20 8V5H5a2 2 0 0 1 0-4h13v4M5 5H3v16h17V8H5" />
        <path d="M16 11h6v6h-6a3 3 0 0 1 0-6Z" />
      </>
    ),
    people: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 22v-3a7 7 0 0 1 14 0v3M17 3a4 4 0 0 1 0 8m3 11v-3a7 7 0 0 0-3-6" />
      </>
    ),
    growth: (
      <>
        <path d="M3 20V13m6 7V9m6 11v-6m6 6V4M2 9l6-6 6 5 8-7" />
      </>
    ),
    library: <path d="M3 3v18M8 6v15M13 2v19m3-16 5 15" />,
    briefcase: (
      <>
        <rect x="2" y="7" width="20" height="14" rx="3" />
        <path d="M8 7V4h8v3M2 12s9 8 20 0m-11 1h2" />
      </>
    ),
    link: (
      <>
        <path d="m10 13 4-4m-6 8-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 8a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1" />
      </>
    ),
  };
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.link}
    </svg>
  );
}

export function Logo() {
  return (
    <svg
      width="40"
      height="44"
      viewBox="0 0 42 44"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m21 3 18 9-18 9L3 12 21 3ZM3 21l18 9 18-9M3 30l18 9 18-9" />
    </svg>
  );
}
