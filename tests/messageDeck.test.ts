import { describe, expect, it } from 'vitest'
import { createMessageDeck } from '../src/lib/messageDeck'

const messages = ['a', 'b', 'c', 'd', 'e']
function memoryStorage() {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}
const draw = (deck: { next(): string }, n: number) => Array.from({ length: n }, () => deck.next())

describe('messageDeck', () => {
  it('membagikan semua pesan sebelum ada yang berulang', () => {
    const deck = createMessageDeck(messages, memoryStorage())
    expect(new Set(draw(deck, 5)).size).toBe(5)
    expect(new Set(draw(deck, 5)).size).toBe(5)
  })
  it('tidak mengulang pesan terakhir saat dikocok ulang', () => {
    for (let run = 0; run < 200; run++) {
      const out = draw(createMessageDeck(['a', 'b'], memoryStorage()), 10)
      out.forEach((m, i) => i && expect(m).not.toBe(out[i - 1]))
    }
  })
  it('melanjutkan urutan setelah halaman dibuka ulang', () => {
    const storage = memoryStorage()
    const first = draw(createMessageDeck(messages, storage), 3)
    const rest = draw(createMessageDeck(messages, storage), 2)
    expect(new Set([...first, ...rest]).size).toBe(5)
  })
  it('tetap jalan jika storage tidak ada, melempar error, atau rusak', () => {
    const throwing = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } }
    for (const s of [undefined, throwing, { getItem: () => '{rusak', setItem() {} }, { getItem: () => '{"queue":[99],"last":"z"}', setItem() {} }])
      expect(new Set(draw(createMessageDeck(messages, s), 5)).size).toBe(5)
  })
  it('jalan dengan satu pesan', () => {
    expect(draw(createMessageDeck(['x'], memoryStorage()), 3)).toEqual(['x', 'x', 'x'])
  })
})
