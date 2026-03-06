const mongoose = require('mongoose');

const replySchema = mongoose.Schema({
    postId: {type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true},
    authorId: {type: String, required: true},
    text: {type: String, required: true},
    createdAt: {type: Date, default: Date.now}
});

module.exports = mongoose.model('Reply', replySchema);