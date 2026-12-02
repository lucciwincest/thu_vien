const management = require ("../services/management.service")

const resource_names = ["publishers", "books", "copies", "readers", "employees"]

function create_handlers (name) {
    if (!resource_names.includes (name)) throw new Error (`Tài nguyên không hợp lệ: ${name}`)
    return {
        async list (req, res) {
            res.json (await management.list_records (name, req.query.q || ""))
        },
        async create (req, res) {
            res.status (201).json (await management.create_record (name, req.body))
        },
        async update (req, res) {
            const result = await management.update_record (name, req.params.id, req.body, req.user)
            if (!result) return res.status (404).json ({ message: "Không tìm thấy bản ghi" })
            res.json (result)
        },
        async remove (req, res) {
            const result = await management.delete_record (name, req.params.id, req.user)
            if (!result) return res.status (404).json ({ message: "Không tìm thấy bản ghi" })
            res.json (result)
        }
    }
}

module.exports = { create_handlers }
