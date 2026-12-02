const test = require('node:test')
const assert = require('node:assert/strict')

const API_URL = process.env.API_URL || 'http://127.0.0.1:3000'

async function request(path, { cookie = '', ...options } = {}) {
    const headers = { ...(options.headers || {}) }
    if (cookie) headers.Cookie = cookie
    const response = await fetch(`${API_URL}${path}`, { ...options, headers })
    const setCookie = response.headers.get('set-cookie')
    return {
        response,
        cookie: setCookie ? setCookie.split(';')[0] : cookie
    }
}

async function readJson(response) {
    return response.json().catch(() => ({}))
}

async function login(email, password) {
    const result = await request('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })
    return { ...result, data: await readJson(result.response) }
}

test('authentification, permissions et gestion administrateur des livres', async () => {
    const invalidLogin = await login('marc@lord.com', 'mot-de-passe-invalide')
    assert.equal(invalidLogin.response.status, 401)

    const invalidRegister = await request('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '', prenom: '', email: 'email-invalide', password: 'court' })
    })
    assert.equal(invalidRegister.response.status, 400)

    const user = await login('marc@lord.com', 'azerty')
    assert.equal(user.response.status, 200)

    const forbiddenStats = await request('/api/statistics', { cookie: user.cookie })
    assert.equal(forbiddenStats.response.status, 403)

    const forbiddenBookCreation = await request('/api/books', {
        cookie: user.cookie,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title: 'Livre interdit',
            author: 'Utilisateur',
            date_publication: '2026-01-01',
            isbn: '9782123456789',
            description: 'Ce livre ne doit pas être créé par un utilisateur.',
            cover: 'https://example.com/book.png'
        })
    })
    assert.equal(forbiddenBookCreation.response.status, 403)

    const admin = await login('john@smith.com', 'azerty')
    assert.equal(admin.response.status, 200)

    const statistics = await request('/api/statistics', { cookie: admin.cookie })
    assert.equal(statistics.response.status, 200)

    const books = await request('/api/books')
    assert.equal(books.response.status, 200)

    let createdBookId
    const isbn = String(Date.now()).slice(-13)
    try {
        const created = await request('/api/books', {
            cookie: admin.cookie,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: 'Livre de test temporaire',
                author: 'Auteur de test',
                date_publication: '2026-01-01',
                isbn,
                description: 'Livre créé uniquement pour le test automatisé.',
                cover: 'https://example.com/book-test.png'
            })
        })
        assert.equal(created.response.status, 201)
        const createdData = await readJson(created.response)
        createdBookId = createdData.id
        assert.ok(createdBookId)

        const updated = await request(`/api/books/${createdBookId}`, {
            cookie: admin.cookie,
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: 'Livre de test modifié',
                author: 'Auteur modifié',
                date_publication: '2026-02-01',
                isbn,
                description: 'Description modifiée.',
                cover: 'https://example.com/book-updated.png'
            })
        })
        assert.equal(updated.response.status, 200)

        const details = await request(`/api/books/${createdBookId}`)
        assert.equal(details.response.status, 200)
        const detailsData = await readJson(details.response)
        assert.equal(detailsData.titre, 'Livre de test modifié')
        assert.equal(detailsData.statut, 'disponible')

        const deleted = await request(`/api/books/${createdBookId}`, {
            cookie: admin.cookie,
            method: 'DELETE'
        })
        assert.equal(deleted.response.status, 200)
        createdBookId = undefined
    } finally {
        if (createdBookId) {
            await request(`/api/books/${createdBookId}`, {
                cookie: admin.cookie,
                method: 'DELETE'
            })
        }
    }
})