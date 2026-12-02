import axios from "axios"

const API_ROOT = import.meta.env.VITE_API_URL || "/library"

export const api = axios.create ({
    baseURL: API_ROOT
})

api.interceptors.request.use (config => {
    const token = localStorage.getItem ("library_token")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

api.interceptors.response.use (
    response => response.data,
    error => {
        const request_error = new Error (
            error.response?.data?.message ||
            (error.response ? "Không thể hoàn thành yêu cầu" : error.message)
        )
        request_error.status = error.response?.status
        return Promise.reject (request_error)
    }
)
