import '@fontsource/caprasimo/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import './styles.css'
import { createAudio } from './audio'
import { messages } from './content/messages'
import { createMessageDeck } from './lib/messageDeck'
import { createFallback } from './scene/fallback'
import type { SceneEvents, SnowScene } from './scene/types'
import { createJourney } from './state'
import { createLetter } from './ui/letter'
import { createOverlay } from './ui/overlay'
import { createReplyForm } from './ui/replyForm'
import { createTasks, SWEEP_HOUSE } from './ui/tasks'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const reducedMotion = () => motion.matches
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
let storage: Storage | undefined
try { storage = localStorage } catch { /* storage diblokir */ }

const journey = createJourney(3)
const deck = createMessageDeck(messages, storage)
const audio = createAudio()
const overlay = createOverlay({ shake, house, skip: openLetter, leave })
const tasks = createTasks(document.getElementById('task')!, overlay.say, {
  solved: delivered,
  sweep(index) { scene?.sweep(index); audio.tick() },
  turn: audio.tick,
  bell(index) { scene?.ringBell(); audio.bell(index) },
})
const letter = createLetter({
  close() {
    journey.closeLetter()
    render(true)
  },
  again() {
    letter.close()
    shakeForLetter()
  },
}, reducedMotion)
createReplyForm(() => {
  // Surat bisa saja sudah ditutup selagi balasan dikirim.
  if (letter.isOpen) letter.showSent()
  scene?.flurry()
})

let scene: SnowScene | undefined
let waitingForLetter = false
let lastDelivered: number | null = null
let settling = false // surat sedang masuk; tahan ketukan berikutnya

function render(takeFocus = false) {
  overlay.render({ phase: journey.phase, active: journey.active, isDelivered: journey.isDelivered, lastDelivered }, takeFocus)
  scene?.setHinting(journey.phase === 'village')
}

function openLetter() {
  audio.unlock()
  if (letter.isOpen) return
  const wasFinale = journey.phase === 'finale'
  if (journey.phase === 'task') tasks.close()
  journey.openLetter()
  // Setelah surat ditutup, bola salju selalu terlihat utuh lagi.
  if (wasFinale) scene?.endFinale()
  else scene?.showWhole()
  letter.open(deck.next())
}

function shakeForLetter() {
  if (waitingForLetter) return
  waitingForLetter = true
  overlay.setBusy(true)
  scene?.shake()
  audio.shake()
  setTimeout(() => {
    waitingForLetter = false
    overlay.setBusy(false)
    openLetter()
  }, reducedMotion() ? 500 : 1700)
}

function shake() {
  audio.unlock()
  if (!scene || waitingForLetter) return
  if (journey.phase === 'task') {
    tasks.sweep() // menggeser di depan pintu juga menyapu salju
    return
  }
  const result = journey.shake()
  if (result === 'letter') return shakeForLetter()
  if (result === 'ignored') return
  scene.shake()
  if (result === 'snow') return // boleh digoyang lagi sambil bermain
  scene.story()
  audio.shake()
  render()
}

function house(index: number) {
  audio.unlock()
  if (journey.phase === 'idle' || journey.phase === 'done') return shake()
  if (journey.phase === 'task') {
    if (index === SWEEP_HOUSE) tasks.sweep()
    return
  }
  if (settling || !journey.visit(index)) return
  tasks.open(index)
  scene?.focus(index)
  render()
}

function leave() {
  tasks.close()
  journey.leave()
  scene?.focus(null)
  render()
}

async function delivered() {
  const index = journey.active
  if (index === null || !journey.deliver()) return
  lastDelivered = index
  scene?.deliver(index)
  audio.delivered()
  // Surat masuk dan lampu menyala dulu, baru kamera mundur.
  settling = true
  await wait(reducedMotion() ? 0 : 1100)
  settling = false
  tasks.close()
  if (journey.phase === 'village') scene?.focus(null)
  render()
  if (journey.phase !== 'finale') return
  audio.finale()
  await scene?.finale(audio.firework)
  if (journey.phase === 'finale') openLetter()
}

async function loadScene(): Promise<SnowScene> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement
  const events: SceneEvents = { shake, house, tap: () => { if (journey.phase !== 'village') shake() } }
  try {
    // Font dipakai untuk label alas dan angka 2027.
    const [{ createScene }] = await Promise.all([
      import('./scene'),
      Promise.race([document.fonts.load('84px Caprasimo'), new Promise((r) => setTimeout(r, 2500))]),
    ])
    return createScene(canvas, events, reducedMotion)
  } catch (error) {
    console.warn('Adegan 3D tidak tersedia, memakai ilustrasi.', error)
    return createFallback(document.getElementById('scene')!)
  }
}

scene = await loadScene()
render()
