const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentApiController");

router.get("/", studentController.getAllStudents);
router.get("/:id/fees", studentController.getStudentFeeStatus);

module.exports = router;
