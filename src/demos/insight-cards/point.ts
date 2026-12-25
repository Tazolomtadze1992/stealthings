// Where the pointer is, told as the one number each drawing needs. Points are in card units (300 x 370).
// PIE and SEA are the two flat circles: their middle, half width and half height.

/** Which bar is under this point? Each bar owns a slanted strip of the card. */
export const dayAt = (x: number) => Math.max(0, Math.min(6, Math.floor((x - 62 - 6) / 23.4)))

export const PIE = { x: 150, y: 213, rx: 92, ry: 33, thick: 14, lift: 19, out: 11, half: Math.PI / 4 }
export const SEA = { x: 149, y: 281, rx: 77, ry: 25 }

// Dividing by (ry / rx) stretches the flat circle back to a round one before the angle is read.
export const pieAngle = (x: number, y: number) => Math.atan2((y - PIE.y) / (PIE.ry / PIE.rx), x - PIE.x)
export const beamAngle = (x: number, y: number) => Math.atan2((y - SEA.y) / (SEA.ry / SEA.rx), x - SEA.x)
