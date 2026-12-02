const test = require('node:test')
const assert = require('node:assert/strict')

const API_URL = process.env.API_URL || 'http://127.0.0.1:3000'
let cookie = ''

async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) }
    if (cookie) headers.Cookie = cookie
    const response = await fetch(`${API_URL}${path}`, { ...options, headers })
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) cookie = setCookie.split(';')[0]
    return response
}

function datePlusDays(days) {
    const date = new Date()
    date.setDate(date.getDate() + days)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

test('emprunt, historique et retour respectent les règles métier', async () => {
    cookie = ''
    const unauthenticated = await request('/api/loans/me')
    assert.equal(unauthenticated.status, 401)

    const login = await request('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'marc@lord.com', password: 'azerty' })
    })
    assert.equal(login.status, 200)

    const invalidDate = await request('/api/loans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_livre: 4, date_retour_prevue: datePlusDays(31) })
    })
    assert.equal(invalidDate.status, 400)

    const booksResponse = await request('/api/books')
    const books = await booksResponse.json()
    const availableBook = books.find(book => book.statut === 'disponible')
    assert.ok(availableBook, 'Un livre disponible est nécessaire pour le test')

    const loanResponse = await request('/api/loans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_livre: availableBook.id, date_retour_prevue: datePlusDays(7) })
    })
    assert.equal(loanResponse.status, 201)
    const loan = await loanResponse.json()

    const historyResponse = await request('/api/loans/me')
    assert.equal(historyResponse.status, 200)
    const history = await historyResponse.json()
    assert.ok(history.some(item => item.id_emprunt === loan.id_emprunt))

    const returnResponse = await request(`/api/loans/${loan.id_emprunt}/return`, { method: 'PATCH' })
    assert.equal(returnResponse.status, 200)

    const secondReturnResponse = await request(`/api/loans/${loan.id_emprunt}/return`, { method: 'PATCH' })
    assert.equal(secondReturnResponse.status, 409)

    const bookResponse = await request(`/api/books/${availableBook.id}`)
    const returnedBook = await bookResponse.json()
    assert.equal(returnedBook.statut, 'disponible')
})