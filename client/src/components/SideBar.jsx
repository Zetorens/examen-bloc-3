import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './../styles/sidebar.css'

const base = import.meta.env.VITE_BASE_URL || '/'

const Sidebar = ({ userT }) => {
    const [user, setUser] = useState(null)

    useEffect(() => {
        fetch(`${base}api/session`, { credentials: 'include' })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => setUser(data.user))
            .catch(() => setUser(null))
    }, [userT])

    const handleLogout = async () => {
        await fetch(`${base}api/logout`, { method: 'POST', credentials: 'include' })
        setUser(null)
        window.location.href = '/'
    }

    return (
        <nav id="sidebar">
            <ul>
                {user?.role ? (
                    <>
                        <li>Bonjour {user.email}</li>
                        <li style={{ textAlign: 'right' }}><i>{user.role}</i></li>
                        <li><Link to="/books">Voir la liste des livres</Link></li>
                        <li><Link to="/loans">Mes emprunts</Link></li>
                        <li><button onClick={handleLogout}>Déconnexion</button></li>
                    </>
                ) : (
                    <>
                        <li><Link to="/login">Connexion</Link></li>
                        <li><Link to="/register">Inscription</Link></li>
                    </>
                )}
            </ul>
        </nav>
    )
}

export default Sidebar