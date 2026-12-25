import type { ReactNode } from 'react'

// The little drawings over each feature: 24 x 24, 1.5px lines, a faint fill where the shape is closed.
const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
)
const FILL = 'rgb(255 255 255 / 0.16)'

export const Expand = () => <Icon><rect x="2.75" y="11.25" width="10" height="10" rx="1.5" fill={FILL} /><path d="M2.75 6.5V4.25a1.5 1.5 0 0 1 1.5-1.5H6M10 2.75h4M18 2.75h1.75a1.5 1.5 0 0 1 1.5 1.5V6.5M21.25 10v4M21.25 17.5v2.25a1.5 1.5 0 0 1-1.5 1.5H17.5" /></Icon>
export const Person = () => <Icon><path d="M20.6 9.5A9.25 9.25 0 1 0 16.5 20" /><circle cx="12" cy="10" r="3" fill={FILL} /><path d="M6.6 18.6c1-2.3 3-3.6 5.4-3.6s4.4 1.3 5.4 3.6M18.3 13.5l2.7 2.7 2.2-3" /></Icon>
export const Key = () => <Icon><path d="M15.5 2.75a5.75 5.75 0 0 0-5.48 7.48L2.75 17.5v3.75H7v-2.5h2.5v-2.5l2.27-2.27A5.75 5.75 0 1 0 15.5 2.75z" fill={FILL} /><path d="M16.6 7.4h.01" strokeWidth="2.2" /></Icon>
export const Face = () => <Icon><circle cx="12" cy="12" r="9.25" fill={FILL} /><path d="M8.3 8.5v1.7M15.7 8.5v1.7M12.3 8.3v4.2h-1M8.2 15.2a5.3 5.3 0 0 0 7.6 0" /></Icon>
export const Pass = () => <Icon><rect x="2.75" y="4.75" width="18.5" height="14.5" rx="3" fill={FILL} /><path d="M13.6 8.8a3 3 0 0 1 0 3M16.4 7.7a5.2 5.2 0 0 1 0 5.2" /></Icon>
export const Share = () => <Icon><circle cx="12" cy="12" r="9.25" fill={FILL} /><path d="M12 16.2V8M8.7 11.2 12 7.9l3.3 3.3" /></Icon>
export const Battery = () => <Icon><rect x="2.75" y="5.75" width="17" height="12.5" rx="3" fill={FILL} /><path d="M22 10.5v3M6.25 9.5v5" /></Icon>
export const Dots = () => <Icon>{[[7, 7], [17, 7], [7, 17], [17, 17]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.75" fill={FILL} />)}</Icon>
export const Reader = () => <Icon><rect x="6.75" y="9.25" width="10.5" height="12.5" rx="2" fill={FILL} /><path d="M10.5 13h3M9.5 6a3.6 3.6 0 0 1 5 0M7.3 3.4a6.8 6.8 0 0 1 9.4 0" /></Icon>
export const Bill = () => <Icon><rect x="2.75" y="4.75" width="18.5" height="14.5" rx="3" fill={FILL} /><path d="M17.6 8.6c-.4-.5-1-.8-1.7-.8-1 0-1.7.5-1.7 1.3 0 1.9 3.5.9 3.5 2.8 0 .8-.8 1.3-1.8 1.3-.8 0-1.5-.3-1.8-.8M15.9 7v7" strokeWidth="1.1" /></Icon>
