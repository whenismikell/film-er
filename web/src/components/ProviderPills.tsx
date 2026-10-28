import { providerSummary, kindLabel, type Card } from '../lib/api'
import { providerColor, providerIcon, providerURL } from '../lib/providers'
import { AppleTV, ArrowUpRight, Cart, Play, Ticket } from './Icons'

const ICONS = { appletv: AppleTV, play: Play, ticket: Ticket, cart: Cart }

export function ProviderPills({ card, region, showHeaders = true }: { card: Card; region: string; showHeaders?: boolean }) {
  return (
    <div className="pills-groups">
      {providerSummary(card).map((group) => (
        <div key={group.kind} className="pills-group">
          {showHeaders && <div className="section-label">{kindLabel(group.kind)}</div>}
          <div className="pills">
            {group.providers.map((p) => {
              const Icon = ICONS[providerIcon(p.name, group.kind)]
              const color = providerColor(p.name)
              return (
                <a key={p.id} className="pill" href={providerURL(p, card, region)} target="_blank" rel="noopener"
                  style={{ color, background: providerColor(p.name, 0.2) }} aria-label={`${kindLabel(group.kind)} on ${p.name}`}>
                  <Icon width={16} height={16} />
                  <span>{p.name}</span>
                  <ArrowUpRight width={12} height={12} strokeWidth={3} />
                </a>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
