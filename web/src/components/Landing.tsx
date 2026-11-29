import appStore from '../assets/app-store-mono.svg?raw'
import googlePlay from '../assets/google-play-mono.svg?raw'

/** Portfolio copy shown beside the phone on wide screens, or above the demo button on a phone.
 *  The store buttons are deliberately inert. */
export function Landing({ mobile = false, onDemo }: { mobile?: boolean; onDemo?: () => void }) {
  return (
    <aside className={mobile ? 'landing landing-mobile' : 'landing'}>
      <img className="landing-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="film-er" width="1254" height="1254" decoding="async" />
      <div className="landing-copy">
        <p className="landing-lead">Can't decide what to watch tonight?<br />film-er turns the choice into a game.</p>
        <ol className="landing-steps">
          <li><b>Start with one film.</b> Pick a film similar to what you're in the mood to watch. That's the one input required.</li>
          <li><b>Swipe.</b> Right if you'd watch it tonight, left if not. Every right swipe teaches film-er what you're in the mood for, and the next cards get sharper. Lefts are free, so be picky.</li>
          <li><b>Showdown.</b> Once your shortlist is full, it's this or that: two films, you tap one, the winner stays until only one is left.</li>
          <li><b>Tonight's pick.</b> One film, plus where to stream it. Done.</li>
        </ol>
        <p className="landing-soon">Coming soon.</p>
      </div>
      <div className="store-row">
        <span className="store-wrap" title="Not available">
          <button className="store-pill" disabled aria-disabled="true" aria-label="Available on the App Store (not available yet)">
            <span className="store-art store-art-apple" aria-hidden dangerouslySetInnerHTML={{ __html: appStore }} />
          </button>
        </span>
        <span className="store-wrap" title="Not available">
          <button className="store-pill" disabled aria-disabled="true" aria-label="Get it on Google Play (not available yet)">
            <span className="store-art store-art-play" aria-hidden dangerouslySetInnerHTML={{ __html: googlePlay }} />
          </button>
        </span>
      </div>
      {mobile ? (
        <>
          <button className="demo-btn" onClick={onDemo}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M3.5 1.8v10.4a.6.6 0 0 0 .9.5l8.3-5.2a.6.6 0 0 0 0-1L4.4 1.3a.6.6 0 0 0-.9.5z" fill="currentColor" /></svg>
            Demo app
          </button>
          <p className="landing-hint">Until then, try the web version of the app in the demo above.<br />It's Tinder, for films.</p>
        </>
      ) : (
        <p className="landing-hint">Until then, try the web version of the app on the phone on the left.<br />It's Tinder, for films.</p>
      )}
    </aside>
  )
}
