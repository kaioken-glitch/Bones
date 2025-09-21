import { useState, useEffect, useRef, useCallback } from 'react'

export function usePullToRefresh(onRefresh, threshold = 80) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isPulling, setIsPulling] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const [showOverlay, setShowOverlay] = useState(false)
  
  const startY = useRef(0)
  const currentY = useRef(0)
  const isScrolledToTop = useRef(true)

  const checkScrollTop = () => {
    // Check both window scroll and container scroll
    const container = document.querySelector('.Home')
    isScrolledToTop.current = window.scrollY === 0 && (!container || container.scrollTop === 0)
  }

  const resetPullState = useCallback(() => {
    setIsPulling(false)
    setPullDistance(0)
    startY.current = 0
    setTimeout(() => setShowOverlay(false), 300)
  }, [])

  const handleTouchStart = (e) => {
    if (isRefreshing) return
    checkScrollTop()
    // Only activate if we're at the top AND touching in the top portion of the screen
    if (isScrolledToTop.current && e.touches[0].clientY < 100) {
      startY.current = e.touches[0].clientY
      // Don't immediately set pulling state - wait for actual pull motion
    }
  }

  const handleTouchMove = (e) => {
    if (isRefreshing) return

    // Only proceed if we have a valid startY and are at top
    if (startY.current > 0 && isScrolledToTop.current) {
      currentY.current = e.touches[0].clientY
      const distance = Math.max(0, currentY.current - startY.current)
      
      // Only activate pulling state if we've moved down at least 10px
      if (distance > 10) {
        if (!isPulling) {
          setIsPulling(true)
          setShowOverlay(true)
        }
        e.preventDefault() // Prevent scroll only when actually pulling
        setPullDistance(distance)
      }
    }
  }

  const handleTouchEnd = async () => {
    // Reset startY regardless
    const wasStartYSet = startY.current > 0
    startY.current = 0

    if (!isPulling || !wasStartYSet) return

    try {
      if (pullDistance > threshold && !isRefreshing) {
        setIsRefreshing(true)
        await onRefresh()
        setIsRefreshing(false)
      }
    } catch (error) {
      console.error('Refresh failed:', error)
      setIsRefreshing(false)
    } finally {
      resetPullState()
    }
  }

  const handleMouseDown = (e) => {
    if (isRefreshing) return
    checkScrollTop()
    // Only activate if we're at the top AND clicking in the top portion of the screen
    if (isScrolledToTop.current && e.clientY < 100) {
      startY.current = e.clientY
      // Don't immediately set pulling state - wait for actual pull motion
    }
  }

  const handleMouseMove = (e) => {
    if (isRefreshing) return

    // Only proceed if we have a valid startY and are at top
    if (startY.current > 0 && isScrolledToTop.current) {
      currentY.current = e.clientY
      const distance = Math.max(0, currentY.current - startY.current)
      
      // Only activate pulling state if we've moved down at least 10px
      if (distance > 10) {
        if (!isPulling) {
          setIsPulling(true)
          setShowOverlay(true)
        }
        e.preventDefault()
        setPullDistance(distance)
      }
    }
  }

  const handleMouseUp = async () => {
    // Reset startY regardless
    const wasStartYSet = startY.current > 0
    startY.current = 0

    if (!isPulling || !wasStartYSet) return

    try {
      if (pullDistance > threshold && !isRefreshing) {
        setIsRefreshing(true)
        await onRefresh()
        setIsRefreshing(false)
      }
    } catch (error) {
      console.error('Refresh failed:', error)
      setIsRefreshing(false)
    } finally {
      resetPullState()
    }
  }

  const manualRefresh = useCallback(async () => {
    if (isRefreshing) return
    
    setIsRefreshing(true)
    setShowOverlay(true)
    try {
      await onRefresh()
    } catch (error) {
      console.error('Refresh failed:', error)
    }
    setIsRefreshing(false)
    setTimeout(() => setShowOverlay(false), 300)
  }, [onRefresh, isRefreshing])

  useEffect(() => {
    window.addEventListener('scroll', checkScrollTop)
    
    return () => {
      window.removeEventListener('scroll', checkScrollTop)
    }
  }, [])

  useEffect(() => {
    if (isPulling) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isPulling, pullDistance, threshold, isRefreshing])

  // Cleanup on unmount or when refreshing completes
  useEffect(() => {
    return () => {
      if (isPulling) {
        resetPullState()
      }
    }
  }, [isPulling, resetPullState])

  return {
    isRefreshing,
    isPulling,
    pullDistance,
    showOverlay,
    manualRefresh,
    touchHandlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
      onMouseDown: handleMouseDown,
    }
  }
}
