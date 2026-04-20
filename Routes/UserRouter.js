const express=require('express');
const router=express.Router();
const UserController=require('../Controllers/UserController');
const uploadProfile=require('../Middleware/UploadProfile');
const verifyToken=require('../Middleware/VerifyRoute');
router.post('/createUser',uploadProfile.single('profilePicture'),UserController.createUser);
router.post('/login',UserController.login);


router.get('/allUser',verifyToken,UserController.allUser);
router.get('/inactiveUser',verifyToken,UserController.inactiveUser);
router.get('/activeUser',verifyToken,UserController.activeUser);
router.get('/changeStatus/:id',verifyToken,UserController.changeStatus);


router.post('/storeDonations',verifyToken,UserController.donation);
router.get('/viewDonation/:id',verifyToken,UserController.viewDonation);
router.get('/allDonations',verifyToken,UserController.allDonations);
router.patch('/changeStatus/donation/:id',verifyToken,UserController.changeDonationStatus);
router.get('/activeDonor',verifyToken,UserController.activeDonor);

router.get('/inventory',verifyToken,UserController.inventory);
router.post('/createRequest',verifyToken,UserController.createRequest);
router.get('/allRequest',verifyToken,UserController.allRequest);
router.get('/userRequest/:userId',verifyToken,UserController.userRequest);
router.patch('/changeRequestStatus/:id',verifyToken,UserController.changeRequestStatus);

router.get('/loginlog',verifyToken,UserController.history);

// reports
router.get('/bloodStockReport/:bloodGroup/:component',verifyToken,UserController.bloodStockReport);
router.get('/donorBloodGroupReport',verifyToken,UserController.donorBloodGroupReport);
router.get('/bloodRequestAndIssueReport',verifyToken,UserController.bloodRequestAndIssueReport);
router.get('/dailyCollectionReport/:date',verifyToken,UserController.dailyCollectionReport);
router.get('/monthlyCollectionReport/:month/:year',verifyToken,UserController.monthlyCollectionReport);
router.get('/lowStockOrEmptyStock',UserController.lowStockOrEmptyStock);
module.exports=router;