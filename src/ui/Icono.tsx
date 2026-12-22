const DIB: Record<string, string[]> = {
  sonido: ['....#....', '...##..#.', '.####.#.#', '.####...#', '.####...#', '.####.#.#', '...##..#.', '....#....'],
  mudo: ['....#....', '...##....', '.####.#.#', '.####..#.', '.####..#.', '.####.#.#', '...##....', '....#....'],
  volver: ['..###..#.', '.#...#.#.', '#.....##.', '#....###.', '#........', '#.....#..', '.#...#...', '..###....'],
  flecha: ['#....', '###..', '#####', '###..', '#....'],
  abajo: ['#######', '.#####.', '..###..', '...#...'],
}
export function Icono({ n, espejo }: { n: keyof typeof DIB; espejo?: boolean }) {
  const d = DIB[n], w = d[0].length
  return <svg className="icono" viewBox={`0 0 ${w} ${d.length}`} style={{ width: `calc(var(--t) * ${w})`, height: `calc(var(--t) * ${d.length})`, transform: espejo ? 'scaleX(-1)' : undefined }} shapeRendering="crispEdges" aria-hidden>
    {d.flatMap((f, y) => [...f].map((c, x) => c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null))}
  </svg>
}
