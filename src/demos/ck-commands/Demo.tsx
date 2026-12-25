import type { ReactNode } from 'react'
import type { DemoProps } from '../../shell/registry'
import './ck-commands.css'

/**
 * ROWS OF COMMANDS
 * Three rows of command chips drift sideways between a heading and three small columns.
 *
 * HOW IT WORKS
 * 1. Every row is one set of chips written twice. It moves by exactly half its length and starts again, and you cannot
 *    see the jump because the second half looks the same as the first. No script, only one CSS animation per row.
 * 2. The rows never march together: 100s to the left, 57s to the right and 44s to the left. They also start in the
 *    middle of their trip (40, 10 and 30 seconds in), so the first look is already a good mix.
 * 3. Only the middle 40% is fully there. Towards both sides the rows fade to nothing over 30% of the width, so three
 *    loud rows read as a soft cloud. On a phone they run to the screen edges and fade only on the last 32px.
 * 4. Put the mouse on a row and that row stops, so you can read it.
 * 5. $ is something you type yourself, ❯ is something you ask an agent. The sign is paler than the words.
 *
 * Reduced motion: the rows stand still.
 * Differs from the original: own commands (as long as the real ones, to the letter), words and icons. Inter Tight and
 * Inter instead of Suisse, Geist Mono for the chips.
 */
const ROWS: { time: number; start: number; back?: boolean; chips: string[] }[] = [
  { time: 100, start: 40, chips: ['$npx tessera@next init', '❯Check how people log in to my app', '$tessera test', '$tessera events listen', '$tessera rules get'] },
  { time: 57, start: 10, back: true, chips: ['$tessera add teams', '$npx tessera@next mcp install', '❯Ask for a second code when signing in', '$tessera open user'] },
  { time: 44, start: 30, chips: ['$tessera status', '❯Set up my app for teams with their roles', '$tessera ship', '$tessera up', '$tessera status', '❯Set up my app for teams with their roles', '$tessera ship', '$tessera up'] },
]
const COLUMNS: { title: string; text: string; link: string; icon: ReactNode }[] = [
  { title: 'Manage it over MCP', text: 'Let your agent set up your Tessera app’s people, teams, and domains.', link: 'Explore the MCP server',
    icon: <path d="m2 14 2.2-2.2M8.9 4.3l2.8 2.8M11.7 1.5 9.8 3.4M14.5 4.3l-1.9 1.9M7.3 3.5l5.2 5.2-1.3 1.3a3.7 3.7 0 0 1-5.2-5.2L7.3 3.5Z" /> },
  { title: 'A CLI built for agents', text: 'No questions to get stuck on, and answers come back as JSON.', link: 'Explore the CLI',
    icon: <><rect x="2.7" y="2.7" width="10.6" height="10.6" rx="1.4" /><path d="m5 5.4 1.2 1.2L5 7.8M8 7.7h1.4" /></> },
  { title: 'Works with your agent', text: 'Bring the coding agent you already use and set up Tessera in one go.', link: 'Explore Tessera for agents',
    icon: <><circle cx="5.8" cy="5" r="2.3" /><path d="M1.4 13.3c0-2.2 1.7-4 3.9-4M12.3 1.4c.2 1.5.8 2.1 2.3 2.3-1.5.2-2.1.8-2.3 2.3-.2-1.5-.8-2.1-2.3-2.3 1.5-.2 2.1-.8 2.3-2.3ZM4.7 13.3h8.1c.3 0 .6-.2.7-.5l.9-3.2c.1-.5-.2-.9-.7-.9H9.4c-.4 0-.8.3-.9.7l-1.1 3.9" /></> },
]
const Arrow = () => <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m7.25 5-3.5-2.25v4.5L7.25 5Z" /></svg>

export default function Demo({ active = true }: DemoProps) {
  return (
    <div className="ck-commands">
      <section>
        <header>
          <h2>Agents build faster and more securely with Tessera</h2>
          <p>Tessera’s parts are made with agents in mind. Smaller packages and fewer steps mean less to read before an agent can build on our secure infrastructure.</p>
        </header>
        <div className={`ck-commands-rows ${active ? 'is-running' : ''}`} aria-hidden="true">
          {ROWS.map(({ time, start, back, chips }) => (
            <div key={time} className="ck-commands-row">
              <div style={{ animationDuration: `${time}s`, animationDelay: `-${start}s`, animationDirection: back ? 'reverse' : 'normal' }}>
                {[...chips, ...chips].map((c, i) => <span key={i}><i>{c[0]}</i>{c.slice(1)}</span>)}
              </div>
            </div>
          ))}
        </div>
        <ul>
          {COLUMNS.map(({ title, text, link, icon }) => (
            <li key={title}>
              <h3><svg viewBox="0 0 16 16" aria-hidden="true">{icon}</svg>{title}</h3>
              <p>{text}</p>
              <a href="#agents" onClick={(e) => e.preventDefault()}>{link}<Arrow /><Arrow /></a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
