const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");

router.post("/login", authController.login);
router.post("/create-student", authController.createStudentAccount);
router.get("/turmas", authController.getTurmas);

module.exports = router;
