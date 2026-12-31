import { describe, expect, it } from 'vitest'
import { createBells, createCable } from '../src/lib/puzzles'

describe('kabel lampu', () => {
  it('selalu mulai dalam keadaan belum tersambung', () => {
    for (let run = 0; run < 200; run++) expect(createCable().solved).toBe(false)
  })
  it('mengalirkan listrik dari kiri atas sampai kanan bawah', () => {
    const cable = createCable([0, 2, 0, 2, 3, 0])
    expect(cable.powered).toEqual([0, 1, 4]) // masuk dari utara, tetapi keluar ke barat
    expect(cable.solved).toBe(false)
  })
  it('selesai pada susunan yang benar dan berhenti menerima putaran', () => {
    const cable = createCable([1, 2, 0, 0, 0, 0])
    expect(cable.solved).toBe(false)
    cable.rotate(0)
    expect(cable.powered).toEqual([0, 1, 4, 5])
    expect(cable.solved).toBe(true)
    cable.rotate(0)
    expect(cable.solved).toBe(true)
  })
})

describe('lonceng', () => {
  it('menerima urutan yang benar', () => {
    const bells = createBells([0, 2, 1])
    expect([bells.press(0), bells.press(2), bells.press(1)]).toEqual(['next', 'next', 'done'])
  })
  it('mengulang dari awal setelah salah, dengan urutan yang sama', () => {
    const bells = createBells([0, 2, 1])
    bells.press(0)
    expect(bells.press(1)).toBe('wrong')
    expect(bells.sequence).toEqual([0, 2, 1])
    expect([bells.press(0), bells.press(2), bells.press(1)]).toEqual(['next', 'next', 'done'])
  })
  it('membuat urutan acak yang memakai ketiga lonceng tanpa nada kembar beruntun', () => {
    for (let run = 0; run < 200; run++) {
      const { sequence } = createBells()
      expect(sequence).toHaveLength(4)
      expect(new Set(sequence).size).toBe(3)
      sequence.forEach((b, i) => i && expect(b).not.toBe(sequence[i - 1]))
    }
  })
})
