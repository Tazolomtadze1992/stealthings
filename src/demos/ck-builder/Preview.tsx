import { COMPANIES, FIELDS, perRow } from './options'

/** The example form. It is a picture of the result, so nothing in it can be pressed. A short sentence says it aloud. */
export function Preview({ on, name }: { on: string[]; name: string }) {
  const companies = on.flatMap((id) => COMPANIES.find((c) => c.id === id) ?? []), fields = on.filter((id) => FIELDS.some((f) => f.id === id))
  const phone = fields.includes('phone'), rest = fields.filter((f) => f !== 'phone'), n = companies.length, cols = perRow(n)
  const words = rest.map((f) => (f === 'email' ? 'email address' : 'username')).join(' or ')
  const alone = phone && !fields.includes('email') // the field asks for a phone number
  const label = alone ? 'Phone number' : words.charAt(0).toUpperCase() + words.slice(1)
  const link = alone ? (rest.length ? 'Use username' : '') : phone ? 'Use phone' : ''
  const title = name.trim() || 'Your Application'
  return (
    <figure className="ck-builder-figure">
      <span className="ck-builder-lines" aria-hidden="true"><i /><i /><i /><i /></span>
      <div className="ck-builder-card" inert>
        <div className="ck-builder-form">
          <div className="ck-builder-hello"><h3>Sign into {title}</h3><p>Good to see you! Please sign in to go on</p></div>
          {n > 0 && (
            <div className="ck-builder-companies">
              {companies.map((c) => (
                <span key={c.id} style={{ width: `calc((100% - ${(cols - 1) * 8}px) / ${cols})` }}>
                  <svg viewBox="0 0 16 16"><path fillRule="evenodd" d={c.path} fill="currentColor" /></svg>
                  {n === 1 ? `Continue with ${c.name}` : n === 2 ? c.name : null}
                </span>
              ))}
            </div>
          )}
          {n > 0 && fields.length > 0 && <p className="ck-builder-or">or</p>}
          {fields.length > 0 && (
            <>
              <div className="ck-builder-field"><p>{label}{link && <small>{link}</small>}</p><div>{alone && <span>US <svg viewBox="0 0 8 12"><path d="m1.500 4L4 1.500 6.500 4M1.500 8 4 10.500 6.500 8" /></svg><b>+1</b></span>}</div></div>
              <span className="ck-builder-continue">Continue <svg viewBox="0 0 6 8"><path d="M1 1.200v5.600c0 .4.400.6.700.4l3.600-2.800a.5.5 0 0 0 0-.8L1.700.8C1.400.6 1 .8 1 1.200Z" /></svg></span>
            </>
          )}
        </div>
        <p className="ck-builder-up">No account yet? <b>Sign up</b></p>
        <p className="ck-builder-by">Secured by <b><svg viewBox="0 0 32 32"><path d="M8 1h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V8a7 7 0 0 1 7-7Z" opacity="0.6" /><rect x="20" y="1" width="11" height="11" rx="3.500" /><path d="M23 14h5a3 3 0 0 1 3 3v7a7 7 0 0 1-7 7H4a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h13a3 3 0 0 0 3-3 3 3 0 0 1 3-3Z" /></svg>tessera</b></p>
      </div>
      <figcaption>This is a preview</figcaption>
      <p className="ck-builder-hear" role="status">Preview for {title}: {on.length ? [...companies.map((c) => c.name), ...(rest.length ? [words] : []), ...(phone ? ['phone number'] : [])].join(', ') : 'nothing switched on'}</p>
    </figure>
  )
}
