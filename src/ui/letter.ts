import gsap from 'gsap'
import { closing } from '../content/messages'

type Face = 'letter' | 'reply' | 'sent'

export function createLetter(on: { close(): void; again(): void }, reducedMotion: () => boolean) {
  const $ = (id: string) => document.getElementById(id)!
  const dialog = $('letter') as HTMLDialogElement
  const card = dialog.querySelector<HTMLElement>('.card')!
  const message = $('letter-message')
  $('letter-closing').textContent = closing

  const faces: Record<Face, HTMLElement> = { letter: $('face-letter'), reply: $('face-reply'), sent: $('face-sent') }
  const focusTarget: Record<Face, HTMLElement> = { letter: message, reply: $('reply-message'), sent: $('sent-title') }
  const labels: Record<Face, string> = { letter: 'letter-message', reply: 'reply-note', sent: 'sent-title' }

  function setFace(face: Face) {
    for (const [name, el] of Object.entries(faces)) el.hidden = name !== face
    dialog.setAttribute('aria-labelledby', labels[face])
    card.scrollTop = 0
    if (dialog.open) focusTarget[face].focus({ preventScroll: true })
  }

  function flipTo(face: Face) {
    gsap.killTweensOf(card)
    if (reducedMotion()) return setFace(face)
    gsap.timeline()
      .to(card, { rotationY: 90, duration: 0.2, ease: 'power2.in' })
      .add(() => setFace(face))
      .set(card, { rotationY: -90 })
      .to(card, { rotationY: 0, duration: 0.3, ease: 'power2.out', clearProps: 'transform' })
  }

  // Naikkan kartu saat keyboard HP terbuka, supaya tombol kirim tidak tertutup
  const viewport = window.visualViewport
  const fitKeyboard = () => {
    if (!viewport || viewport.scale > 1.01) return // sedang di-zoom, bukan keyboard
    const hidden = Math.max(0, innerHeight - viewport.height - viewport.offsetTop)
    dialog.style.setProperty('--keyboard', `${hidden > 80 ? Math.round(hidden) : 0}px`)
  }
  viewport?.addEventListener('resize', fitKeyboard)
  viewport?.addEventListener('scroll', fitKeyboard)

  $('letter-close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', on.close)
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close() })
  $('reply-open').addEventListener('click', () => flipTo('reply'))
  $('reply-back').addEventListener('click', () => flipTo('letter'))
  for (const id of ['again', 'sent-again']) $(id).addEventListener('click', on.again)

  return {
    open(text: string) {
      // Kata ulang seperti "pelan-pelan" tidak boleh terpotong di tanda hubung
      message.replaceChildren(...text.split(/(\S+-\S+)/).map((part, i) => {
        if (i % 2 === 0) return part
        const word = document.createElement('span')
        word.textContent = part
        return word
      }))
      gsap.killTweensOf(card)
      gsap.set(card, { clearProps: 'all' })
      dialog.showModal()
      setFace('letter')
      if (!reducedMotion()) gsap.from(card, { y: 160, rotation: -5, opacity: 0, duration: 0.7, ease: 'back.out(1.3)', clearProps: 'all' })
    },
    close: () => dialog.close(),
    showSent: () => flipTo('sent'),
    get isOpen() { return dialog.open },
  }
}
