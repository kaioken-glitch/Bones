import React, { useState } from 'react';
import { 
    IoCreateOutline, 
    IoArrowBack, 
    IoLockClosed, 
    IoEyeOff,
    IoInformationCircle,
    IoGlobeOutline,
    IoShieldOutline,
    IoGameControllerOutline,
    IoBrushOutline,
    IoMusicalNotesOutline,
    IoSchoolOutline
} from 'react-icons/io5';
import { 
    MdOutlineTitle, 
    MdOutlineSubject, 
    MdCategory,
    MdPublic,
    MdGroups,
    MdGavel
} from 'react-icons/md';
import { HiOutlineSparkles, HiOutlineCog } from 'react-icons/hi';
import { FaGamepad, FaPalette, FaMusic, FaBook, FaUsers, FaDiscord } from 'react-icons/fa';
import FaviconSvg from '../assets/Favicon.svg';
import ApiService from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function BoardCreate({ onClose, onBoardCreated }) {
    const { user, isAuthenticated } = useAuth();
    const [currentStep, setCurrentStep] = useState(1); // Multi-step form like Discord
    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        description: '',
        category: 'General',
        is_nsfw: false,
        is_private: false,
        template: 'gaming' // Default template
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submitSuccess, setSubmitSuccess] = useState(false);

    // Discord-style server templates
    const templates = [
        {
            id: 'gaming',
            name: 'Gaming',
            description: 'Hang out and play games together',
            icon: IoGameControllerOutline,
            color: 'text-purple-400',
            bgColor: 'bg-purple-500/10',
            borderColor: 'border-purple-500/30'
        },
        {
            id: 'creative',
            name: 'Art & Creative',
            description: 'Share your creative works',
            icon: IoBrushOutline,
            color: 'text-pink-400',
            bgColor: 'bg-pink-500/10',
            borderColor: 'border-pink-500/30'
        },
        {
            id: 'music',
            name: 'Music',
            description: 'Talk about and share music',
            icon: IoMusicalNotesOutline,
            color: 'text-green-400',
            bgColor: 'bg-green-500/10',
            borderColor: 'border-green-500/30'
        },
        {
            id: 'education',
            name: 'Study Group',
            description: 'Study and learn together',
            icon: IoSchoolOutline,
            color: 'text-blue-400',
            bgColor: 'bg-blue-500/10',
            borderColor: 'border-blue-500/30'
        },
        {
            id: 'general',
            name: 'Community',
            description: 'General discussion community',
            icon: MdGroups,
            color: 'text-gray-400',
            bgColor: 'bg-gray-500/10',
            borderColor: 'border-gray-500/30'
        }
    ];

    const categories = [
        { name: 'General', icon: MdGroups },
        { name: 'Technology', icon: HiOutlineCog },
        { name: 'Gaming', icon: IoGameControllerOutline },
        { name: 'Art & Creative', icon: IoBrushOutline },
        { name: 'Science', icon: IoSchoolOutline },
        { name: 'Sports', icon: MdGavel },
        { name: 'Music', icon: IoMusicalNotesOutline },
        { name: 'Movies & TV', icon: IoEyeOff },
        { name: 'Books', icon: IoSchoolOutline },
        { name: 'Food', icon: MdGroups },
        { name: 'Travel', icon: IoGlobeOutline },
        { name: 'Business', icon: HiOutlineCog },
        { name: 'Education', icon: IoSchoolOutline },
        { name: 'Health & Fitness', icon: MdGavel },
        { name: 'DIY & Crafts', icon: IoBrushOutline },
        { name: 'Photography', icon: IoBrushOutline },
        { name: 'Politics', icon: MdGavel },
        'Religion & Spirituality',
        'Relationships',
        'Fashion',
        'Cars & Vehicles',
        'Nature & Environment',
        'News',
        'Humor',
        'Other'
    ];

    // Auto-generate slug from name
    const handleNameChange = (value) => {
        setFormData(prev => ({
            ...prev,
            name: value,
            slug: value
                .toLowerCase()
                .replace(/[^a-z0-9\s-]/g, '')
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-')
                .substring(0, 30)
        }));
    };

    const handleSlugChange = (value) => {
        const cleanSlug = value
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '')
            .replace(/-+/g, '-')
            .substring(0, 30);
        
        setFormData(prev => ({
            ...prev,
            slug: cleanSlug
        }));
    };

    const canSubmit = () => {
        return formData.name.trim() && 
               formData.slug.trim() && 
               !isSubmitting;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canSubmit()) return;

        setIsSubmitting(true);
        setSubmitError('');
        setSubmitSuccess(false);

        try {
            const result = await ApiService.createBoard(formData);
            
            setSubmitSuccess(true);
            
            // Call callback if provided
            if (onBoardCreated) {
                onBoardCreated(result.board);
            }

            // Close modal after success
            setTimeout(() => {
                onClose();
            }, 1500);

        } catch (error) {
            console.error('Error creating board:', error);
            setSubmitError(error.message || 'Failed to create board. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isAuthenticated()) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-md w-full">
                    <div className="text-center">
                        <IoInformationCircle className="text-blue-400 text-4xl mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-white mb-2">Authentication Required</h2>
                        <p className="text-gray-400 mb-4">
                            You need to be logged in to create a board.
                        </p>
                        <button
                            onClick={onClose}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-lg w-full max-w-lg max-h-[90vh] overflow-hidden">
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-700">
                    <div className="flex items-center gap-3">
                        {currentStep > 1 && (
                            <button
                                onClick={() => setCurrentStep(prev => prev - 1)}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                <IoArrowBack size={20} />
                            </button>
                        )}
                        <div className="flex items-center gap-2">
                            <img src={FaviconSvg} alt="" className="w-12 h-12"/>
                            <h2 className="text-xl font-bold text-white">
                                {currentStep === 1 ? 'Create Your Server' : 'Customize Your Server'}
                            </h2>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors text-2xl"
                    >
                        ×
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto max-h-[70vh]">
                    {currentStep === 1 ? (
                        // Step 1: Template Selection
                        <div className="space-y-6">
                            <div className="text-center">
                                <h3 className="text-lg font-semibold text-white mb-2">
                                    Tell us more about your server
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    In order to help you with your setup, is your new server for just a few friends or a larger community?
                                </p>
                            </div>

                            <div className="space-y-3">
                                {templates.map((template) => {
                                    const IconComponent = template.icon;
                                    const isSelected = formData.template === template.id;
                                    
                                    return (
                                        <button
                                            key={template.id}
                                            onClick={() => {
                                                setFormData(prev => ({ 
                                                    ...prev, 
                                                    template: template.id,
                                                    category: template.name
                                                }));
                                            }}
                                            className={`w-full p-4 rounded-lg border-2 transition-all duration-200 text-left ${
                                                isSelected 
                                                    ? `${template.bgColor} ${template.borderColor} ${template.color}`
                                                    : 'bg-gray-700/30 border-gray-600 text-gray-300 hover:border-gray-500'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`p-3 rounded-lg ${isSelected ? template.bgColor : 'bg-gray-700'}`}>
                                                    <IconComponent size={24} className={isSelected ? template.color : 'text-gray-400'} />
                                                </div>
                                                <div>
                                                    <h4 className="font-semibold text-white">{template.name}</h4>
                                                    <p className="text-sm text-gray-400">{template.description}</p>
                                                </div>
                                                {isSelected && (
                                                    <div className="ml-auto">
                                                        <div className={`w-4 h-4 rounded-full ${template.color.replace('text-', 'bg-')}`}></div>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-3 border border-gray-600 rounded-lg text-gray-300 hover:text-white hover:border-gray-500 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => setCurrentStep(2)}
                                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
                                >
                                    Continue
                                </button>
                            </div>
                        </div>
                    ) : (
                        // Step 2: Server Details
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="text-center">
                                <h3 className="text-lg font-semibold text-white mb-2">
                                    Customize Your Server
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    Give your new server a personality with a name and an icon. You can always change it later.
                                </p>
                            </div>

                            {/* Server Icon Placeholder */}
                            <div className="flex justify-center">
                                <div className="w-20 h-20 bg-gray-900/10 rounded-full flex items-center justify-center">
                                    <img src={FaviconSvg} alt="App Icon" className="w-12 h-12" />
                                </div>
                            </div>

                            {/* Server Name */}
                            <div>
                                <label className="text-white font-medium mb-3 block">
                                    Server Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    placeholder={`${user?.username || 'Your'}'s server`}
                                    className="w-full p-3 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-400
                                    focus:outline-none focus:border-indigo-500 transition-colors"
                                    maxLength={50}
                                    required
                                />
                                <div className="text-xs text-gray-400 mt-1">{formData.name.length}/50 characters</div>
                            </div>

                            {/* Server URL */}
                            <div>
                                <label className="text-white font-medium mb-3 block">
                                    Server URL
                                </label>
                                <div className="flex items-center">
                                    <span className="text-gray-400 text-sm mr-2">s/</span>
                                    <input
                                        type="text"
                                        value={formData.slug}
                                        onChange={(e) => handleSlugChange(e.target.value)}
                                        placeholder="server-name"
                                        className="flex-1 p-3 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-400
                                        focus:outline-none focus:border-indigo-500 transition-colors"
                                        maxLength={30}
                                        required
                                    />
                                </div>
                                <div className="text-xs text-gray-400 mt-1">
                                    {formData.slug.length}/30 characters
                                </div>
                            </div>

                            {/* Description */}
                            <div>
                                <label className="text-white font-medium mb-3 block">
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                    placeholder="Tell everyone what your server is about..."
                                    className="w-full p-3 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-400
                                    focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                                    rows={3}
                                    maxLength={500}
                                    required
                                />
                                <div className="text-xs text-gray-400 mt-1">{formData.description.length}/500 characters</div>
                            </div>

                            {/* Server Settings */}
                            <div className="space-y-4">
                                <h4 className="text-white font-medium">Server Settings</h4>
                                
                                {/* Privacy */}
                                <div className="flex items-center justify-between p-3 border border-gray-600 rounded-lg bg-gray-700/30">
                                    <div className="flex items-center gap-3">
                                        <IoLockClosed className="text-gray-400" size={20} />
                                        <div>
                                            <p className="text-white font-medium">Private Server</p>
                                            <p className="text-gray-400 text-sm">Only invited members can view and join</p>
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={formData.is_private}
                                        onChange={(e) => setFormData(prev => ({ ...prev, is_private: e.target.checked }))}
                                        className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                                    />
                                </div>

                                {/* NSFW */}
                                <div className="flex items-center justify-between p-3 border border-gray-600 rounded-lg bg-gray-700/30">
                                    <div className="flex items-center gap-3">
                                        <IoEyeOff className="text-gray-400" size={20} />
                                        <div>
                                            <p className="text-white font-medium">Age-Restricted</p>
                                            <p className="text-gray-400 text-sm">Server contains mature content</p>
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={formData.is_nsfw}
                                        onChange={(e) => setFormData(prev => ({ ...prev, is_nsfw: e.target.checked }))}
                                        className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            {/* Error Message */}
                            {submitError && (
                                <div className="bg-red-900/20 border border-red-700 rounded-lg p-3">
                                    <p className="text-red-400 text-sm">{submitError}</p>
                                </div>
                            )}

                            {/* Success Message */}
                            {submitSuccess && (
                                <div className="bg-green-900/20 border border-green-700 rounded-lg p-3">
                                    <p className="text-green-400 text-sm">Server created successfully!</p>
                                </div>
                            )}

                            {/* Submit Buttons */}
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(1)}
                                    className="flex-1 py-3 border border-gray-600 rounded-lg text-gray-300 hover:text-white hover:border-gray-500 transition-colors"
                                >
                                    Back
                                </button>
                                <button
                                    type="submit"
                                    disabled={!canSubmit()}
                                    className={`flex-1 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                                        isSubmitting 
                                            ? 'bg-yellow-600 text-white cursor-wait'
                                            : submitSuccess
                                            ? 'bg-green-600 text-white'
                                            : !canSubmit()
                                            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                    }`}
                                >
                                    <IoCreateOutline size={18} />
                                    {isSubmitting ? 'Creating...' : submitSuccess ? 'Created!' : 'Create Server'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}