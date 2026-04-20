const multer=require('multer');
const path=require('path');
const uploadPath = path.join(__dirname, '../ProfilePics');

const storage=multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,uploadPath);
    },
    filename:(req,file,cb)=>{
        cb(null,Date.now()+path.extname(file.originalname));
    }
})
const uploadProfile=multer({storage:storage});
module.exports=uploadProfile;