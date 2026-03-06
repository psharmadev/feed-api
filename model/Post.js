const mongoose = require('mongoose');

const postSchema = mongoose.Schema({
    text: {type: String, required: true},
    authorId: {type: String, required: true},
    createdAt: {type: Date, default: Date.now},
    upvoteCount: {type: Number, default: 0},
    replyCount: {type: Number, default: 0}
});

// for cursor pagination sort by date and then by ID 
postSchema.index({createdAt: -1, _id: -1});

module.exports = mongoose.model('Post', postSchema);