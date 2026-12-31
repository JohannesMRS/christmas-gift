import { describe, expect, it } from 'vitest'
import { createJourney } from '../src/state'

const deliver = (j: ReturnType<typeof createJourney>, i: number) => { j.visit(i); return j.deliver() }

describe('journey', () => {
  it('berjalan dari goyangan, tiga antaran, puncak, sampai surat', () => {
    const j = createJourney(3)
    expect(j.phase).toBe('idle')
    expect(j.shake()).toBe('story')
    expect(j.phase).toBe('village')
    expect(j.visit(1)).toBe(true)
    expect([j.phase, j.active]).toEqual(['task', 1])
    expect(j.deliver()).toBe(true)
    expect([j.phase, j.active, j.deliveredCount]).toEqual(['village', null, 1])
    deliver(j, 0); deliver(j, 2)
    expect(j.phase).toBe('finale')
    j.openLetter()
    expect(j.phase).toBe('letter')
  })
  it('tidak bisa ke rumah sebelum digoyang, dua kali, atau saat tugas lain terbuka', () => {
    const j = createJourney(3)
    expect(j.visit(0)).toBe(false)
    j.shake(); deliver(j, 0)
    expect(j.visit(0)).toBe(false)
    j.visit(1)
    expect(j.visit(2)).toBe(false)
    expect(j.active).toBe(1)
  })
  it('bisa meninggalkan tugas dan mencobanya lagi', () => {
    const j = createJourney(3)
    j.shake(); j.visit(2); j.leave()
    expect([j.phase, j.active, j.deliveredCount]).toEqual(['village', null, 0])
    expect(j.deliver()).toBe(false)
    expect(j.visit(2)).toBe(true)
  })
  it('goyangan di desa hanya menambah salju, saat tugas diabaikan', () => {
    const j = createJourney(3)
    j.shake()
    expect(j.shake()).toBe('snow')
    j.visit(0)
    expect(j.shake()).toBe('ignored')
  })
  it('langsung memberi surat pada goyangan setelah selesai', () => {
    const j = createJourney(1)
    j.shake(); deliver(j, 0)
    expect(j.shake()).toBe('ignored')
    j.openLetter()
    expect(j.shake()).toBe('ignored')
    j.closeLetter()
    expect([j.phase, j.shake()]).toEqual(['done', 'letter'])
  })
  it('jalan pintas kembali ke permainan, dari tugas kembali ke desa', () => {
    const j = createJourney(3)
    j.openLetter(); j.closeLetter()
    expect(j.phase).toBe('idle')
    j.shake(); j.visit(0); j.openLetter(); j.closeLetter()
    expect([j.phase, j.active]).toEqual(['village', null])
  })
})
