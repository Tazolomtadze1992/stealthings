import type { IconName } from './icons'

export const TABS = ['Chat', 'Projects', 'Tasks', 'Files']
type Item = { icon: IconName; color?: string; text: string; busy?: boolean; fresh?: boolean }
export const [BLUE, ORANGE, PINK, VIOLET, GREEN, AMBER] = ['#3d9be9', '#f0702f', '#ee4f87', '#9078f0', '#33c75a', '#ee9a22']
/** What a long press on each tab shows. The last row is always "New ...". */
export const RECENT: { items: Item[]; add: string }[] = [
  { items: [{ icon: 'bubble', text: 'Why is the cat staring at me' }, { icon: 'bubble', text: 'Birthday dinner', fresh: true }, { icon: 'bubble', text: 'Book the movers', fresh: true }, { icon: 'bubble', text: 'Plants for a dark room' }], add: 'New chat' },
  { items: [{ icon: 'house', color: BLUE, text: 'Apartment move' }, { icon: 'plane', color: ORANGE, text: 'Lisbon trip' }, { icon: 'palette', color: PINK, text: 'Spring campaign', busy: true }, { icon: 'card', color: VIOLET, text: 'Checkout redesign', busy: true }], add: 'New project' },
  { items: [{ icon: 'list', text: 'Add guest checkout', busy: true }, { icon: 'list', text: 'Shrink product photos', busy: true }, { icon: 'list', text: 'Dark mode colours', fresh: true }, { icon: 'list', text: 'Fix the scroll stutter' }], add: 'New task' },
  { items: [{ icon: 'card', color: VIOLET, text: 'Q1 roadmap' }, { icon: 'plane', color: ORANGE, text: 'Four days in Lisbon' }, { icon: 'palette', color: PINK, text: 'Spring cards' }, { icon: 'sun', color: AMBER, text: 'Garden plan' }], add: 'New file' },
]
