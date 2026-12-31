import * as THREE from 'three'
import type { SceneEvents } from './types'

const TAP_SLOP = 10
const SHAKE_DISTANCE = 150

/** Membedakan ketukan (rumah atau bola) dari geseran (goyang). */
export function createInput(canvas: HTMLCanvasElement, camera: THREE.Camera, houses: THREE.Object3D[], globe: THREE.Object3D, on: SceneEvents) {
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2()
  const ball = new THREE.Sphere(), center = new THREE.Vector3()
  const drag = { active: false, x: 0, y: 0 }
  let id = -1, startX = 0, startY = 0, lastX = 0, lastY = 0, travelled = 0, shaken = false

  function pick(e: PointerEvent): number | 'globe' | null {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    const hit = raycaster.intersectObjects(houses, false)[0]
    if (hit) return hit.object.userData.house as number
    ball.set(globe.getWorldPosition(center), 2.2)
    return raycaster.ray.intersectsSphere(ball) ? 'globe' : null
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (id !== -1 || pick(e) === null) return
    id = e.pointerId
    canvas.setPointerCapture(id)
    startX = lastX = e.clientX
    startY = lastY = e.clientY
    travelled = 0
    shaken = false
  })
  canvas.addEventListener('pointermove', (e) => {
    if (id === -1) {
      if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) === null ? '' : 'grab'
      return
    }
    if (e.pointerId !== id) return
    travelled += Math.hypot(e.clientX - lastX, e.clientY - lastY)
    lastX = e.clientX
    lastY = e.clientY
    drag.active = travelled > TAP_SLOP
    drag.x = e.clientX - startX
    drag.y = e.clientY - startY
    if (!shaken && travelled > SHAKE_DISTANCE) { shaken = true; on.shake() }
  })
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    id = -1
    drag.active = false
    if (e.type === 'pointercancel' || travelled > TAP_SLOP) return
    const target = pick(e)
    if (typeof target === 'number') on.house(target)
    else if (target) on.tap()
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)
  return drag
}
