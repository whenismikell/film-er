import SwiftUI
import UIKit

/// Character-level text morph, after torph (torph.lochie.me). Characters shared between the old and the
/// new string keep their identity and slide into place as the layout changes; new characters grow from
/// zero width at their final position while fading and un-blurring, one after another; removed characters
/// shrink and blur away. Widths are measured with the UIFont so nothing ever overlaps.
struct TextMorph: View {
    let text: String
    var uiFont: UIFont = .preferredFont(forTextStyle: .largeTitle)
    var stagger: Duration = .milliseconds(90)

    private struct Glyph: Identifiable, Equatable {
        let id: Int
        let char: Character
        var visible: Bool
    }

    @State private var glyphs: [Glyph] = []
    @State private var nextID = 0
    @State private var morphTask: Task<Void, Never>?

    var body: some View {
        HStack(spacing: 0) {
            ForEach(glyphs) { g in
                Text(String(g.char))
                    .font(Font(uiFont))
                    .fixedSize()
                    .frame(width: g.visible ? width(of: g.char) : 0, alignment: .leading)
                    .opacity(g.visible ? 1 : 0)
                    .blur(radius: g.visible ? 0 : 5)
                    .offset(x: g.visible ? 0 : -4)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(text)
        .onAppear {
            if glyphs.isEmpty { glyphs = text.map { fresh($0, visible: true) } }
        }
        .onChange(of: text) { _, new in
            morphTask?.cancel()
            morphTask = Task { await morph(to: new) }
        }
    }

    private func width(of c: Character) -> CGFloat {
        (String(c) as NSString).size(withAttributes: [.font: uiFont]).width.rounded(.up)
    }

    private func fresh(_ c: Character, visible: Bool) -> Glyph {
        defer { nextID += 1 }
        return Glyph(id: nextID, char: c, visible: visible)
    }

    private func morph(to target: String) async {
        let old = glyphs
        let new = Array(target)
        let keep = lcs(old.map(\.char), new)          // pairs (oldIndex, newIndex), ascending
        let keptOld = Set(keep.map(\.0))

        // 1. Shrink the dropped characters away.
        if keptOld.count < old.count {
            withAnimation(.spring(duration: 0.4, bounce: 0.1)) {
                glyphs = old.map { g in
                    var g = g
                    if !keptOld.contains(old.firstIndex(of: g)!) { g.visible = false }
                    return g
                }
            }
            try? await Task.sleep(for: .milliseconds(380))
            if Task.isCancelled { return }
        }

        // 2. Build the target sequence: kept glyphs in order, new glyphs inserted hidden.
        var result: [Glyph] = []
        var newIDs: [Int] = []
        var keepIter = keep.makeIterator()
        var nextKeep = keepIter.next()
        for (j, ch) in new.enumerated() {
            if let k = nextKeep, k.1 == j {
                result.append(old[k.0])
                nextKeep = keepIter.next()
            } else {
                let g = fresh(ch, visible: false)
                newIDs.append(g.id)
                result.append(g)
            }
        }
        glyphs = result

        // 3. Grow the new characters in, left to right.
        for id in newIDs {
            try? await Task.sleep(for: stagger)
            if Task.isCancelled { return }
            withAnimation(.spring(duration: 0.5, bounce: 0.18)) {
                if let i = glyphs.firstIndex(where: { $0.id == id }) { glyphs[i].visible = true }
            }
        }
    }

    private func lcs(_ a: [Character], _ b: [Character]) -> [(Int, Int)] {
        let n = a.count, m = b.count
        var dp = Array(repeating: Array(repeating: 0, count: m + 1), count: n + 1)
        for i in stride(from: n - 1, through: 0, by: -1) {
            for j in stride(from: m - 1, through: 0, by: -1) {
                dp[i][j] = a[i] == b[j] ? dp[i + 1][j + 1] + 1 : max(dp[i + 1][j], dp[i][j + 1])
            }
        }
        var pairs: [(Int, Int)] = []
        var i = 0, j = 0
        while i < n, j < m {
            if a[i] == b[j] {
                pairs.append((i, j)); i += 1; j += 1
            } else if dp[i + 1][j] >= dp[i][j + 1] {
                i += 1
            } else {
                j += 1
            }
        }
        return pairs
    }
}
