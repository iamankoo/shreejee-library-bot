const jwt = require("jsonwebtoken");
const config = require("../config");
const { errorResponse } = require("../utils/apiResponse");
const Admin = require("../models/adminModel");

exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) return errorResponse(res, "Not authorized, no token", 401);

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    req.admin = await Admin.findById(decoded.id).select("-password");
    if (!req.admin) return errorResponse(res, "Admin not found", 401);
    next();
  } catch (err) {
    return errorResponse(res, "Not authorized, token failed", 401);
  }
};

exports.authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return errorResponse(res, `Role (${req.admin?.role}) is not authorized`, 403);
    }
    next();
  };
};
