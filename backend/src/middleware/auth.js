const { randomBytes } = require ("node:crypto")
const { collection } = require ("../database")
const { is_admin } = require ("../services/auth.service")
const { safe_user } = require ("../utils/passwords")

const sessions = new Map ()
const SESSION_TTL = 8 * 60 * 60 * 1000

function create_session (user) {
    const token = randomBytes (32).toString ("hex")
    sessions.set (token, { user, expires_at: Date.now () + SESSION_TTL })
    return token
}

function end_session (req) {
    const token = req.get ("authorization")?.replace (/^Bearer\s+/i, "")
    if (token) sessions.delete (token)
}

function require_auth (...roles) {
    return async (req, res, next) => {
        const token = req.get ("authorization")?.replace (/^Bearer\s+/i, "")
        const session = token && sessions.get (token)

        if (!session || session.expires_at <= Date.now ()) {
            if (token) sessions.delete (token)
            return res.status (401).json ({ message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn" })
        }

        const is_reader = session.user.role === "reader"
        const account = await collection (is_reader ? "doc_gia" : "nhan_vien").findOne ({ _id: session.user._id })

        if (!account) {
            sessions.delete (token)
            return res.status (401).json ({ message: "Tài khoản không còn hoạt động" })
        }

        const role = is_reader ? "reader" : is_admin (account) ? "admin" : "employee"
        session.user = safe_user (account, role)

        if (roles.length && !roles.includes (role)) {
            return res.status (403).json ({ message: "Bạn không có quyền thực hiện thao tác này" })
        }

        req.user = session.user
        next ()
    }
}

module.exports = { create_session, end_session, require_auth }
