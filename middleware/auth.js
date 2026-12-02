const jwt = require('jsonwebtoken')

function getSecret() {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required')
    if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
        throw new Error('JWT_SECRET must contain at least 32 characters in production')
    }
    return process.env.JWT_SECRET
}

function authenticateToken(req, res, next) {
    const token = req.cookies?.token
    if (!token) return res.status(401).json({ message: 'Authentification requise' })

    try {
        req.user = jwt.verify(token, getSecret())
        next()
    } catch {
        return res.status(401).json({ message: 'Session invalide ou expirée' })
    }
}

function isAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Accès interdit' })
    }
    next()
}

module.exports = { authenticateToken, isAdmin, getSecret }