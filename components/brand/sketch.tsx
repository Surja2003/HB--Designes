import type { ServiceSlug } from "@/content/service-names";

type Drawing = {
  /** Flat colour, laid down first. */
  wash?: string;
  /** Pencil lines, in the order they are drawn. */
  lines: readonly string[];
};

const drawings = {
  mark: {
    lines: [
      "M12 112C34 60 78 22 92 48S54 126 84 122 128 34 156 44 138 118 168 116 206 78 228 88",
    ],
  },
  pot: {
    wash: "M66 84C64 100 72 114 84 120C96 126 144 126 156 120C168 114 176 100 174 84C150 92 90 92 66 84Z",
    lines: [
      "M96 34C94 46 100 50 94 56C70 66 60 86 70 106C78 122 100 126 120 126C140 126 162 122 170 106C180 86 170 66 146 56C140 50 146 46 144 34",
      "M96 34C96 27 144 27 144 34C144 41 96 41 96 34Z",
      "M80 70C98 77 142 77 160 70",
      "M66 84C88 93 152 93 174 84",
      "M70 102C90 111 150 111 170 102",
      "M50 132C50 119 190 119 190 132C190 147 50 147 50 132Z",
      "M108 145V156M132 145V156",
    ],
  },
  portrait: {
    wash: "M94 70C86 36 104 26 122 28C146 26 154 48 146 72C142 62 140 54 134 50C122 56 104 54 100 52C98 58 97 64 94 70Z",
    lines: [
      "M62 6H178V154H62Z",
      "M94 70C86 36 104 26 122 28C146 26 154 48 146 72C142 62 140 54 134 50C122 56 104 54 100 52C98 58 97 64 94 70Z",
      "M97 66C96 92 104 112 120 114C136 112 144 92 143 66",
      "M105 71H114M126 71H135M108 79H112M128 79H132",
      "M120 78V91H116M112 100C117 104 123 104 128 100",
      "M112 113V122C98 126 86 132 82 154M128 113V122C142 126 154 132 158 154",
    ],
  },
  "branding-print": {
    wash: "M120 92 180 64V114L120 142Z",
    lines: [
      "M60 64 120 92V142L60 114Z",
      "M120 92 180 64V114L120 142",
      "M60 64 120 36 180 64",
      "M60 64 34 80 94 108 120 92 146 108 206 80 180 64",
      "M60 64 46 40 106 12 120 36 134 12 194 40 180 64",
      "M134 112 166 97M134 121 154 112",
    ],
  },
  "outdoor-advertising": {
    wash: "M54 26H196V88H54Z",
    lines: [
      "M54 26H196V88H54Z",
      "M82 88V146M168 88V146",
      "M78 26V14H88M121 26V14H131M164 26V14H174",
      "M74 68C88 40 104 40 106 56S98 74 114 68 134 42 146 48 142 68 158 66 170 58 176 58",
      "M8 146H232",
      "M14 146V106H42V146M22 116H34M22 126H34",
      "M204 146V118H228V146",
      "M126 124A5 5 0 1 0 126 134A5 5 0 1 0 126 124ZM126 134V146",
    ],
  },
  "media-planning": {
    wash: "M30 54H92V96H30Z",
    lines: [
      "M24 46H110V104H24ZM30 54H92V96H30Z",
      "M54 46 42 26M66 46 84 24",
      "M101 62H102M101 74H102",
      "M110 78C134 78 124 44 146 44",
      "M146 26H200V64H146ZM154 36H192M154 45H176M154 54H186",
      "M184 64C196 78 200 82 196 92",
      "M150 92H222V136H150ZM168 104A10 10 0 1 0 168 124A10 10 0 1 0 168 104ZM190 106H212M190 114H212M190 122H204",
      "M160 92 214 76",
      "M150 122C120 134 108 122 88 138S50 136 40 128",
      "M20 122 40 128 26 144Z",
    ],
  },
  "event-management": {
    wash: "M70 20 44 116H100ZM120 20 92 116H148ZM170 20 140 116H196Z",
    lines: [
      "M34 14H206",
      "M62 14V20H78V14M112 14V20H128V14M162 14V20H178V14",
      "M66 22 42 116M74 22 100 116M116 22 92 116M124 22 148 116M166 22 140 116M174 22 198 116",
      "M28 132 46 116H194L212 132Z",
      "M28 132V140H212V132",
      "M120 92A6 6 0 1 0 120 104A6 6 0 1 0 120 92ZM120 104V116",
      "M20 158C20 146 38 146 38 158M44 158C44 146 62 146 62 158M68 158C68 146 86 146 86 158M92 158C92 146 110 146 110 158M116 158C116 146 134 146 134 158M140 158C140 146 158 146 158 158M164 158C164 146 182 146 182 158M188 158C188 146 206 146 206 158",
    ],
  },
  "web-design": {
    wash: "M42 50H128V84H42Z",
    lines: [
      "M28 18H212V138H28Z",
      "M28 38H212",
      "M38 28H40M48 28H50M58 28H60",
      "M42 50H128V84H42Z",
      "M142 50H198V84H142ZM142 50 198 84M198 50 142 84",
      "M42 98H112M42 110H104M42 122H76",
      "M146 98V130L154 122 160 134 165 131 159 120 170 119Z",
    ],
  },
  photography: {
    wash: "M150 26 210 16 216 78 158 74Z",
    lines: [
      "M34 58H56L62 48H84L90 58H110V102H34Z",
      "M73 66A14 14 0 1 0 73 94A14 14 0 1 0 73 66ZM73 73A7 7 0 1 0 73 87A7 7 0 1 0 73 73Z",
      "M98 66H102",
      "M72 102 50 152M72 102V152M72 102 94 152",
      "M150 26 210 16 216 78 158 74Z",
      "M150 26 138 46 144 62 158 74",
      "M184 78V136M184 126 164 152M184 126 204 152M184 136V152",
    ],
  },
} as const satisfies Record<
  ServiceSlug | "mark" | "pot" | "portrait",
  Drawing
>;

export type SketchName = keyof typeof drawings;

/**
 * A small pencil drawing. The lines take the text colour. The wash takes
 * --accent, or pencil yellow if none is set.
 */
export function Sketch({
  name,
  className = "",
  drawn = false,
}: {
  name: SketchName;
  className?: string;
  /** The pencil draws it line by line as the page opens, and it has a small
      movement of its own while the visitor scrolls. */
  drawn?: boolean;
}) {
  const drawing: Drawing = drawings[name];
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      data-sketch={name}
      className={`sketch overflow-visible ${drawn ? "sketch-draws" : ""} ${className}`}
    >
      {drawing.wash ? (
        <path
          className="sketch-wash"
          d={drawing.wash}
          fill="var(--accent, var(--pencil-yellow))"
          transform="translate(3 3)"
        />
      ) : null}
      {drawing.lines.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          className="sketch-line"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={drawn ? { animationDelay: `${120 + i * 130}ms` } : undefined}
        />
      ))}
    </svg>
  );
}
