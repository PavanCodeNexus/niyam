import React from 'react';

// The only blurred surface primitive. Do not place a GlassCard inside another GlassCard.
export default function GlassCard({ children, className = '', ...rest }) {
  return (
    <div className={`glass ${className}`} {...rest}>
      {children}
    </div>
  );
}
