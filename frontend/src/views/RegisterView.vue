<script setup>
    import { ref } from "vue"
    import { useRoute, useRouter } from "vue-router"
    import { useAuthStore } from "../stores/auth"

    const auth = useAuthStore ()
    const route = useRoute ()
    const router = useRouter ()
    const form = ref ({ username: "", password: "", ho_ten: "", ngay_sinh: "", phai: "", dia_chi: "", dien_thoai: "" })
    const error = ref ("")
    const submitting = ref (false)

    async function submit () {
        error.value = ""
        submitting.value = true
        try {
            await auth.register (form.value)
            await router.push (typeof route.query.redirect === "string" ? route.query.redirect : "/reader")
        } catch (register_error) {
            error.value = register_error.message
        } finally {
            submitting.value = false
        }
    }
</script>

<template>
    <main class="grid min-h-[75vh] place-items-center px-5 py-12">
        <form class="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl" @submit.prevent="submit">
            <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">Tài khoản độc giả</p>
            <h1 class="mt-3 text-3xl font-bold">Đăng ký thành viên</h1>
            <p class="mt-2 text-sm text-slate-400">Thông tin của bạn được dùng để quản lý phiếu mượn trong thư viện.</p>
            <div class="mt-7 grid gap-4 sm:grid-cols-2">
                <label class="grid gap-2 text-sm text-slate-300">Tên đăng nhập<input v-model.trim="form.username" required minlength="3" autocomplete="username" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
                <label class="grid gap-2 text-sm text-slate-300">Mật khẩu (ít nhất 8 ký tự)<input v-model="form.password" required minlength="8" type="password" autocomplete="new-password" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
                <label class="grid gap-2 text-sm text-slate-300">Họ và tên<input v-model.trim="form.ho_ten" required class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
                <label class="grid gap-2 text-sm text-slate-300">Ngày sinh<input v-model="form.ngay_sinh" required type="date" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
                <label class="grid gap-2 text-sm text-slate-300">Giới tính<select v-model="form.phai" required class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"><option value="" disabled>Chọn giới tính</option><option value="nam">Nam</option><option value="nu">Nữ</option><option value="khac">Khác</option></select></label>
                <label class="grid gap-2 text-sm text-slate-300">Số điện thoại<input v-model.trim="form.dien_thoai" required type="tel" autocomplete="tel" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
                <label class="grid gap-2 text-sm text-slate-300 sm:col-span-2">Địa chỉ<input v-model.trim="form.dia_chi" required autocomplete="street-address" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
            </div>
            <p v-if="error" role="alert" class="mt-4 text-sm text-rose-300">{{ error }}</p>
            <div class="mt-6 flex flex-wrap items-center justify-between gap-4">
                <RouterLink to="/login" class="text-sm text-cyan-300 hover:text-cyan-200">Đã có tài khoản? Đăng nhập</RouterLink>
                <button :disabled="submitting" class="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50">{{ submitting ? "Đang tạo..." : "Tạo tài khoản" }}</button>
            </div>
        </form>
    </main>
</template>
