import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { MARK_H, MARK_W, OUTLINES } from '../ag-hero/mark'
import { Board } from '../ck-circuit/Board'
import { Signals } from '../ck-circuit/signals'
import { Mark, PressedPaint, PROVIDERS } from '../ck-providers/marks'
import { Dots } from './Dots'

/** The two devices and their cable, drawn in a box of 1000 by 500 that takes the width of its parent. */
const GLASS = 'M357.750 155.834a12.750 12.750 0 0 1 3.739 9.027v170.276a12.750 12.750 0 0 1-3.739 9.027l-43.583 43.583a12.750 12.750 0 0 1-9.027 3.740H136.388a12.750 12.750 0 0 1-9.026-3.740L82.250 342.636a12.750 12.750 0 0 1-3.739-9.027V164.862a12.750 12.750 0 0 1 3.739-9.027l43.588-43.588a12.750 12.750 0 0 1 9.027-3.739h170.270a12.750 12.750 0 0 1 9.027 3.739z'
const WIRES = [236.500, 245.500, 254.500], PLUGS = [381, 497], SCALE = 0.92
const FLASH = [[388, 0.5, 0], [398, 0.4, 0.08], [504, 0.5, 1.52], [514, 0.4, 1.6]]
const SCREWS = [[88.3, 118], [352.6, 118], [88.3, 381.5], [352.6, 381.5]], SMALL = [[551.200, 119.600], [910.900, 119.600], [551.200, 380.400], [910.900, 380.400]]
const CORNERS = [[631.500, 174.600, 3], [831, 174.600, 0], [631.500, 325, 2], [831, 325, 1]]
const screw = (r: number) => ([x, y]: number[]) => <g key={`${x}${y}`}><circle cx={x} cy={y + 0.4} r={r * 1.3} className="ck-sync-pit" /><circle cx={x} cy={y} r={r} className="ck-sync-screw" /><path d={`M${x} ${y - r * 0.4}v${r * 0.8}M${x - r * 0.4} ${y}h${r * 0.8}`} className="ck-sync-cross" strokeWidth={r * 0.48} /></g>

export function Stage({ active }: { active: boolean }) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(0)
  useEffect(() => { const watch = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width))); watch.observe(box.current!); return () => watch.disconnect() }, [])
  const signals = useMemo(() => { const u = width / 1000; return WIRES.map((y, i) => ({ d: `M${415 * u} ${y * u}H${487 * u}`, delay: 700 + 160 * i, repeat: 3020 })) }, [width])
  return (
    <div ref={box} className={`ck-sync-stage${active ? ' is-active' : ''}`} role="img" aria-label="Two devices joined by a cable. People travel from Tessera to the directories of a company.">
      <PressedPaint />
      <div className="ck-sync-board"><Board active={active} top="calc(50% - 443.5px)" /></div>
      <div className="ck-sync-glow" />
      <svg viewBox="0 0 1000 500" fill="none">
        <defs>
          <linearGradient id="ck-sync-face" x1="0" y1="0" x2="0" y2="1"><stop className="ck-sync-a" /><stop offset="1" className="ck-sync-b" /></linearGradient>
          <linearGradient id="ck-sync-plug" x1="0" y1="0" x2="0" y2="1"><stop className="ck-sync-c" /><stop offset="1" className="ck-sync-d" /></linearGradient>
          <linearGradient id="ck-sync-glass" x1="0" y1="0" x2="0" y2="1"><stop className="ck-sync-e" /><stop offset="1" className="ck-sync-f" /></linearGradient>
        </defs>
        <path d={WIRES.map((y) => `M371 ${y}h8.500M407 ${y}h8M487 ${y}h8.500M523 ${y}h8`).join('')} className="ck-sync-wire" />
        <path d={WIRES.map((y) => `M415 ${y}h72`).join('')} className="ck-sync-wire is-pale" />
        <g className="ck-sync-plate"><rect x="70.500" y="100" width="300" height="300" rx="14" fill="url(#ck-sync-face)" fillOpacity="0.940" /><rect x="531" y="100" width="400" height="300" rx="14" fill="url(#ck-sync-face)" /></g>
        <path d={GLASS} fill="url(#ck-sync-glass)" className="ck-sync-rim" />
        {SCREWS.map(screw(6.8))}{SMALL.map(screw(5.6))}
        <path d="M731.200 116v268M547 249.700h370" className="ck-sync-fold" />
        {CORNERS.map(([x, y, i]) => <g key={i} transform={`translate(${x - 28} ${y - 28}) scale(0.875)`}><Mark shapes={PROVIDERS[i].shapes} size={64} pressed deep className="ck-sync-mark" /></g>)}
        <g className="ck-sync-plugs">{PLUGS.map((x) => <rect key={x} x={x} y="227" width="24.700" height="37" rx="5" fill="url(#ck-sync-plug)" />)}</g>
        <path d="M388 235v22M504 235v22" className="ck-sync-slit" /><path d="M398 235v22M514 235v22" className="ck-sync-slit is-pale" />
      </svg>
      <div className="ck-sync-lights"><Dots active={active} /></div>
      <svg viewBox="0 0 1000 500" fill="none">
        <defs><filter id="ck-sync-inside" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB"><feColorMatrix in="SourceAlpha" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 127 0" result="shape" /><feOffset dy="2.800" /><feGaussianBlur stdDeviation="1.400" result="low" /><feComposite in="shape" in2="low" operator="out" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.100 0" result="edge" /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="edge" /></feMerge></filter></defs>
        <g transform={`translate(${232.7 - (MARK_W * SCALE) / 2} ${249.7 - (MARK_H * SCALE) / 2}) scale(${SCALE})`} filter="url(#ck-sync-inside)">
          {OUTLINES.map((d, i) => <path key={d} d={d} className={`ck-sync-logo${i === 1 || i === 2 ? ' is-pale' : ''}`} />)}
        </g>
        {FLASH.map(([x, strong, delay]) => <path key={x} d={`M${x} 235v22`} className="ck-sync-flash" style={{ '--strong': strong, animationDelay: `${delay}s` } as CSSProperties} />)}
      </svg>
      {width > 0 && <Signals signals={signals} width={width} height={width / 2} active={active} dots={14} size={1.5} endSize={3} gap={2} style={{ position: 'absolute', inset: 0 }} />}
      <div className="ck-sync-beams"><i /><i /></div>
    </div>
  )
}
