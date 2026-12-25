/** Small drawings for the two hotel cards. Our own, about as busy as the ones they stand in for. */
export const Tiles = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="#fff"><rect x="6.5" width="9" height="9.5" rx="2.6" /><rect y="11.5" width="10" height="10" rx="2.6" /><rect x="12" y="11.5" width="10" height="10" rx="2.6" /><path d="M8 8h6v4c0 1 .6 1.5 1.5 1.5V17h-9v-3.5C7.4 13.5 8 13 8 12Z" /></svg>
)

/** An arch with a low sun, a palm and some hills, all in hairlines. It is laid over the card so faintly that it looks embossed. */
export const Arch = () => (
  <svg className="ag-hotel-arch" width="120" height="152" viewBox="0 0 120 152" fill="none" stroke="#000" strokeWidth="2">
    <g opacity=".16">
      <path d="M5.5 152V60a54.5 54.5 0 0 1 109 0v92" strokeWidth="11" opacity=".75" />
      <circle cx="60" cy="60" r="36" />
      <path d="M12 118c14-9 27-9 39 1s29 13 57 3M12 130c18-8 30-5 44 4s32 10 52 1M12 142c22-6 34-1 50 8" />
      <path d="M53 121c5-18 5-34-1-52M52 69c-8-10-19-11-27-3 8-2 14-1 18 3-8 1-13 6-14 14 5-7 12-11 22-12M52 69c3-12 13-18 25-13-8 1-13 4-16 8 8-1 15 3 18 11-7-5-16-7-26-5M52 69c9 2 14 9 13 19-4-9-8-14-14-17-7 5-9 12-7 21 1-9 3-16 8-22" strokeWidth="1.7" strokeLinejoin="round" />
    </g>
  </svg>
)

export const Globe = () => (
  <svg className="ag-hotel-globe" width="19" height="19" viewBox="0 0 19 19" fill="none" stroke="#fff"><circle cx="9.5" cy="9.5" r="9" /><ellipse cx="9.5" cy="9.5" rx="4.2" ry="9" /><path d="M.5 9.5h18M3.3 3c3.5 1.5 8.9 1.5 12.4 0M3.3 16c3.5-1.5 8.9-1.5 12.4 0" /></svg>
)

/** A key with a line through it: this phone is not the key yet. */
export const KeyOff = () => (
  <svg className="ag-hotel-key" width="24.75" height="20" viewBox="0 0 24.75 20" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1.5 3.3 15.4 17.2M4.5 4.2a4.55 4.55 0 1 1 5.9 5.5M7.4 11.3v6.2l1.5 1.4 2.5-2.5-1.2-1.2 1.1-1.2-1-1" /><circle cx="8.9" cy="3.9" r=".7" />
    <path d="M15.9 2.6a5 5 0 0 1 0 5.7M18.7.6a8.6 8.6 0 0 1 0 9.7" />
  </svg>
)
