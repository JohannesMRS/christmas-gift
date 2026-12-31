import type { SnowScene } from './types'

/** Ilustrasi diam untuk perangkat tanpa WebGL. Alurnya tetap sama. */
export function createFallback(host: HTMLElement): SnowScene {
  host.innerHTML = `
  <svg viewBox="0 0 400 460">
    <path d="M95 350h210l28 92H67z" fill="#7a4a31"/><path d="M80 398h240l5 18H75z" fill="#b5442e"/>
    <circle cx="200" cy="200" r="176" fill="#1c2c50" stroke="#f6ead2" stroke-width="5"/>
    <path d="M34 258q80-34 166-14t166 6a176 176 0 0 1-332 8" fill="#f6ead2"/>
    <path d="m200 72 34 66h-16l32 58h-18l34 66H134l34-66h-18l32-58h-16z" fill="#2f5d50"/>
    <circle data-tree cx="200" cy="70" r="11" fill="#6f88a6"/>
    ${[[70, 210], [165, 262], [262, 206]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M4 30h62v48H4z" fill="#6f88a6"/><path d="M-4 32 35-6l39 38z" fill="#b5442e"/><path data-house d="M23 42h24v22H23z" fill="#14213d"/></g>`).join('')}
    <g fill="#f6ead2">${[[110, 110], [290, 120], [150, 60], [255, 70], [90, 170], [310, 175], [270, 150], [128, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
  </svg>`
  const light = (selector: string, index = 0) => host.querySelectorAll(selector)[index]?.setAttribute('fill', '#ffc766')
  return {
    shake() {}, flurry() {}, setHinting() {}, story() {}, focus() {}, showWhole() {}, sweep() {}, ringBell() {},
    deliver: (i) => light('[data-house]', i),
    finale: async () => { light('[data-tree]'); await new Promise((r) => setTimeout(r, 1200)) },
    endFinale: () => light('[data-tree]'),
  }
}
