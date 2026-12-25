import { LOGOS } from './logos'

export const LogoArt = ({ name }: { name: string }) => {
  const l = LOGOS.find((v) => v.key === name)!
  return <svg viewBox={`0 0 ${l.w} ${l.h}`} width={l.w} height={l.h} fill="currentColor" aria-hidden="true">{l.art}</svg>
}
