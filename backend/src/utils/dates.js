const { client_error } = require("./errors")

function parse_date(value, required = false) {
    if (!value) {
        if (required) throw client_error("Ngày tháng là bắt buộc")
        return null
    }

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        throw client_error("Ngày tháng không hợp lệ")
    }

    return date
}

module.exports = { parse_date }