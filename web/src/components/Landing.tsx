/** Portfolio copy shown beside the phone on wide screens. The store buttons are deliberately inert. */
export function Landing() {
  return (
    <aside className="landing">
      <img className="landing-logo" src="/logo.png" alt="film-er" width="1254" height="1254" decoding="async" />
      <div className="landing-copy">
        <p className="landing-lead">Can't decide what to watch tonight? film-er turns the choice into a game.</p>
        <ol className="landing-steps">
          <li><b>Start with one film you love.</b> That's the only thing we ask.</li>
          <li><b>Swipe.</b> Right if you'd watch it tonight, left if not. Every right swipe teaches film-er what you're in the mood for, and the next cards get sharper. Lefts are free, so be picky.</li>
          <li><b>Showdown.</b> Once your shortlist is full, it's this or that: two films, you tap one, the winner stays until only one is left.</li>
          <li><b>Tonight's pick.</b> One film, plus where to stream it. Done.</li>
        </ol>
        <p>No account, no history, no homework. Every night starts fresh, like a new game.</p>
        <p className="landing-soon">Coming soon.</p>
      </div>
      <div className="store-row">
        <span className="store-wrap" title="Not available">
          <button className="store-pill" disabled aria-disabled="true" aria-label="Download on the App Store (not available yet)">
            <span className="store-art store-art-apple" aria-hidden />
          </button>
        </span>
        <span className="store-wrap" title="Not available">
          <button className="store-pill" disabled aria-disabled="true" aria-label="Get it on Google Play (not available yet)">
            <span className="store-art store-art-play" aria-hidden />
          </button>
        </span>
      </div>
      <p className="landing-hint">Until then, the phone on the left is the real thing. Give it a spin.</p>
    </aside>
  )
}
