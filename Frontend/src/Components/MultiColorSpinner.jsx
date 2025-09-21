import React from 'react'

export default function MultiColorSpinner({ size = 'medium', className = '' }) {
  const sizeClasses = {
    small: 'w-6 h-6',
    medium: 'w-8 h-8',
    large: 'w-12 h-12',
    xl: 'w-16 h-16'
  }

  return (
    <div className={`relative ${sizeClasses[size]} ${className}`}>
      {/* Base spinner with multiple color layers */}
      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-red-500 animate-spin"></div>
      <div 
        className="absolute inset-0 rounded-full border-2 border-transparent border-r-blue-500 animate-spin" 
        style={{ animationDelay: '0.15s', animationDuration: '1.2s' }}
      ></div>
      <div 
        className="absolute inset-0 rounded-full border-2 border-transparent border-b-green-500 animate-spin" 
        style={{ animationDelay: '0.3s', animationDuration: '1.4s' }}
      ></div>
      <div 
        className="absolute inset-0 rounded-full border-2 border-transparent border-l-yellow-500 animate-spin" 
        style={{ animationDelay: '0.45s', animationDuration: '1.6s' }}
      ></div>
      
      {/* Inner spinning accent */}
      <div 
        className="absolute inset-2 rounded-full border border-transparent border-t-purple-400 animate-spin"
        style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}
      ></div>
    </div>
  )
}
