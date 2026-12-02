const { randomBytes, timingSafeEqual } = require ("node:crypto")
const { promisify } = require ("node:util")

const scrypt = promisify (require ("node:crypto").scrypt)

async function hash_password (password) {
    const salt = randomBytes (16).toString ("hex")
    const hash = (await scrypt (password, salt, 64)).toString ("hex")
    return `scrypt$${salt}$${hash}`
}

async function verify_password (password, stored) {
    if (typeof stored !== "string") return false
    if (!stored.startsWith ("scrypt$")) return false
    const [, salt, encoded_hash] = stored.split ("$")
    if (!salt || !encoded_hash) return false
    const actual_hash = await scrypt (password, salt, 64)
    const expected_hash = Buffer.from (encoded_hash, "hex")
    return actual_hash.length === expected_hash.length && timingSafeEqual (actual_hash, expected_hash)
}

function safe_user (record, role) {
    const { password_hash, mat_khau, password, ...user } = record
    return { ...user, role }
}

module.exports = { hash_password, verify_password, safe_user }
