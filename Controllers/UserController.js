const UserModel = require('../Models/User');
const Donation = require('../Models/Donation');
const Inventory = require('../Models/Inventory');
const Request = require('../Models/Request');
const crypt = require('bcrypt');
const LoginLog = require('../Models/LoginLog');
const jwt = require('jsonwebtoken');
//create new user
exports.createUser = async (req, res) => {
    const body = req.body;
    const hashedPassword = await crypt.hashSync(body.password, 10);
    const newUser = new UserModel({
        name: body.name,
        email: body.email,
        password: hashedPassword,
        profilePicture: req.file ? req.file.filename : '',
        role: body.role,
        bloodGroup: body.bloodGroup,
        address: {
            city: body.city,
            state: body.state,
            pincode: body.pincode
        },
        lastDonationDate: body.lastDonationDate
    })
    await newUser.save();
    return res.status(201).json({ message: 'User Created Successfully' });
}
exports.login = async (req, res) => {
    const { email, password } = req.body;

    const user = await UserModel.findOne({ email });

    // GET IP + Device Information
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers["user-agent"];

    // If user does not exist
    if (!user) {
        await LoginLog.create({
            email,
            ipAddress,
            userAgent,
            status: "failed"
        });

        return res.json({ message: "Invalid Credentials" });
    }

    // Check password
    const matchPassword = await crypt.compare(password, user.password);
    if (!matchPassword) {
        await LoginLog.create({
            userId: user._id,
            email,
            ipAddress,
            userAgent,
            status: "failed"
        });

        return res.json({ message: "Invalid Password" });
    }

    // Check account active status
    if (user.status === "inactive") {
        await LoginLog.create({
            userId: user._id,
            email,
            ipAddress,
            userAgent,
            status: "failed"
        });

        return res.json({ message: "You Are Not An Active User" });
    }

    // SUCCESSFUL LOGIN LOG
    await LoginLog.create({
        userId: user._id,
        email,
        ipAddress,
        userAgent,
        status: "success"
    });
    const token = jwt.sign({ userId: user._id }, "secretkey", { expiresIn: "1h" });
    return res.status(200).json({
        message: "Logged in successfully",
        user,
        token
    });
}
exports.allUser = async (req, res) => {
    let users = await UserModel.find({ role: { $ne: 'admin' } });
    return res.json(users);
}
exports.inactiveUser = async (req, res) => {
    let users = await UserModel.find({ role: { $ne: 'admin' }, status: 'inactive' });
    return res.json(users);
}
exports.activeUser = async (req, res) => {
    let users = await UserModel.find({ role: { $ne: 'admin' }, status: 'active' });
    return res.json(users);
}
exports.activeDonor = async (req, res) => {
    let users = await UserModel.find({ role: { $eq: 'donor' }, status: 'active' });
    return res.json(users);
}
exports.changeStatus = async (req, res) => {
    const id = req.params.id;
    const user = await UserModel.findById(id);
    if (user.status === 'inactive') {
        await UserModel.findByIdAndUpdate(id, { status: 'active' })
    } else {
        await UserModel.findByIdAndUpdate(id, { status: 'inactive' })
    }
    return res.json({ message: 'Status Changed' })
}
exports.fetchUser = async (req, res) => {
    const email = req.params.email;
    const user = await UserModel.findOne({ email: email });
    return res.json(user);
}

exports.donation = async (req, res) => {
    try {
        const { donor, bloodGroup, component, volumeInML, staff } = req.body;
        await Donation.create({ donor, bloodGroup, component, volumeInML, staff });
        const existingInventory = await Inventory.find({ bloodGroup, component });

        if (existingInventory.length > 0) {
            await Inventory.updateOne(
                { bloodGroup, component },
                { $inc: { quantityInML: volumeInML } }
            );
        } else {
            await Inventory.create({
                bloodGroup,
                component,
                quantityInML: volumeInML
            });
        }
        return res.json({ message: "Blood Successfully Donated" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Something went wrong", error: err.message });
    }
};
exports.viewDonation = async (req, res) => {
    const id = req.params.id;
    const data = await Donation.find({ donor: id }).populate('donor');
    return res.json(data);
}

exports.allDonations = async (req, res) => {
    const allDonations = await Donation.find().populate('donor');
    return res.json(allDonations);
}
exports.changeDonationStatus = async (req, res) => {
    const id = req.params.id;
    const status = req.body.status;
    await Donation.findByIdAndUpdate(id, { status });
    return res.json({ message: "Status Updated Successfully ✅" }); // ✅ proper return
};
exports.inventory = async (req, res) => {
    const inventory = await Inventory.find();
    return res.json(inventory);
}
exports.createRequest = async (req, res) => {
    const { bloodGroup, component, patientName, requester, unitsNeeded } = req.body;
    try {
        if (!bloodGroup || !component || !patientName || !requester || !unitsNeeded) {
            return res.status(400).json({ message: "All fields are required" });
        }
        const units = Number(unitsNeeded);
        await Request.create({
            requester,
            patientName,
            bloodGroup,
            component,
            unitsNeededInML: units
        });
        return res.json({ message: "Blood requested successfully" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
}
exports.allRequest=async (req,res)=>{
    const requests=await Request.find().populate('requester');
    return res.json(requests);
}
exports.userRequest=async (req,res)=>{
    const requester=req.params.userId;
    const request=await Request.find({requester:requester}).populate('fulfilledBy');
    return res.json(request);
}
exports.changeRequestStatus = async (req, res) => {
    try {
        const id = req.params.id;
        const data = await Request.findById(id);
        if (!data) {
            return res.status(404).json({ message: "Request not found" });
        }
        if (req.body.status === "fulfilled") {
            const bloodGroup = data.bloodGroup;
            const component = data.component;
            const volumeInML = data.unitsNeededInML;
            await Inventory.updateOne(
                { bloodGroup, component },
                { $inc: { quantityInML: -volumeInML } }
            );
        }
        await Request.findByIdAndUpdate(id, {
            status: req.body.status,
            fulfilledAt: Date.now(),
            fulfilledBy: req.body.fulfilledBy,
        });
        return res.json({ message: "Status Updated" });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: "Server Error" });
    }
};
exports.history= async (req, res) => {
    try {
        const logs = await LoginLog.find()
            .populate("userId", "name email") // fetch user details
            .sort({ loginTime: -1 }); // latest first

        res.json(logs);
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
}
exports.bloodStockReport=async (req,res)=>{
    const bloodGroup=req.params.bloodGroup;
    const component=req.params.component;
    let inventory=await Inventory.find({bloodGroup:bloodGroup,component:component});
    return res.json(inventory);
}
exports.donorBloodGroupReport=async (req,res)=>{
    let report = await Donation.aggregate([
        {
            $group: {
                _id: "$bloodGroup",
                totalDonatedInML: { $sum: "$volumeInML" }
            }
        }
    ]);
    return res.json(report);
}
exports.bloodRequestAndIssueReport=async (req,res)=>{
    try {
        const report = await Request.aggregate([
            {
                $group: {
                    _id: "$bloodGroup",
                    totalRequestedInML: { $sum: "$unitsNeededInML" },
                    totalFulfilledInML: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "fulfilled"] },
                                "$unitsNeededInML",
                                0
                            ]
                        }
                    }
                }
            }
        ]);
        return res.json(report);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server Error" });
    }
}
exports.dailyCollectionReport=async (req,res)=>{
    const date=req.params.date;
    const today=new Date(date);
    const collections=await Donation.aggregate([
        {
            $match:{
                donationDate:{
                    $gte:new Date(today.setHours(0,0,0,0)),
                    $lt:new Date(today.setHours(23,59,59,999))
                }
            }
        },
        {
            $group:{
                _id:{
                    BloodGroup:"$bloodGroup",
                    Component:"$component"
                },
                totalCollectedInML:{$sum:"$volumeInML"}
            }
        },
        { $project:{
            BloodGroup:"$_id.BloodGroup",
            Component:"$_id.Component",
            totalCollectedInML:1
        }}
    ]);
    return res.json(collections);
}
exports.monthlyCollectionReport=async (req,res)=>{
    const month=parseInt(req.params.month);
    const year=parseInt(req.params.year);
    const startDate=new Date(year,month-1,1);
    const endDate=new Date(year,month,0,23,59,59,999);
    const collections=await Donation.aggregate([
        {
            $match:{
                donationDate:{
                    $gte:startDate,
                    $lt:endDate
                }
            }
        },
        {
            $group:{
                _id:{
                    BloodGroup:"$bloodGroup",
                    Component:"$component"
                },
                totalCollectedInML:{$sum:"$volumeInML"}
            }
        },
        { $project:{
            BloodGroup:"$_id.BloodGroup",
            Component:"$_id.Component",
            totalCollectedInML:1
        }}
    ]);
    return res.json(collections);
}

exports.lowStockOrEmptyStock = async (req, res) => {
    try {
        const inventory = await Inventory.find();
        const lowOrEmptyStock = inventory.filter(item => item.quantityInML < 100);
        return res.json(lowOrEmptyStock);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server Error" });
    }
}