export default function MascotIllustration({ type = "owl" }) {
  if (type === "fox")
    return (
      <svg
        className="mascot-illustration"
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false">
        <path
          d="M9 29 12 7l15 11 5-2 5 2L52 7l3 22c1 16-9 27-23 27S8 45 9 29Z"
          fill="#df7947"
          stroke="#573d39"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M15 31c4-7 11-8 17-2 6-6 13-5 17 2-1 10-7 17-17 17s-16-7-17-17Z"
          fill="#fff0cf"
        />
        <ellipse cx="23" cy="31" rx="2.2" ry="3" fill="#3b3049" />
        <ellipse cx="41" cy="31" rx="2.2" ry="3" fill="#3b3049" />
        <path d="m29 38 3-2 3 2-3 3-3-3Z" fill="#573d39" />
        <path
          d="M24 42q8 6 16 0"
          fill="none"
          stroke="#573d39"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="17" cy="39" r="2" fill="#ef9b8c" />
        <circle cx="47" cy="39" r="2" fill="#ef9b8c" />
      </svg>
    );
  if (type === "bear")
    return (
      <svg
        className="mascot-illustration"
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false">
        <circle
          cx="17"
          cy="18"
          r="10"
          fill="#a96b48"
          stroke="#573d39"
          strokeWidth="2.5"
        />
        <circle
          cx="47"
          cy="18"
          r="10"
          fill="#a96b48"
          stroke="#573d39"
          strokeWidth="2.5"
        />
        <circle cx="17" cy="18" r="4.5" fill="#e9b38e" />
        <circle cx="47" cy="18" r="4.5" fill="#e9b38e" />
        <path
          d="M11 32c0-13 9-21 21-21s21 8 21 21-9 23-21 23-21-10-21-23Z"
          fill="#c78257"
          stroke="#573d39"
          strokeWidth="2.5"
        />
        <ellipse cx="23" cy="31" rx="2" ry="3" fill="#3b3049" />
        <ellipse cx="41" cy="31" rx="2" ry="3" fill="#3b3049" />
        <ellipse cx="32" cy="41" rx="11" ry="8" fill="#f7dfc2" />
        <path d="m29 39 3-2 3 2-3 3-3-3Z" fill="#573d39" />
        <path
          d="M26 45q6 4 12 0"
          fill="none"
          stroke="#573d39"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="17" cy="39" r="2" fill="#ef9b8c" />
        <circle cx="47" cy="39" r="2" fill="#ef9b8c" />
      </svg>
    );
  if (type === "turtle")
    return (
      <svg
        className="mascot-illustration"
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false">
        <path
          d="M12 37c0-13 9-21 20-21s20 8 20 21c0 8-8 13-20 13s-20-5-20-13Z"
          fill="#4aa773"
          stroke="#334c45"
          strokeWidth="2.5"
        />
        <path
          d="M18 37c0-10 6-16 14-16s14 6 14 16c-7 7-21 7-28 0Z"
          fill="#e4a948"
          stroke="#334c45"
          strokeWidth="2"
        />
        <path
          d="M19 30 9 25l2 14 9 2m26-11 10-5-2 14-9 2M23 47l-3 8h9l3-6m9-2 3 8h-9l-3-6"
          fill="#4aa773"
          stroke="#334c45"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle
          cx="52"
          cy="34"
          r="9"
          fill="#83c98e"
          stroke="#334c45"
          strokeWidth="2.5"
        />
        <circle cx="55" cy="32" r="1.7" fill="#334c45" />
        <path
          d="M53 39q4 2 7-1"
          fill="none"
          stroke="#334c45"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  return (
    <svg
      className="mascot-illustration"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false">
      <path
        d="m9 26 3-17 14 10q6-3 12 0L52 9l3 18c2 15-8 28-23 28S7 41 9 26Z"
        fill="#a96843"
        stroke="#573d39"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse cx="22" cy="31" rx="12" ry="13" fill="#fff0cf" />
      <ellipse cx="42" cy="31" rx="12" ry="13" fill="#fff0cf" />
      <ellipse cx="22" cy="31" rx="2.2" ry="3" fill="#3b3049" />
      <ellipse cx="42" cy="31" rx="2.2" ry="3" fill="#3b3049" />
      <path d="m29 38 3-3 3 3-3 4-3-4Z" fill="#e17f38" />
      <path
        d="M25 43q7 5 14 0"
        fill="none"
        stroke="#573d39"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="15" cy="39" r="2" fill="#ef9b8c" />
      <circle cx="49" cy="39" r="2" fill="#ef9b8c" />
    </svg>
  );
}
