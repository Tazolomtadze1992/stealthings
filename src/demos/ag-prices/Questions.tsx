import { useId, useState } from 'react'
import './questions.css'

/**
 * Questions that open on their own, the first one open from the start. The answer opens in 0.25s, quick at first and
 * soft at the end, and the small arrow turns over in 0.2s. Clicking again half way simply turns it round.
 */
const LIST = [
  ['How do guest cards work?', 'A guest card costs $1 a day. It stops after 24 hours and cannot be used again.'],
  ['Can I reuse a card?', 'No. A card belongs to one person. If you buy ten and give out one, you have nine left, even after that person has left your company.'],
  ['Can I pay every month?', 'Cards are paid once a year. Templates can be paid every month.'],
  ['Which ways to pay do you take?', 'Bank cards and bank transfers. We do not take cash or checks.'],
  ['How safe is the system?', 'It runs in several places at once, keeps a copy of itself and stores all customer data encrypted.'],
  ['Does it work with the readers I already have?', 'It depends. If your reader is certified for phones it should work. If it is not, try a sample card first, it takes a minute.'],
  ['Do you have a lot of people?', 'For more than 25,000 cards there are lower prices and a contract you can leave. Tell us what you need.'],
]

function Question({ ask, answer, first }: { ask: string; answer: string; first: boolean }) {
  const id = useId()
  const [open, setOpen] = useState(first)
  return (
    <div className="ag-prices-question">
      <h3><button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {ask}<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7l3 3 3-3" /></svg>
      </button></h3>
      <div id={id} data-open={open || undefined}><p>{answer}</p></div>
    </div>
  )
}

export function Questions() {
  return (
    <section className="ag-prices-questions">
      <div>
        <header><h2>Frequently <br />asked questions</h2><p>Quick answers to common questions about pricing, privacy, setup, and more.</p></header>
        <div>{LIST.map(([ask, answer], i) => <Question key={ask} ask={ask} answer={answer} first={i === 0} />)}</div>
      </div>
    </section>
  )
}
