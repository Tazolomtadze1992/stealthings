/* Made-up marks, each about as wide and as busy as the real one it stands in for. */
const word = (x: number, y: number, size: number, text: string, width: number, fill: string, heavy = size / 34) => (
  <text x={x} y={y} fontSize={size} fontWeight={500} textLength={width} fill={fill} stroke={fill} strokeWidth={heavy}>{text}</text>
)

/** Tessera: rounded tiles, some joined. A letter next to itself means "joined". */
const MAP = ['.AAB.', 'CADBE', 'CCDDE', '.FGG.']
export const Mark = () => (
  <svg width="56" height="56" viewBox="0 0 56 56" fill="currentColor" role="img" aria-label="Tessera">
    {MAP.flatMap((row, r) => [...row].flatMap((name, c) => {
      if (name === '.') return []
      const x = 1 + c * 11.1, y = 6.5 + r * 11.1
      return [
        <rect key={`${r}${c}`} x={x} y={y} width="9.6" height="9.6" rx="3.2" />,
        row[c + 1] === name && <rect key={`${r}${c}r`} x={x + 6} y={y + 1.7} width="9" height="6.2" />,
        MAP[r + 1]?.[c] === name && <rect key={`${r}${c}d`} x={x + 1.7} y={y + 6} width="6.2" height="9" />,
      ]
    }))}
  </svg>
)

export const SENDERS = [
  <svg key="a" width="90" height="20" viewBox="0 0 90 20" aria-label="Parcelo" role="img"><path d="M1 5h14M0 9h11M3 13h9" stroke="#c9c9d0" fill="none" />{word(17, 16, 18, 'Parcelo', 72, '#26262b')}</svg>,
  <svg key="b" width="68" height="19" viewBox="0 0 68 19" aria-label="mailio" role="img"><path d="M1 4.5 9.5 0 18 4.5v10L9.5 19 1 14.5Z" fill="#7a3ff2" /><path d="m5 7 4.5 4L14 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />{word(23, 15.5, 17, 'mailio', 44, '#7a3ff2')}</svg>,
  <svg key="c" width="60" height="20" viewBox="0 0 60 20" aria-label="Relay" role="img"><path d="M0 10a7 7 0 0 1 12-5M14 10a7 7 0 0 1-12 5" fill="none" stroke="#2f9e8f" strokeWidth="2.6" strokeLinecap="round" />{word(19, 15.5, 16, 'Relay', 41, '#1f3a5f')}</svg>,
]
export const OUTPUTS = [
  <svg key="a" width="58" height="16" viewBox="0 0 58 16" aria-label="flowly" role="img"><path d="M2 12 9 4l7 8 7-8" fill="none" stroke="#e8467c" strokeWidth="1.8" strokeLinejoin="round" /><g fill="#e8467c"><circle cx="2" cy="12" r="2" /><circle cx="9" cy="4" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="23" cy="4" r="2" /></g>{word(29, 12, 12, 'flowly', 29, '#1c1440')}</svg>,
  <svg key="b" width="67" height="20" viewBox="0 0 67 20" aria-label="Zennia" role="img"><path d="M0 4h11L3 15h9" fill="none" stroke="#f4581c" strokeWidth="3" strokeLinejoin="round" />{word(17, 15.5, 18, 'ennia', 49, '#26201c')}</svg>,
  <svg key="c" width="52" height="16" viewBox="0 0 52 16" aria-label="Onset" role="img"><rect width="13" height="14" y="1" rx="3" fill="#13a8c9" /><rect x="15" y="1" width="8" height="14" rx="3" fill="#2a2a30" /><circle cx="32" cy="8" r="7" fill="#ffb224" /><rect x="41" y="1" width="11" height="14" rx="5.5" fill="#13a8c9" /></svg>,
]
export const WALLETS = [
  <svg key="a" width="24" height="26" viewBox="0 0 24 26" aria-label="Fold" role="img"><path d="M4 1h16a3 3 0 0 1 3 3v4H1V4a3 3 0 0 1 3-3ZM1 10h22v5H1ZM1 17h22v5a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3Z" fill="#1f2433" /></svg>,
  <svg key="b" width="68" height="21" viewBox="0 0 68 21" aria-label="Orbito" role="img"><circle cx="8.5" cy="10.5" r="7" fill="none" stroke="#16a37b" strokeWidth="3" /><circle cx="14" cy="5" r="3.6" fill="#ffb224" />{word(21, 17, 18, 'rbito', 43, '#16a37b')}</svg>,
  <svg key="c" width="78" height="13" viewBox="0 0 78 13" aria-label="Halden" role="img">{word(0, 12.3, 16, 'HALDEN', 78, '#1b2a8f', 1.5)}</svg>,
]
