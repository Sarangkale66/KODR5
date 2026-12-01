
import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['group', 'user'],
            required: true,
        },
        // either contains userId and Group Member Ids
        members: [{
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            refPath: 'type',
        }],

        initials: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;
