import React, { useEffect, useState } from 'react'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom'
import Template from './components/Template.jsx'
import AddBook from './components/AddABook'
import BookDetails from './components/BookDetails'
import EditBook from './components/EditBook'
import BookList from './components/BookList.jsx'
import Register from './components/Register.jsx'
import Login from './components/Login.jsx'
import DashBoard from './components/DashBoard.jsx'
import MyLoans from './components/MyLoans.jsx'
import './style.css'
const base = import.meta.env.VITE_BASE_URL || '/'

function ProtectedRoute({ children, adminOnly = false }) {
    const [status, setStatus] = useState('loading')
    const [user, setUser] = useState(null)

    useEffect(() => {
        fetch(`${base}api/session`, { credentials: 'include' })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => {
                setUser(data.user)
                setStatus('ready')
            })
            .catch(() => setStatus('unauthenticated'))
    }, [])

    if (status === 'loading') return <p>Chargement...</p>
    if (status === 'unauthenticated') return <Navigate to="/login" replace />
    if (adminOnly && user?.role !== 'admin') return <Navigate to="/books" replace />
    return children
}


function App() {
    const [userT, setUserT] = useState(null)
    return (
        <Router basename={base.startsWith('http') ? '/' : base}>
            <Routes>
                <Route path="/" element={<Template userT={userT}><BookList /></Template>} />
                <Route path="/register" element={<Template userT={userT} page="Inscription"><Register /></Template>} />
                <Route path="/dashboard" element={<ProtectedRoute adminOnly><Template userT={userT} page="Tableau de bord"><DashBoard /></Template></ProtectedRoute>} />
                <Route path="/loans" element={<ProtectedRoute><Template userT={userT} page="Mes emprunts"><MyLoans /></Template></ProtectedRoute>} />
                <Route path="/login" element={<Template userT={userT} page="Connexion"><Login setUserT={setUserT}/></Template>} />
                <Route path="/books" element={<Template userT={userT}><BookList /></Template>} />
                <Route path="/add_book" element={<ProtectedRoute adminOnly><Template userT={userT} page="Ajout d'un livre"><AddBook /></Template></ProtectedRoute>} />
                <Route path="/book/:bookId" element={<Template userT={userT} page="Détail du livre"><BookDetails /></Template>} />
                <Route path="/edit_book/:bookId" element={<ProtectedRoute adminOnly><Template userT={userT} page="Édition du livre"><EditBook /></Template></ProtectedRoute>} />
            </Routes>
        </Router>
    );
}

export default App
