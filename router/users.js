const express = require('express')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { db } = require('../services/database')
const { authenticateToken, isAdmin, getSecret } = require('../middleware/auth')

const router = express.Router()

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const attempts = new Map()

function authRateLimit(req, res, next) {
    const key = req.ip || 'unknown'
    const now = Date.now()
    const windowMs = 15 * 60 * 1000
    const maxAttempts = 10
    const current = attempts.get(key)
    if (!current || now - current.startedAt >= windowMs) {
        attempts.set(key, { startedAt: now, count: 1 })
        return next()
    }
    if (current.count >= maxAttempts) {
        res.setHeader('Retry-After', Math.ceil((windowMs - (now - current.startedAt)) / 1000))
        return res.status(429).json({ message: 'Trop de tentatives. Réessayez plus tard.' })
    }
    current.count += 1
    next()
}

function validateUserFields({ name, prenom, email, password }, { requirePassword = true } = {}) {
    if (typeof name !== 'string' || typeof prenom !== 'string' || typeof email !== 'string') {
        return 'Nom, prénom et email sont obligatoires'
    }
    if (!name.trim() || !prenom.trim() || !email.trim()) return 'Nom, prénom et email sont obligatoires'
    if (name.trim().length > 100 || prenom.trim().length > 100) return 'Le nom et le prénom sont trop longs'
    if (!emailPattern.test(email.trim().toLowerCase()) || email.trim().length > 255) return 'Adresse email invalide'
    if (requirePassword) {
        if (typeof password !== 'string' || password.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères'
        if (Buffer.byteLength(password, 'utf8') > 72) return 'Le mot de passe ne peut pas dépasser 72 octets'
    }
    return null
}

router.post('/register', authRateLimit, async (req, res, next) => {
    const { name, prenom, email, password } = req.body
    const validationError = validateUserFields({ name, prenom, email, password })
    if (validationError) return res.status(400).json({ message: validationError })

    try {
        const [existing] = await db.query('SELECT id FROM utilisateurs WHERE email = ?', [email.trim().toLowerCase()])
        if (existing.length) return res.status(409).json({ message: 'Cette adresse email est déjà utilisée' })
        const hashedPassword = await bcrypt.hash(password, 12)
        await db.query(
            'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, ?)',
            [name.trim(), prenom.trim(), email.trim().toLowerCase(), hashedPassword, 'utilisateur']
        )
        res.status(201).json({ message: 'Utilisateur enregistré' })
    } catch (error) { next(error) }
})

router.post('/login', authRateLimit, async (req, res, next) => {
    const { email, password } = req.body
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
        return res.status(400).json({ message: 'Email et mot de passe requis' })
    }

    try {
        const [results] = await db.query(
            'SELECT id, email, role, mot_de_passe FROM utilisateurs WHERE email = ?',
            [email.trim().toLowerCase()]
        )
        if (!results.length || !(await bcrypt.compare(password, results[0].mot_de_passe))) {
            return res.status(401).json({ message: 'Identifiants invalides' })
        }

        const user = results[0]
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, getSecret(), { expiresIn: '2h' })
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 2 * 60 * 60 * 1000
        })
        res.json({ user: { id: user.id, email: user.email, role: user.role } })
    } catch (error) { next(error) }
})

router.get('/user-role', authenticateToken, (req, res) => res.json({ role: req.user.role }))

router.get('/', authenticateToken, isAdmin, async (req, res, next) => {
    try {
        const [results] = await db.query('SELECT id, nom, prenom, email, date_inscription, role FROM utilisateurs')
        res.json(results)
    } catch (error) { next(error) }
})

router.get('/:id', authenticateToken, async (req, res, next) => {
    if (req.user.role !== 'admin' && String(req.user.id) !== String(req.params.id)) {
        return res.status(403).json({ message: 'Accès interdit' })
    }
    try {
        const [result] = await db.query('SELECT id, nom, prenom, email, date_inscription, role FROM utilisateurs WHERE id = ?', [req.params.id])
        if (!result.length) return res.status(404).json({ message: 'Utilisateur introuvable' })
        res.json(result[0])
    } catch (error) { next(error) }
})

router.put('/:id', authenticateToken, async (req, res, next) => {
    if (req.user.role !== 'admin' && String(req.user.id) !== String(req.params.id)) {
        return res.status(403).json({ message: 'Accès interdit' })
    }
    const { nom, prenom, email } = req.body
    const validationError = validateUserFields({ name: nom, prenom, email }, { requirePassword: false })
    if (validationError) return res.status(400).json({ message: validationError })
    try {
        const [existing] = await db.query('SELECT id FROM utilisateurs WHERE email = ? AND id <> ?', [email.trim().toLowerCase(), req.params.id])
        if (existing.length) return res.status(409).json({ message: 'Cette adresse email est déjà utilisée' })
        const [result] = await db.query('UPDATE utilisateurs SET nom = ?, prenom = ?, email = ? WHERE id = ?', [nom, prenom, email, req.params.id])
        if (!result.affectedRows) return res.status(404).json({ message: 'Utilisateur introuvable' })
        res.json({ message: 'Utilisateur mis à jour' })
    } catch (error) { next(error) }
})

module.exports = router