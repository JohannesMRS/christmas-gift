export interface SnowScene {
  /** Goyangan penuh; salju beterbangan. */
  shake(): void
  /** Salju turun sebentar tanpa goyangan. */
  flurry(): void
  /** Surat beterbangan, lalu kamera masuk ke desa. */
  story(): void
  /** Kurir berjalan ke rumah dan kamera mendekat; `null` kembali ke seluruh desa. */
  focus(house: number | null): void
  /** Tampilkan bola salju secara utuh, seperti saat pertama dibuka. */
  showWhole(): void
  /** Singkirkan satu gundukan salju di pintu rumah kuning. */
  sweep(index: number): void
  ringBell(): void
  /** Surat masuk ke rumah dan lampunya menyala. */
  deliver(house: number): void
  /** Petunjuk halus bahwa rumah bisa diketuk. */
  setHinting(on: boolean): void
  /** Selesai saat 2027 sudah tampil; `onBurst` dipanggil di setiap kembang api. */
  finale(onBurst: () => void): Promise<void>
  /** Hentikan puncak acara dan tampilkan keadaan akhirnya. */
  endFinale(): void
}
export interface SceneEvents {
  shake(): void
  house(index: number): void
  /** Ketukan di bola, di luar rumah. */
  tap(): void
}
