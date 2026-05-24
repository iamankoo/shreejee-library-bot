const Student = require("../models/studentModel");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const logger = require("../utils/logger");

exports.getAllStudents = async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });
    return successResponse(res, "Students retrieved", students);
  } catch (err) {
    logger.error(`API Error (getAllStudents): ${err.message}`);
    return errorResponse(res, "Failed to retrieve students");
  }
};

exports.getStudentFeeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id).select("name mobile feesAmount feesDueDate lastPaymentDone paymentHistory");
    
    if (!student) return errorResponse(res, "Student not found", 404);
    
    return successResponse(res, "Fee status retrieved", student);
  } catch (err) {
    logger.error(`API Error (getStudentFeeStatus): ${err.message}`);
    return errorResponse(res, "Failed to retrieve student fee status");
  }
};
