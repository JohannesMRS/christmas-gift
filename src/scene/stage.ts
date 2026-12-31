import * as THREE from 'three'
import { CREAM, NIGHT } from './colors'

/** Renderer, kamera, dan lampu. Bidang pandang disesuaikan dengan tata letak HTML. */
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(NIGHT)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 80)

  scene.add(new THREE.HemisphereLight('#a9c0ea', '#5a4038', 1.5))
  const key = new THREE.DirectionalLight('#fff0da', 2.3)
  key.position.set(-4, 7, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 4
  key.shadow.bias = -0.0008
  key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 })
  scene.add(key)
  const rim = new THREE.DirectionalLight('#7fa2e0', 1.4)
  rim.position.set(5, 3, -5)
  scene.add(rim)

  // Meja: lingkaran cahaya yang memudar ke latar
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const gradient = g.createRadialGradient(128, 128, 20, 128, 128, 128)
  gradient.addColorStop(0, '#fff')
  gradient.addColorStop(1, '#000')
  g.fillStyle = gradient
  g.fillRect(0, 0, 256, 256)
  const table = new THREE.Mesh(
    new THREE.CircleGeometry(7, 48),
    new THREE.MeshStandardMaterial({ color: '#2a3c66', alphaMap: new THREE.CanvasTexture(c), transparent: true, roughness: 1, depthWrite: false }),
  )
  table.rotation.x = -Math.PI / 2
  table.position.y = -2.72
  table.receiveShadow = true
  scene.add(table)

  /** Tinggi dunia yang harus terlihat; dianimasikan saat kembang api. */
  const frame = { x: 0, top: 2.15, bottom: -3.2, width: 4.5 }

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const wide = w >= 900 || (w > h && w >= 560)
    // Di HP, 316px terbawah milik teks (lihat `main` di styles.css)
    const narrowHeight = Math.max(h * 0.4, h - 326)
    const region = wide
      ? { x: w * 0.71, y: h / 2, w: w * 0.54, h: h * 0.94 }
      : { x: w / 2, y: 6 + narrowHeight / 2, w, h: narrowHeight }
    const height = frame.top - frame.bottom, centerY = (frame.top + frame.bottom) / 2
    const pxPerUnit = Math.min(region.h / height, region.w / frame.width)
    const distance = h / pxPerUnit / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
    const tilt = 0.17
    camera.position.set(frame.x, centerY + Math.sin(tilt) * distance, Math.cos(tilt) * distance)
    camera.lookAt(frame.x, centerY, 0)
    camera.aspect = w / h
    camera.setViewOffset(w, h, w / 2 - region.x, h / 2 - region.y, w, h)
  }
  function resize() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    layout()
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  return {
    scene, camera, frame, layout, renderer,
    start(update: (dt: number, time: number) => void) {
      let last = performance.now()
      const tick = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05)
        last = now
        update(dt, now / 1000)
        renderer.render(scene, camera)
      }
      const run = () => { last = performance.now(); renderer.setAnimationLoop(document.hidden ? null : tick) }
      document.addEventListener('visibilitychange', run)
      run()
    },
  }
}

/** Titik bulat lembut untuk salju dan kembang api. */
export function dotTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')!
  const gradient = g.createRadialGradient(16, 16, 6, 16, 16, 16)
  gradient.addColorStop(0, CREAM)
  gradient.addColorStop(1, 'rgba(246,234,210,0)')
  g.fillStyle = gradient
  g.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(c)
}
