
export const BANK_OPTIONS = [
  { value: 'Bank Jatim', label: 'Bank Jatim' },
  { value: 'BRI', label: 'Bank Rakyat Indonesia (BRI)' },
  { value: 'BCA', label: 'Bank Central Asia (BCA)' },
  { value: 'Mandiri', label: 'Bank Mandiri' },
  { value: 'BNI', label: 'Bank Negara Indonesia (BNI)' },
  { value: 'BSI', label: 'Bank Syariah Indonesia (BSI)' },
];

export function BankLogoBadge({ bankName = 'Bank Jatim', customLogoUrl = '', size = 'sm' }) {
  if (customLogoUrl) {
    return (
      <img
        src={customLogoUrl}
        alt={bankName}
        className={size === 'lg' ? 'h-8 w-auto object-contain' : 'h-4 w-auto object-contain'}
      />
    );
  }

  const normalized = String(bankName || 'Bank Jatim').toLowerCase();
  const isLarge = size === 'lg';

  if (normalized.includes('jatim')) {
    return (
      <span className={`inline-flex items-center font-extrabold tracking-tight ${isLarge ? 'text-lg' : 'text-[11px]'}`}>
        <span className="text-[#12213E]">bank</span>
        <span className="text-[#D92D20]">jatim</span>
        <svg viewBox="0 0 24 14" className={isLarge ? 'w-5 h-3.5 ml-0.5' : 'w-3 h-2 ml-0.5'} fill="none">
          <path d="M2 11C8 11 15 7 21 2C18 8 11 12 2 11Z" fill="#D92D20" />
        </svg>
      </span>
    );
  }

  if (normalized.includes('bri')) {
    return (
      <span className={`font-black tracking-wider text-[#00529C] ${isLarge ? 'text-xl' : 'text-xs'}`}>
        BRI
      </span>
    );
  }

  if (normalized.includes('bca')) {
    return (
      <span className={`font-black italic tracking-tight text-[#0060AF] ${isLarge ? 'text-xl' : 'text-xs'}`}>
        BCA
      </span>
    );
  }

  if (normalized.includes('mandiri')) {
    return (
      <span className={`font-extrabold tracking-tight text-[#003D79] ${isLarge ? 'text-lg' : 'text-[11px]'}`}>
        mandiri
      </span>
    );
  }

  if (normalized.includes('bni')) {
    return (
      <span className={`font-black tracking-wider text-[#F15A23] ${isLarge ? 'text-xl' : 'text-xs'}`}>
        BNI
      </span>
    );
  }

  if (normalized.includes('bsi')) {
    return (
      <span className={`font-black tracking-wider text-[#00A39D] ${isLarge ? 'text-xl' : 'text-xs'}`}>
        BSI
      </span>
    );
  }

  return (
    <span className={`font-extrabold text-[#D92D20] ${isLarge ? 'text-base' : 'text-[10px]'}`}>
      {bankName || 'BANK'}
    </span>
  );
}

export function QrisLogoBadge({ size = 'sm' }) {
  const isLarge = size === 'lg';
  return (
    <span className="inline-flex items-center gap-1 select-none">
      <svg
        viewBox="0 0 64 24"
        className={isLarge ? 'h-7 w-auto' : 'h-4 w-auto'}
        fill="none"
      >
        <path d="M2 7V2H7M57 2H62V7M62 17V22H57M7 22H2V17" stroke="#12213E" strokeWidth="2.5" />
        <text
          x="32"
          y="16.5"
          textAnchor="middle"
          fill="#12213E"
          fontSize="13"
          fontWeight="900"
          fontFamily="sans-serif"
          letterSpacing="1"
        >
          QRIS
        </text>
      </svg>
    </span>
  );
}