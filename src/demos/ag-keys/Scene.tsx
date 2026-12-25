import { House, Mark, Stage, Waves, type SceneProps } from '../ag-cards/card'
import { FobArt, KeyArt, PhoneArt, RingArt, RingShadow } from './art'
import './ag-keys.css'

// The whole sequence is CSS: every part has its own delay in ag-keys.css, counted from the moment this appears.
export default function Scene({ active, rest = 'start' }: SceneProps) {
  return (
    <Stage small={0.45}>
      {(active || rest === 'end') && (
        <div className={active ? undefined : 'ag-keys-still'}>
          <div className="ag-keys-set">
            <i className="ag-keys-pulse" />
            <div className="ag-keys-swing is-key"><KeyArt /></div>
            <div className="ag-keys-swing is-fob"><FobArt /></div>
            <RingArt />
            <div className="ag-keys-swing is-fob"><RingShadow /></div>
          </div>
          <div className="ag-keys-phone">
            <PhoneArt />
            <span className="ag-keys-time">9:41</span>
            <div className="ag-keys-card is-centre is-named"><div className="ag-cards-face" /><House /><Mark lit /><Waves lit /><p className="ag-cards-name">Alexander Winterborn</p></div>
            <div className="ag-keys-hold">
              <svg viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r="23" /><path d="M13 43V16a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v27M20.5 17h7" /></svg>
              <p>Hold near reader</p>
            </div>
          </div>
        </div>
      )}
    </Stage>
  )
}
