import { memo } from 'react'

/** The board behind the cards. One half is drawn, the other half is the same drawing mirrored. x = 0 is the middle. */
export const Circuit = memo(function Circuit() {
  return (
    <div className="ck-plans-board" aria-hidden="true">
      <svg viewBox="-1050 -292 2100 1236" fill="none">
        <defs>
          <linearGradient id="ck-plans-thick" gradientUnits="userSpaceOnUse" x1="-1050" y1="0" x2="-430" y2="0"><stop stopColor="#1d1d20" /><stop offset="0.75" stopColor="#19191b" /><stop offset="1" stopColor="#0d0d0f" /></linearGradient>
          <linearGradient id="ck-plans-plate" gradientUnits="userSpaceOnUse" x1="-470" y1="0" x2="-360" y2="0"><stop stopColor="#0d0d0f" /><stop offset="1" stopColor="#0d0d0f" stopOpacity="0" /></linearGradient>
          <linearGradient id="ck-plans-edge" gradientUnits="userSpaceOnUse" x1="-470" y1="0" x2="-360" y2="0"><stop stopColor="#151518" /><stop offset="1" stopColor="#151518" stopOpacity="0" /></linearGradient>
          <radialGradient id="ck-plans-knob"><stop offset="0.6" stopColor="#151518" /><stop offset="1" stopColor="#101013" /></radialGradient>
          <g id="ck-plans-chip"><rect x="-7" y="-7" width="14" height="14" rx="3" fill="#242429" /><rect x="-4" y="-4" width="8" height="8" rx="1.5" fill="#15151a" /></g>
          <g id="ck-plans-half">
            {/* faint: the far traces */}
            <g stroke="#111113">
              <path d="M-426 171v164M-426 171l25-24M-564 236h72l66-65M-426 302h-134l-50 47v124q0 8 8 8h52" />
              <path d="M-698 433v55l22 22M-688 433v47l46 44M-678 433v57M-688 444h32l8 9h38M-1050 453h400" />
            </g>
            {/* thin */}
            <g stroke="#161619">
              <path d="M-591-250v359q0 8 8 8h14M-524-250v421M-564 152h40M-469 126v45M-720 139h62M-701 196h43M-701 252h43M-1050 301h349M-1050 139h330" />
              <path d="M-698 400v33M-688 400v33M-678 400v33" />
              <path d="M-279 8 -396 123q-5 6-5 15v208q0 12-9 20l-129 112q-6 6-6 15v490" stroke="#19191b" /><path d="M-279 8 0-271" stroke="#19191b" />
            </g>
            <path d="M-470 71l62-62h52v111h-109q-5 0-5-5z" fill="url(#ck-plans-plate)" /><path d="M-356 120h-109q-5 0-5-5V71l62-62h52" stroke="url(#ck-plans-edge)" />
            {/* thick */}
            <g stroke="url(#ck-plans-thick)" strokeWidth="2">
              <path d="M-591 46h-59q-8 0-8 8v233q0 8 8 8h39q3 0 5-2l40-40q2-2 2-5V15q0-3 2-5l260-260" />
              <path d="M-1050 187h392M-701 187v126q0 8 8 8h191q3 0 5 2l28 28h40M-1050 400h433M-564 171h138" />
            </g>
            <path d="M-1050-120h365q2 0 2 2V46q0 3-3 3h-364z" fill="#0d0d10" /><path d="M-683-120V46q0 3-3 3h-364" stroke="#19191c" />
            <rect x="-711" y="18" width="19" height="22" rx="3" fill="#050506" stroke="#1c1c20" /><rect x="-709" y="20" width="7" height="18" rx="2" fill="#2a2a30" />
            {/* parts */}
            <rect x="-648.5" y="147" width="17" height="33" rx="2.5" fill="#1a1a1e" stroke="#2c2c32" strokeWidth="3" /><path d="M-637 151v25" stroke="#101013" strokeWidth="3" />
            <use href="#ck-plans-chip" x="-564" y="117" /><use href="#ck-plans-chip" x="-610" y="400" /><use href="#ck-plans-chip" transform="translate(-701 252) scale(0.64)" />
            <use href="#ck-plans-chip" transform="translate(-453 55) rotate(45) scale(0.6)" />
            <circle cx="-426" cy="302" r="11" fill="url(#ck-plans-knob)" /><path d="m-431 297 10 10" stroke="#0b0b0d" strokeWidth="2" />
            <path d="M-698 430v28M-688 430v28M-678 430v28M-706 439h36M-706 449h36" stroke="#27272d" strokeWidth="2" /><rect x="-702" y="433" width="28" height="21" rx="3" fill="#18181c" />
          </g>
        </defs>
        <use href="#ck-plans-half" /><use href="#ck-plans-half" transform="scale(-1 1)" />
      </svg>
    </div>
  )
})
