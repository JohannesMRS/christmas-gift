import * as THREE from 'three'
import { BRICK, CREAM, NIGHT, WOOD, WOOD_DARK } from './colors'

export const RADIUS = 2

/** Bola kaca dan alas kayu bubut. */
export function createGlobe() {
  const group = new THREE.Group()

  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS, 64, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }`,
      // Tepi terang, ditambah dua pantulan seperti jendela di kaca
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        float pane(vec2 p, vec2 c, vec2 s){ vec2 d = abs(p-c)-s; return 1.-smoothstep(0.,.018,max(d.x,d.y)); }
        void main(){
          vec3 n = normalize(vN);
          float rim = pow(1.-max(dot(n,normalize(vV)),0.),2.6);
          vec2 p = vec2(n.x + n.y*.28, n.y - n.x*.22);
          float shine = pane(p, vec2(-.38,.66), vec2(.085,.10)) + pane(p, vec2(-.18,.68), vec2(.085,.10));
          vec3 color = mix(vec3(.60,.74,.95), vec3(1.,.96,.88), shine);
          gl_FragColor = vec4(color, clamp(rim*.62 + shine*.42 + .025, 0., 1.));
          #include <colorspace_fragment>
        }`,
    }),
  )
  glass.renderOrder = 10
  group.add(glass)

  const wood = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 })
  const turned = (points: [number, number][], color: string) => {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 48), wood(color))
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  turned([[1.3, -1.36], [1.36, -1.42], [1.5, -1.46], [1.54, -1.56], [1.48, -1.66]], WOOD_DARK)
  turned([[1.48, -1.66], [1.52, -1.74], [1.58, -2.2], [1.64, -2.3]], WOOD)
  turned([[1.64, -2.3], [1.74, -2.33], [1.76, -2.42], [1.72, -2.47]], BRICK)
  turned([[1.72, -2.47], [1.86, -2.52], [1.88, -2.68], [1.84, -2.72], [0, -2.72]], WOOD_DARK)

  // Label kertas melengkung mengikuti alas
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 160
  const g = c.getContext('2d')!
  g.fillStyle = CREAM
  g.fillRect(0, 0, 512, 160)
  g.strokeStyle = BRICK
  g.lineWidth = 6
  g.strokeRect(14, 14, 484, 132)
  g.fillStyle = NIGHT
  g.font = "84px Caprasimo, Georgia, serif"
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('Untukmu', 256, 82)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(1.545, 1.595, 0.38, 24, 1, true, -0.4, 0.8),
    new THREE.MeshStandardMaterial({ map, roughness: 0.9 }),
  )
  label.position.y = -1.98
  group.add(label)

  return group
}
