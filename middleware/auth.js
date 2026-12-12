
function requireAuth(req, res, next) {

    if (!req.session.user) {
        return res.status(401).json({
            message: "Please log in to access this resource."
        });
    }

    next();
}


function requireAdmin(req, res, next) {

    if (!req.session.user) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    if (req.session.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }

    next();
}


module.exports = {
    requireAuth,
    requireAdmin
};
