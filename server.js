const express = require('express')
const cors = require('cors')
const path = require('path')
const cookieParser = require('cookie-parser')
const booksRouter = require('./router/books')
const loansRouter = require('./router/loans')
const usersRouter = require('./router/users')
const { authenticateToken, isAdmin } = require('./middleware/auth')
const { db } = require('./services/database')

const router = express.Router()
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174')
    .split(',').map(origin => origin.trim()).filter(Boolean)

router.use(express.json({ limit: '100kb' }))
router.use(cookieParser())
router.use(cors({ origin: allowedOrigins, credentials: true }))
router.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

    const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE']
    const origin = req.get('origin')
    if (mutatingMethods.includes(req.method) && origin && !allowedOrigins.includes(origin)) {
        return res.status(403).json({ message: 'Origine de la requête refusée' })
    }
    next()
})

router.use('/api/books', booksRouter)
router.use('/api/loans', loansRouter)
router.use('/api/users', usersRouter)

router.post('/api/logout', (req, res) => {
    res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' })
    res.json({ message: 'Déconnexion réussie' })
})

router.get('/api/session', authenticateToken, (req, res) => {
    res.json({ user: req.user })
})

router.get('/api/statistics', authenticateToken, isAdmin, async (req, res, next) => {
    try {
        const [books] = await db.query('SELECT COUNT(*) AS total_books FROM livres')
        const [users] = await db.query('SELECT COUNT(*) AS total_users FROM utilisateurs')
        res.json({ total_books: books[0].total_books, total_users: users[0].total_users })
    } catch (error) {
        next(error)
    }
})

router.use('/', express.static(path.join(__dirname, './webpub')))
router.use('/api', (req, res) => {
    res.status(404).json({ message: 'Route API introuvable' })
})
router.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) {
        return res.sendFile(path.join(__dirname, './webpub/index.html'))
    }
    next()
})

router.use((error, req, res, next) => {
    console.error(error)
    if (res.headersSent) return next(error)
    const status = error.type === 'entity.too.large'
        ? 413
        : error.code === 'ER_DUP_ENTRY'
            ? 409
            : ['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_NO_REFERENCED_ROW_2'].includes(error.code)
                ? 400
                : error.code === 'ER_ROW_IS_REFERENCED_2'
                    ? 409
                    : 500
    const message = status === 500 ? 'Une erreur interne est survenue' : 'Requête invalide ou conflit de données'
    res.status(status).json({ message })
})

module.exports = router
