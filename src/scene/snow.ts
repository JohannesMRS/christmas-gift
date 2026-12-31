import * as THREE from 'three'
import { dotTexture } from './stage'
import { groundHeight } from './village'

const LIMIT = 1.86

/** Salju di dalam bola: melayang, berputar saat digoyang, lalu mengendap. */
export function createSnow(count: number) {
  const pos = new Float32Array(count * 3), vel = new Float32Array(count * 3), rest = new Float32Array(count)
  let swirl = 0

  const drop = (i: number, anywhere: boolean) => {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 1.7
    const x = Math.cos(a) * r, z = Math.sin(a) * r, roof = Math.sqrt(LIMIT * LIMIT - r * r)
    const floor = groundHeight(x, z)
    pos.set([x, anywhere ? floor + Math.random() * (roof - floor) : roof, z], i * 3)
    vel.fill(0, i * 3, i * 3 + 3)
  }
  for (let i = 0; i < count; i++) {
    drop(i, true)
    // Sebagian besar sudah mengendap saat pertama dibuka
    if (i > count * 0.18) { pos[i * 3 + 1] = groundHeight(pos[i * 3], pos[i * 3 + 2]) + 0.01; rest[i] = 1e9 }
  }

  const geometry = new THREE.BufferGeometry()
  const attribute = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('position', attribute)
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: dotTexture(), size: 0.052, transparent: true, depthWrite: false }))
  points.frustumCulled = false
  points.renderOrder = 5

  return {
    points,
    stir(power: number) {
      swirl = Math.min(swirl + power * 1.6, 3)
      for (let i = 0; i < count; i++) {
        const k = i * 3
        rest[i] = 0
        vel[k] += (Math.random() - 0.5) * 3 * power
        vel[k + 1] += (0.6 + Math.random() * 3.2) * power
        vel[k + 2] += (Math.random() - 0.5) * 3 * power
      }
    },
    update(dt: number, time: number) {
      swirl *= Math.exp(-dt * 0.7)
      const drag = Math.exp(-dt * 1.5)
      for (let i = 0; i < count; i++) {
        const k = i * 3
        if (rest[i] > 0) {
          rest[i] -= dt
          if (rest[i] <= 0) drop(i, false)
          continue
        }
        const x = pos[k], y = pos[k + 1], z = pos[k + 2]
        vel[k] = vel[k] * drag + (-z * swirl * 1.3 + Math.sin(time * 0.9 + i) * 0.12) * dt
        vel[k + 1] = vel[k + 1] * drag - (0.34 + (i % 7) * 0.035) * dt
        vel[k + 2] = vel[k + 2] * drag + (x * swirl * 1.3 + Math.cos(time * 0.8 + i * 1.7) * 0.12) * dt
        let nx = x + vel[k] * dt, ny = y + vel[k + 1] * dt, nz = z + vel[k + 2] * dt
        const r = Math.hypot(nx, ny, nz)
        if (r > LIMIT) {
          const s = LIMIT / r
          nx *= s; ny *= s; nz *= s
          vel[k] *= 0.6; vel[k + 1] *= 0.6; vel[k + 2] *= 0.6
        }
        const floor = groundHeight(nx, nz) + 0.01
        if (ny <= floor) {
          ny = floor
          vel[k] = vel[k + 1] = vel[k + 2] = 0
          // Seperlima butir terus berputar sebagai salju ringan
          rest[i] = i % 5 === 0 ? 0.5 + Math.random() * 5 : 1e9
        }
        pos[k] = nx; pos[k + 1] = ny; pos[k + 2] = nz
      }
      attribute.needsUpdate = true
    },
  }
}
