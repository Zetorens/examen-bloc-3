import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const base = import.meta.env.VITE_BASE_URL || '/'

function formatDate(value) {
    if (!value) return '—'
    return new Date(value).toLocaleDateString('fr-FR')
}

const MyLoans = () => {
    const navigate = useNavigate()
    const [loans, setLoans] = useState([])
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const loadLoans = async () => {
        const response = await fetch(`${base}api/loans/me`, { credentials: 'include' })
        if (response.status === 401) {
            navigate('/login')
            return
        }
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Impossible de récupérer les emprunts')
        setLoans(data)
    }

    useEffect(() => {
        loadLoans().catch(error => setError(error.message))
    }, [])

    const activeLoans = useMemo(() => loans.filter(loan => !loan.date_retour_effective), [loans])
    const finishedLoans = useMemo(() => loans.filter(loan => loan.date_retour_effective), [loans])

    const returnBook = async (loanId) => {
        setError('')
        setMessage('')
        const response = await fetch(`${base}api/loans/${loanId}/return`, {
            method: 'PATCH',
            credentials: 'include'
        })
        const data = await response.json()
        if (!response.ok) {
            setError(data.message || 'Le retour a échoué')
            return
        }
        setMessage('Le livre a été retourné avec succès.')
        await loadLoans()
    }

    const renderLoansTable = (loanList, isActive) => (
        <table>
            <thead>
                <tr>
                    <th>Image</th>
                    <th>Titre</th>
                    <th>Auteur</th>
                    <th>Début</th>
                    <th>Retour prévu</th>
                    {!isActive && <th>Retour effectif</th>}
                    <th>Statut</th>
                    {isActive && <th>Action</th>}
                </tr>
            </thead>
            <tbody>
                {loanList.map(loan => {
                    const overdue = Number(loan.depasse_trente_jours) === 1 || Number(loan.date_prevue_depassee) === 1
                    return (
                        <tr key={loan.id_emprunt}>
                            <td><img className="book-image" src={loan.photo_url} alt={`Couverture de ${loan.titre}`} /></td>
                            <td>{loan.titre}</td>
                            <td>{loan.auteur}</td>
                            <td>{formatDate(loan.date_emprunt)}</td>
                            <td>{formatDate(loan.date_retour_prevue)}</td>
                            {!isActive && <td>{formatDate(loan.date_retour_effective)}</td>}
                            <td>
                                {loan.date_retour_effective ? 'Terminé' : overdue ? 'En retard' : 'En cours'}
                            </td>
                            {isActive && <td><button onClick={() => returnBook(loan.id_emprunt)}>Retourner</button></td>}
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )

    return (
        <div className="container">
            <h2>Mes emprunts</h2>
            {error && <p className="error-message">{error}</p>}
            {message && <p>{message}</p>}
            <h3>Emprunts en cours</h3>
            {activeLoans.length ? renderLoansTable(activeLoans, true) : <p>Aucun emprunt en cours.</p>}
            <h3>Historique</h3>
            {finishedLoans.length ? renderLoansTable(finishedLoans, false) : <p>Aucun emprunt terminé.</p>}
        </div>
    )
}

export default MyLoans