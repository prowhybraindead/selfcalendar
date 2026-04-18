export function GlassSpinner({ label }: { label?: string }) {
  return (
    <span className='inline-flex items-center gap-2 text-xs text-white/80'>
      <span className='h-4 w-4 animate-spin rounded-full border-2 border-cyan-300/70 border-t-transparent' />
      {label ?? 'Loading...'}
    </span>
  );
}
