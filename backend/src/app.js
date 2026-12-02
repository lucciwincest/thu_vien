const express = require ("express")
const cors = require ("cors")
const api_routes = require ("./routes/api.route")

const app = express ()

app.use (cors ({
    origin: process.env.FRONTEND_ORIGIN?.split (",").map (origin => origin.trim ()) || true
}))
app.use (express.json ())

app.get ("/", (req, res) => {
    res.json ({ message: "Library API", status: "ok" })
})

app.use ("/library", api_routes)

app.use ((req, res) => {
    res.status (404).json ({ message: "Không tìm thấy API" })
})

app.use ((error, req, res, next) => {
    const status = error.code === 11000 ? 409 : error.status || 500

    if (status >= 500) console.error (error)

    res.status (status).json ({
        message: status === 409 ? "Dữ liệu đã tồn tại" : status >= 500 ? "Đã xảy ra lỗi hệ thống" : error.message
    })
})

module.exports = app
