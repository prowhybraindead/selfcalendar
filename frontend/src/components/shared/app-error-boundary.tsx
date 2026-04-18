'use client';

import React, { type ErrorInfo, type ReactNode } from 'react';

import { localizeText } from '@/lib/ui/messages';

type Props = {
  children: ReactNode;
};

type State = {
  hasError: boolean;
};

export class AppErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_: Error, __: ErrorInfo) {
    // Intentionally empty: no console logging in production-oriented hardening pass.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className='m-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-white'>
          <h2 className='text-sm font-semibold text-red-200'>{localizeText('Something crashed', 'Ung dung gap loi')}</h2>
          <p className='mt-1 text-xs text-white/80'>
            {localizeText('Please reload and try again.', 'Vui long tai lai va thu lai.')}
          </p>
          <button
            type='button'
            onClick={() => window.location.reload()}
            className='mt-3 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs'
          >
            {localizeText('Reload', 'Tai lai')}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
