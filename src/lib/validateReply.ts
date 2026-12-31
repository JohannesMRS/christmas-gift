export const MAX_MESSAGE = 500
export const MAX_NAME = 40

export type ReplyResult =
  | { ok: true; value: { message: string; name: string } }
  | { ok: false; error: string }

export function validateReply(body: unknown): ReplyResult {
  const { message, name = '' } = (body ?? {}) as Record<string, unknown>
  if (typeof message !== 'string' || !message.trim()) return { ok: false, error: 'Pesannya masih kosong. Tulis sesuatu dulu, ya.' }
  if (typeof name !== 'string') return { ok: false, error: 'Nama tidak valid.' }
  const value = { message: message.trim(), name: name.trim() }
  if (value.message.length > MAX_MESSAGE) return { ok: false, error: `Pesannya terlalu panjang. Maksimal ${MAX_MESSAGE} karakter.` }
  if (value.name.length > MAX_NAME) return { ok: false, error: `Namanya terlalu panjang. Maksimal ${MAX_NAME} karakter.` }
  return { ok: true, value }
}
