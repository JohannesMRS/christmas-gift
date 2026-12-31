// Akhiran .js diperlukan karena Vercel menjalankan function ini sebagai ESM.
import { validateReply } from '../src/lib/validateReply.js'

// Harus di bawah maxDuration di vercel.json dan batas waktu di replyForm.ts
const PATIENCE = 40_000
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const json = (status: number, body: object) => Response.json(body, { status })

function sameOrigin(request: Request): boolean {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(request.headers.get('origin') ?? '').host === host
  } catch {
    return false
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request)) return json(403, { error: 'Permintaan ditolak.' })

  const body = await request.json().catch(() => null)
  // Kolom jebakan: tidak terlihat oleh manusia, jadi hanya bot yang mengisinya.
  if (body?.website) return json(200, { ok: true })

  const reply = validateReply(body)
  if (!reply.ok) return json(400, { error: reply.error })

  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) {
    console.error('TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diisi')
    return json(503, { error: 'Balasan belum bisa diterima.' })
  }

  const { message, name } = reply.value
  const deadline = Date.now() + PATIENCE
  try {
    while (true) {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `Balasan dari: ${name || 'Tanpa nama'}\n\n${message}`,
          link_preview_options: { is_disabled: true },
        }),
        signal: AbortSignal.timeout(8000),
      })
      if (res.ok) return json(200, { ok: true })
      // Hanya 429 yang diulang: pesannya pasti belum terkirim, jadi tidak akan ganda.
      if (res.status !== 429) {
        console.error('Telegram menolak balasan, status', res.status)
        break
      }
      const asked = Number((await res.json().catch(() => null))?.parameters?.retry_after) || 1
      // Jeda acak supaya balasan yang datang bersamaan tidak mencoba lagi bersamaan
      const pause = asked * 1000 + Math.random() * 3000
      if (Date.now() + pause > deadline) return json(429, { error: 'Telegram sedang ramai.' })
      await wait(pause)
    }
  } catch {
    // Error asli tidak dicatat karena URL-nya bisa memuat token.
    console.error('Telegram tidak bisa dihubungi')
  }
  return json(502, { error: 'Balasan belum terkirim.' })
}
