/** The made-up company's mark: three rounded tiles joined together, one of them lighter. */
export const Mark = ({ flat }: { flat?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path fill={flat ? '#747686' : '#131316'} d="M3.3 7.7h4.2c.5 0 .8.3.8.8v4.2c0 .7-.6 1.3-1.3 1.3H3.3C2.6 14 2 13.4 2 12.7V9c0-.7.6-1.3 1.3-1.3ZM9 14h3.7c.7 0 1.3-.6 1.3-1.3V9c0-.7-.6-1.3-1.3-1.3H9.8c-.4 0-.7.3-.7.7v4.3c0 .5-.2 1-.5 1.3Z" />
    <path fill={flat ? '#747686' : '#b7b8c2'} opacity={flat ? 0.5 : 1} d="M3.3 2H7c.7 0 1.3.6 1.3 1.3V6.9H3.3C2.6 6.9 2 6.3 2 5.6V3.3C2 2.6 2.6 2 3.3 2Z" />
  </svg>
)
