import { Signals, type Signal } from './signals'

const LEFT = 'M21.500 -67v36.700q0 3.300-2.350 5.650L2.850-8.350Q.5-6 .5-2.700V122', RIGHT = 'M67.500 -67v36.700q0 3.300 2.350 5.650l16.300 16.300Q88.500-6 88.500-2.700V122'
const RUN: Signal[] = [{ d: LEFT, repeat: 2000 }, { d: RIGHT, repeat: 2000 }]

/** The glass plate that hangs from the top edge, with the round lock on its lower edge. */
export function Plate({ active }: { active: boolean }) {
  return (
    <div className="ck-circuit-plate" aria-hidden="true">
      <div className="ck-circuit-glass" />
      <div className="ck-circuit-wires"><svg width="89" height="104" fill="none"><path d={LEFT + RIGHT} stroke="#000" strokeOpacity="0.06" /></svg><Signals signals={RUN} width={89} height={104} active={active} style={{ position: 'absolute', inset: 0 }} /></div>
      <div className="ck-circuit-lock">
        <svg width="26" height="36" viewBox="0 0 26 36"><path className="ck-circuit-key" d="M13 0a9 9 0 0 1 9 9v5h1a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3h1V9a9 9 0 0 1 9-9m0 2a7 7 0 0 0-7 7v5h14V9a7 7 0 0 0-7-7" /></svg>
      </div>
    </div>
  )
}
