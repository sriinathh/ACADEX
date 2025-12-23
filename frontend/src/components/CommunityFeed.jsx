import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { communityAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

const CommunityFeed = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newPost, setNewPost] = useState({ content: '', file: null });
  const [showCreatePost, setShowCreatePost] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const { data } = await communityAPI.getPosts();
      setPosts(data);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      // Mock data fallback
      setPosts([
        {
          id: '1',
          author: { name: 'John Doe', avatar: 'https://ui-avatars.com/api/?name=John+Doe' },
          content: 'Check out these notes for Data Structures!',
          attachments: [{ name: 'DS_Notes.pdf', url: '#' }],
          likes: 24,
          comments: 5,
          createdAt: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('content', newPost.content);
      if (newPost.file) {
        formData.append('file', newPost.file);
      }

      await communityAPI.createPost(formData);
      setNewPost({ content: '', file: null });
      setShowCreatePost(false);
      fetchPosts();
    } catch (error) {
      console.error('Failed to create post:', error);
      toast.error('Failed to create post');
    }
  };

  const handleLike = async (postId) => {
    try {
      await communityAPI.likePost(postId);
      setPosts(prev => prev.map(p => 
        p.id === postId ? { ...p, likes: p.likes + 1 } : p
      ));
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-gray-900">Community Panel</h3>
        <button
          onClick={() => setShowCreatePost(!showCreatePost)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition"
        >
          + Create Post
        </button>
      </div>

      {showCreatePost && (
        <form onSubmit={handleCreatePost} className="bg-gray-50 p-4 rounded-lg mb-4">
          <textarea
            value={newPost.content}
            onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
            placeholder="What's on your mind?"
            className="w-full p-3 border rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            rows="3"
          />
          <div className="flex justify-between items-center">
            <input
              type="file"
              onChange={(e) => setNewPost({ ...newPost, file: e.target.files[0] })}
              className="text-sm text-gray-600"
              accept="image/*,.pdf"
            />
            <button
              type="submit"
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition"
            >
              Post
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4 max-h-96 overflow-y-auto">
        {posts.map(post => (
          <div key={post.id} className="border rounded-lg p-4">
            <div className="flex items-start gap-3 mb-3">
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-10 h-10 rounded-full"
              />
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{post.author.name}</p>
                <p className="text-xs text-gray-500">{new Date(post.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            
            <p className="text-gray-700 mb-3">{post.content}</p>
            
            {post.attachments && post.attachments.length > 0 && (
              <div className="bg-gray-50 p-3 rounded-lg mb-3">
                {post.attachments.map((file, idx) => (
                  <a
                    key={idx}
                    href={file.url}
                    className="text-sm text-emerald-600 hover:text-emerald-700 flex items-center gap-2"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    📎 {file.name}
                  </a>
                ))}
              </div>
            )}

            <div className="flex items-center gap-4 text-sm text-gray-600">
              <button
                onClick={() => handleLike(post.id)}
                className="flex items-center gap-2 hover:text-emerald-600"
              >
                ❤️ {post.likes}
              </button>
              <button className="flex items-center gap-2 hover:text-emerald-600">
                💬 {post.comments}
              </button>
              <button className="flex items-center gap-2 hover:text-emerald-600">
                🔗 Share
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CommunityFeed;
