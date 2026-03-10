require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const auth = require('./middleware/auth');
const Post = require('./model/Post');
const Reply = require('./model/Reply');
const Upvote = require('./model/Upvote');
const postRateLimiter = require('./middleware/rateLimiter');

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;
const dburi = process.env.MONGODB_URL;

app.post('/auth/mock', (req, res) => {
    const { userId } = req.body;
    if(!userId) {
        return res.status(400).json({ error: 'userId not found' });
    }

    res.json({ token: `mock-${userId}`});
});

app.post('/posts', auth, postRateLimiter, async (req, res) => {
    try {
        const { text } = req.body;
        if(!text) {
            return res.status(400).json({ error: 'text not found' });
        }

        const post = await Post.create({text, authorId: req.userId});
        res.status(201).json(post);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/feed', async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 10, 50);
        const { cursor } = req.query;
        let query = {};

        if(cursor) {
            const [dateStr, idStr] = Buffer.from(cursor, 'base64').toString().split('_');
            query = {
                $or: [
                    { createdAt: { $lt: new Date(dateStr) } },
                    { createdAt: new Date(dateStr), _id: { $lt: idStr } }
                ]
            };
        }

        const posts = await Post.find(query).sort({createdAt: -1, _id: -1}).limit(limit+1);

        const hasNextPage = posts.length > limit;
        const items = hasNextPage ? posts.slice(0, limit) : posts;

        let nextCursor = null;
        if(hasNextPage) {
            const last = items[items.length - 1];
            nextCursor = Buffer.from(`${last.createdAt.toISOString()}_${last._id}`).toString('base64');
        }

        res.json({ items, nextCursor });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/posts/:id/replies', auth, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if(!post) {
            return res.status(404).json({error: 'post not found'});
        }

        const reply = await Reply.create({
            postId: post._id,
            authorId: req.userId,
            text: req.body.text
        });

        await Post.findByIdAndUpdate(post._id, {$inc: { replyCount: 1}});
        res.status(201).json(reply);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// upvote api with toggle using mongoose session
app.post('/posts/:id/upvote', auth, async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const postId = req.params.id;
        const userId = req.userId;

        const existingUpvote = await Upvote.findOne({postId, userId}).session(session);
        let hasUpvoated = false;

        if (existingUpvote) {
            await Upvote.deleteOne({_id: existingUpvote._id}).session(session);
            await Post.findByIdAndUpdate(postId, { $inc: { upvoteCount: -1}}).session(session);
        } else {
            await Upvote.create([{postId, userId}], { session });
            await Post.findByIdAndUpdate(postId, { $inc: { upvoteCount: 1}}).session(session);
            hasUpvoated = true;
        }

        await session.commitTransaction();
        const post = await Post.findById(postId);
        res.json({ postId, upvoteCount: post.upvoteCount, hasUpvoated })
    } catch (err) {
        await session.abortTransaction();
        res.status(400).json({error: err.message});
    } finally {
        session.endSession();
    }
});

mongoose.connect(dburi).then(() => {
    app.listen(port, () => console.log(`Server running on port ${port}`));
});