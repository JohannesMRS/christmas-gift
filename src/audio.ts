const KEY = 'bola-salju:bisu'

/** Kotak musik dan kembang api lembut, dibuat langsung dengan Web Audio. */
export function createAudio() {
  const button = document.getElementById('mute')!
  let ctx: AudioContext | undefined
  let master: GainNode | undefined
  let muted = false
  try { muted = localStorage.getItem(KEY) === '1' } catch { /* abaikan */ }

  const render = () => button.setAttribute('aria-pressed', String(muted))
  render()
  button.addEventListener('click', () => {
    muted = !muted
    try { localStorage.setItem(KEY, muted ? '1' : '0') } catch { /* abaikan */ }
    if (ctx && master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02)
    render()
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume() })

  function note(midi: number, delay = 0, volume = 0.22) {
    if (!ctx || !master) return
    const t = ctx.currentTime + 0.02 + delay
    const freq = 440 * 2 ** ((midi - 69) / 12)
    for (const [ratio, level, decay] of [[1, 1, 1.6], [3, 0.22, 0.6], [6.2, 0.07, 0.2]]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain()
      osc.frequency.value = freq * ratio
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(volume * level, t + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
      osc.connect(gain).connect(master)
      osc.start(t)
      osc.stop(t + decay)
    }
  }
  const melody = (notes: [midi: number, beat: number][], tempo: number) => notes.forEach(([m, b]) => note(m, b * tempo))

  return {
    /** Harus dipanggil dari sentuhan pengguna. */
    unlock() {
      try {
        if (!ctx) {
          ctx = new AudioContext()
          master = ctx.createGain()
          master.gain.value = muted ? 0 : 0.5
          master.connect(ctx.destination)
        }
        if (ctx.state === 'suspended') void ctx.resume()
      } catch { /* browser tanpa audio */ }
    },
    // "Malam Kudus" (1818), domain publik
    shake: () => melody([[79, 0], [81, 1.5], [79, 2], [76, 3], [79, 6], [81, 7.5], [79, 8], [76, 9]], 0.21),
    delivered: () => melody([[72, 0], [77, 1], [81, 2], [84, 3]], 0.11),
    bell: (index: number) => note([65, 72, 79][index], 0, 0.32),
    tick: () => note(91, 0, 0.07),
    // "Auld Lang Syne", domain publik
    finale: () => melody([[72, 0], [77, 1], [77, 2.5], [77, 3], [81, 4], [79, 5], [77, 6.5], [79, 7], [81, 8], [77, 9], [77, 10.5], [81, 11], [84, 12], [86, 13]], 0.3),
    firework() {
      if (!ctx || !master) return
      const length = Math.floor(ctx.sampleRate * 0.9)
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 5
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
      src.buffer = buffer
      filter.type = 'lowpass'
      filter.frequency.value = 500
      gain.gain.value = 0.3
      src.connect(filter).connect(gain).connect(master)
      src.start()
    },
  }
}
