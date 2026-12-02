function client_error (message) {
    return Object.assign (new Error (message), { status: 400 })
}

module.exports = { client_error }
