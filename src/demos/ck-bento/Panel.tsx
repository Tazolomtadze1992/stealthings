import { useId } from 'react'

/** A barely visible glass sheet with one corner cut off at an angle. The cut is `cut` wide, corners are 8px round. */
export function Panel({ width, height, cut, className }: { width: number; height: number; cut: number; className?: string }) {
  const id = useId(), w = width - 2, h = height - 2, b = cut + 2
  return (
    <svg className={className} viewBox={`0 0 ${width} ${height}`} fill="none">
      <defs>
        {/* The sheet is nearly see-through, so its shadow has to be made from its outline and cut out again under it. */}
        <filter id={id} x="-4" y="-4" width={width + 8} height={height + 8} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceAlpha" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 127 0" result="solid" />
          <feGaussianBlur stdDeviation="1" /><feComposite in2="solid" operator="out" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.25 0" result="shadow" />
          <feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id})`}>
        <path
          fill="#fff" fillOpacity="var(--ck-panel, 0.04)" stroke="#fff" strokeOpacity="0.05"
          d={`M${b - 2.4} 4.8A7.5 7.5 0 0 1 ${b + 3} 2.5H${w - 7.5}A7.5 7.5 0 0 1 ${w - 0.5} 10V${h - 8}A7.5 7.5 0 0 1 ${w - 8} ${h - 0.5}H10A7.5 7.5 0 0 1 2.5 ${h - 8}V${b + 3.9}A7.5 7.5 0 0 1 4.6 ${b - 1.3}Z`}
        />
      </g>
    </svg>
  )
}
