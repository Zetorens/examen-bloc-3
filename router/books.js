const express = require('express')
const { db } = require('../services/database')
const { authenticateToken, isAdmin } = require('../middleware/auth')

const router = express.Router()

function validateBook(body) {
    const required = ['title', 'author', 'date_publication', 'isbn', 'description', 'cover']
    return required.filter(field => typeof body[field] !== 'string' || !body[field].trim())
}

function normalizeIsbn(value) {
    return value.trim().replace(/[\s-]/g, '')
}

router.get('/', async (req, res, next) => {
    try {
        const [results] = await db.query('SELECT * FROM livres ORDER BY id DESC')
        res.json(results)
    } catch (error) { next(error) }
})

router.get('/:id', async (req, res, next) => {
    try {
        const [results] = await db.query('SELECT * FROM livres WHERE id = ?', [req.params.id])
        if (!results.length) return res.status(404).json({ message: 'Livre introuvable' })
        res.json(results[0])
    } catch (error) { next(error) }
})

router.post('/', authenticateToken, isAdmin, async (req, res, next) => {
    const missing = validateBook(req.body)
    if (missing.length) return res.status(400).json({ message: `Champs requis : ${missing.join(', ')}` })

    try {
        const { title, author, date_publication, isbn, description, cover } = req.body
        const normalizedIsbn = normalizeIsbn(isbn)
        if (!/^(?:\d{9}[\dX]|\d{13})$/.test(normalizedIsbn)) {
            return res.status(400).json({ message: 'L’ISBN doit contenir 10 ou 13 caractères valides' })
        }
        const [result] = await db.query(
            'INSERT INTO livres (titre, auteur, date_publication, isbn, description, statut, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [title.trim(), author.trim(), date_publication, normalizedIsbn, description.trim(), 'disponible', cover.trim()]
        )
        res.status(201).json({ message: 'Livre ajouté', id: result.insertId })
    } catch (error) { next(error) }
})

router.put('/:id', authenticateToken, isAdmin, async (req, res, next) => {
    const missing = validateBook(req.body)
    if (missing.length) return res.status(400).json({ message: `Champs requis : ${missing.join(', ')}` })

    try {
        const { title, author, date_publication, isbn, description, cover } = req.body
        const normalizedIsbn = normalizeIsbn(isbn)
        if (!/^(?:\d{9}[\dX]|\d{13})$/.test(normalizedIsbn)) {
            return res.status(400).json({ message: 'L’ISBN doit contenir 10 ou 13 caractères valides' })
        }
        const [result] = await db.query(
            'UPDATE livres SET titre = ?, auteur = ?, date_publication = ?, isbn = ?, description = ?, photo_url = ? WHERE id = ?',
            [title.trim(), author.trim(), date_publication, normalizedIsbn, description.trim(), cover.trim(), req.params.id]
        )
        if (!result.affectedRows) return res.status(404).json({ message: 'Livre introuvable' })
        res.json({ message: 'Livre mis à jour' })
    } catch (error) { next(error) }
})

router.delete('/:id', authenticateToken, isAdmin, async (req, res, next) => {
    try {
        const [loans] = await db.query(
            'SELECT COUNT(*) AS total FROM emprunts WHERE id_livre = ?',
            [req.params.id]
        )
        if (loans[0].total > 0) {
            return res.status(409).json({
                message: 'Ce livre ne peut pas être supprimé car il possède un historique d’emprunts'
            })
        }

        const [result] = await db.query('DELETE FROM livres WHERE id = ?', [req.params.id])
        if (!result.affectedRows) return res.status(404).json({ message: 'Livre introuvable' })
        res.json({ message: 'Livre supprimé' })
    } catch (error) { next(error) }
})

module.exports = router