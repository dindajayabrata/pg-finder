// Centralized authentication middlewares

function isStudentAuthenticated(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    req.flash('error', 'Please log in to access this page');
    return res.redirect('/auth/login');
}

function isOwnerAuthenticated(req, res, next) {
    if (req.session && req.session.owner) {
        return next();
    }
    req.flash('error', 'Please log in to access this page');
    return res.redirect('/owner/login');
}

module.exports = { isStudentAuthenticated, isOwnerAuthenticated };


