export type Phase = 'idle' | 'village' | 'task' | 'finale' | 'letter' | 'done'

/** Alur pengunjung: goyang, antar surat ke setiap rumah, puncak, surat untuknya. */
export function createJourney(houses: number) {
  const delivered = new Set<number>()
  let phase: Phase = 'idle'
  let returnTo: Phase = 'done'
  let active: number | null = null

  return {
    get phase() { return phase },
    get active() { return active },
    get deliveredCount() { return delivered.size },
    isDelivered: (house: number) => delivered.has(house),
    shake(): 'story' | 'snow' | 'letter' | 'ignored' {
      if (phase === 'done') return 'letter'
      if (phase === 'village') return 'snow'
      if (phase !== 'idle') return 'ignored'
      phase = 'village'
      return 'story'
    },
    visit(house: number): boolean {
      if (phase !== 'village' || delivered.has(house)) return false
      active = house
      phase = 'task'
      return true
    },
    leave() {
      if (phase !== 'task') return
      active = null
      phase = 'village'
    },
    deliver(): boolean {
      if (phase !== 'task' || active === null) return false
      delivered.add(active)
      active = null
      phase = delivered.size === houses ? 'finale' : 'village'
      return true
    },
    openLetter() {
      if (phase === 'letter') return
      returnTo = phase === 'idle' ? 'idle' : phase === 'village' || phase === 'task' ? 'village' : 'done'
      active = null
      phase = 'letter'
    },
    closeLetter() {
      if (phase === 'letter') phase = returnTo
    },
  }
}
