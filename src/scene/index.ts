import * as THREE from 'three'
import gsap from 'gsap'
import { createCourier } from './courier'
import { createFireworks } from './fireworks'
import { createGlobe } from './globe'
import { createInput } from './input'
import { createSnow } from './snow'
import { createStage } from './stage'
import type { SceneEvents, SnowScene } from './types'
import { createVillage } from './village'

const PIVOT = -2.7 // bola miring dari dasar alasnya

export function createScene(canvas: HTMLCanvasElement, on: SceneEvents, reducedMotion: () => boolean): SnowScene {
  const stage = createStage(canvas)
  const village = createVillage()
  const courier = createCourier(village.houseGroups, village.group)
  const snow = createSnow(matchMedia('(min-width: 900px)').matches ? 3000 : 1500)
  const fireworks = createFireworks()

  const contents = new THREE.Group()
  contents.position.y = -PIVOT
  contents.add(createGlobe(), village.group, snow.points)
  const globe = new THREE.Group()
  globe.position.y = PIVOT
  globe.add(contents)
  stage.scene.add(globe, fireworks.group)

  const drag = createInput(canvas, stage.camera, village.targets, contents, on)
  const tilt = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0 }
  const home = { ...stage.frame }
  let timeline: gsap.core.Timeline | undefined
  let finish: (() => void) | undefined

  stage.start((dt, time) => {
    const still = reducedMotion()
    const pull = drag.active && !still
    const targetZ = pull ? THREE.MathUtils.clamp(-drag.x * 0.0022, -0.3, 0.3) : 0
    const targetX = pull ? THREE.MathUtils.clamp(drag.y * 0.0012, -0.12, 0.16) : 0
    tilt.vz += ((targetZ - tilt.z) * 130 - tilt.vz * 9) * dt
    tilt.vx += ((targetX - tilt.x) * 130 - tilt.vx * 9) * dt
    tilt.z += tilt.vz * dt
    tilt.x += tilt.vx * dt
    const targetYaw = pull ? THREE.MathUtils.clamp(drag.x * 0.004, -0.7, 0.7) : still ? 0 : Math.sin(time * 0.35) * 0.09
    tilt.yaw += (targetYaw - tilt.yaw) * Math.min(1, dt * 5)
    globe.rotation.set(tilt.x, 0, tilt.z)
    contents.rotation.y = tilt.yaw

    snow.update(still ? dt * 0.5 : dt, time)
    village.update(still ? 0 : time)
    courier.update(time, still)
    fireworks.update(dt)
  })

  const VILLAGE = { x: 0, top: 1.45, bottom: -1.55, width: 3.7 }
  const CLOSE_UPS = [
    { x: -0.88, top: 0.62, bottom: -0.98, width: 1.75 },
    { x: 0.12, top: 0.5, bottom: -1.3, width: 1.75 },
    { x: 0.92, top: 0.8, bottom: -0.98, width: 1.75 },
  ]
  let frameTween: gsap.core.Tween | undefined
  function view(target: typeof home, duration: number, delay = 0) {
    frameTween?.kill()
    const still = reducedMotion()
    frameTween = gsap.to(stage.frame, { ...target, duration: still ? 0 : duration, delay: still ? 0 : delay, ease: 'power2.inOut', onUpdate: stage.layout, onComplete: stage.layout })
  }
  const yearIn = (duration: number) => gsap.timeline()
    .add(() => fireworks.showYear(true))
    .to(fireworks.state, { form: 1, duration, ease: 'none', onUpdate: fireworks.drawYear }, 0)
    .to(fireworks.state, { glow: 1, duration: 0.6, onUpdate: fireworks.drawYear }, 0)

  return {
    shake() {
      if (reducedMotion()) return snow.stir(0.35)
      snow.stir(1)
      gsap.timeline()
        .add(() => { tilt.vz += 3.4 })
        .add(() => { tilt.vz -= 5; snow.stir(0.3) }, 0.22)
        .add(() => { tilt.vz += 3.6 }, 0.46)
    },
    flurry: () => snow.stir(reducedMotion() ? 0.25 : 0.55),
    story() {
      courier.arrive(reducedMotion())
      view(VILLAGE, 1.6, 0.9)
    },
    focus(house) {
      if (house === null) return view(VILLAGE, 0.9)
      courier.goTo(house, reducedMotion())
      view(CLOSE_UPS[house], 1.1)
    },
    showWhole: () => view(home, 1.1),
    sweep: (i) => village.sweep(i, reducedMotion()),
    ringBell: () => { if (!reducedMotion()) village.ringBell() },
    deliver(house) {
      courier.post(house, reducedMotion())
      village.lightHouse(house, !reducedMotion())
    },
    setHinting: village.setHinting,
    finale(onBurst) {
      return new Promise((resolve) => {
        finish = resolve
        village.lightTree()
        const still = reducedMotion()
        courier.cheer(still)
        view({ ...home, top: 3.75 }, 1.6, 1)
        timeline = gsap.timeline({ onComplete: () => resolve() })
        if (still) {
          fireworks.state.form = 1
          timeline.add(yearIn(0.1), 0.3).to({}, { duration: 2.5 })
          return
        }
        const sky: [number, number, number][] = [[-2.3, 2.5, -3], [2.4, 2.9, -3], [0.1, 3.0, -4], [-2.7, 0.9, -3], [2.8, 1.3, -3], [-1.5, 2.9, -3], [1.7, 2.7, -3]]
        sky.forEach(([x, y, z], i) => timeline!.add(() => { fireworks.burst(x, y, z); onBurst() }, 2.1 + i * 0.48))
        timeline.add(yearIn(1.7), 2.8).to({}, { duration: 1.9 })
      })
    },
    endFinale() {
      timeline?.kill()
      timeline = undefined
      village.lightTree()
      // Angka tahun memudar, kamera kembali
      gsap.to(fireworks.state, { glow: 0, duration: 0.6, onUpdate: fireworks.drawYear, onComplete: () => fireworks.showYear(false) })
      view(home, 1.1)
      finish?.()
      finish = undefined
    },
  }
}
