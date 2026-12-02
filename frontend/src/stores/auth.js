import { defineStore } from "pinia"
import { ref } from "vue"
import { api } from "../api"

const TOKEN_KEY = "library_token"

export const useAuthStore = defineStore ("auth", () => {
    const user = ref (null)
    const initialized = ref (false)

    async function initialize () {
        if (initialized.value) return
        initialized.value = true
        if (!localStorage.getItem (TOKEN_KEY)) return
        try {
            user.value = await api.get ("/auth/me")
        } catch (error) {
            if (error.status === 401) {
                localStorage.removeItem (TOKEN_KEY)
                user.value = null
                return
            }
            initialized.value = false
            throw error
        }
    }

    async function login (credentials) {
        const result = await api.post ("/auth/login", credentials)
        localStorage.setItem (TOKEN_KEY, result.token)
        user.value = result.user
        initialized.value = true
    }

    async function register (details) {
        const result = await api.post ("/auth/register", details)
        localStorage.setItem (TOKEN_KEY, result.token)
        user.value = result.user
        initialized.value = true
    }

    function clear_session () {
        localStorage.removeItem (TOKEN_KEY)
        user.value = null
        initialized.value = true
    }

    async function logout () {
        try {
            if (user.value) await api.post ("/auth/logout")
        } finally {
            clear_session ()
        }
    }

    return { user, initialized, initialize, login, register, clear_session, logout }
})
