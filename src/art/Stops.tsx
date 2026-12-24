export function BookMark({ open }: { open: () => void }) {
  return (
    <button
      aria-label="Открыть справочник по тиснению на книге"
      onClick={(e) => {
        e.currentTarget.focus();
        open();
      }}
    >
      <svg width="112" height="84" viewBox="0 0 112 84" aria-hidden="true">
        <rect x="9" y="7" width="94" height="73" rx="5" fill="#713827" />
        <rect
          x="10"
          y="3"
          width="92"
          height="72"
          rx="5"
          fill="#144e45"
          stroke="#bc8c43"
          strokeWidth="2"
        />
        <path d="M19 4V75M25 10H95V68H25Z" stroke="#d8b564" fill="none" />
        <g stroke="#eac06d" strokeWidth="2" fill="none" strokeLinejoin="round">
          <path d="M50 30Q39 10 50 19L57 27H65L73 18Q81 15 72 30M50 30Q26 29 39 50L50 34 54 53L61 59 68 53 72 34 83 50Q96 29 72 30M54 36L57 38M68 36L65 38M57 48L61 50 65 48" />
        </g>
      </svg>
    </button>
  );
}
