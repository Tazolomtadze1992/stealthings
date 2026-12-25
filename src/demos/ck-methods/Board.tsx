import { memo, useEffect, useRef } from 'react'

/** Very faint lines behind the form, like the back of a circuit board. */
export const Board = memo(function Board() {
  const node = (x: number, y: number) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><rect x="-8" y="-8" width="16" height="16" rx="4" fill="#fff" stroke="#e9e9ee" /><rect x="-4" y="-4" width="8" height="8" rx="2" fill="#f1f1f5" /></g>
  return (
    <svg className="ck-methods-board" viewBox="0 0 800 860" fill="none" aria-hidden="true">
      <g stroke="#ebebef">
        <path d="M0 96h440q6 0 10 4l56 24q8 6 8 16v244l90 90h196M564 0v150q0 6 6 6h230M514 235h60l40-40V96h186M800 296H560l-46 46M440 442h60l60 60v358M514 384l-74 74H300M300 0v96M420 96v180l-60 60v240M800 560H640l-80 80M640 440v120M200 96v90l60 60v340h100" />
        <path d="M640 0v90M700 442v118M480 700h80M120 0v180q0 8 8 8h72" stroke="#f0f0f4" />
      </g>
      <rect x="20" y="80" width="44" height="44" rx="8" fill="#eeeef3" /><rect x="90" y="190" width="70" height="60" rx="10" fill="#f0f0f5" />
      {[[564, 24], [514, 235], [300, 96], [420, 276], [560, 640]].map(([x, y]) => node(x, y))}
    </svg>
  )
})

/** White dust on the panel: 2px dots, 4px apart, each with its own strength. Drawn once. */
export const Dust = memo(function Dust() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!
    g.clearRect(0, 0, c.width, c.height)
    for (let x = 0; x < c.width; x += 4) for (let y = 0; y < c.height; y += 4) { g.fillStyle = `rgb(255 255 255 / ${0.05 + Math.random() * 0.25})`; g.fillRect(x, y, 2, 2) }
  }, [])
  return <canvas ref={ref} className="ck-methods-dust" width="500" height="860" aria-hidden="true" />
})
