import * as THREE from 'three'
import gsap from 'gsap'
import { BRICK, CREAM, PINE, WOOD, WOOD_DARK } from './colors'
import { add, carve, groundHeight, matte } from './village'

// Jalan setapak dari rumah biru, lewat depan rumah kuning, ke kapel
const PATH: [x: number, z: number][] = [[-0.74, 0.7], [-0.5, 1.34], [-0.12, 1.5], [0.36, 1.44], [0.66, 1.05], [0.7, 0.66]]
const HOME = 1
const STOPS = [0, 3, 5]
// Setengah menghadap pintu, setengah ke kamera, supaya wajahnya terlihat
const POSES = [-0.55, -0.75, 0.55]

/** Rubah kurir dari kayu, dengan syal dan tas surat. */
export function createCourier(doors: THREE.Object3D[], parent: THREE.Object3D) {
  const fur = matte('#d8742f'), cream = matte(CREAM), dark = matte(WOOD_DARK)
  const fox = new THREE.Group(), body = new THREE.Group()
  fox.add(body)

  add(body, carve(new THREE.BoxGeometry(0.13, 0.13, 0.26, 2, 2, 2), 0.02), fur, 0, 0.16, 0)
  add(body, carve(new THREE.BoxGeometry(0.09, 0.09, 0.05), 0.012), cream, 0, 0.15, 0.125)
  const head = new THREE.Group()
  head.position.set(0, 0.28, 0.14)
  body.add(head)
  add(head, carve(new THREE.BoxGeometry(0.17, 0.14, 0.13, 2, 2, 2), 0.02), fur)
  const snout = add(head, new THREE.ConeGeometry(0.055, 0.12, 5), cream, 0, -0.03, 0.11)
  snout.rotation.x = Math.PI / 2
  add(head, new THREE.IcosahedronGeometry(0.017, 1), dark, 0, -0.03, 0.17)
  for (const side of [-1, 1]) {
    add(head, new THREE.ConeGeometry(0.042, 0.1, 4), fur, side * 0.058, 0.11, -0.01)
    add(head, new THREE.IcosahedronGeometry(0.014, 1), dark, side * 0.045, 0.02, 0.07)
    for (const z of [-0.09, 0.09]) add(body, new THREE.BoxGeometry(0.04, 0.11, 0.04), dark, side * 0.045, 0.055, z)
  }
  const tail = new THREE.Group()
  tail.position.set(0, 0.18, -0.12)
  tail.rotation.x = -0.95
  body.add(tail)
  add(tail, carve(new THREE.ConeGeometry(0.07, 0.2, 6), 0.012).rotateX(Math.PI), fur, 0, 0.1)
  add(tail, new THREE.ConeGeometry(0.066, 0.1, 6), cream, 0, 0.245)
  const scarf = add(body, new THREE.TorusGeometry(0.068, 0.025, 6, 10), matte(PINE), 0, 0.215, 0.11)
  scarf.rotation.x = 1.2
  add(body, new THREE.BoxGeometry(0.05, 0.1, 0.13), matte(WOOD), 0.09, 0.16, -0.02)
  add(body, new THREE.BoxGeometry(0.012, 0.04, 0.13), matte(BRICK), 0.12, 0.19, -0.02)
  fox.scale.setScalar(1.12)

  const paper = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 1, side: THREE.DoubleSide })
  const letters = STOPS.map(() => {
    const letter = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.008), paper)
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(Math.PI / 2), matte(BRICK))
    letter.add(seal)
    letter.visible = false
    parent.add(letter)
    return letter
  })

  let at = HOME, moving = false, walk: gsap.core.Timeline | undefined
  const stand = (i: number) => { const [x, z] = PATH[i]; fox.position.set(x, groundHeight(x, z), z) }
  stand(HOME)
  fox.rotation.y = 0.35
  fox.visible = false
  parent.add(fox)

  function turnTo(angle: number) {
    const delta = Math.atan2(Math.sin(angle - fox.rotation.y), Math.cos(angle - fox.rotation.y))
    return { y: fox.rotation.y + delta, duration: 0.18 }
  }

  return {
    /** Muncul; surat berputar di udara lalu masuk ke tasnya. */
    arrive(still: boolean) {
      fox.visible = true
      if (still) return
      gsap.from(fox.scale, { x: 0, y: 0, z: 0, duration: 0.6, delay: 0.9, ease: 'back.out(1.8)' })
      letters.forEach((letter, i) => {
        const turn = { a: i * 2.1, r: 0.9, y: 0.2 }
        letter.visible = true
        letter.scale.setScalar(1)
        const place = () => {
          letter.position.set(Math.cos(turn.a) * turn.r, turn.y + Math.sin(turn.a * 2) * 0.12, Math.sin(turn.a) * turn.r + 0.3)
          letter.rotation.set(turn.a * 1.3, turn.a, Math.sin(turn.a) * 0.6)
        }
        place()
        gsap.timeline({ delay: i * 0.12 })
          .to(turn, { a: turn.a + 5.5, y: 0.75, r: 1.05, duration: 1.7, ease: 'power1.out', onUpdate: place })
          .to(letter.position, { x: fox.position.x, y: fox.position.y + 0.25, z: fox.position.z, duration: 0.5, ease: 'power2.in' })
          .to(letter.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.25 }, '-=0.25')
          .set(letter, { visible: false })
      })
    },
    goTo(house: number, still: boolean) {
      walk?.kill()
      const target = STOPS[house]
      if (still) { stand(target); at = target; fox.rotation.y = POSES[house]; return }
      moving = true
      walk = gsap.timeline({ onComplete: () => { moving = false } })
      let from = { x: fox.position.x, z: fox.position.z }
      const step = Math.sign(target - at)
      const route: number[] = []
      if (step) for (let i = at + step; i !== target + step; i += step) route.push(i)
      else route.push(target)
      for (const i of route) {
        const [x, z] = PATH[i], angle = Math.atan2(x - from.x, z - from.z)
        const length = Math.hypot(x - from.x, z - from.z)
        if (length > 0.01) {
          walk.to(fox.rotation, { y: () => turnTo(angle).y, duration: 0.14 })
          walk.to(fox.position, { x, z, duration: length / 1.7, ease: 'none', onComplete: () => { at = i } }, '<')
        }
        from = { x, z }
      }
      walk.to(fox.rotation, { y: () => turnTo(POSES[house]).y, duration: 0.2 })
    },
    /** Surat terbang dari tas ke pintu. */
    post(house: number, still: boolean) {
      if (still) return
      const letter = letters[house], door = doors[house]
      const goal = new THREE.Vector3(0, 0.2, 0.36).applyEuler(door.rotation).add(door.position)
      letter.visible = true
      letter.rotation.set(0, door.rotation.y, 0)
      letter.position.copy(fox.position).y += 0.35
      gsap.timeline()
        .fromTo(letter.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 0.8, y: 0.8, z: 0.8, duration: 0.2 })
        .to(letter.position, { x: goal.x, z: goal.z, duration: 0.55, ease: 'power1.inOut' }, 0)
        .to(letter.position, { y: goal.y + 0.35, duration: 0.27, ease: 'power2.out' }, 0)
        .to(letter.position, { y: goal.y, duration: 0.28, ease: 'power2.in' }, 0.27)
        .to(letter.scale, { x: 0.05, y: 0.05, z: 0.05, duration: 0.15 }, 0.45)
        .set(letter, { visible: false })
    },
    cheer(still: boolean) {
      if (!still) gsap.to(body.position, { y: 0.16, duration: 0.24, ease: 'power2.out', yoyo: true, repeat: 5 })
    },
    update(time: number, still: boolean) {
      if (!fox.visible) return
      fox.position.y = groundHeight(fox.position.x, fox.position.z) + (moving ? Math.abs(Math.sin(time * 13)) * 0.055 : 0)
      if (still) return
      tail.rotation.z = Math.sin(time * (moving ? 13 : 3.2)) * 0.35
      head.rotation.z = Math.sin(time * 1.3) * 0.07
    },
  }
}
