const analyticsService = require("../services/analytics.service");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const logger = require("../utils/logger");

exports.getDashboardData = async (req, res) => {
  try {
    const data = await analyticsService.getDashboardMetrics();
    return successResponse(res, "Analytics retrieved", data);
  } catch (err) {
    logger.error(`API Error (getDashboardData): ${err.message}`);
    return errorResponse(res, "Failed to retrieve analytics");
  }
};
