const mysql = require('mysql2/promise')

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'libr',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'library',
    allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production',
    waitForConnections: true,
    connectionLimit: 10,
    enableKeepAlive: true
})

module.exports = { db }