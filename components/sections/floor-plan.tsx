/** With gaps for the doors. */
const walls = [
  "M198 52H330M396 52H446V118M446 156V170H400M352 170H252M222 170H198V120M198 84V52",
  "M198 52H130V148H198",
  "M446 52H522V172H496M466 172H448",
  "M252 206H522V172M252 172V206",
] as const;

/**
 * The brochure's plan of The Floor, redrawn flat. Only The Floor and the side
 * room have measurements. The words beside it say the same thing.
 */
/** The walls by themselves, to be stacked into a model. See floor-model.tsx. */
export function FloorWalls() {
  return (
    <svg viewBox="0 0 532 352" className="h-auto w-full" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="square">
      {walls.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function FloorPlan({
  title,
  floorSize,
  sideRoomSize,
}: {
  title: string;
  floorSize: string;
  sideRoomSize: string;
}) {
  const wall = {
    fill: "none",
    stroke: "var(--ink)",
    strokeWidth: 5,
    strokeLinecap: "square",
  } as const;
  const steps = (x: number, y: number, width: number, height: number, n: number) =>
    Array.from({ length: n - 1 }, (_, i) => `M${x + ((i + 1) * width) / n} ${y}v${height}`).join("");

  return (
    <svg
      viewBox="0 0 532 352"
      role="img"
      aria-label={title}
      className="h-auto w-full"
      fontSize="19"
      fill="var(--ink)"
      textAnchor="middle"
    >
      {/* Rooms */}
      <rect x="198" y="52" width="248" height="118" fill="var(--pencil-yellow)" />
      <rect x="130" y="52" width="66" height="96" fill="var(--wood)" />
      <rect x="448" y="52" width="74" height="122" fill="var(--silver)" />
      <rect x="252" y="172" width="270" height="34" fill="var(--wood)" />
      <path d="M8 236H222V172H250V264H8Z" fill="#fff" />

      {/* Terrace */}
      <path
        d="M252 206V340H522V206"
        fill="none"
        stroke="var(--graphite)"
        strokeWidth="2.5"
        strokeDasharray="9 7"
      />

      {/* Walls, with gaps for the doors */}
      {walls.map((d) => (
        <path key={d} {...wall} d={d} />
      ))}
      <path {...wall} strokeWidth={3} d="M222 172V236H8M250 208V264H8" />

      {/* Stairs */}
      <g fill="none" stroke="var(--ink)" strokeWidth="2">
        <path d={`M322 8H404V48M322 8V48${steps(322, 8, 82, 40, 8)}`} />
        <path d={`M8 236H98V264H8Z${steps(8, 236, 90, 28, 9)}`} />
      </g>

      <text x="322" y="106" fontSize="25" fontWeight="700">
        The Floor
      </text>
      <text x="322" y="134" fontSize="20" fontWeight="600">
        {floorSize}
      </text>
      <text x="387" y="196">Green room</text>
      <text x="387" y="280">Open terrace</text>
      <g transform="rotate(-90 163 100)">
        <text x="163" y="96" fontSize="17">
          Side room
        </text>
        <text x="163" y="116" fontSize="15.5" fontWeight="600">
          {sideRoomSize}
        </text>
      </g>
      <text transform="rotate(-90 485 112)" x="485" y="118">
        Toilet
      </text>
      <text x="294" y="34">Stairs</text>
      <text x="53" y="288">Stairs</text>
    </svg>
  );
}
