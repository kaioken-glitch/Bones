import React, { useState, useEffect } from 'react'
import { MdSettings, MdNotifications, MdSecurity, MdPalette, MdLanguage, MdPrivacyTip } from 'react-icons/md'
import { BsMoon, BsSun, BsShield, BsEye, BsEyeSlash } from 'react-icons/bs'
import { AiOutlineLogout, AiOutlineDelete } from 'react-icons/ai'
import { IoToggle } from 'react-icons/io5'
import { useAuth } from '../contexts/AuthContext'
import { useViewport } from '../hooks/useViewport'
import ApiService from '../services/api'

export default function Settings({ setCurrentPage }) {
    const { user, logout } = useAuth()
    const { isMobile, isTablet } = useViewport()
    const [settings, setSettings] = useState({
        // Appearance
        theme: 'dark',
        compactMode: false,
        showThumbnails: true,
        
        // Notifications
        emailNotifications: true,
        pushNotifications: false,
        commentNotifications: true,
        likeNotifications: false,
        
        // Privacy
        showOnlineStatus: true,
        allowDirectMessages: true,
        showEmail: false,
        showPhone: false,
        
        // Content
        nsfwContent: false,
        autoplayVideos: true,
        expandPosts: false,
        
        // General
        language: 'en',
        autoRefresh: true,
        soundEffects: false
    })
    
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(null)
    const [error, setError] = useState(null)
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

    // Load user settings on mount
    useEffect(() => {
        if (user) {
            loadUserSettings()
        }
    }, [user])

    const loadUserSettings = async () => {
        try {
            const userSettings = await ApiService.getUserSettings(user.id)
            setSettings(prev => ({ ...prev, ...userSettings }))
        } catch (err) {
            console.error('Error loading settings:', err)
        }
    }

    const handleSettingChange = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }))
    }

    const handleSaveSettings = async () => {
        try {
            setLoading(true)
            setError(null)
            
            await ApiService.updateUserSettings(user.id, settings)
            setSuccess('Settings saved successfully!')
            
            // Clear success message after 3 seconds
            setTimeout(() => setSuccess(null), 3000)
        } catch (err) {
            console.error('Error saving settings:', err)
            setError('Failed to save settings. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = () => {
        logout()
        setCurrentPage('Home')
    }

    const handleDeleteAccount = async () => {
        try {
            setLoading(true)
            await ApiService.deleteUserAccount(user.id)
            logout()
            setCurrentPage('Home')
        } catch (err) {
            console.error('Error deleting account:', err)
            setError('Failed to delete account. Please try again.')
            setLoading(false)
        }
    }

    const ToggleSwitch = ({ enabled, onChange, disabled = false }) => (
        <button
            onClick={() => !disabled && onChange(!enabled)}
            disabled={disabled}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                enabled ? 'bg-blue-600' : 'bg-gray-600'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
            <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
            />
        </button>
    )

    const SettingItem = ({ icon: Icon, title, description, children }) => (
        <div className="flex items-start gap-4 p-4 bg-gray-800/30 rounded-lg">
            <Icon className="text-gray-400 mt-1" size={20} />
            <div className="flex-1">
                <h3 className="text-white font-medium mb-1">{title}</h3>
                {description && <p className="text-sm text-gray-400 mb-2">{description}</p>}
                {children}
            </div>
        </div>
    )

    if (!user) {
        return (
            <div className={`Settings w-full h-full flex flex-col items-center justify-center text-center ${
                isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
            }`}>
                <MdSettings className="text-gray-600" size={80} />
                <h2 className="text-xl text-white mt-4 mb-2">Not Logged In</h2>
                <p className="text-gray-400">Please log in to access settings</p>
            </div>
        )
    }

    return (
        <div className={`Settings w-full h-full flex flex-col text-left overflow-x-hidden ${
            isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
        }`}>
            
            {/* Header */}
            <div className="mb-8">
                <h1 className={`font-bold text-white mb-2 flex items-center gap-3 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
                    <MdSettings className="text-blue-500" size={isMobile ? 20 : 24} />
                    Settings
                </h1>
                <p className={`text-gray-400 ${isMobile ? 'text-sm' : 'text-base'}`}>
                    Customize your Scaffold experience
                </p>
            </div>

            {/* Success/Error Messages */}
            {success && (
                <div className="mb-4 p-3 bg-green-900/20 border border-green-700 rounded-lg">
                    <p className="text-green-400 text-sm">{success}</p>
                </div>
            )}
            
            {error && (
                <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
                    <p className="text-red-400 text-sm">{error}</p>
                </div>
            )}

            {/* Appearance Settings */}
            <div className="mb-8">
                <h2 className={`font-medium text-white mb-4 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                    <MdPalette className="inline mr-2" size={20} />
                    Appearance
                </h2>
                
                <div className="space-y-4">
                    <SettingItem
                        icon={BsMoon}
                        title="Dark Mode"
                        description="Use dark theme (currently the only theme available)"
                    >
                        <ToggleSwitch
                            enabled={settings.theme === 'dark'}
                            onChange={() => {}}
                            disabled={true}
                        />
                    </SettingItem>

                    <SettingItem
                        icon={BsEye}
                        title="Compact Mode"
                        description="Show more content by reducing spacing and padding"
                    >
                        <ToggleSwitch
                            enabled={settings.compactMode}
                            onChange={(value) => handleSettingChange('compactMode', value)}
                        />
                    </SettingItem>

                    <SettingItem
                        icon={BsEye}
                        title="Show Thumbnails"
                        description="Display media thumbnails in post previews"
                    >
                        <ToggleSwitch
                            enabled={settings.showThumbnails}
                            onChange={(value) => handleSettingChange('showThumbnails', value)}
                        />
                    </SettingItem>
                </div>
            </div>

            {/* Notification Settings */}
            <div className="mb-8">
                <h2 className={`font-medium text-white mb-4 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                    <MdNotifications className="inline mr-2" size={20} />
                    Notifications
                </h2>
                
                <div className="space-y-4">
                    <SettingItem
                        icon={MdNotifications}
                        title="Email Notifications"
                        description="Receive notifications via email"
                    >
                        <ToggleSwitch
                            enabled={settings.emailNotifications}
                            onChange={(value) => handleSettingChange('emailNotifications', value)}
                        />
                    </SettingItem>

                    <SettingItem
                        icon={MdNotifications}
                        title="Comment Notifications"
                        description="Get notified when someone replies to your posts"
                    >
                        <ToggleSwitch
                            enabled={settings.commentNotifications}
                            onChange={(value) => handleSettingChange('commentNotifications', value)}
                        />
                    </SettingItem>

                    <SettingItem
                        icon={MdNotifications}
                        title="Like Notifications"
                        description="Get notified when someone likes your content"
                    >
                        <ToggleSwitch
                            enabled={settings.likeNotifications}
                            onChange={(value) => handleSettingChange('likeNotifications', value)}
                        />
                    </SettingItem>
                </div>
            </div>

            {/* Privacy Settings */}
            <div className="mb-8">
                <h2 className={`font-medium text-white mb-4 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                    <MdPrivacyTip className="inline mr-2" size={20} />
                    Privacy
                </h2>
                
                <div className="space-y-4">
                    <SettingItem
                        icon={BsEye}
                        title="Show Online Status"
                        description="Let others see when you're online"
                    >
                        <ToggleSwitch
                            enabled={settings.showOnlineStatus}
                            onChange={(value) => handleSettingChange('showOnlineStatus', value)}
                        />
                    </SettingItem>

                    <SettingItem
                        icon={BsEyeSlash}
                        title="Show Email"
                        description="Make your email visible on your profile"
                    >
                        <ToggleSwitch
                            enabled={settings.showEmail}
                            onChange={(value) => handleSettingChange('showEmail', value)}
                        />
                    </SettingItem>

                    <SettingItem
                        icon={BsEyeSlash}
                        title="Show Phone"
                        description="Make your phone number visible on your profile"
                    >
                        <ToggleSwitch
                            enabled={settings.showPhone}
                            onChange={(value) => handleSettingChange('showPhone', value)}
                        />
                    </SettingItem>
                </div>
            </div>

            {/* Save Settings Button */}
            <div className="mb-8">
                <button
                    onClick={handleSaveSettings}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-700/50 text-white py-3 rounded-lg font-medium transition-colors"
                >
                    {loading ? 'Saving...' : 'Save Settings'}
                </button>
            </div>

            {/* Account Actions */}
            <div className="mb-8">
                <h2 className={`font-medium text-white mb-4 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                    <MdSecurity className="inline mr-2" size={20} />
                    Account
                </h2>
                
                <div className="space-y-4">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition-colors"
                    >
                        <AiOutlineLogout size={20} />
                        Logout
                    </button>

                    <button
                        onClick={() => setShowDeleteConfirm(true)}
                        className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium transition-colors"
                    >
                        <AiOutlineDelete size={20} />
                        Delete Account
                    </button>
                </div>
            </div>

            {/* Delete Account Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full">
                        <h3 className="text-xl font-bold text-white mb-4">Delete Account</h3>
                        <p className="text-gray-300 mb-6">
                            Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={handleDeleteAccount}
                                disabled={loading}
                                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-700/50 text-white py-2 rounded-lg font-medium transition-colors"
                            >
                                {loading ? 'Deleting...' : 'Delete Account'}
                            </button>
                            <button
                                onClick={() => setShowDeleteConfirm(false)}
                                disabled={loading}
                                className="flex-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-700/50 text-white py-2 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
