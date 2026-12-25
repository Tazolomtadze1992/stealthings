const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
export const signs = (n: number) => Array.from({ length: n }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('')
