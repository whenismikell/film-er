// OKLCH hue extraction (Björn Ottosson's OKLab), for the provider pills: keep each brand's hue, share L/C.
export function hueOfHex(hex: number): number {
  const lin = (x: number) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))
  const r = lin(((hex >> 16) & 0xff) / 255), g = lin(((hex >> 8) & 0xff) / 255), b = lin((hex & 0xff) / 255)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  let h = (Math.atan2(bb, a) * 180) / Math.PI
  if (h < 0) h += 360
  return h
}
