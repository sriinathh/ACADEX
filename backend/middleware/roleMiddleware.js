/**
 * Role-based access control middleware
 * Checks if user has any of the allowed roles
 * @param {Array<string>} allowedRoles - Array of role strings (e.g., ['faculty', 'admin'])
 * @returns {Function} Express middleware
 */
module.exports = (allowedRoles = []) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "User not authenticated" });
      }

      const userRoles = req.user.roles || [];
      
      // Check if user has any of the allowed roles
      const hasRequiredRole = allowedRoles.some((role) => 
        userRoles.includes(role)
      );

      if (!hasRequiredRole) {
        return res.status(403).json({ 
          success: false,
          message: "Access denied: Insufficient permissions",
          requiredRoles: allowedRoles,
          userRoles: userRoles
        });
      }

      next();
    } catch (err) {
      res.status(500).json({ success: false, message: "Authorization error" });
    }
  };
};
