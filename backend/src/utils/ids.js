const { ObjectId } = require ("mongodb")
const { client_error } = require ("./errors")

function object_id (_id) {
    return ObjectId.isValid (_id) ? new ObjectId (_id) : null
}

function require_object_id (_id) {
    _id = object_id (_id)
    if (!_id) throw client_error (`_id không hợp lệ`)
    return _id
}

module.exports = { object_id, require_object_id }
