import React, { createContext, useContext, useState, useEffect } from 'react'
import ApiService from '../services/api'

const AuthContext = createContext()

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [isLoading, setIsLoading] = useState(true)

    // Check for cached user data on mount and verify session immediately
    useEffect(() => {
        const initializeAuth = async () => {
            const cachedUser = localStorage.getItem('scaffold_user')
            if (cachedUser) {
                try {
                    const userData = JSON.parse(cachedUser)
                    console.log('🔍 Found cached user, verifying session:', userData.username)
                    
                    // Immediately verify session with backend
                    try {
                        const response = await ApiService.getCurrentUser()
                        if (response.success && response.user) {
                            setUser(response.user)
                            // Update cache if user data changed
                            localStorage.setItem('scaffold_user', JSON.stringify(response.user))
                            console.log('✅ Session valid, user authenticated:', response.user.username)
                        } else {
                            throw new Error('Invalid session response')
                        }
                    } catch (error) {
                        // Session is invalid, clear everything
                        console.log('🚪 Session invalid on startup, clearing user:', error.message)
                        setUser(null)
                        localStorage.removeItem('scaffold_user')
                    }
                    
                } catch (error) {
                    localStorage.removeItem('scaffold_user')
                    console.log('❌ Invalid cached user data, cleared')
                }
            }
            setIsLoading(false)
        }
        
        initializeAuth()
    }, [])

    // Background session verification - doesn't affect UI if it fails
    const verifySessionInBackground = async (userData) => {
        try {
            const response = await ApiService.getCurrentUser()
            if (response.success && response.user) {
                // Session is valid, update user data if changed
                if (JSON.stringify(response.user) !== JSON.stringify(userData)) {
                    setUser(response.user)
                    localStorage.setItem('scaffold_user', JSON.stringify(response.user))
                    console.log('🔄 Updated user data from session verification')
                }
            }
        } catch (error) {
            // Clear session if it's expired/invalid or any auth error
            console.log('🚪 Session invalid, clearing cached user:', error.message)
            setUser(null)
            localStorage.removeItem('scaffold_user')
        }
    }

    const login = async (email, password) => {
        try {
            setIsLoading(true)
            const response = await ApiService.login(email, password)
            
            if (response.success) {
                setUser(response.user)
                
                // Save to localStorage
                localStorage.setItem('scaffold_user', JSON.stringify(response.user))
                
                console.log('✅ Login successful:', response.user.username)
                
                // Trigger user boards loading after successful login
                window.dispatchEvent(new CustomEvent('userLoggedIn', { detail: response.user }))
                
                return { success: true, user: response.user }
            } else {
                throw new Error(response.error || 'Login failed')
            }
        } catch (error) {
            console.error('Login error:', error)
            throw error // Don't fall back to mock login in production
        } finally {
            setIsLoading(false)
        }
    }

    const register = async (userData) => {
        try {
            setIsLoading(true)
            const response = await ApiService.register(userData)
            
            if (response.success) {
                setUser(response.user)
                
                // Save to localStorage
                localStorage.setItem('scaffold_user', JSON.stringify(response.user))
                
                return { success: true, user: response.user }
            } else {
                throw new Error(response.error || 'Registration failed')
            }
        } catch (error) {
            console.error('Registration error:', error)
            throw error // Don't fall back to mock registration in production
        } finally {
            setIsLoading(false)
        }
    }

    const updateUser = async (updatedUserData) => {
        try {
            const response = await ApiService.updateProfile(updatedUserData)
            
            if (response.success) {
                const updatedUser = response.user
                setUser(updatedUser)
                localStorage.setItem('scaffold_user', JSON.stringify(updatedUser))
                return updatedUser
            } else {
                throw new Error(response.error || 'Profile update failed')
            }
        } catch (error) {
            console.error('Profile update error:', error)
            throw error // Don't fall back to local updates
        }
    }

    const logout = async () => {
        try {
            await ApiService.logout()
        } catch (error) {
            console.log('Logout API call failed, clearing local data anyway')
        }
        
        setUser(null)
        localStorage.removeItem('scaffold_user')
    }

    const isAuthenticated = () => {
        return !!user
    }

    const value = {
        user,
        isLoading,
        login,
        register,
        updateUser,
        logout,
        isAuthenticated
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthContext
