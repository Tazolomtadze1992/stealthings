/** A corner of a circuit board, drawn so faintly that you only notice it where the light falls on it. */
const THICK = ['M95 129H198', 'M120 104H246M262 104H278', 'M278 18H397V119M409 129H434A8 8 0 0 0 440 126.5L468 97A8 8 0 0 1 474 94H512', 'M560 128H646A8 8 0 0 1 654 136V262', 'M161 207V414A8 8 0 0 0 164 420L180 434H388L424 470A8 8 0 0 1 427 476V500', 'M477 232V348L452 374A8 8 0 0 0 450 380V500', 'M319 316V434']
const THIN = [
  'M98 18V206H254M98 128H70L49 138H20', 'M120 160V78A8 8 0 0 1 128 70H152V98L210 158H254V96', 'M133 170H166L192 142M133 178H160M133 186H254', 'M278 34H354A8 8 0 0 1 362 42V74', 'M397 38H502A8 8 0 0 1 510 46V128L640 246V390',
  'M510 58H654L734 138H860', 'M510 74H552A8 8 0 0 1 560 82V136', 'M319 134V222A8 8 0 0 0 327 231H477L518 272H626', 'M327 134V224M303 160V194A8 8 0 0 0 311 202H533', 'M375 231V152L388 140', 'M434 231V304M434 326V432L476 476H584',
  'M319 316H704A6 6 0 0 0 710 310V240A6 6 0 0 0 704 234H654', 'M161 234L108 286A6 6 0 0 0 106 290V500', 'M44 364H124L161 401H319', 'M254 206V250L374 366A6 6 0 0 1 376 370V434', 'M217 190V340M302 401V434', 'M278 353H319',
]
const DOTS = [[98, 18], [98, 206], [152, 70], [254, 158], [397, 18], [510, 58], [510, 74], [326, 231], [477, 231]]
const SCREWS = [[236, 36], [89, 346], [591, 168]]
const NODES = [[375, 231], [631, 272], [271, 435], [106, 460]]

const HOLES = [4, 12, 5, 4, 16, 6, 4, 4, 14, 4, 18, 5, 4, 4, 7, 4, 4, 15, 5, 4, 5, 17, 4, 11, 4]

export function Board() {
  return (
    <svg className="ck-bento-board" viewBox="0 0 874 500" fill="none" aria-hidden="true">
      <defs>
        {/* A field of tiny holes, some lit, most of them not. */}
        <pattern id="ck-bento-holes" width="20" height="20" patternUnits="userSpaceOnUse">
          {HOLES.map((light, i) => <rect key={i} x={1 + (i % 5) * 4} y={1 + Math.floor(i / 5) * 4} width="1.5" height="1.5" rx="0.5" fill="#fff" fillOpacity={light / 100} />)}
        </pattern>
      </defs>
      <path className="ck-bento-plate" d="M308 74H392A5 5 0 0 1 397 79V129A5 5 0 0 1 392 134H283A5 5 0 0 1 278 129V104ZM182 214H273A5 5 0 0 1 278 219V348A5 5 0 0 1 273 353H232L177 299V219A5 5 0 0 1 182 214ZM538 150H603A5 5 0 0 1 608 155V310A5 5 0 0 1 603 315H562L533 287V155A5 5 0 0 1 538 150Z" />
      <path fill="url(#ck-bento-holes)" d="M256 20H276V134H318V154H256Z" />
      <path className="ck-bento-thin" d={THIN.join('')} /><path className="ck-bento-thick" d={THICK.join('')} />
      {DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#3a3943" />)}
      {NODES.map(([x, y]) => <rect key={x} x={x - 3} y={y - 3} width="6" height="6" rx="1.5" fill="#19191d" stroke="#3f3e49" strokeWidth="2" />)}
      {SCREWS.map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="8" fill="#1c1c21" /><circle cx={x} cy={y} r="5.5" fill="#302f39" /><path d={`M${x - 3} ${y}h6M${x} ${y - 3}v6`} stroke="#17171b" strokeWidth="1.5" /></g>)}
      <g fill="#33323b"><rect x="20" y="123" width="29" height="24" rx="3" /><rect x="117" y="165" width="14" height="24" rx="3" fill="#393842" /><rect x="385" y="119" width="24" height="24" rx="4" /></g>
      <path d="M113 169h4M113 177h4M113 185h4M131 169h4M131 177h4M131 185h4M120 162v3M128 162v3M120 189v3M128 189v3" stroke="#33323b" strokeWidth="1.5" />
      <path fill="url(#ck-bento-holes)" d="M388 122h18v18h-18Z" />
      <rect x="246" y="96" width="16" height="16" rx="2.5" fill="#1b1b20" stroke="#4a4954" strokeWidth="1.5" />
      <circle cx="434" cy="315" r="10" fill="#33323b" /><path d="m430.5 318.5 7-7" stroke="#17171b" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
