/**
 * The board: one very large sheet with every part of the product on it, in four columns. A tab never swaps a picture, it only
 * moves the sheet until its own part lies in the middle. A star marks the copy that comes to life.
 * A string is one part across two lanes; [[…], […]] are two lanes side by side.
 */
type Band = string | string[][]
type Column = { x: number; lane: number; top: number; bands: Band[] }
export type Tile = { id: string; live: boolean; x: number; y: number; w: number; h: number; design: number }
export const VIEW = { h: 602, wide: 720, narrow: 352 }, GAP = 16

/** Height of each part in its own drawing size: 360 or 720 wide, 352 for the phone versions. */
const HIGH: Record<string, number> = { signup: 526, signin: 394, waitlist: 330, plans: 444, neworg: 386, accounts: 438, switcher: 296, user: 189, menu: 149, consent: 648 }
const PHONE: Record<string, number> = { profile: 588, org: 334, invite: 433, sso: 546, roles: 482, sync: 508 }
const WIDE_PARTS = ['profile', 'profileBilling', 'org', 'orgBilling', 'invite', 'roles', 'sso', 'sync']

const WIDE: Column[] = [
  { x: 0, lane: 352, top: 302, bands: [[['signin', 'accounts'], ['waitlist', 'switcher', 'user*']], 'profile*', [['signup', 'switcher'], ['accounts', 'neworg']], 'profileBilling', [['menu', 'user', 'neworg'], ['plans', 'switcher']], 'orgBilling'] },
  { x: 736, lane: 360, top: 0, bands: [[['signup', 'plans', 'waitlist', 'signup*', 'signin', 'consent*', 'neworg', 'switcher', 'plans', 'signin', 'waitlist']]] },
  { x: 1112, lane: 352, top: 200, bands: [[['signup', 'switcher*'], ['neworg', 'accounts']], 'org', [['signin', 'accounts'], ['user', 'waitlist', 'switcher']], 'invite*', [['menu', 'user', 'neworg'], ['plans', 'switcher']], 'roles*'] },
  { x: 1848, lane: 352, top: 400, bands: [[['signup', 'user'], ['waitlist', 'neworg']], 'sso*', [['menu', 'signin', 'switcher'], ['signup', 'waitlist']], 'sync*', [['accounts', 'neworg'], ['switcher', 'signup']]] },
]
const NARROW: Column[] = [
  { x: 0, lane: 344, top: 120, bands: [[['waitlist', 'accounts', 'menu', 'switcher'], ['signin', 'user*', 'profile*', 'neworg', 'plans']]] },
  { x: 720, lane: 352, top: 0, bands: [[['signup', 'plans', 'waitlist', 'signup*', 'signin', 'consent*', 'neworg']]] },
  { x: 1088, lane: 344, top: 50, bands: [[['accounts', 'switcher*', 'org', 'accounts', 'invite*', 'roles*', 'waitlist'], ['plans', 'menu', 'signin']]] },
  { x: 1808, lane: 344, top: 80, bands: [[['waitlist', 'signin', 'sso*', 'sync*', 'accounts'], ['menu', 'neworg', 'signup', 'switcher']]] },
]

function lay(columns: Column[], narrow: boolean) {
  const tiles: Tile[] = []
  const put = (name: string, x: number, y: number, w: number) => {
    const id = name.replace('*', ''), wide = WIDE_PARTS.includes(id), phone = narrow && id in PHONE
    const design = phone ? 352 : wide ? 720 : 360, h = ((phone ? PHONE[id] : wide ? 506 : HIGH[id]) / design) * w
    tiles.push({ id, live: name.endsWith('*'), x, y, w, h, design })
    return h + GAP
  }
  for (const { x, lane, top, bands } of columns) {
    let y = top
    for (const band of bands) {
      if (typeof band === 'string') { y += put(band, x, y, lane * 2 + GAP); continue }
      y += Math.max(...band.map((stack, i) => stack.reduce((sum, id) => sum + put(id, x + i * (lane + GAP), y + sum, lane), 0)))
    }
  }
  return tiles
}
export const BOARDS = { wide: lay(WIDE, false), narrow: lay(NARROW, true) }

/** How far the sheet has to move so that this part lies in the middle of the window. */
export function centre(tiles: Tile[], id: string, width: number) {
  const t = tiles.find((x) => x.live && x.id === id)!
  return { x: (width - t.w) / 2 - t.x, y: (VIEW.h - t.h) / 2 - t.y }
}
