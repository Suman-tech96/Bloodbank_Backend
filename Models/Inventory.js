const mongoose=require('mongoose');
const InventorySchema=new mongoose.Schema({
    bloodGroup:{
        type:String,
        enum:['A+','A-','B+','B-','AB+','AB-','O+','O-'],
        required:true,
    },
    component:{
        type:String,
        enum:['whole','rbc','plasma','platelets'],
        required:true
    },
    quantityInML:{
        type:Number,
        required:true,
        default:0
    },
    lastUpdated:{
        type:Date,
        required:true,
        default:Date.now
    }
})
const InventoryModel=mongoose.model('inventory',InventorySchema);
module.exports=InventoryModel;