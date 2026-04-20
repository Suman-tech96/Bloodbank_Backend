const express=require('express');
const cors=require('cors');
const mongoose=require('mongoose');
const app=express();
const UserRouter=require('./Routes/UserRouter');
require("dotenv").config();
const jwt = require("jsonwebtoken");

mongoose.connect('mongodb://localhost:27017/blood_bank_project')
.then(()=>console.log('MongoDB Connected')).catch(err=>console.log(err));
app.use(cors({
    origin:'http://localhost:5173',
    methods:['POST','GET','PUT','DELETE','PATCH']
}))
app.use(express.json());
app.use(express.urlencoded({extended:false}));
app.use('/ProfilePics',express.static('ProfilePics'));
app.use('/api/users',UserRouter);
const port=8000;
app.listen(port,()=>console.log(`http://localhost:${port}`)); 