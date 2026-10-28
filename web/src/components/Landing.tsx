/** Portfolio copy shown beside the phone on wide screens. The store buttons are deliberately inert. */
export function Landing() {
  return (
    <aside className="landing">
      <img className="landing-logo" src="/logo.png" alt="film—er" width="1254" height="1254" decoding="async" />
      <div className="landing-copy">
        <p className="landing-lead">Can't decide what to watch tonight? film—er turns the choice into a game.</p>
        <ol className="landing-steps">
          <li><b>Start with one film you love.</b> That's the only thing we ask.</li>
          <li><b>Swipe.</b> Right if you'd watch it tonight, left if not. Every right swipe teaches film—er what you're in the mood for, and the next cards get sharper. Lefts are free, so be picky.</li>
          <li><b>Showdown.</b> Once your shortlist is full, it's this or that: two films, you tap one, the winner stays until only one is left.</li>
          <li><b>Tonight's pick.</b> One film, plus where to stream it. Done.</li>
        </ol>
        <p>No account, no history, no homework. Every night starts fresh, like a new game.</p>
        <p className="landing-soon">Coming soon.</p>
      </div>
      <div className="store-row">
        <span className="store-wrap" title="Not available">
          <button className="store-pill" disabled aria-disabled="true">
            <svg width="18" height="20" viewBox="0 0 17 20" fill="currentColor" aria-hidden><path d="M14.1 10.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8C4.6 5.4 3 6.3 2.1 7.8c-1.8 3.2-.5 7.9 1.3 10.5.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.2-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2-.8-2-3.1zM11.8 3.7c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z"/></svg>
            <span><small>Download on the</small>App Store</span>
          </button>
        </span>
        <span className="store-wrap" title="Not available">
          <button className="store-pill" disabled aria-disabled="true">
            <svg width="18" height="20" viewBox="0 0 18 20" fill="currentColor" aria-hidden><path d="M.8.5C.5.8.3 1.3.3 1.9v16.2c0 .6.2 1.1.5 1.4l.1.1 9.1-9.1v-.2L.9.4l-.1.1z"/><path d="M13 13.5 10 10.5v-.2l3-3 .1.1 3.6 2c1 .6 1 1.5 0 2.1l-3.6 2-.1 0z" opacity=".8"/><path d="M13.1 13.4 10 10.3.8 19.5c.3.4.9.4 1.5.1l10.8-6.2" opacity=".6"/><path d="M13.1 7.2 2.3.9C1.7.5 1.1.6.8 1l9.2 9.3 3.1-3.1z" opacity=".9"/></svg>
            <span><small>Get it on</small>Google Play</span>
          </button>
        </span>
      </div>
      <p className="landing-hint">Until then, the phone on the left is the real thing. Give it a spin.</p>
    </aside>
  )
}
