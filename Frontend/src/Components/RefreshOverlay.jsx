import React from 'react'
import MultiColorSpinner from './MultiColorSpinner'

export default function RefreshOverlay({ isVisible, progress = 0, isRefreshing = false }) {
  if (!isVisible) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none no-select">
      {/* Background overlay */}
      <div 
        className={`absolute inset-0 bg-gradient-to-b from-gray-900/90 via-gray-900/60 to-transparent transition-opacity duration-300 ${
          isRefreshing ? 'opacity-100' : 'opacity-0'
        }`}
      />
      
      {/* Pull indicator */}
      <div 
        className="flex flex-col items-center justify-center pt-20 pb-4 transition-all duration-200 pull-container"
        style={{ 
          transform: `translateY(${isRefreshing ? '0' : Math.min(progress * 0.5, 60) - 60}px)` 
        }}
      >
        {isRefreshing ? (
          <>
            <div className="relative">
              <MultiColorSpinner size="xl" />
              {/* Pulsing ring effect */}
              <div className="absolute inset-0 rounded-full border-2 border-white/20 animate-ping"></div>
            </div>
            <p className="text-white mt-4 text-sm font-medium animate-pulse">
              Refreshing content...
            </p>
            <div className="flex space-x-1 mt-2">
              <div className="w-1 h-1 bg-white/60 rounded-full animate-bounce"></div>
              <div className="w-1 h-1 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-1 h-1 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          </>
        ) : (
          <>
            <div 
              className="relative transition-transform duration-200"
              style={{ 
                transform: `rotate(${Math.min(progress * 3, 360)}deg) scale(${Math.min(0.8 + progress * 0.004, 1.2)})` 
              }}
            >
              <MultiColorSpinner size="large" />
              {/* Growing ring based on pull distance */}
              {progress > 30 && (
                <div 
                  className="absolute inset-0 rounded-full border border-white/30 transition-all duration-200"
                  style={{ 
                    transform: `scale(${1 + Math.min(progress * 0.01, 0.5)})`,
                    opacity: Math.min(progress * 0.02, 1)
                  }}
                ></div>
              )}
            </div>
            <p className={`text-white mt-3 text-xs transition-all duration-200 ${
              progress > 60 ? 'opacity-100 font-medium' : 'opacity-75'
            }`}>
              {progress > 60 ? '🎯 Release to refresh' : '👆 Pull down to refresh'}
            </p>
            {/* Progress indicator */}
            <div className="w-16 h-1 bg-gray-700 rounded-full mt-2 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-red-500 via-blue-500 to-green-500 transition-all duration-200"
                style={{ width: `${Math.min(progress, 100)}%` }}
              ></div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
