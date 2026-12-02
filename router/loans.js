const express = require('express')
const { db } = require('../services/database')
const { authenticateToken } = require('../middleware/auth')

const router = express.Router()

function parseDateOnly(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
    const [year, month, day] = value.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
    return date
}

function validateReturnDate(value) {
    const date = parseDateOnly(value)
    if (!date) return 'La date de retour doit être une date valide au format AAAA-MM-JJ'

    const now = new Date()
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    const latest = today + (30 * 24 * 60 * 60 * 1000)
    const selected = date.getTime()
    if (selected < today) return 'La date de retour ne peut pas être passée'
    if (selected > latest) return 'La durée maximale d’un emprunt est de 30 jours'
    return null
}

router.post('/', authenticateToken, async (req, res, next) => {
    const { id_livre: bookId, date_retour_prevue: returnDate } = req.body
    const numericBookId = Number(bookId)
    if (!Number.isInteger(numericBookId) || numericBookId <= 0) {
        return res.status(400).json({ message: 'Identifiant de livre invalide' })
    }

    const dateError = validateReturnDate(returnDate)
    if (dateError) return res.status(400).json({ message: dateError })

    let connection
    try {
        connection = await db.getConnection()
        await connection.beginTransaction()

        const [books] = await connection.query(
            'SELECT id, statut FROM livres WHERE id = ? FOR UPDATE',
            [numericBookId]
        )
        if (!books.length) {
            await connection.rollback()
            return res.status(404).json({ message: 'Livre introuvable' })
        }
        if (books[0].statut !== 'disponible') {
            await connection.rollback()
            return res.status(409).json({ message: 'Ce livre est déjà emprunté' })
        }

        const [activeLoans] = await connection.query(
            'SELECT id_emprunt FROM emprunts WHERE id_livre = ? AND date_retour_effective IS NULL FOR UPDATE',
            [numericBookId]
        )
        if (activeLoans.length) {
            await connection.rollback()
            return res.status(409).json({ message: 'Ce livre est déjà emprunté' })
        }

        const [loan] = await connection.query(
            'INSERT INTO emprunts (id_utilisateur, id_livre, date_retour_prevue) VALUES (?, ?, ?)',
            [req.user.id, numericBookId, returnDate]
        )
        await connection.query('UPDATE livres SET statut = ? WHERE id = ?', ['emprunté', numericBookId])
        await connection.commit()

        res.status(201).json({ message: 'Emprunt enregistré', id_emprunt: loan.insertId })
    } catch (error) {
        if (connection) await connection.rollback()
        next(error)
    } finally {
        if (connection) connection.release()
    }
})

router.get('/me', authenticateToken, async (req, res, next) => {
    try {
        const [loans] = await db.query(`
            SELECT
                e.id_emprunt,
                e.id_livre,
                e.date_emprunt,
                e.date_retour_prevue,
                e.date_retour_effective,
                l.titre,
                l.auteur,
                l.photo_url,
                CASE
                    WHEN e.date_retour_effective IS NULL
                    AND e.date_emprunt < DATE_SUB(NOW(), INTERVAL 30 DAY)
                    THEN 1 ELSE 0
                END AS depasse_trente_jours,
                CASE
                    WHEN e.date_retour_effective IS NULL
                    AND e.date_retour_prevue < CURDATE()
                    THEN 1 ELSE 0
                END AS date_prevue_depassee
            FROM emprunts e
            INNER JOIN livres l ON l.id = e.id_livre
            WHERE e.id_utilisateur = ?
            ORDER BY e.date_emprunt DESC
        `, [req.user.id])

        res.json(loans)
    } catch (error) { next(error) }
})

router.patch('/:id/return', authenticateToken, async (req, res, next) => {
    const loanId = Number(req.params.id)
    if (!Number.isInteger(loanId) || loanId <= 0) {
        return res.status(400).json({ message: 'Identifiant d’emprunt invalide' })
    }

    let connection
    try {
        connection = await db.getConnection()
        await connection.beginTransaction()

        const [loans] = await connection.query(
            'SELECT id_emprunt, id_utilisateur, id_livre, date_retour_effective FROM emprunts WHERE id_emprunt = ?',
            [loanId]
        )
        if (!loans.length) {
            await connection.rollback()
            return res.status(404).json({ message: 'Emprunt introuvable' })
        }

        const loan = loans[0]
        await connection.query('SELECT id, statut FROM livres WHERE id = ? FOR UPDATE', [loan.id_livre])
        const [lockedLoans] = await connection.query(
            'SELECT id_emprunt, id_utilisateur, id_livre, date_retour_effective FROM emprunts WHERE id_emprunt = ? FOR UPDATE',
            [loanId]
        )
        const lockedLoan = lockedLoans[0]
        if (String(lockedLoan.id_utilisateur) !== String(req.user.id)) {
            await connection.rollback()
            return res.status(403).json({ message: 'Cet emprunt ne vous appartient pas' })
        }
        if (lockedLoan.date_retour_effective) {
            await connection.rollback()
            return res.status(409).json({ message: 'Cet emprunt est déjà terminé' })
        }

        await connection.query('UPDATE emprunts SET date_retour_effective = NOW() WHERE id_emprunt = ?', [loanId])
        await connection.query('UPDATE livres SET statut = ? WHERE id = ?', ['disponible', loan.id_livre])
        await connection.commit()

        res.json({ message: 'Livre retourné' })
    } catch (error) {
        if (connection) await connection.rollback()
        next(error)
    } finally {
        if (connection) connection.release()
    }
})

module.exports = router