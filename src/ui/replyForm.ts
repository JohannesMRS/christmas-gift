import { MAX_MESSAGE, validateReply } from '../lib/validateReply'

export function createReplyForm(onSent: () => void) {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const form = $<HTMLFormElement>('face-reply')
  const message = $<HTMLTextAreaElement>('reply-message')
  const error = $('reply-error'), count = $('reply-count')
  const send = $<HTMLButtonElement>('reply-send')
  let sending = false

  const showCount = () => { count.textContent = `${message.value.length}/${MAX_MESSAGE}` }
  const showError = (text: string, invalid = false) => {
    error.textContent = text
    message.setAttribute('aria-invalid', String(invalid))
  }
  message.addEventListener('input', () => { showCount(); if (error.textContent) showError('') })
  showCount()

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (sending) return
    const data = Object.fromEntries(new FormData(form))
    const result = validateReply(data)
    if (!result.ok) { showError(result.error, true); message.focus(); return }

    sending = true
    send.disabled = true
    send.textContent = 'Mengirim...'
    showError('')
    // Kalau lama, berarti Telegram sedang ramai dan server masih mencoba.
    const slow = setTimeout(() => { send.textContent = 'Sedang ramai, sebentar...' }, 5000)
    const attempt = () => fetch('/api/reply', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...result.value, website: data.website }),
      signal: AbortSignal.timeout(55000),
    })
    try {
      let res = await attempt()
      for (let retry = 0; res.status === 429 && retry < 2; retry++) res = await attempt()
      // Cek isi jawaban juga, supaya halaman HTML dari server lain tidak dianggap sukses.
      if (!res.ok || !(await res.json()).ok) throw new Error()
      form.reset()
      showCount()
      send.textContent = 'Kirim balasan'
      onSent()
    } catch {
      showError('Balasanmu belum terkirim. Cek koneksimu, lalu coba lagi. Tulisanmu masih ada di sini.')
      send.textContent = 'Coba lagi'
    } finally {
      clearTimeout(slow)
      sending = false
      send.disabled = false
    }
  })
}
