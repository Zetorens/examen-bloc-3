import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
const base = import.meta.env.VITE_BASE_URL || '/'

const BookDetails = () => {
    const { bookId } = useParams()
    const navigate = useNavigate()
    const [book, setBook] = useState(null)
    const [userRole, setUserRole] = useState('')
    const [returnDate, setReturnDate] = useState('')
    const [loanMessage, setLoanMessage] = useState('')
    const [loanError, setLoanError] = useState('')

    const today = new Date()
    const toDateInputValue = date => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        return `${year}-${month}-${day}`
    }
    const minReturnDate = toDateInputValue(today)
    const latestReturnDate = new Date(today)
    latestReturnDate.setDate(latestReturnDate.getDate() + 30)
    const maxReturnDate = toDateInputValue(latestReturnDate)

    useEffect(() => {
        fetch(`${base}api/books/${bookId}`, {
            credentials: 'include'
        })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => setBook(data))
            .catch(error => console.error('Erreur:', error));

        fetch(base+'api/users/user-role', {
            credentials: 'include'
        })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => setUserRole(data.role))
            .catch(error => setUserRole('Guest'));
    }, [bookId]);

    const handleBack = () => {
        navigate('/books');
    };

    const handleEdit = () => {
        navigate(`/edit_book/${bookId}`);
    };

    const handleDelete = async () => {
        if (!window.confirm('Supprimer définitivement ce livre ?')) return
        try {
            const response = await fetch(`${base}api/books/${bookId}`, { method: 'DELETE', credentials: 'include' })
            const data = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(data.message || 'La suppression a échoué')
            navigate('/books')
        } catch (error) {
            window.alert(error.message)
        }
    };

    const handleBorrow = async (event) => {
        event.preventDefault()
        setLoanError('')
        setLoanMessage('')
        const response = await fetch(`${base}api/loans`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ id_livre: bookId, date_retour_prevue: returnDate })
        })
        const data = await response.json()
        if (!response.ok) {
            setLoanError(data.message || 'Impossible d’emprunter ce livre')
            return
        }
        setLoanMessage('Emprunt enregistré avec succès.')
        setBook({ ...book, statut: 'emprunté' })
    }

    if (!book) {
        return <p>Livre non trouvé</p>;
    }

    return (
        <div className="container">
            <div className="details">
                <h3>{book.titre}</h3>
                <img className="book-image" src={book.photo_url} alt={book.titre} />
                <p>Auteur : {book.auteur}</p>
                <p>Année de publication : {book.date_publication}</p>
                <p>ISBN : {book.isbn}</p>
                <p>URL de l'image : {book.photo_url}</p>
                <p>Disponibilité : <strong>{book.statut}</strong></p>
                {userRole && userRole !== 'Guest' && book.statut === 'disponible' && (
                    <form onSubmit={handleBorrow}>
                        <label htmlFor="return-date">Date de retour prévue :</label>
                        <input id="return-date" type="date" min={minReturnDate} max={maxReturnDate} value={returnDate} onChange={event => setReturnDate(event.target.value)} required />
                        <button type="submit">Emprunter le livre</button>
                    </form>
                )}
                {loanError && <p className="error-message">{loanError}</p>}
                {loanMessage && <p>{loanMessage}</p>}
            </div>
            <div className="back-button">
                <button onClick={handleBack}>Retour à la liste des livres</button>
                {userRole === 'admin' && (
                    <>
                        <button onClick={handleEdit}>Modifier le livre</button>
                        <button onClick={handleDelete}>Supprimer le livre</button>
                    </>
                )}
            </div>
        </div>
    );
};

export default BookDetails