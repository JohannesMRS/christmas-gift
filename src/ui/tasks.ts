import { COLUMNS, createBells, createCable, TILES } from '../lib/puzzles'

const DRIFTS = 5
const BELLS = ['besar', 'sedang', 'kecil']
export const SWEEP_HOUSE = 1

export interface TaskEvents {
  solved(): void
  sweep(index: number): void
  turn(): void
  bell(index: number): void
}

function button(className: string, html: string, label?: string) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = className
  b.innerHTML = html
  if (label) b.setAttribute('aria-label', label)
  return b
}

/** Tiga tugas kecil. Semuanya berupa tombol, jadi bisa dimainkan dengan keyboard. */
export function createTasks(host: HTMLElement, say: (text: string) => void, on: TaskEvents) {
  let timers: number[] = []
  let sweepOnce: (() => void) | undefined
  const later = (run: () => void, ms: number) => { timers.push(window.setTimeout(run, ms)) }
  const finish = () => later(on.solved, 650)

  function cable() {
    const puzzle = createCable()
    const grid = document.createElement('div')
    grid.className = 'cable'
    grid.style.setProperty('--columns', String(COLUMNS))
    const turns = [...puzzle.rotations]
    const tiles = TILES.map((tile, i) => {
      const path = tile === 'straight' ? 'M0 28H56' : 'M28 0V28H56'
      const b = button('tile', `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="${path}"/></svg>`)
      b.addEventListener('click', () => {
        if (puzzle.solved) return
        puzzle.rotate(i)
        turns[i]++
        on.turn()
        draw()
        if (puzzle.solved) { say('Kabel tersambung.'); finish() }
      })
      grid.append(b)
      return b
    })
    function draw() {
      const powered = puzzle.powered
      tiles.forEach((b, i) => {
        b.querySelector('svg')!.style.transform = `rotate(${turns[i] * 90}deg)`
        b.classList.toggle('on', powered.includes(i))
        const kind = TILES[i] === 'straight' ? 'lurus' : 'belok'
        b.setAttribute('aria-label', `Kabel ${kind} baris ${Math.floor(i / COLUMNS) + 1} kolom ${(i % COLUMNS) + 1}, putaran ${puzzle.rotations[i] + 1} dari 4, ${powered.includes(i) ? 'teraliri' : 'belum teraliri'}`)
      })
      grid.classList.toggle('solved', puzzle.solved)
    }
    draw()
    host.append(grid)
  }

  function snow() {
    let left = DRIFTS
    const b = button('button', 'Sapu salju')
    const meter = document.createElement('span')
    meter.className = 'meter'
    const draw = () => { meter.textContent = left ? `${left} gundukan lagi` : 'Pintunya bersih' }
    sweepOnce = () => {
      if (!left) return
      on.sweep(--left)
      draw()
      say(meter.textContent!)
      if (!left) { b.disabled = true; finish() }
    }
    b.addEventListener('click', () => sweepOnce?.())
    draw()
    host.append(b, meter)
  }

  function bells() {
    const puzzle = createBells()
    const row = document.createElement('div')
    row.className = 'bells'
    const buttons = BELLS.map((size, i) => {
      const b = button(`bell bell-${i}`, '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4a3 3 0 0 1 3 3c4 1.5 5 5 5 9 0 4 1 5 3 7H5c2-2 3-3 3-7 0-4 1-7.5 5-9a3 3 0 0 1 3-3zM13 26h6a3 3 0 0 1-6 0z"/></svg>', `Lonceng ${size}`)
      b.addEventListener('click', () => press(i))
      row.append(b)
      return b
    })
    const replay = button('link', 'Dengar lagi')
    replay.addEventListener('click', () => play())
    host.append(row, replay)

    let playing = false, over = false
    const flash = (i: number) => {
      const b = buttons[i]
      on.bell(i)
      b.classList.add('ring')
      later(() => b.classList.remove('ring'), 330)
    }
    const lock = (value: boolean) => {
      playing = value
      // aria-disabled, bukan disabled, supaya fokus keyboard tidak hilang
      for (const b of [...buttons, replay]) b.setAttribute('aria-disabled', String(value))
    }
    function play(delay = 0) {
      if (playing || over) return
      lock(true)
      puzzle.restart()
      // Setelah judul tugas dibacakan, supaya tidak saling menimpa
      later(() => say(`Urutannya: ${puzzle.sequence.map((i) => BELLS[i]).join(', ')}.`), delay)
      puzzle.sequence.forEach((bell, k) => later(() => flash(bell), delay + 250 + k * 560))
      later(() => lock(false), delay + 250 + puzzle.sequence.length * 560)
    }
    function press(i: number) {
      if (playing || over) return
      flash(i)
      const result = puzzle.press(i)
      if (result === 'done') { over = true; say('Nadanya pas.'); finish() }
      if (result === 'wrong') {
        row.classList.add('wrong')
        later(() => row.classList.remove('wrong'), 400)
        say('Belum pas. Dengarkan lagi.')
        play(700)
      }
    }
    play(1100)
  }

  const builders = [cable, snow, bells]
  return {
    open(house: number) {
      this.close()
      builders[house]()
    },
    close() {
      timers.forEach(clearTimeout)
      timers = []
      sweepOnce = undefined
      host.replaceChildren()
    },
    /** Ketukan langsung pada adegan 3D ikut menyapu salju. */
    sweep: () => sweepOnce?.(),
  }
}
