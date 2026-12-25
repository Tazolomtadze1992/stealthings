import { Board, Keys, LINE, SOFT, UNDRAWN, type DrawingProps } from '../Board'

/** Honest words: lines of text rise through one bubble, while a light keeps running round the one that answers. */
const ASK = 'M121.5 47.300C162.4 47.3 195.5 73.7 195.5 106.300S162.4 165.3 121.5 165.300C110.2 165.3 99.5 163.3 90 159.700C88.8 159.3 87.5 159.3 86.4 159.800C79.9 162.8 72.5 164.7 65.5 165.600C61.7 166.1 59.7 161.5 61.8 158.400C64.1 154.9 65.6 151.6 66.4 148.400C66.7 147 66.2 145.5 65.1 144.500C54.2 134.2 47.6 120.9 47.6 106.300C47.6 73.7 80.7 47.3 121.5 47.300Z'
const ANSWER = 'M216 102C184.9 102 159.6 122.3 159.6 147.200S184.9 192.4 216 192.400C224.7 192.4 232.9 190.9 240.2 188.100C241 187.8 242 187.8 242.9 188.200C247.8 190.5 253.5 191.9 258.8 192.600C261.7 193 263.3 189.5 261.7 187.100C259.9 184.5 258.8 181.9 258.2 179.400C257.9 178.4 258.3 177.2 259.1 176.400C267.5 168.6 272.5 158.4 272.5 147.200C272.5 122.3 247.2 102 216 102Z'
const WIDTHS = [56.4, 76.9, 41, 64.1] // the four lines of text
const X = 120.7, Y = 106.33, H = 2.565, TURN = 2.2, LOOP = TURN * WIDTHS.length

export function Chat(props: DrawingProps) {
  return (
    <Board still={3.1} {...props}>
      <path d={ASK} />
      <path d={ANSWER} pathLength="78" strokeDasharray="0.4 0.6" />
      <path d={ANSWER} pathLength="1" strokeDasharray="0.2 0.8" strokeDashoffset="-0.07"><Keys of="stroke-dashoffset" at={[0, 6]} to={[-0.07, -1.07]} /></path>
      {WIDTHS.map((w, i) => {
        // Drawn from its left end, all the way round.
        const l = X - w / 2 + H, r = X + w / 2 - H
        return (
          <path key={i} d={`M${l - H} ${Y}A${H} ${H} 0 0 1 ${l} ${Y - H}H${r}A${H} ${H} 0 0 1 ${r} ${Y + H}H${l}A${H} ${H} 0 0 1 ${l - H} ${Y}`} {...UNDRAWN} opacity="0">
            <Keys of="stroke-dashoffset" begin={i * TURN} at={[0, 0.8, 4, 4.02, LOOP]} to={[1, 0, 0, 1, 1]} ease={[SOFT, LINE, LINE, LINE]} />
            <Keys of="move" begin={i * TURN} at={[0, 1.2, 1.8, 3.4, 4, 4.02, LOOP]} to={['0 0', '0 0', '0 -15.39', '0 -15.39', '0 -30.78', '0 0', '0 0']} ease={[LINE, SOFT, LINE, SOFT, LINE, LINE]} />
            <Keys of="opacity" begin={i * TURN} at={[0, 3.4, 3.65, LOOP]} to={[1, 1, 0, 0]} />
          </path>
        )
      })}
    </Board>
  )
}
