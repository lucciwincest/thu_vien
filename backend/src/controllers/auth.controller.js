const auth_service = require ("../services/auth.service")
const sessions = require ("../middleware/auth")

async function register (req, res) {
    const user = await auth_service.register_reader (req.body)
    res.status (201).json ({ user, token: sessions.create_session (user) })
}

async function login (req, res) {
    const user = await auth_service.login (req.body?.username, req.body?.password)
    if (!user) return res.status (401).json ({ message: "Tên đăng nhập hoặc mật khẩu không chính xác" })
    res.json ({ user, token: sessions.create_session (user) })
}

function logout (req, res) {
    sessions.end_session (req)
    res.json ({ success: true })
}

function current_user (req, res) {
    res.json (req.user)
}

module.exports = { register, login, logout, current_user }
