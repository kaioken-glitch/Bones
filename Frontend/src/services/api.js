import socketService from './socket.js';

// Prefer an explicit environment override. If not provided, use same-origin '/api'
// so the built frontend will call its own backend by default. Keep legacy
// special-case host fallback for older deployments as a last resort.
let API_BASE_URL = import.meta.env.VITE_API_URL
    || `${window.location.origin}/api`
    || (window.location.hostname === 'scaffoldfrontend-docker.onrender.com'
        ? 'https://scaffolddocker.onrender.com/api'
        : 'http://localhost:3001/api');

// Normalize to ensure API_BASE_URL ends with '/api'
if (!API_BASE_URL.endsWith('/api')) {
    // remove trailing slash if present then add '/api'
    API_BASE_URL = API_BASE_URL.replace(/\/+$/,'') + '/api';
}

// Initialize socket connection
const BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');
socketService.connect(import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/+$/,'') : BASE_URL);

class ApiService {
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
            credentials: 'include', // Include session cookies for authentication
            ...options,
        };

        try {
            const response = await fetch(url, config);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                
                // Handle validation errors specifically
                if (response.status === 400 && errorData.errors) {
                    const errorMessages = errorData.errors.map(err => err.msg).join(', ');
                    throw new Error(errorMessages);
                }
                
                // For 401 errors, handle authentication failure properly
                if (response.status === 401) {
                    console.warn('Authentication failed, continuing as guest:', errorData.error);
                    throw new Error(errorData.error || 'Authentication required');
                }
                
                throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`API request failed: ${endpoint}`, error);
            throw error;
        }
    }

    // Posts API
    static async getPosts(params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/posts?${searchParams}`);
    }

    static async getPost(id) {
        return this.request(`/posts/${id}`);
    }

    static async createPost(postData) {
        return this.request('/posts', {
            method: 'POST',
            body: JSON.stringify(postData),
        });
    }

    static async updatePost(id, postData) {
        return this.request(`/posts/${id}`, {
            method: 'PUT',
            body: JSON.stringify(postData),
        });
    }

    static async deletePost(id) {
        return this.request(`/posts/${id}`, {
            method: 'DELETE',
        });
    }

    static async votePost(id, voteType) {
        const result = await this.request(`/posts/${id}/vote`, {
            method: 'POST',
            body: JSON.stringify({ vote_type: voteType }),
        });
        
        // Emit socket event for real-time updates to ALL clients (including self)
        if (result.upvotes !== undefined && result.downvotes !== undefined) {
            socketService.emitVoteUpdate(id, {
                upvotes: result.upvotes,
                downvotes: result.downvotes,
                userVote: result.userVote
            });
        }
        
        return result;
    }

    // Comments API
    static async getComments(postId) {
        return this.request(`/comments/post/${postId}`);
    }

    static async createComment(commentData) {
        const result = await this.request('/comments', {
            method: 'POST',
            body: JSON.stringify(commentData),
        });
        
        // Emit socket event for real-time updates
        if (result.success && result.comment) {
            socketService.emitNewComment(commentData.post_id, {
                comment: result.comment,
                commentsCount: result.commentsCount
            });
        }
        
        return result;
    }

    static async updateComment(id, commentData) {
        const result = await this.request(`/comments/${id}`, {
            method: 'PUT',
            body: JSON.stringify(commentData),
        });
        
        // Emit socket event for real-time updates
        if (result.success && result.comment) {
            socketService.emitCommentUpdate(
                result.comment.post_id, 
                id, 
                result.comment
            );
        }
        
        return result;
    }

    static async deleteComment(id) {
        const result = await this.request(`/comments/${id}`, {
            method: 'DELETE',
        });
        
        // Emit socket event for real-time updates
        if (result.success && result.postId) {
            socketService.emitCommentDelete(
                result.postId, 
                id, 
                result.commentsCount
            );
        }
        
        return result;
    }

    static async voteComment(id, voteType) {
        return this.request(`/comments/${id}/vote`, {
            method: 'POST',
            body: JSON.stringify({ vote_type: voteType }),
        });
    }

    // Boards API
    static async getBoards(params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/boards?${searchParams}`);
    }

    static async getBoard(slug) {
        return this.request(`/boards/${slug}`);
    }

    static async getBoardPosts(slug, params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/boards/${slug}/posts?${searchParams}`);
    }

    static async createBoard(boardData) {
        return this.request('/boards', {
            method: 'POST',
            body: JSON.stringify(boardData),
        });
    }

    static async updateBoard(slug, boardData) {
        return this.request(`/boards/${slug}`, {
            method: 'PUT',
            body: JSON.stringify(boardData),
        });
    }

    static async deleteBoard(slug) {
        return this.request(`/boards/${slug}`, {
            method: 'DELETE',
        });
    }

    static async joinBoard(slug) {
        return this.request(`/boards/${slug}/join`, {
            method: 'POST',
        });
    }

    static async leaveBoard(slug) {
        return this.request(`/boards/${slug}/leave`, {
            method: 'POST',
        });
    }

    static async getBoardMembers(slug, params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/boards/${slug}/members?${searchParams}`);
    }

    static async getPopularBoards(limit = 10) {
        return this.request(`/boards/popular?limit=${limit}`);
    }

    // Users API
    static async getUsers(params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/users?${searchParams}`);
    }

    static async getUser(id) {
        return this.request(`/users/${id}`);
    }

    static async getUserByUsername(username) {
        return this.request(`/users/username/${username}`);
    }

    static async createUser(userData) {
        return this.request('/users', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }

    static async updateUser(id, userData) {
        return this.request(`/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(userData),
        });
    }

    static async deleteUser(id) {
        return this.request(`/users/${id}`, {
            method: 'DELETE',
        });
    }

    static async getUserPosts(id, params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/users/${id}/posts?${searchParams}`);
    }

    static async getUserComments(id, params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/users/${id}/comments?${searchParams}`);
    }

    static async getUserBoards(id) {
        return this.request(`/boards/user/${id}`);
    }

    // Upload API
    static async uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);

        return this.request('/upload/single', {
            method: 'POST',
            body: formData,
            headers: {}, // Remove Content-Type to let browser set it for FormData
        });
    }

    static async uploadFiles(files) {
        const formData = new FormData();
        files.forEach(file => formData.append('files', file));

        return this.request('/upload/multiple', {
            method: 'POST',
            body: formData,
            headers: {}, // Remove Content-Type to let browser set it for FormData
        });
    }

    static async uploadAvatar(file) {
        const formData = new FormData();
        formData.append('avatar', file);

        return this.request('/upload/avatar', {
            method: 'POST',
            body: formData,
            headers: {}, // Remove Content-Type to let browser set it for FormData
        });
    }

    static async deleteFile(filename) {
        return this.request(`/upload/${filename}`, {
            method: 'DELETE',
        });
    }

    static async getFileInfo(filename) {
        return this.request(`/upload/info/${filename}`);
    }

    // Search API
    static async search(query, types = ['posts', 'boards', 'tags']) {
        const searchParams = new URLSearchParams({
            q: query,
            types: types.join(',')
        });
        return this.request(`/search?${searchParams}`);
    }

    static async searchPosts(query, params = {}) {
        const searchParams = new URLSearchParams({
            q: query,
            ...params
        });
        return this.request(`/search/posts?${searchParams}`);
    }

    static async searchBoards(query, params = {}) {
        const searchParams = new URLSearchParams({
            q: query,
            ...params
        });
        return this.request(`/search/boards?${searchParams}`);
    }

    static async searchTags(query, params = {}) {
        const searchParams = new URLSearchParams({
            q: query,
            ...params
        });
        return this.request(`/search/tags?${searchParams}`);
    }

    // Like/Save API (for the new functionality we added)
    static async likePost(postId) {
        const result = await this.request(`/posts/${postId}/like`, {
            method: 'POST',
        });
        
        // Emit socket event for real-time updates
        if (result.success) {
            socketService.emitLikeUpdate(postId, {
                likes: result.likes,
                isLiked: result.isLiked
            });
        }
        
        return result;
    }

    static async savePost(postId) {
        const result = await this.request(`/posts/${postId}/save`, {
            method: 'POST',
        });
        
        // Emit socket event for real-time updates
        if (result.success) {
            socketService.emitSaveUpdate(postId, {
                isSaved: result.isSaved
            });
        }
        
        return result;
    }

    // Health check
    static async healthCheck() {
        return this.request('/health', { 
            baseURL: 'http://localhost:3001' // Use direct base URL for health check
        });
    }

    // Platform stats
    static async getPlatformStats() {
        return this.request('/stats');
    }

    // Authentication API
    static async login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    }

    static async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }

    static async getCurrentUser() {
        return this.request('/auth/me');
    }

    static async logout() {
        return this.request('/auth/logout', {
            method: 'POST',
        });
    }

    static async getProfile() {
        return this.request('/auth/profile');
    }

    static async updateProfile(profileData) {
        return this.request('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData),
        });
    }

    static async changePassword(currentPassword, newPassword) {
        return this.request('/auth/change-password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword }),
        });
    }

    static async forgotPassword(email) {
        return this.request('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    }

    // User Management API
    static async getUserProfile(userId) {
        return this.request(`/users/${userId}/profile`);
    }

    static async updateUserProfile(userId, profileData) {
        return this.request(`/users/${userId}/profile`, {
            method: 'PUT',
            body: JSON.stringify(profileData),
        });
    }

    static async getUserStats(userId) {
        return this.request(`/users/${userId}/stats`);
    }

    static async getUserPosts(userId, params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/users/${userId}/posts?${searchParams}`);
    }

    static async getUserSettings(userId) {
        // Mock settings for now
        return {
            theme: 'dark',
            compactMode: false,
            showThumbnails: true,
            emailNotifications: true,
            pushNotifications: false,
            commentNotifications: true,
            likeNotifications: false,
            showOnlineStatus: true,
            allowDirectMessages: true,
            showEmail: false,
            showPhone: false,
            nsfwContent: false,
            autoplayVideos: true,
            expandPosts: false,
            language: 'en',
            autoRefresh: true,
            soundEffects: false
        };
    }

    static async updateUserSettings(userId, settings) {
        return this.request(`/users/${userId}/settings`, {
            method: 'PUT',
            body: JSON.stringify(settings),
        });
    }

    static async deleteUserAccount(userId) {
        return this.request(`/users/${userId}`, {
            method: 'DELETE',
        });
    }

    // Archives API
    static async archivePost(postId, notes = '') {
        const body = notes ? { notes } : {};
        return this.request(`/archives/posts/${postId}`, {
            method: 'POST',
            body: JSON.stringify(body),
        });
    }

    static async unarchivePost(postId) {
        return this.request(`/archives/posts/${postId}`, {
            method: 'DELETE',
        });
    }

    static async getUserArchives(params = {}) {
        const searchParams = new URLSearchParams(params);
        return this.request(`/archives?${searchParams}`);
    }

    static async getArchive(archiveId) {
        return this.request(`/archives/${archiveId}`);
    }

    static async checkArchiveStatus(postId) {
        return this.request(`/archives/status/${postId}`);
    }

    // Share functionality (if implemented on backend)
    static async sharePost(postId) {
        const result = await this.request(`/posts/${postId}/share`, {
            method: 'POST',
        }).catch(() => {
            // If share endpoint doesn't exist, simulate share count increment
            return { success: true, shares: null };
        });
        
        // Emit socket event for real-time updates
        if (result.success) {
            socketService.emitShareUpdate(postId, {
                shares: result.shares || 0
            });
        }
        
        return result;
    }

    // Socket management methods
    static initializeSocketForUser(userId) {
        socketService.joinUser(userId);
    }

    static joinPostRoom(postId) {
        socketService.joinPost(postId);
    }

    static leavePostRoom(postId) {
        socketService.leavePost(postId);
    }

    static setupSocketListeners(callbacks) {
        // Set up vote update listener
        if (callbacks.onVoteUpdate) {
            socketService.onVoteUpdate(callbacks.onVoteUpdate);
        }
        
        // Set up like update listener
        if (callbacks.onLikeUpdate) {
            socketService.onLikeUpdate(callbacks.onLikeUpdate);
        }
        
        // Set up save update listener
        if (callbacks.onSaveUpdate) {
            socketService.onSaveUpdate(callbacks.onSaveUpdate);
        }
        
        // Set up share update listener
        if (callbacks.onShareUpdate) {
            socketService.onShareUpdate(callbacks.onShareUpdate);
        }
        
        // Set up comment listeners
        if (callbacks.onCommentAdded) {
            socketService.onCommentAdded(callbacks.onCommentAdded);
        }
        
        if (callbacks.onCommentUpdated) {
            socketService.onCommentUpdated(callbacks.onCommentUpdated);
        }
        
        if (callbacks.onCommentDeleted) {
            socketService.onCommentDeleted(callbacks.onCommentDeleted);
        }
    }

    static removeSocketListeners() {
        socketService.removeAllListeners();
    }

    static disconnectSocket() {
        socketService.disconnect();
    }
}

export default ApiService;
