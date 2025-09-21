import { io } from 'socket.io-client';

class SocketService {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.listeners = new Map();
        this.currentUserId = null;
        this.joinedPosts = new Set();
    }

    connect(apiBaseUrl) {
        if (this.socket && this.isConnected) {
            return this.socket;
        }

        // Extract base URL for socket connection
        const socketUrl = apiBaseUrl || (
            process.env.NODE_ENV === 'production' 
                ? 'https://scaffold-backend-n879.onrender.com'
                : 'http://localhost:3001'
        );

        this.socket = io(socketUrl, {
            withCredentials: true,
            transports: ['websocket', 'polling']
        });

        this.socket.on('connect', () => {
            console.log('🔌 Connected to WebSocket server:', this.socket.id);
            this.isConnected = true;
            
            // Rejoin user room if we have a user ID
            if (this.currentUserId) {
                this.joinUser(this.currentUserId);
            }
            
            // Rejoin all post rooms
            this.joinedPosts.forEach(postId => {
                this.joinPost(postId);
            });
        });

        this.socket.on('disconnect', () => {
            console.log('🔌 Disconnected from WebSocket server');
            this.isConnected = false;
        });

        this.socket.on('connect_error', (error) => {
            console.error('🔌 WebSocket connection error:', error);
        });

        return this.socket;
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.isConnected = false;
            this.joinedPosts.clear();
            this.listeners.clear();
        }
    }

    // User management
    joinUser(userId) {
        if (!this.socket || !userId) return;
        
        this.currentUserId = userId;
        this.socket.emit('join-user', userId);
    }

    // Post management
    joinPost(postId) {
        if (!this.socket || !postId) return;
        
        console.log('🔌 Joining post room:', postId);
        this.joinedPosts.add(postId);
        this.socket.emit('join-post', postId);
    }

    leavePost(postId) {
        if (!this.socket || !postId) return;
        
        this.joinedPosts.delete(postId);
        this.socket.emit('leave-post', postId);
    }

    // Vote events
    emitVoteUpdate(postId, voteData) {
        if (!this.socket) return;
        
        console.log('🔌 Emitting vote update:', { postId, voteData });
        this.socket.emit('vote-post', {
            postId,
            upvotes: voteData.upvotes,
            downvotes: voteData.downvotes,
            userVote: voteData.userVote,
            userId: this.currentUserId
        });
    }

    onVoteUpdate(callback) {
        if (!this.socket) return;
        
        console.log('🔌 Setting up vote update listener');
        this.socket.on('post-vote-update', (data) => {
            console.log('🔌 Received vote update:', data);
            callback(data);
        });
        this.listeners.set('post-vote-update', callback);
    }

    // Like events
    emitLikeUpdate(postId, likeData) {
        if (!this.socket) return;
        
        this.socket.emit('like-post', {
            postId,
            likes: likeData.likes,
            isLiked: likeData.isLiked,
            userId: this.currentUserId
        });
    }

    onLikeUpdate(callback) {
        if (!this.socket) return;
        
        this.socket.on('post-like-update', callback);
        this.listeners.set('post-like-update', callback);
    }

    // Save events
    emitSaveUpdate(postId, saveData) {
        if (!this.socket) return;
        
        this.socket.emit('save-post', {
            postId,
            isSaved: saveData.isSaved,
            userId: this.currentUserId
        });
    }

    onSaveUpdate(callback) {
        if (!this.socket) return;
        
        this.socket.on('post-save-update', callback);
        this.listeners.set('post-save-update', callback);
    }

    // Share events
    emitShareUpdate(postId, shareData) {
        if (!this.socket) return;
        
        this.socket.emit('share-post', {
            postId,
            shares: shareData.shares,
            userId: this.currentUserId
        });
    }

    onShareUpdate(callback) {
        if (!this.socket) return;
        
        this.socket.on('post-share-update', callback);
        this.listeners.set('post-share-update', callback);
    }

    // Comment events
    emitNewComment(postId, commentData) {
        if (!this.socket) return;
        
        this.socket.emit('new-comment', {
            postId,
            comment: commentData.comment,
            commentsCount: commentData.commentsCount
        });
    }

    onCommentAdded(callback) {
        if (!this.socket) return;
        
        this.socket.on('comment-added', callback);
        this.listeners.set('comment-added', callback);
    }

    emitCommentUpdate(postId, commentId, commentData) {
        if (!this.socket) return;
        
        this.socket.emit('update-comment', {
            postId,
            commentId,
            comment: commentData
        });
    }

    onCommentUpdated(callback) {
        if (!this.socket) return;
        
        this.socket.on('comment-updated', callback);
        this.listeners.set('comment-updated', callback);
    }

    emitCommentDelete(postId, commentId, commentsCount) {
        if (!this.socket) return;
        
        this.socket.emit('delete-comment', {
            postId,
            commentId,
            commentsCount
        });
    }

    onCommentDeleted(callback) {
        if (!this.socket) return;
        
        this.socket.on('comment-deleted', callback);
        this.listeners.set('comment-deleted', callback);
    }

    // Cleanup method to remove all listeners
    removeAllListeners() {
        if (!this.socket) return;
        
        this.listeners.forEach((callback, event) => {
            this.socket.off(event, callback);
        });
        this.listeners.clear();
    }

    // Remove specific listener
    removeListener(event) {
        if (!this.socket || !this.listeners.has(event)) return;
        
        const callback = this.listeners.get(event);
        this.socket.off(event, callback);
        this.listeners.delete(event);
    }
}

// Create a singleton instance
const socketService = new SocketService();

export default socketService;