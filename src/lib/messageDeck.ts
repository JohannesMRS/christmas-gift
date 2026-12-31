type Store = Pick<Storage, 'getItem' | 'setItem'>
const KEY = 'bola-salju:deck'

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

/** Membagikan pesan acak tanpa pengulangan sampai semuanya keluar. */
export function createMessageDeck(messages: string[], store?: Store) {
  let queue: string[] = []
  let last = ''

  // Yang disimpan adalah teksnya, jadi pesan yang sudah diedit otomatis dibuang.
  try {
    const saved = JSON.parse(store?.getItem(KEY) ?? 'null')
    if (Array.isArray(saved?.queue)) queue = saved.queue.filter((m: unknown) => messages.includes(m as string))
    if (typeof saved?.last === 'string') last = saved.last
  } catch { /* storage diblokir atau rusak: mulai dari awal */ }

  return {
    next(): string {
      if (!queue.length) {
        queue = shuffle([...messages])
        if (queue.length > 1 && queue[0] === last) queue.push(queue.shift()!)
      }
      last = queue.shift()!
      try { store?.setItem(KEY, JSON.stringify({ queue, last })) } catch { /* cukup di memori */ }
      return last
    },
  }
}
