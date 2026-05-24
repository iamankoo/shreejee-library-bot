const Admin = require("../models/adminModel");
const jwt = require("jsonwebtoken");
const config = require("../config");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const logger = require("../utils/logger");

const generateTokens = (adminId) => {
  const accessToken = jwt.sign({ id: adminId }, config.JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ id: adminId }, config.JWT_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Admin check
    const admin = await Admin.findOne({ email });
    if (!admin) return errorResponse(res, "Invalid credentials", 401);

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) return errorResponse(res, "Invalid credentials", 401);

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    const { accessToken, refreshToken } = generateTokens(admin._id);

    // Set HTTP-only cookie for refresh token
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: config.ENVIRONMENT === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    logger.info(`Admin logged in: ${email}`);

    return successResponse(res, "Login successful", {
      accessToken,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });

  } catch (err) {
    logger.error(`Login error: ${err.message}`);
    return errorResponse(res, "Login failed");
  }
};

exports.refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return errorResponse(res, "No refresh token provided", 401);

    const decoded = jwt.verify(refreshToken, config.JWT_SECRET);
    const admin = await Admin.findById(decoded.id);
    if (!admin) return errorResponse(res, "Admin not found", 401);

    const tokens = generateTokens(admin._id);

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: config.ENVIRONMENT === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    return successResponse(res, "Token refreshed", { accessToken: tokens.accessToken });

  } catch (err) {
    logger.error(`Refresh error: ${err.message}`);
    return errorResponse(res, "Invalid refresh token", 403);
  }
};

exports.logout = async (req, res) => {
  res.clearCookie('refreshToken');
  return successResponse(res, "Logged out successfully");
};

