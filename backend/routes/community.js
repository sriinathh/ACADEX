const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const CommunityPost = require('../models/CommunityPost');

// Get community feed
router.get('/feed', auth, async (req, res) => {
  try {
    const posts = await CommunityPost.find()
      .populate('author', 'name rollNo profilePic')
      .populate('comments.author', 'name profilePic')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: "Error fetching community feed", error: err.message });
  }
});

// Create a new post
router.post('/post', auth, async (req, res) => {
  try {
    const { content, images, tags, category } = req.body;

    const post = new CommunityPost({
      author: req.user.id,
      content,
      images: images || [],
      tags: tags || [],
      category: category || 'general'
    });

    await post.save();
    await post.populate('author', 'name rollNo profilePic');

    res.status(201).json({ message: "Post created successfully", post });
  } catch (err) {
    res.status(500).json({ message: "Error creating post", error: err.message });
  }
});

// Like a post
router.post('/:postId/like', auth, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const likeIndex = post.likes.indexOf(req.user.id);
    
    if (likeIndex > -1) {
      // Unlike
      post.likes.splice(likeIndex, 1);
    } else {
      // Like
      post.likes.push(req.user.id);
    }

    await post.save();
    res.json({ message: "Like toggled", likes: post.likes.length });
  } catch (err) {
    res.status(500).json({ message: "Error toggling like", error: err.message });
  }
});

// Add comment
router.post('/:postId/comment', auth, async (req, res) => {
  try {
    const { text } = req.body;
    const post = await CommunityPost.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.comments.push({
      author: req.user.id,
      text
    });

    await post.save();
    await post.populate('comments.author', 'name profilePic');

    res.json({ message: "Comment added", comments: post.comments });
  } catch (err) {
    res.status(500).json({ message: "Error adding comment", error: err.message });
  }
});

module.exports = router;
