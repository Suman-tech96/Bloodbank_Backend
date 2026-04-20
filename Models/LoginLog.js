const mongoose=require('mongoose');
const LoginLogSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user"
    },
    email: String,
    ipAddress: String,
    userAgent: String,
    loginTime: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ["success", "failed"],
        default: "success"
    }
});
const LoginLogModel=mongoose.model("LoginLog", LoginLogSchema);
module.exports=LoginLogModel;
