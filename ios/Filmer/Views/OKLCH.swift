import SwiftUI

/// OKLCH colour math (Björn Ottosson's OKLab). Used to keep each brand's hue while normalising every pill
/// to one perceived lightness and chroma, so no service reads louder than another.
enum OKLCH {
    struct LCH { var l: Double; var c: Double; var h: Double }

    static func lch(hex v: UInt32) -> LCH {
        let r = lin(Double((v >> 16) & 0xFF) / 255)
        let g = lin(Double((v >> 8) & 0xFF) / 255)
        let b = lin(Double(v & 0xFF) / 255)
        let l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
        let m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
        let s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
        let L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
        let a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
        let bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
        var h = atan2(bb, a) * 180 / .pi
        if h < 0 { h += 360 }
        return LCH(l: L, c: sqrt(a * a + bb * bb), h: h)
    }

    /// Colour for oklch(l c h), with chroma reduced until the result fits in sRGB.
    static func color(l: Double, c: Double, h: Double, opacity: Double = 1) -> Color {
        var chroma = c
        var rgb = srgb(l: l, c: chroma, h: h)
        var steps = 0
        while !inGamut(rgb), steps < 40 {
            chroma *= 0.92
            rgb = srgb(l: l, c: chroma, h: h)
            steps += 1
        }
        return Color(red: clamp(rgb.0), green: clamp(rgb.1), blue: clamp(rgb.2), opacity: opacity)
    }

    private static func srgb(l: Double, c: Double, h: Double) -> (Double, Double, Double) {
        let rad = h * .pi / 180
        let a = c * cos(rad), b = c * sin(rad)
        let l_ = l + 0.3963377774 * a + 0.2158037573 * b
        let m_ = l - 0.1055613458 * a - 0.0638541728 * b
        let s_ = l - 0.0894841775 * a - 1.2914855480 * b
        let L = l_ * l_ * l_, M = m_ * m_ * m_, S = s_ * s_ * s_
        let r = 4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S
        let g = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S
        let bl = -0.0041960863 * L - 0.7034186147 * M + 1.7076147010 * S
        return (gam(r), gam(g), gam(bl))
    }

    private static func inGamut(_ c: (Double, Double, Double)) -> Bool {
        (-0.002...1.002).contains(c.0) && (-0.002...1.002).contains(c.1) && (-0.002...1.002).contains(c.2)
    }

    private static func lin(_ x: Double) -> Double { x <= 0.04045 ? x / 12.92 : pow((x + 0.055) / 1.055, 2.4) }
    private static func gam(_ x: Double) -> Double { x <= 0.0031308 ? 12.92 * x : 1.055 * pow(max(x, 0), 1 / 2.4) - 0.055 }
    private static func clamp(_ x: Double) -> Double { min(max(x, 0), 1) }
}
