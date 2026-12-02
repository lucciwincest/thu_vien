<script setup>
    import { ref } from "vue"
    import { useRoute, useRouter } from "vue-router"
    import { useAuthStore } from "../stores/auth"

    const auth = useAuthStore ()
    const route = useRoute ()
    const router = useRouter ()
    const username = ref ("")
    const password = ref ("")
    const error = ref ("")
    const submitting = ref (false)

    async function submit () {
        error.value = ""
        submitting.value = true
        try {
            await auth.login ({ username: username.value, password: password.value })
            const fallback = auth.user.role === "reader" ? "/reader" : "/staff"
            await router.push (typeof route.query.redirect === "string" ? route.query.redirect : fallback)
        } catch (login_error) {
            error.value = login_error.message
        } finally {
            submitting.value = false
        }
    }
</script>

<template>
    <main class="grid min-h-[75vh] place-items-center px-5 py-12">
        <form class="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl" @submit.prevent="submit">
            <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">Chào mừng trở lại</p>
            <h1 class="mt-3 text-3xl font-bold">Đăng nhập</h1>
            <p class="mt-2 text-sm text-slate-400">Dành cho độc giả và nhân viên thư viện.</p>
            <p v-if="route.query.error === 'session'" role="alert" class="mt-4 rounded-lg bg-amber-950/60 p-3 text-sm text-amber-200">Chưa thể xác thực phiên đăng nhập. Vui lòng thử lại.</p>
            <p v-if="route.query.error === 'role'" role="alert" class="mt-4 rounded-lg bg-amber-950/60 p-3 text-sm text-amber-200">Vai trò tài khoản không hợp lệ. Hãy liên hệ quản trị viên để kiểm tra tài khoản.</p>
            <label class="mt-7 grid gap-2 text-sm text-slate-300">Tên đăng nhập
                <input v-model.trim="username" required autocomplete="username" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
            </label>
            <label class="mt-4 grid gap-2 text-sm text-slate-300">Mật khẩu
                <input v-model="password" required type="password" autocomplete="current-password" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
            </label>
            <p v-if="error" role="alert" class="mt-4 text-sm text-rose-300">{{ error }}</p>
            <button :disabled="submitting" class="mt-6 w-full rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{{ submitting ? "Đang đăng nhập..." : "Đăng nhập" }}</button>
            <p class="mt-5 text-center text-sm text-slate-400">Chưa có tài khoản?
                <RouterLink to="/register" class="font-medium text-cyan-300 hover:text-cyan-200">Đăng ký độc giả</RouterLink>
            </p>
        </form>
    </main>
</template>
