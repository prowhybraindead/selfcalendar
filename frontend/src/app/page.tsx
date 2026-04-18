import Link from 'next/link';

export default function IndexPage() {
  return (
    <main className='flex min-h-screen items-center justify-center p-6'>
      <div className='glass-panel w-full max-w-sm rounded-glass p-6 text-center'>
        <h1 className='font-heading text-2xl neon-text' style={{ fontFamily: 'var(--font-heading)' }}>
          Self Calendar
        </h1>
        <p className='mt-3 text-sm text-white/70'>Choose language to continue</p>
        <div className='mt-5 grid grid-cols-2 gap-3'>
          <Link href='/en/home/' className='rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm'>
            English
          </Link>
          <Link href='/vi/home/' className='rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm'>
            Tieng Viet
          </Link>
        </div>
      </div>
    </main>
  );
}
