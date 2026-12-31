import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../api/reply'
import { validateReply } from '../src/lib/validateReply'

describe('validateReply', () => {
  it('merapikan isi dan menerima nama kosong', () => {
    expect(validateReply({ message: '  halo ', name: '  ' })).toEqual({ ok: true, value: { message: 'halo', name: '' } })
    expect(validateReply({ message: 'halo' }).ok).toBe(true)
  })
  it('menolak pesan kosong, terlalu panjang, atau bukan teks', () => {
    for (const b of [{ message: '  ' }, { message: 'a'.repeat(501) }, { message: 5 }, { message: 'a', name: 'n'.repeat(41) }, { message: 'a', name: {} }, null, 'x'])
      expect(validateReply(b).ok).toBe(false)
  })
  it('menerima tepat di batas panjang', () => {
    expect(validateReply({ message: 'a'.repeat(500), name: 'n'.repeat(40) }).ok).toBe(true)
  })
})

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request('https://web.test/api/reply', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'web.test', origin: 'https://web.test', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }))

describe('POST /api/reply', () => {
  const telegram = vi.fn()
  beforeEach(() => {
    vi.stubGlobal('fetch', telegram)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'RAHASIA'); vi.stubEnv('TELEGRAM_CHAT_ID', '42')
    telegram.mockResolvedValue(new Response('{"ok":true}'))
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); telegram.mockReset() })

  it('meneruskan balasan sebagai teks polos', async () => {
    expect((await post({ message: '<b>halo</b>', name: 'Budi' })).status).toBe(200)
    const sent = JSON.parse(telegram.mock.calls[0][1].body)
    expect(sent.chat_id).toBe('42')
    expect(sent.parse_mode).toBeUndefined()
    expect(sent.text).toContain('Budi')
    expect(sent.text).toContain('<b>halo</b>')
  })
  it('memakai "Tanpa nama" jika nama kosong', async () => {
    await post({ message: 'halo', name: '' })
    expect(JSON.parse(telegram.mock.calls[0][1].body).text).toContain('Tanpa nama')
  })
  it('menolak isi salah, JSON rusak, dan domain lain', async () => {
    expect((await post({ message: '' })).status).toBe(400)
    expect((await post('{rusak')).status).toBe(400)
    expect((await post({ message: 'halo' }, { origin: 'https://lain.test' })).status).toBe(403)
    expect((await post({ message: 'halo' }, { origin: 'null' })).status).toBe(403)
    expect(telegram).not.toHaveBeenCalled()
  })
  it('membuang balasan yang mengisi kolom jebakan', async () => {
    expect((await post({ message: 'spam', website: 'http://x' })).status).toBe(200)
    expect(telegram).not.toHaveBeenCalled()
  })
  it('melaporkan gagal jika Telegram gagal, tanpa membocorkan token', async () => {
    telegram.mockResolvedValue(new Response('{"ok":false}', { status: 401 }))
    expect((await post({ message: 'halo' })).status).toBe(502)
    telegram.mockRejectedValue(new Error('https://api.telegram.org/botRAHASIA'))
    const res = await post({ message: 'halo' })
    expect(res.status).toBe(502)
    expect(await res.text()).not.toContain('RAHASIA')
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('RAHASIA')
  })
  it('melaporkan gagal jika environment variable belum diisi', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '')
    expect((await post({ message: 'halo' })).status).toBe(503)
  })

  describe('saat Telegram sedang ramai', () => {
    const busy = (seconds: number) => new Response(JSON.stringify({ ok: false, error_code: 429, parameters: { retry_after: seconds } }), { status: 429 })
    beforeEach(() => { vi.useFakeTimers() })
    afterEach(() => { vi.useRealTimers() })

    it('menunggu sesuai permintaan Telegram lalu mengirim ulang', async () => {
      telegram.mockResolvedValueOnce(busy(3))
      const result = post({ message: 'halo' })
      await vi.advanceTimersByTimeAsync(2900)
      expect(telegram).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(5000)
      expect((await result).status).toBe(200)
      expect(telegram).toHaveBeenCalledTimes(2)
    })
    it('menyerah dengan status 429 jika waktu tunggunya terlalu lama', async () => {
      telegram.mockImplementation(async () => busy(300))
      const res = await post({ message: 'halo' })
      expect(res.status).toBe(429)
      expect(telegram).toHaveBeenCalledTimes(1)
    })
    it('tidak mengirim ulang saat koneksi putus, supaya tidak ada pesan ganda', async () => {
      telegram.mockRejectedValue(new Error('putus'))
      expect((await post({ message: 'halo' })).status).toBe(502)
      expect(telegram).toHaveBeenCalledTimes(1)
    })
    it('menyampaikan 30 balasan yang dikirim bersamaan, masing-masing tepat sekali', async () => {
      const received: string[] = []
      let free = 0
      telegram.mockImplementation(async (_url: string, init: { body: string }) => {
        if (Date.now() < free) return busy(1)
        free = Date.now() + 1000 // satu pesan per detik
        received.push(JSON.parse(init.body).text)
        return new Response('{"ok":true}')
      })
      const all = Promise.all(Array.from({ length: 30 }, async (_, i) => {
        // Form di browser mencoba lagi jika server menjawab 429
        for (let attempt = 0; attempt < 3; attempt++) {
          const { status } = await post({ message: `pesan ${i}` })
          if (status !== 429) return status
        }
        return 429
      }))
      await vi.advanceTimersByTimeAsync(180_000)
      expect(new Set(await all)).toEqual(new Set([200]))
      expect(received).toHaveLength(30)
      expect(new Set(received).size).toBe(30)
    })
  })
})
