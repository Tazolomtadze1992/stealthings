/** Drawn people and a bed, in greys. No photos. */
export function Avatar({ who }: { who: 0 | 1 }) {
  return (
    <svg className="ag-chat-face" width="48" height="48" viewBox="0 0 48 48">
      <defs>
        <radialGradient id="ag-chat-bg" cx=".35" cy=".25" r="1"><stop stopColor="#d2d2d5" /><stop offset="1" stopColor="#77777d" /></radialGradient>
        <linearGradient id="ag-chat-skin" x1=".1" y1=".1" x2=".9" y2=".9"><stop stopColor="#f3f3f4" /><stop offset="1" stopColor="#b4b4b9" /></linearGradient>
      </defs>
      <rect width="48" height="48" fill={who ? '#56565c' : 'url(#ag-chat-bg)'} />
      {who === 0 ? (
        <>
          <path d="M4 50c1-9 8-12.5 20-12.5S43 41 44 50Z" fill="#37373c" />
          <path d="M19 29h10v7.5c0 2.5-2 4.5-5 4.5s-5-2-5-4.5Z" fill="#b9b9bd" />
          <path d="M14.5 20.5c0-7 4-11 9.5-11s9.5 4 9.5 11c0 8.5-4.7 14.5-9.5 14.5s-9.5-6-9.5-14.5Z" fill="url(#ag-chat-skin)" />
          <path d="M13.7 22C12 11.5 17 5.5 25.5 5.8 33 6 36.2 12 34.3 22c-.9-3.5-1.5-6-3.3-7.8-5 1.4-10.5.6-13.8-1.2-1.9 2-2.7 5-3.5 9Z" fill="#2c2c30" />
          <path d="M19.8 28.3c2.4 1.9 6 1.9 8.4 0" fill="none" stroke="#6a6a70" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M19.7 21v.9M28.3 21v.9" stroke="#3a3a40" strokeWidth="1.7" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M11.5 37C9 24 11 8 24.2 8S39 24 36.5 37c-6 4-19 4-25 0Z" fill="#1f1f22" />
          <path d="M5 50c1-8 7.5-11.5 19-11.5S42 42 43 50Z" fill="#2c2c30" />
          <path d="M19.5 29h9v8.5c0 2.5-2 4-4.5 4s-4.5-1.5-4.5-4Z" fill="#a5a5aa" />
          <path d="M16 21.5c0-6.5 3.3-10 8-10s8 3.5 8 10c0 7.5-3.8 12.5-8 12.5s-8-5-8-12.5Z" fill="url(#ag-chat-skin)" />
          <path d="M15 22c.5-7 4-10.5 8-11 1 4.5 5 7 10 8.5C33.2 12 30 8.5 24.5 8.5 18 8.5 14 14 15 22Z" fill="#1f1f22" />
          <path d="M20.3 27.5c2.1 1.9 5.3 1.9 7.4 0" fill="none" stroke="#6a6a70" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M20.5 21.5v.8M27.7 21.5v.8" stroke="#3a3a40" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export function Bed() {
  return (
    <svg className="ag-chat-bed" width="63.4" height="42.2" viewBox="0 0 63.4 42.2" fill="none" stroke="#adadad" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 17V6.8C6.5 2.3 8.9 0 13.1 0H50c4.2 0 6.6 2.3 6.6 6.8V17h-6.5v-6.4c0-2.3-1.3-3.6-3.6-3.6h-8.9c-2.3 0-3.6 1.3-3.6 3.6V17h-5v-6.4C29 8.3 27.7 7 25.5 7h-9C14.3 7 13 8.3 13 10.6V17Z" fill="#adadad" stroke="none" />
      <path d="M1.8 39.6V22.5c0-3.4 2-5.5 5.4-5.5h48.6c3.4 0 5.4 2.1 5.4 5.5v17.1M1.8 34h59.4" />
    </svg>
  )
}
