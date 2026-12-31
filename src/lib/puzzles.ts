export const COLUMNS = 3
const ROWS = 2
export type Tile = 'straight' | 'corner'
export const TILES: Tile[] = ['straight', 'corner', 'corner', 'corner', 'corner', 'straight']

// Arah: 0 utara, 1 timur, 2 selatan, 3 barat
const openings = (tile: Tile, rotation: number) =>
  tile === 'straight' ? (rotation % 2 ? [0, 2] : [1, 3]) : [rotation, (rotation + 1) % 4]

/** Kabel masuk dari kiri atas dan harus keluar di kanan bawah. */
export function createCable(start?: number[]) {
  const rotations = start ? [...start] : TILES.map(() => 0)

  function trace() {
    const powered: number[] = []
    let x = 0, y = 0, from = 3
    while (true) {
      const tile = y * COLUMNS + x
      const open = openings(TILES[tile], rotations[tile])
      if (powered.includes(tile) || !open.includes(from)) return { powered, solved: false }
      powered.push(tile)
      const out = open[0] === from ? open[1] : open[0]
      if (x === COLUMNS - 1 && y === ROWS - 1 && out === 1) return { powered, solved: true }
      x += [0, 1, 0, -1][out]
      y += [-1, 0, 1, 0][out]
      if (x < 0 || y < 0 || x >= COLUMNS || y >= ROWS) return { powered, solved: false }
      from = (out + 2) % 4
    }
  }

  if (!start) do rotations.forEach((_, i) => { rotations[i] = Math.floor(Math.random() * 4) }); while (trace().solved)

  return {
    rotations: rotations as readonly number[],
    get powered() { return trace().powered },
    get solved() { return trace().solved },
    rotate(tile: number) {
      if (!trace().solved) rotations[tile] = (rotations[tile] + 1) % 4
    },
  }
}

/** Tiru urutan empat nada dari tiga lonceng. */
export function createBells(sequence: number[] = randomSequence()) {
  let position = 0
  return {
    sequence: sequence as readonly number[],
    press(bell: number): 'next' | 'wrong' | 'done' {
      if (bell !== sequence[position]) { position = 0; return 'wrong' }
      position++
      return position === sequence.length ? 'done' : 'next'
    },
    restart() { position = 0 },
  }
}

function randomSequence(): number[] {
  while (true) {
    const s = Array.from({ length: 4 }, () => Math.floor(Math.random() * 3))
    if (new Set(s).size === 3 && s.every((b, i) => b !== s[i - 1])) return s
  }
}
