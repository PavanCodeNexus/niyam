import React from 'react';

export default function GlassCard({ children, className = '' }) {
  return (
    <div className={`glass rounded-2xl p-6 border border-glass-border backdrop-blur-sm shadow-lg ${className}`}>
      {children}
    </div>
  );
}
