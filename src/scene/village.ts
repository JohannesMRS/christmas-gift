import * as THREE from 'three'
import gsap from 'gsap'
import { BRICK, CREAM, DUSK, NIGHT, PINE, WINDOW, WOOD, WOOD_DARK } from './colors'

const GROUND = -0.72
export const groundHeight = (x: number, z: number) => GROUND + Math.sin(x * 2.1 + 0.6) * 0.05 + Math.cos(z * 2.6 + x) * 0.045

export const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true })
const palette = { cream: matte(CREAM), brick: matte(BRICK), pine: matte(PINE), dusk: matte(DUSK), wood: matte(WOOD), dark: matte(WOOD_DARK), sand: matte('#dcb98c') }

/** Geser titik sedikit supaya bentuknya seperti kayu yang dipotong tangan. */
export function carve<T extends THREE.BufferGeometry>(geometry: T, amount: number): T {
  const p = geometry.attributes.position
  const hash = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) - 0.5 }
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1000) / 1000)
    p.setXYZ(i, x + hash(x, y, z) * amount, y + hash(y, z, x) * amount, z + hash(z, x, y) * amount)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

interface HouseSpec { w: number; h: number; d: number; roof: number; wall: THREE.Material; tile: THREE.Material; windows: [x: number, y: number][]; tower?: boolean }

function buildHouse({ w, h, d, roof, wall, tile, windows, tower }: HouseSpec) {
  const group = new THREE.Group()
  const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + roof], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)))
  add(group, carve(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), 0.015), wall)

  const angle = Math.atan2(roof, w / 2), slope = Math.hypot(w / 2, roof) + 0.09
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(0, h + roof, 0)
    pivot.rotation.z = -side * angle
    group.add(pivot)
    add(pivot, carve(new THREE.BoxGeometry(slope, 0.05, d + 0.12), 0.015), tile, (side * slope) / 2, 0.025)
    add(pivot, carve(new THREE.BoxGeometry(slope * 0.72, 0.05, d + 0.08, 3, 1, 3), 0.04), palette.cream, side * slope * 0.36, 0.068)
  }

  const glow = new THREE.MeshStandardMaterial({ color: NIGHT, emissive: WINDOW, emissiveIntensity: 0, roughness: 0.6 })
  const front = d / 2
  for (const [x, y] of windows) {
    add(group, new THREE.BoxGeometry(0.155, 0.175, 0.03), palette.cream, x, y, front, false)
    add(group, new THREE.BoxGeometry(0.115, 0.135, 0.035), glow, x, y, front + 0.004, false)
    add(group, new THREE.BoxGeometry(0.014, 0.135, 0.04), palette.cream, x, y, front + 0.005, false)
    add(group, new THREE.BoxGeometry(0.115, 0.014, 0.04), palette.cream, x, y, front + 0.005, false)
  }
  add(group, new THREE.BoxGeometry(0.15, 0.25, 0.04), palette.dark, 0, 0.125, front, false)

  if (tower) {
    add(group, carve(new THREE.BoxGeometry(0.22, 0.36, 0.22), 0.012), wall, 0, h + roof + 0.05, front - 0.16)
    add(group, new THREE.BoxGeometry(0.09, 0.12, 0.03), glow, 0, h + roof + 0.08, front - 0.045, false)
    const cap = add(group, carve(new THREE.ConeGeometry(0.21, 0.36, 4), 0.012), tile, 0, h + roof + 0.4, front - 0.16)
    cap.rotation.y = Math.PI / 4
  } else {
    add(group, carve(new THREE.BoxGeometry(0.11, 0.3, 0.11), 0.012), palette.dark, w * 0.27, h + roof * 0.85, -d * 0.2)
    add(group, carve(new THREE.BoxGeometry(0.14, 0.05, 0.14), 0.015), palette.cream, w * 0.27, h + roof * 0.85 + 0.17, -d * 0.2)
  }

  const lamp = new THREE.PointLight('#ff9d42', 0, 1.7, 1.6)
  lamp.position.set(0, 0.32, front + 0.3)
  group.add(lamp)
  return { group, glow, lamp, lit: false }
}

function buildTree(height: number, tiers: number, radius: number) {
  const group = new THREE.Group()
  add(group, new THREE.CylinderGeometry(radius * 0.13, radius * 0.17, height * 0.2, 6), palette.wood, 0, height * 0.08)
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, r = radius * (1 - k * 0.72), th = (height * 1.25) / tiers
    const y = height * 0.14 + (height * 0.82 * i) / tiers + th / 2
    add(group, carve(new THREE.ConeGeometry(r, th, 9), radius * 0.09), palette.pine, 0, y).rotation.y = i * 0.9
    add(group, carve(new THREE.ConeGeometry(r * 0.52, th * 0.5, 9), radius * 0.05), palette.cream, 0, y + th * 0.27).rotation.y = i * 0.9
  }
  return group
}

export function createVillage() {
  const group = new THREE.Group()

  // Tanah: bola yang bagian atasnya diratakan menjadi gundukan salju
  const land = new THREE.IcosahedronGeometry(1.94, 14)
  const p = land.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i)
    if (p.getY(i) > GROUND - 0.06) {
      const r = Math.hypot(x, z), k = r > 1.79 ? 1.79 / r : 1
      x *= k
      z *= k
      p.setXYZ(i, x, groundHeight(x, z), z)
    }
  }
  land.computeVertexNormals()
  add(group, land, palette.cream, 0, 0, 0, false)

  const place = (object: THREE.Object3D, x: number, z: number, turn = 0) => {
    object.position.set(x, groundHeight(x, z) - 0.03, z)
    object.rotation.y = turn
    group.add(object)
  }

  const houses = [
    buildHouse({ w: 0.66, h: 0.62, d: 0.6, roof: 0.36, wall: palette.dusk, tile: palette.brick, windows: [[-0.2, 0.42], [0.2, 0.42]] }),
    buildHouse({ w: 0.62, h: 0.36, d: 0.5, roof: 0.34, wall: palette.sand, tile: palette.brick, windows: [[-0.2, 0.22], [0.2, 0.22]] }),
    buildHouse({ w: 0.6, h: 0.5, d: 0.66, roof: 0.34, wall: palette.brick, tile: palette.dusk, windows: [[-0.19, 0.32], [0.19, 0.32]], tower: true }),
  ]
  place(houses[0].group, -1.06, 0.1, 0.32)
  place(houses[1].group, 0.02, 1.0, 0.04)
  place(houses[2].group, 1.06, 0.06, -0.32)

  // Gundukan salju di pintu rumah kuning
  const drifts = [[-0.13, 0.05, 0.32], [0.12, 0.05, 0.33], [0, 0.07, 0.36], [-0.05, 0.17, 0.31], [0.07, 0.24, 0.3]].map(([x, y, z], i) => {
    const drift = add(houses[1].group, carve(new THREE.IcosahedronGeometry(0.115 - i * 0.006, 1), 0.03), palette.cream, x, y, z)
    drift.scale.y = 0.85
    return drift
  })

  // Untaian lampu di atap rumah biru
  const stringBulb = new THREE.MeshStandardMaterial({ color: '#5b5143', emissive: WINDOW, emissiveIntensity: 0 })
  for (let i = -4; i <= 4; i++) add(houses[0].group, new THREE.IcosahedronGeometry(0.026, 1), stringBulb, i * 0.088, 0.93 - Math.abs(i) * 0.096, 0.385, false)

  // Area ketuk lebih besar daripada rumahnya
  const targets = houses.map((house, i) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.15, 0.8), new THREE.MeshBasicMaterial({ visible: false }))
    box.position.y = 0.48
    box.userData.house = i
    house.group.add(box)
    return box
  })

  const tree = buildTree(1.75, 4, 0.56)
  place(tree, 0, -0.3)
  place(buildTree(0.62, 3, 0.2), -0.56, -0.72)
  place(buildTree(0.8, 3, 0.25), 0.58, -0.85, 1)
  place(buildTree(0.42, 3, 0.15), -1.5, 0.52, 2)
  place(buildTree(0.5, 3, 0.17), 1.5, 0.5, 3)
  place(buildTree(0.55, 3, 0.18), -1.32, -0.72, 1)
  place(buildTree(0.5, 3, 0.17), 1.36, -0.66, 2)

  // Lampu pohon
  const bulbMaterial = new THREE.MeshStandardMaterial({ color: '#8b7a5c', emissive: WINDOW, emissiveIntensity: 0 })
  const COUNT = 46
  const bulbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.026, 1), bulbMaterial, COUNT)
  const matrix = new THREE.Matrix4()
  for (let i = 0; i < COUNT; i++) {
    const k = i / COUNT, a = k * Math.PI * 9
    const r = 0.53 * (1 - k * 0.86) + 0.015
    bulbs.setMatrixAt(i, matrix.makeTranslation(Math.cos(a) * r, 0.34 + k * 1.32, Math.sin(a) * r))
  }
  tree.add(bulbs)

  const starShape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 0.055 : 0.13, a = (i / 10) * Math.PI * 2 + Math.PI / 2
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)
  }))
  add(tree, new THREE.ExtrudeGeometry(starShape, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02), bulbMaterial, 0, 1.94, 0, false)
  const treeLamp = new THREE.PointLight('#ff9d42', 0, 3.2, 1.4)
  treeLamp.position.set(0, 1.1, 0.75)
  tree.add(treeLamp)

  let hinting = false
  return {
    group, targets,
    houseGroups: houses.map((house) => house.group),
    sweep(i: number, still: boolean) {
      const drift = drifts[i]
      if (!drift) return
      if (still) { drift.visible = false; return }
      const side = i % 2 ? 1 : -1
      gsap.timeline({ onComplete: () => { drift.visible = false } })
        .to(drift.position, { x: `+=${side * 0.4}`, z: '+=0.12', duration: 0.4, ease: 'power1.out' })
        .to(drift.position, { y: '+=0.22', duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, 0)
        .to(drift.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.22 }, 0.2)
    },
    ringBell() {
      gsap.fromTo(houses[2].group.scale, { y: 0.95 }, { y: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' })
    },
    setHinting(on: boolean) { hinting = on },
    lightHouse(i: number, animate: boolean) {
      const house = houses[i]
      house.lit = true
      if (i === 0) gsap.to(stringBulb, { emissiveIntensity: 1, duration: 0.5 })
      gsap.to(house.glow, { emissiveIntensity: 1, duration: 0.5, ease: 'power2.out' })
      gsap.to(house.lamp, { intensity: 0.75, duration: 0.5, ease: 'power2.out' })
      if (animate) gsap.fromTo(house.group.scale, { y: 0.86 }, { y: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' })
    },
    lightTree() {
      gsap.to(bulbMaterial, { emissiveIntensity: 1, duration: 0.9 })
      gsap.to(treeLamp, { intensity: 1.5, duration: 0.9 })
    },
    update(time: number) {
      houses.forEach((house, i) => {
        if (!house.lit) house.glow.emissiveIntensity = hinting ? 0.14 + 0.12 * Math.sin(time * 2.6 - i * 1.1) : 0
      })
    },
  }
}
