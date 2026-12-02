import React from 'react'

/**
 * GitHub-style live availability indicator for school_short_name inputs.
 */
export default function ShortNameStatus({ status, message, lightBg = false }) {
  if (!status || status === 'idle') return null

  if (status === 'checking') {
    return (
      <p className={`text-[11px] font-semibold mt-1 flex items-center gap-1.5 ${lightBg ? 'text-slate-500' : 'text-slate-300'}`}>
        <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
        <span>Checking availability...</span>
      </p>
    )
  }

  if (status === 'available') {
    return (
      <p className={`text-[11px] font-bold mt-1 flex items-center gap-1 ${lightBg ? 'text-emerald-600' : 'text-emerald-400'}`}>
        <span>✓</span>
        <span>{message || 'Available'}</span>
      </p>
    )
  }

  return (
    <p className={`text-[11px] font-bold mt-1 flex items-center gap-1 ${lightBg ? 'text-rose-600' : 'text-rose-400'}`}>
      <span>✕</span>
      <span>{message || 'Already taken'}</span>
    </p>
  )
}

