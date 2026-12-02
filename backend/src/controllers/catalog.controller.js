const catalog = require ("../services/catalog.service")

async function list_books (req, res) {
    res.json (await catalog.list_public_books ())
}

module.exports = { list_books }
