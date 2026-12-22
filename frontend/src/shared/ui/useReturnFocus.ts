import { useState } from 'react';

/**
 * Puts the keyboard focus back where it was when a panel or dialog closes.
 *
 * Radix does this by itself only when it also draws the button that opens the dialog.
 */
export function useReturnFocus() {
  const [opener] = useState(() => document.activeElement);
  return (event: Event) => {
    event.preventDefault();
    if (opener instanceof HTMLElement) opener.focus();
  };
}
