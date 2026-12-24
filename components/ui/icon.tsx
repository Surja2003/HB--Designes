/** The site's own small icon set: one weight, square ends, drawn on a 24 grid. */
const paths = {
  phone:
    "M5 3h4l2 5.2-2.6 1.7a12.4 12.4 0 0 0 5.7 5.7l1.7-2.6L21 15v4.2c0 1-.8 1.8-1.8 1.8C10.8 21 3 13.2 3 4.8 3 3.8 3.9 3 5 3Z",
  whatsapp:
    "M3.5 20.5l1.3-4.5a8.7 8.7 0 1 1 3.3 3.2L3.5 20.5ZM8.8 8.2c-.3 3.6 3.3 7.2 6.9 6.9l.9-2-2.2-1.2-1 .9c-1-.5-1.8-1.3-2.3-2.3l.9-1-1.2-2.2-2 .9Z",
  enquire: "M4 20l1-4.5L16.5 4 20 7.5 8.5 19 4 20ZM14 6.5 17.5 10M12.5 20H20",
  arrow: "M4 12h15M13 5.5 19.5 12 13 18.5",
  menu: "M3 7h18M3 12h18M3 17h12",
  close: "M5 5l14 14M19 5 5 19",
  alert: "M12 3 22 20.5H2L12 3ZM12 10v5M12 17.2v.8",
  tick: "M4 12.5 9.5 18 20 6.5",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  chevron: "M5 9l7 7 7-7",
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className = "size-6",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-none ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
