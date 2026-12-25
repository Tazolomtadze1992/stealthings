import { colour, figures, flowers, people } from '../../shared/photos'

/** Everything here is made up: the people, their handles and what they say. The pictures are AI-made. */
export type Quote = { text: string; name: string; note: string; face: string }
const q = (name: string, note: string, face: { thumb: string }, text: string): Quote => ({ name, note, face: face.thumb, text })

export const TAKING_TURNS: Quote[] = [
  q('Nina Harlow', 'Fernbox, CTO', people[0], 'Tessera gives our developers one more solid way to handle sign-in. And the people behind it are a real pleasure to work with every week.'),
  q('Theo Marsh', 'Halden, CTO', people[3], 'We planned six weeks for accounts and teams. It took four days, and most of the time went into choosing the colour of one button.'),
  q('Ola Brandt', 'Northlane, CTO', colour[5], 'Our security review used to take an entire quarter. This year it was a single short call, and nobody on the team lost any sleep over it.'),
]
export const UP: Quote[] = [
  q('Petra Voss', '@petra.builds', colour[0], 'This is why I like to use a service like Tessera.\n\nI wrote my own sign-in once and this is all the code that I needed just to set up two providers, magic links, passwords and joining accounts. I have not even added the forgot password flow yet, and my code is probably full of holes.\n\nAnd no, please do not tell me that your framework has all of this built in.'),
  q('Jonah Reed', '@jonah.reed.dev', people[2], 'The Tessera command line is really good\n\nSign-in used to be such a nightmare, but the command line makes all of it very easy'),
  q('Mika Aalto', '@mika.makes', flowers[4], 'Setting up accounts has always been a pain, even with an agent doing the typing (please never ask your agent to make its own sign-in).\n\nWith Tessera it took me under ten minutes.\n\n1) Copy the prompt\n2) Paste it into your editor\n3) Have a coffee\n4) Come back to a working page\n\nI had time left over, so I read the docs. They are good as well.'),
  q('Samir Oduya', '@samir.ships', colour[7], 'Moved forty thousand people over on a Friday.\n\nNobody noticed. That is the nicest thing I can say about a tool like this.'),
  q('Lena Quist', '@lena.quist', colour[8], 'The user button alone saved me two days. Drop it in, change three colours, done. It even gets the small things right, like the menu closing when you press escape.'),
  q('Ravi Holm', '@ravi.holm', figures[3], 'Teams, roles and invites are in the box. I had a whole month blocked in the calendar for that part. Now I have a month for the thing people actually pay us for.'),
]
export const DOWN: Quote[] = [
  q('Tomas Ekberg', '@tomas.ekb', colour[9], 'I built accounts for my starter kit with the custom flow from Tessera, and it is great to have full say over how people sign in and register. The video walks through a small app made with the kit.'),
  q('Ines Calder', '@ines.calder', people[1], 'One of the best tools for accounts. My first choice when I start a new product'),
  q('Bo Lindgren', '@bo.lindgren', colour[3], 'Best sign-in for a small team?\n\n1) Tessera\n2) A cloud bundle\n3) Your framework\n4) Writing it yourself\n5) Writing it yourself, twice\n6) No accounts at all'),
  q('Asha Merrin', '@asha.merrin', colour[1], 'Support answered me on a Sunday evening with a working example in my own code style.\n\nI only wanted to know which setting to change.\n\nNow I have a better sign-in page than the one I had asked for, and a reason to tell all of you about it.'),
  q('Kit Sorrel', '@kit.sorrel', colour[6], 'It just works and it looks good too.'),
  q('Dario Penn', '@dario.penn', flowers[2], 'Things I no longer think about:\n\nSessions\nPassword resets\nBots that sign up at night\nEmails that never arrive\nThe settings page\nWho may see which project\nWhat happens on a new phone\n\nThank you Tessera'),
]
