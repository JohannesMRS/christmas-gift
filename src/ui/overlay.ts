import type { Phase } from '../state'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const HOUSES = [
  { name: 'Rumah biru', wall: '#6f88a6', roof: '#b5442e', task: { title: 'Lampunya padam.', hint: 'Putar potongan kabel sampai listriknya tersambung.' }, thanks: 'Akhirnya terang. Makasih, kurir!' },
  { name: 'Rumah kuning', wall: '#dcb98c', roof: '#b5442e', task: { title: 'Pintunya tertimbun.', hint: 'Sapu saljunya supaya surat bisa masuk.' }, thanks: 'Pintunya bisa dibuka lagi!' },
  { name: 'Kapel', wall: '#b5442e', roof: '#6f88a6', task: { title: 'Tiru loncengnya.', hint: 'Perhatikan urutannya, lalu bunyikan lagi.' }, thanks: 'Merdu sekali. Suratnya sudah sampai.' },
]

export interface View {
  phase: Phase
  active: number | null
  isDelivered(house: number): boolean
  lastDelivered: number | null
}

export function createOverlay(on: { shake(): void; house(i: number): void; skip(): void; leave(): void }) {
  const main = $('overlay'), title = $('title'), hint = $('hint'), status = $('status')
  const shake = $<HTMLButtonElement>('shake'), houses = $('houses'), task = $('task'), skip = $('skip'), leave = $('leave')

  const buttons = HOUSES.map((house, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="${house.wall}" d="M7 14h18v14H7z"/><path fill="${house.roof}" d="M3 16 16 4l13 12-2.5 2.5L16 9 5.5 18.5z"/><path class="pane" d="M13 19h6v6h-6z"/></svg><span>${house.name}</span>`
    b.addEventListener('click', () => on.house(i))
    houses.append(b)
    return b
  })
  shake.addEventListener('click', on.shake)
  skip.addEventListener('click', on.skip)
  leave.addEventListener('click', on.leave)

  function copy({ phase, active, isDelivered, lastDelivered }: View): [title: string, hint: string] {
    const left = HOUSES.filter((_, i) => !isDelivered(i)).length
    if (phase === 'task') return [HOUSES[active!].task.title, HOUSES[active!].task.hint]
    if (phase === 'finale') return ['Desanya terang!', 'Eh, masih ada satu surat di tas. Untukmu.']
    if (phase === 'done') return ['Masih ada surat lain.', 'Goyangkan lagi untuk membacanya.']
    if (phase === 'village') return lastDelivered === null
      ? ['Suratnya beterbangan!', 'Bantu rubah kurir mengantar tiga surat. Ketuk salah satu rumah.']
      : [left === 1 ? 'Tinggal satu surat.' : 'Tinggal dua surat.', `${HOUSES[lastDelivered].name}: “${HOUSES[lastDelivered].thanks}”`]
    return ['Ada kiriman untukmu.', 'Goyangkan bola saljunya.']
  }

  let busy = false

  return {
    say(text: string) { status.textContent = text },
    render(view: View, takeFocus = false) {
      const { phase } = view
      if (phase === 'letter') return // surat menutupi UI; biarkan apa adanya
      const hadFocus = takeFocus || main.contains(document.activeElement)
      main.dataset.phase = phase
      ;[title.textContent, hint.textContent] = copy(view)
      status.textContent = phase === 'idle' ? '' : `${title.textContent} ${hint.textContent}`
      shake.disabled = busy
      shake.textContent = phase === 'done' ? 'Goyangkan lagi' : 'Goyangkan'
      shake.hidden = phase !== 'idle' && phase !== 'done'
      houses.hidden = phase !== 'village'
      task.hidden = phase !== 'task'
      leave.hidden = phase !== 'task'
      skip.hidden = phase === 'done' || phase === 'task'
      buttons.forEach((b, i) => {
        const done = view.isDelivered(i)
        b.classList.toggle('done', done)
        b.setAttribute('aria-disabled', String(done))
        b.setAttribute('aria-label', done ? `${HOUSES[i].name}, surat sudah diantar` : `Antar surat ke ${HOUSES[i].name}`)
      })
      // Jangan biarkan fokus keyboard hilang saat tombolnya diganti.
      const active = document.activeElement as HTMLElement | null
      if (hadFocus && (!active || active === document.body || active.offsetParent === null)) {
        const next = phase === 'village' ? buttons.find((_, i) => !view.isDelivered(i)) : main.querySelector<HTMLElement>('.controls > :not([hidden]) button, .controls > button:not([hidden])')
        ;(next ?? title).focus()
      }
    },
    setBusy(value: boolean) { busy = shake.disabled = value },
  }
}
