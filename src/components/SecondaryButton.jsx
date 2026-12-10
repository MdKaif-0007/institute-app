import React from 'react';
import { PrimaryButton } from './PrimaryButton';

/**
 * Secondary action button with distinct blue or bordered white styling.
 */
export function SecondaryButton({
  variant = 'outline',
  ...props
}) {
  return <PrimaryButton variant={variant} {...props} />;
}
