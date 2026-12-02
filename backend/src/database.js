const { MongoClient } = require ("mongodb")

let client
let database

async function connect_database () {
    const { URI, DATABASE } = process.env
    client = new MongoClient (URI)
    database = client.db (DATABASE)
    return database
}

function collection (name) {
    return database.collection (name)
}

async function close_database () {
    await client.close ()
    client = undefined
    database = undefined
}

module.exports = { connect_database, close_database, collection }
