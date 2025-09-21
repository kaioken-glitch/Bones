import { useState, useEffect } from 'react'
import './App.css'
import Header from './Components/Header'
import Main from './Components/Main'
import Home from './Pages/Home'
import Boards from './Pages/Boards'
import Popular from './Pages/Popular'
import Recent from './Pages/Recent'
import Create from './Pages/Create'
import Login from './Pages/Login'
import Register from './Pages/Register'
import ForgotPassword from './Pages/ForgotPassword'
import Profile from './Pages/Profile'
import Settings from './Pages/Settings'
import Post from './Pages/Post'
import { useViewport } from './hooks/useViewport'
import { AuthProvider } from './contexts/AuthContext'

function App() {
  const { isDesktop, isMobile, isTablet } = useViewport()
  const [currentPage, setCurrentPage] = useState('Home')
  const [homeRefreshTrigger, setHomeRefreshTrigger] = useState(0)
  const [navigationParams, setNavigationParams] = useState(null)

  // Handle URL-based routing
  useEffect(() => {
    const handleUrlChange = () => {
      const path = window.location.pathname
      console.log('URL path changed:', path)
      
      if (path.startsWith('/post/')) {
        const postId = path.split('/post/')[1]
        if (postId && !isNaN(postId)) {
          setCurrentPage('Post')
          setNavigationParams({ postId: parseInt(postId) })
        } else {
          setCurrentPage('Home')
        }
      } else if (path === '/' || path === '') {
        setCurrentPage('Home')
      }
      // Add more URL patterns as needed
    }

    // Handle initial page load
    handleUrlChange()

    // Listen for browser navigation (back/forward buttons)
    window.addEventListener('popstate', handleUrlChange)
    
    return () => {
      window.removeEventListener('popstate', handleUrlChange)
    }
  }, [])

  console.log('Current page state:', currentPage)

  const handlePageChange = (page, params = null) => {
    setCurrentPage(page)
    setNavigationParams(params)
    
    // Update URL for Post pages
    if (page === 'Post' && params?.postId) {
      const newUrl = `/post/${params.postId}`
      window.history.pushState(null, '', newUrl)
    } else if (page === 'Home') {
      window.history.pushState(null, '', '/')
    }
    
    // Trigger refresh when navigating to Home (but not on initial load)
    if (page === 'Home' && currentPage !== 'Home') {
      setHomeRefreshTrigger(Date.now()) // Use timestamp to ensure unique values
    }
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'Home':
        return <Home triggerRefresh={homeRefreshTrigger} currentPage={currentPage} setCurrentPage={handlePageChange} />
      case 'Boards':
        return <Boards navigationParams={navigationParams} />
      case 'Popular':
        return <Popular />
      case 'Recent':
        return <Recent />
      case 'Create':
        return <Create />
      case 'Login':
        return <Login setCurrentPage={setCurrentPage} />
      case 'Register':
        return <Register setCurrentPage={setCurrentPage} />
      case 'ForgotPassword':
        return <ForgotPassword setCurrentPage={setCurrentPage} />
      case 'Profile':
        return <Profile setCurrentPage={setCurrentPage} />
      case 'Settings':
        return <Settings setCurrentPage={setCurrentPage} />
      default:
        return <Home />
    }
  }

  // Dynamic padding classes based on viewport
  const getMainClasses = () => {
    if (isMobile) {
      return "pt-20 pb-20" // Top padding for search bar, bottom for navigation
    } else if (isTablet) {
      return "pt-16" // Only top padding for header
    } else {
      return "pt-4" // Minimal top padding for desktop
    }
  }

  return (
    <AuthProvider>
      <div className="App bg-gray-950 w-screen h-screen flex justify-start items-center flex-col
      overflow-hidden select-none">
        <Header setCurrentPage={handlePageChange} isDesktop={isDesktop} />
        
        <Main className={getMainClasses()}>
          {renderPage()}
        </Main>
      </div>
    </AuthProvider>
  )
}

export default App
