import React, { useState } from 'react'
import logo from '../assets/Logo.svg'
import ico from '../assets/Favicon.svg'
import { AiOutlineHome, AiOutlinePlus } from 'react-icons/ai'
import { BsGrid3X3Gap } from 'react-icons/bs'
import { HiOutlineFire } from 'react-icons/hi'
import { MdOutlineAccessTime } from 'react-icons/md'
import { IoCreateOutline } from 'react-icons/io5'
import { FaMagnifyingGlass } from 'react-icons/fa6'
import { BsHash, BsPeople, BsFileText } from 'react-icons/bs'
import { useAuth } from '../contexts/AuthContext'
import { useViewport } from '../hooks/useViewport'
import ApiService from '../services/api'

export default function Header({ setCurrentPage, isDesktop }) {
  const { user, logout } = useAuth()
  const { isMobile, isTablet } = useViewport()
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)

  const handleNavClick = (page) => {
    console.log('Navigation clicked:', page)
    console.log('setCurrentPage function:', setCurrentPage)
    if (setCurrentPage) {
      setCurrentPage(page)
    } else {
      console.error('setCurrentPage is not defined')
    }
  }

  const handleLogoClick = () => {
    console.log('Logo clicked')
    if (setCurrentPage) {
      setCurrentPage('Home') // This will trigger the refresh through handlePageChange
    }
  }

  const handleSearchChange = async (e) => {
    const query = e.target.value
    setSearchQuery(query)
    
    if (query.length > 2) {
      setIsSearching(true)
      try {
        // Search across posts, boards, and tags
        const results = await ApiService.search(query, ['posts', 'boards', 'tags'])
        
        // Format results for display
        const formattedResults = []
        
        // Add posts
        if (results.posts) {
          results.posts.forEach(post => {
            formattedResults.push({
              id: `post-${post.id}`,
              title: post.title,
              subtitle: post.content ? post.content.substring(0, 60) + '...' : '',
              type: 'post',
              icon: BsFileText,
              data: post
            })
          })
        }
        
        // Add boards
        if (results.boards) {
          results.boards.forEach(board => {
            formattedResults.push({
              id: `board-${board.id}`,
              title: board.name,
              subtitle: board.description || `s/${board.slug}/`,
              type: 'board',
              icon: BsPeople,
              data: board
            })
          })
        }
        
        // Add tags
        if (results.tags) {
          results.tags.forEach(tag => {
            formattedResults.push({
              id: `tag-${tag.id}`,
              title: `#${tag.name}`,
              subtitle: `${tag.usage_count || 0} posts`,
              type: 'tag',
              icon: BsHash,
              data: tag
            })
          })
        }
        
        setSearchResults(formattedResults)
      } catch (error) {
        console.error('Search failed:', error)
        // Fallback to basic search if API fails
        setSearchResults([
          {
            id: 'fallback-1',
            title: `Search for "${query}"`,
            subtitle: 'Press Enter to search',
            type: 'search',
            icon: FaMagnifyingGlass,
            data: { query }
          }
        ])
      } finally {
        setIsSearching(false)
      }
    } else {
      setSearchResults([])
    }
  }

  const handleSearchFocus = () => setIsSearchFocused(true)
  const handleSearchBlur = () => {
    // Delay to allow click on results
    setTimeout(() => setIsSearchFocused(false), 200)
  }

  const handleResultClick = (result) => {
    console.log('Search result clicked:', result)
    
    // Handle different result types
    switch (result.type) {
      case 'post':
        // Navigate to Boards page with post details
        const postNavParams = {
          action: 'openPost',
          postId: result.data.id,
          boardSlug: result.data.board_slug,
          boardData: {
            id: result.data.board_id,
            name: result.data.board_name,
            slug: result.data.board_slug
          }
        }
        setCurrentPage('Boards', postNavParams)
        break
        
      case 'board':
        // Navigate to Boards page with board selection
        const boardNavParams = {
          action: 'openBoard',
          boardSlug: result.data.slug,
          boardData: result.data
        }
        setCurrentPage('Boards', boardNavParams)
        break
        
      case 'tag':
        // Navigate to Boards page and search for posts with this tag
        const tagNavParams = {
          action: 'searchTag',
          tagName: result.data.name,
          tagData: result.data
        }
        setCurrentPage('Boards', tagNavParams)
        break
        
      case 'search':
        // Perform full search - could create a dedicated search page
        console.log('Perform search for:', result.data.query)
        break
        
      default:
        console.log('Unknown result type:', result)
    }
    
    setSearchQuery('')
    setSearchResults([])
    setIsSearchFocused(false)
  }

  const getResultIcon = (result) => {
    const IconComponent = result.icon || FaMagnifyingGlass
    return <IconComponent size={14} className="text-gray-400" />
  }

  const getResultTypeColor = (type) => {
    switch (type) {
      case 'post': return 'text-blue-400'
      case 'board': return 'text-green-400'
      case 'tag': return 'text-purple-400'
      default: return 'text-gray-400'
    }
  }

  const isLoggedIn = user !== null

  // Mobile Header (Bottom Navigation)
  if (isMobile) {
    return (
      <>
        {/* Mobile Top Bar - Search */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-gray-950  p-4">
          <div className="relative">
            <div className="flex items-center bg-gray-950 rounded-lg px-3 py-2">
              <FaMagnifyingGlass className="text-gray-400 mr-2" size={14} />
              <input 
                type="text" 
                placeholder="Search posts, boards, tags..." 
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={handleSearchFocus}
                onBlur={handleSearchBlur}
                className="bg-transparent text-white placeholder-gray-400 text-sm 
                focus:outline-none flex-1"
              />
              {isSearching && (
                <div className="animate-spin text-gray-400 ml-2">⟳</div>
              )}
            </div>
            
            {/* Mobile Search Results Dropdown */}
            {isSearchFocused && (searchResults.length > 0 || isSearching) && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-gray-950 
              border border-gray-700 shadow-xl z-50 max-h-80 overflow-y-auto rounded-lg">
                {isSearching ? (
                  <div className="px-4 py-3 text-center text-gray-400">
                    <div className="animate-pulse">Searching...</div>
                  </div>
                ) : searchResults.length > 0 ? (
                  <>
                    {searchResults.map((result) => (
                      <div
                        key={result.id}
                        onClick={() => handleResultClick(result)}
                        className="px-4 py-3 hover:bg-gray-700 cursor-pointer border-b 
                        border-gray-700 last:border-b-0 transition-colors flex items-start gap-3"
                      >
                        <div className="mt-0.5">
                          {getResultIcon(result)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-white text-sm font-medium truncate">
                            {result.title}
                          </div>
                          {result.subtitle && (
                            <div className="text-gray-400 text-xs mt-1 truncate">
                              {result.subtitle}
                            </div>
                          )}
                        </div>
                        <div className={`text-xs px-2 py-1 rounded-full capitalize ${getResultTypeColor(result.type)} bg-gray-700/50`}>
                          {result.type}
                        </div>
                      </div>
                    ))}
                  </>
                ) : searchQuery.length > 2 ? (
                  <div className="px-4 py-3 text-center text-gray-400">
                    No results found for "{searchQuery}"
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-950 ">
          <div className="flex items-center justify-around py-2">
            {/* Home */}
            <button 
              onClick={() => handleNavClick('Home')}
              className="flex flex-col items-center gap-1 p-2 hover:text-white transition-colors text-gray-400"
            >
              <img src={ico} alt="Home" className="w-6 h-6" />
              <span className="text-xs">Home</span>
            </button>
            
            {/* Boards */}
            <button 
              onClick={() => handleNavClick('Boards')}
              className="flex flex-col items-center gap-1 p-2 hover:text-white transition-colors text-gray-400"
            >
              <BsGrid3X3Gap size={20} />
              <span className="text-xs">Boards</span>
            </button>
            
            {/* Create */}
            <button 
              onClick={() => handleNavClick('Create')}
              className="flex flex-col items-center gap-1 p-2 hover:text-white transition-colors text-gray-400"
            >
              <div className="bg-blue-600 rounded-full p-2">
                <AiOutlinePlus size={20} className="text-white" />
              </div>
              <span className="text-xs">Create</span>
            </button>
            
            {/* Popular */}
            <button 
              onClick={() => handleNavClick('Popular')}
              className="flex flex-col items-center gap-1 p-2 hover:text-white transition-colors text-gray-400"
            >
              <HiOutlineFire size={20} />
              <span className="text-xs">Popular</span>
            </button>
            
            {/* User Menu */}
            <button 
              onClick={() => {
                if (isLoggedIn) {
                  handleNavClick('Profile')
                } else {
                  handleNavClick('Login')
                }
              }}
              className="flex flex-col items-center gap-1 p-2 hover:text-white transition-colors text-gray-400"
            >
              <div className="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center">
                <span className="text-xs font-bold">{isLoggedIn ? user?.username?.[0]?.toUpperCase() || 'U' : '?'}</span>
              </div>
              <span className="text-xs">{isLoggedIn ? 'Profile' : 'Login'}</span>
            </button>
          </div>
        </div>
      </>
    )
  }

  // Tablet Header (Compact Top Bar)
  if (isTablet) {
    return (
      <header className="w-full h-[60px] text-white flex items-center px-4 bg-gray-950 ">
        <button 
          onClick={handleLogoClick}
          className="logo w-[40px] h-[32px] bg-transparent cursor-pointer
          flex justify-center items-center mr-4 hover:opacity-80 transition-opacity"
        >
          <img src={logo} alt="logo" className="w-6 h-6" />
        </button>

        <nav className='flex flex-row justify-start items-center
        space-x-3 text-sm font-light flex-1 text-[#8993a4]'>

          <button 
            onClick={() => handleNavClick('Home')}
            className="flex items-center gap-1 hover:text-white transition-colors"
          >
            <AiOutlineHome size={16} />
            <span className="hidden sm:inline">Home</span>
          </button>
          <button 
            onClick={() => handleNavClick('Boards')}
            className="flex items-center gap-1 hover:text-white transition-colors"
          >
            <BsGrid3X3Gap size={14} />
            <span className="hidden sm:inline">Boards</span>
          </button>
          <button 
            onClick={() => handleNavClick('Popular')}
            className="flex items-center gap-1 hover:text-white transition-colors"
          >
            <HiOutlineFire size={16} />
            <span className="hidden sm:inline">Popular</span>
          </button>
          <button 
            onClick={() => handleNavClick('Create')}
            className="flex items-center gap-1 hover:text-white transition-colors"
          >
            <IoCreateOutline size={16} />
            <span className="hidden sm:inline">Create</span>
          </button>

          <div className="relative ml-4 flex-1 max-w-xs">
            <div className="flex items-center rounded px-2 py-1.5 
          focus-within:border-gray-500 transition-all duration-200
            hover:bg-gray-800/40 bg-gray-800">
              <FaMagnifyingGlass className="text-gray-400 mr-2" size={12} />
              <input 
                type="text" 
                placeholder="Search..." 
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={handleSearchFocus}
                onBlur={handleSearchBlur}
                className="bg-transparent text-white placeholder-gray-400 text-sm 
                focus:outline-none flex-1"
              />
              {isSearching && (
                <div className="animate-spin text-gray-400 ml-2">⟳</div>
              )}
            </div>
            
            {/* Tablet Search Results */}
            {isSearchFocused && (searchResults.length > 0 || isSearching) && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 
              border border-gray-700 shadow-xl z-50 max-h-80 overflow-y-auto rounded-lg">
                {/* Same search results as mobile */}
                {isSearching ? (
                  <div className="px-4 py-3 text-center text-gray-400">
                    <div className="animate-pulse">Searching...</div>
                  </div>
                ) : searchResults.length > 0 ? (
                  <>
                    {searchResults.map((result) => (
                      <div
                        key={result.id}
                        onClick={() => handleResultClick(result)}
                        className="px-4 py-3 hover:bg-gray-700 cursor-pointer border-b 
                        border-gray-700 last:border-b-0 transition-colors flex items-start gap-3"
                      >
                        <div className="mt-0.5">
                          {getResultIcon(result)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-white text-sm font-medium truncate">
                            {result.title}
                          </div>
                          {result.subtitle && (
                            <div className="text-gray-400 text-xs mt-1 truncate">
                              {result.subtitle}
                            </div>
                          )}
                        </div>
                        <div className={`text-xs px-2 py-1 rounded-full capitalize ${getResultTypeColor(result.type)} bg-gray-700/50`}>
                          {result.type}
                        </div>
                      </div>
                    ))}
                  </>
                ) : searchQuery.length > 2 ? (
                  <div className="px-4 py-3 text-center text-gray-400">
                    No results found for "{searchQuery}"
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="ml-auto">
            {
              isLoggedIn
            ?<div className="flex items-center gap-3">
                <button 
                  onClick={() => handleNavClick('Profile')}
                  className="hover:text-gray-300 ease-in duration-200 text-sm"
                >
                  Profile
                </button>
                <button 
                  onClick={() => handleNavClick('Settings')}
                  className="hover:text-gray-300 ease-in duration-200 text-sm"
                >
                  Settings
                </button>
              </div>
            :<>
                <button onClick={() => handleNavClick('Login')}
                  className='hover:text-gray-300 ease-in duration-200 text-sm'>
                  Login
                </button>
                /
                <button onClick={() => handleNavClick('Register')}
                  className='hover:text-gray-300 ease-in duration-200 text-sm'>
                  Register
                </button>
              </>
            }
          </div>
        </nav>
      </header>
    )
  }

  // Desktop Header (Original Layout)
  return (
    <header className="w-full h-[70px] text-white flex items-center px-6 mr-[10px] mt-[20px]">
      <button 
        onClick={handleLogoClick}
        className="logo w-[8%] h-[40px] bg-transparent cursor-pointer
        flex justify-center items-center mr-[40px] hover:opacity-80 transition-opacity"
      >
        <img src={logo} alt="logo" />
      </button>

      <nav className='flex flex-row justify-start items-center ml-4
      space-x-4 text-lg font-poppins text-[14px] font-light w-[92%]
      h-full align-center text-[#8993a4] gap-3'>

        <button 
          onClick={() => handleNavClick('Home')}
          className="flex items-center gap-2 hover:text-white transition-colors
          cursor-pointer ease-in-out duration-200"
        >
          <AiOutlineHome size={16} />
          Home
        </button>
        <button 
          onClick={() => handleNavClick('Boards')}
          className="flex items-center gap-2 hover:text-white transition-colors 
          cursor-pointer ease-in-out duration-200"
        >
          <BsGrid3X3Gap size={14} />
          Boards
        </button>
        <button 
          onClick={() => handleNavClick('Popular')}
          className="flex items-center gap-2 hover:text-white transition-colors
          cursor-pointer ease-in-out duration-200"
        >
          <HiOutlineFire size={16} />
          Popular
        </button>
        <button 
          onClick={() => handleNavClick('Create')}
          className="flex items-center gap-2 hover:text-white transition-colors
          cursor-pointer ease-in-out duration-200"
        >
          <IoCreateOutline size={16} />
          Create
        </button>

        <div className="relative ml-6">
          <div className="flex items-center rounded px-3 py-1.5 
        focus-within:border-gray-500 transition-all duration-200
          hover:bg-gray-800/40 min-w-[200px] align-center">
            <FaMagnifyingGlass className="text-gray-400 mr-2" size={14} />
            <input 
              type="text" 
              placeholder="Search posts, boards, tags..." 
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              className="bg-transparent text-white placeholder-gray-400 text-sm 
              focus:outline-none flex-1 min-w-[220px]"
            />
            {isSearching && (
              <div className="animate-spin text-gray-400 ml-2">⟳</div>
            )}
          </div>
          
          {/* Search Results Dropdown */}
          {isSearchFocused && (searchResults.length > 0 || isSearching) && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 
            border border-gray-700 shadow-xl z-50 max-h-80 overflow-y-auto rounded-lg">
              {isSearching ? (
                <div className="px-4 py-3 text-center text-gray-400">
                  <div className="animate-pulse">Searching...</div>
                </div>
              ) : searchResults.length > 0 ? (
                <>
                  {searchResults.map((result) => (
                    <div
                      key={result.id}
                      onClick={() => handleResultClick(result)}
                      className="px-4 py-3 hover:bg-gray-700 cursor-pointer border-b 
                      border-gray-700 last:border-b-0 transition-colors flex items-start gap-3"
                    >
                      <div className="mt-0.5">
                        {getResultIcon(result)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-medium truncate">
                          {result.title}
                        </div>
                        {result.subtitle && (
                          <div className="text-gray-400 text-xs mt-1 truncate">
                            {result.subtitle}
                          </div>
                        )}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded-full capitalize ${getResultTypeColor(result.type)} bg-gray-700/50`}>
                        {result.type}
                      </div>
                    </div>
                  ))}
                  {searchResults.length >= 10 && (
                    <div className="px-4 py-2 text-center text-gray-500 text-xs border-t border-gray-700">
                      Showing first 10 results
                    </div>
                  )}
                </>
              ) : searchQuery.length > 2 ? (
                <div className="px-4 py-3 text-center text-gray-400">
                  No results found for "{searchQuery}"
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="creds ml-auto">
          {
            user
          ?<div className="flex items-center gap-4">
              <button 
                onClick={() => handleNavClick('Profile')}
                className="hover:text-gray-300 ease-in duration-200"
              >
                Profile
              </button>
              <button 
                onClick={() => handleNavClick('Settings')}
                className="hover:text-gray-300 ease-in duration-200"
              >
                Settings
              </button>
              <button 
                onClick={() => {
                  logout()
                  handleNavClick('Home')
                }}
                className="hover:text-gray-300 ease-in duration-200"
              >
                Logout
              </button>
            </div>
          :<>
              <button onClick={() => handleNavClick('Login')}
                className='hover:text-gray-300 ease-in duration-200'>
                Login
              </button>
              /
              <button onClick={() => handleNavClick('Register')}
                className='hover:text-gray-300 ease-in duration-200'>
                Register
              </button>
            </>
          }
        </div>
      </nav>
    </header>
  )
}
