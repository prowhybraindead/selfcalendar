export function triggerHaptic(style: 'soft' | 'medium' | 'heavy' = 'soft') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }

  if (style === 'soft') {
    navigator.vibrate?.(8);
    return;
  }

  if (style === 'medium') {
    navigator.vibrate?.([10, 10, 10]);
    return;
  }

  navigator.vibrate?.([16, 12, 16]);
}
