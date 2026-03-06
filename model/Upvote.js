const mongoose = require('mongoose');

const upvoteSchema = mongoose.Schema({
    postId: {type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true},
    userId: {type: String, required: true}
});

upvoteSchema.index({postId: 1, userId: 1}, {unique: true});
module.exports = mongoose.model('Upvote', upvoteSchema);