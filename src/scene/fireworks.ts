import * as THREE from 'three'
import gsap from 'gsap'
import { BRICK, CREAM, WINDOW } from './colors'
import { dotTexture } from './stage'

const BURSTS = 7, SPARKS = 110
export const YEAR_Y = 2.85

export function createFireworks() {
  const group = new THREE.Group()
  const map = dotTexture()
  const makePoints = (count: number, size: number) => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map, size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    points.frustumCulled = false
    group.add(points)
    return points
  }

  const sparks = makePoints(BURSTS * SPARKS, 0.24)
  const velocity = new Float32Array(BURSTS * SPARKS * 3)
  const life = new Float32Array(BURSTS)
  const tint = Array.from({ length: BURSTS }, () => new THREE.Color())
  const palette = [WINDOW, CREAM, BRICK].map((c) => new THREE.Color(c))
  let next = 0

  // Titik-titik angka 2027 diambil dari teks yang digambar di canvas
  const c = document.createElement('canvas')
  c.width = 260
  c.height = 90
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.font = '92px Caprasimo, Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('2027', 130, 48)
  const pixels = g.getImageData(0, 0, 260, 90).data
  const targets: number[] = []
  for (let y = 0; y < 90; y += 3) for (let x = 0; x < 260; x += 3)
    if (pixels[(y * 260 + x) * 4 + 3] > 128) targets.push((x - 130) / 74, (45 - y) / 74 + YEAR_Y, 0)
  const total = targets.length / 3
  const year = makePoints(total, 0.18)
  const yearColor = new THREE.Color(WINDOW)
  const from = new Float32Array(targets.map((_, i) => (i % 3 === 1 ? YEAR_Y - 0.6 : 0) + (Math.random() - 0.5) * 5))
  const state = { form: 0, glow: 0 }

  function drawYear() {
    const p = year.geometry.attributes.position, col = year.geometry.attributes.color
    for (let i = 0; i < total; i++) {
      const k = gsap.utils.clamp(0, 1, state.form * 1.5 - (i % 17) / 34)
      const e = 1 - (1 - k) ** 3
      const at = (n: number) => from[i * 3 + n] + (targets[i * 3 + n] - from[i * 3 + n]) * e
      p.setXYZ(i, at(0), at(1), at(2))
      col.setXYZ(i, yearColor.r * state.glow, yearColor.g * state.glow, yearColor.b * state.glow)
    }
    p.needsUpdate = col.needsUpdate = true
  }
  year.visible = false

  return {
    group, state, drawYear,
    showYear(visible: boolean) { year.visible = visible },
    burst(x: number, y: number, z: number) {
      const b = next++ % BURSTS
      life[b] = 1
      tint[b].copy(palette[b % 3])
      const p = sparks.geometry.attributes.position
      const speed = 1.9 + Math.random() * 0.9
      for (let i = 0; i < SPARKS; i++) {
        const n = b * SPARKS + i
        p.setXYZ(n, x, y, z)
        // Sebaran merata di permukaan bola
        const v = 1 - (2 * (i + 0.5)) / SPARKS, r = Math.sqrt(1 - v * v), a = i * 2.39996
        const s = speed * (i % 3 ? 1 : 0.6)
        velocity.set([Math.cos(a) * r * s, v * s, Math.sin(a) * r * s], n * 3)
      }
    },
    update(dt: number) {
      if (!life.some((l) => l > 0)) return
      const p = sparks.geometry.attributes.position, col = sparks.geometry.attributes.color
      const drag = Math.exp(-dt * 1.3)
      for (let b = 0; b < BURSTS; b++) {
        if (life[b] <= 0) continue
        life[b] = Math.max(0, life[b] - dt / 2.1)
        for (let i = 0; i < SPARKS; i++) {
          const n = b * SPARKS + i, k = n * 3
          velocity[k] *= drag
          velocity[k + 1] = velocity[k + 1] * drag - 0.55 * dt
          velocity[k + 2] *= drag
          p.setXYZ(n, p.getX(n) + velocity[k] * dt, p.getY(n) + velocity[k + 1] * dt, p.getZ(n) + velocity[k + 2] * dt)
          const glow = Math.min(1, life[b] * 1.6)
          col.setXYZ(n, tint[b].r * glow, tint[b].g * glow, tint[b].b * glow)
        }
      }
      p.needsUpdate = col.needsUpdate = true
    },
  }
}
