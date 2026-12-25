import { useEffect, useState } from 'react'

/**
 * A short film as a list: the name of each moment and how many ms to wait BEFORE it begins. After the last one it starts again.
 * A part never counts itself, it only asks: "what holds now?" (`pick`) or "are we between these two moments?" (`during`).
 */
export type Film = Record<string, number>
export type Run = { now: string; pick: <V>(values: Record<string, V>) => V | undefined; during: (from: string, to: string) => boolean }

const read = (keys: string[], i: number): Run => ({
  now: keys[i],
  // The value of the last moment that has already begun: a value stays until a later moment brings another one.
  pick: (values) => { for (let k = i; k >= 0; k--) if (keys[k] in values) return values[keys[k]]; return undefined },
  during: (from, to) => i >= keys.indexOf(from) && i < keys.indexOf(to),
})
/** For the pale parts in the background: always the first moment. */
export const STILL: Run = read(['idle'], 0)

export function useRun(film: Film, on: boolean): Run {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!on) return
    const times = Object.values(film), next = (i + 1) % times.length, t = setTimeout(() => setI(next), times[next])
    return () => clearTimeout(t)
  }, [film, i, on])
  return read(Object.keys(film), i)
}

/** Text that types itself: one letter every `pace` ms while `on`. Gone as soon as `on` ends. */
export function useTyped(text: string, on: boolean, pace = 50) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (on ? n >= text.length : n === 0) return
    const t = setTimeout(() => setN(on ? n + 1 : 0), on && n ? pace : 0)
    return () => clearTimeout(t)
  }, [on, n, text, pace])
  return on ? text.slice(0, n) : ''
}

/** The films of the nine parts that come to life, and where the arrow is: px from the middle of the part. */
export type Path = { film: Film; arrow: Record<string, [number, number]>; clicks: string[] }
export const FILMS: Record<string, Path> = {
  signup: {
    film: { idle: 1000, toEmail: 1000, clickEmail: 400, typeEmail: 400, toPassword: 1400, clickPassword: 400, typePassword: 400, toSubmit: 1000, clickSubmit: 400, swipe: 1000, swiped: 700, toSocial: 1200, clickSocial: 1000, reset: 1000 },
    arrow: { idle: [80, -26], toEmail: [64, 22], toPassword: [48, 102], toSubmit: [80, 166], swipe: [16, -26], toSocial: [48, -141], reset: [80, -26] },
    clicks: ['clickEmail', 'clickPassword', 'clickSubmit', 'clickSocial'],
  },
  user: { film: { idle: 1600, toButton: 1200, clickClose: 900, clickOpen: 450, reset: 1400 }, arrow: { idle: [64, 77], toButton: [160, -76], reset: [64, 77] }, clicks: ['clickClose', 'clickOpen'] },
  profile: {
    film: { idle: 1000, toSecurity: 1000, clickSecurity: 1000, toBilling: 2000, clickBilling: 1000, toKeys: 2000, clickKeys: 1000, toProfile: 2000, clickProfile: 1000, reset: 1000 },
    arrow: { idle: [-248, 40], toSecurity: [-288, -144], toBilling: [-240, -120], toKeys: [-261, -88], toProfile: [-264, -168], reset: [-248, 40] },
    clicks: ['clickSecurity', 'clickBilling', 'clickKeys', 'clickProfile'],
  },
  consent: { film: { idle: 600, toAllow: 1000, clickAllow: 1100, granted: 500, acting: 1800, end: 2800, reset: 300 }, arrow: { idle: [112, 230], toAllow: [70, 181], reset: [112, 230] }, clicks: ['clickAllow'] },
  sso: {
    film: { idle: 800, toMeridian: 1200, toNorden: 700, toHalden: 700, clickHalden: 600, toNext: 700, clickNext: 800, swipe: 400, swiped: 1000, reset: 1400 },
    arrow: { idle: [194, 144], toMeridian: [249, -66], toNorden: [-1, -66], toHalden: [-1, 24], toNext: [302, 230], swiped: [194, 144] }, clicks: ['clickHalden', 'clickNext'],
  },
  sync: { film: { idle: 1000, readA: 900, scanA: 1500, readB: 1400, scanB: 1500, swipe: 1600, reset: 2100 }, arrow: { idle: [27, 182], readA: [-243, -69], scanA: [-88, -65], readB: [73, -1], scanB: [189, 0], swipe: [27, 182] }, clicks: [] },
  switcher: {
    film: { idle: 1000, toOwn: 1000, clickOwn: 1000, toButton: 600, clickButton: 1000, toTeam: 500, clickTeam: 1000, toButtonB: 600, clickButtonB: 1000, reset: 1000 },
    arrow: { idle: [88, -144], toOwn: [112, 0], toButton: [-88, -144], toTeam: [96, -8], toButtonB: [-32, -136], reset: [88, -144] }, clicks: ['clickOwn', 'clickButton', 'clickTeam', 'clickButtonB'],
  },
  invite: {
    film: { idle: 1000, toInvite: 1100, clickInvite: 600, panel: 300, toInput: 800, clickInput: 600, typing: 1000, typed: 1000, chip: 600, toRole: 900, clickRole: 300, roles: 400, toMember: 300, clickMember: 460, toSend: 400, clickSend: 600, sent: 600, reset: 2200 },
    arrow: { idle: [0, 120], toInvite: [300, -120], toInput: [-40, -9], toRole: [-150, 40], toMember: [-124, 92], toSend: [300, 40], sent: [0, 80], reset: [0, 120] }, clicks: ['clickInvite', 'clickInput', 'clickRole', 'clickMember', 'clickSend'],
  },
  roles: {
    film: { idle: 800, toCreate: 800, clickCreate: 450, form: 300, typeName: 650, typeKey: 1250, typeText: 1250, textDone: 1920, scroll: 1000, toView: 700, clickView: 450, toast: 500, toSave: 800, clickSave: 500, saving: 300, created: 1800, back: 800, done: 1200 },
    arrow: { idle: [0, 81], toCreate: [269, -122], toView: [55, -90], toSave: [101, 192], back: [-13, -81] }, clicks: ['clickCreate', 'clickView', 'clickSave'],
  },
}
