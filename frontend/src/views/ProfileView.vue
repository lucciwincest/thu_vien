<script setup>
    import { ref } from "vue"
    import { useAuthStore } from "../stores/auth"
    import { api } from "../api"

    const auth = useAuthStore ()
    const form = ref ({
        ho_ten: auth.user?.ho_ten || "",
        ngay_sinh: auth.user?.ngay_sinh ? new Date (auth.user.ngay_sinh).toISOString ().slice (0, 10) : "",
        phai: auth.user?.phai || "",
        dia_chi: auth.user?.dia_chi || "",
        dien_thoai: auth.user?.dien_thoai || ""
    })
    const error = ref ("")
    const saved = ref (false)
    const saving = ref (false)

    async function save () {
        saving.value = true
        error.value = ""
        saved.value = false
        try {
            auth.user = await api.put ("/reader/profile", form.value)
            saved.value = true
        } catch (save_error) {
            error.value = save_error.message
        } finally {
            saving.value = false
        }
    }
</script>

<template>
    <section class="mx-auto max-w-3xl px-5 py-8 sm:py-10">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">TÀI KHOẢN</p>
        <h1 class="mt-2 text-3xl font-bold">Hồ sơ cá nhân</h1>
        <p class="mt-2 text-slate-400">Tên đăng nhập <strong class="text-slate-200">{{ auth.user?.username }}</strong> không thể thay đổi.</p>
        <form class="mt-7 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:grid-cols-2" @submit.prevent="save">
            <label class="grid gap-2 text-sm text-slate-300">Họ và tên<input v-model.trim="form.ho_ten" required class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
            <label class="grid gap-2 text-sm text-slate-300">Ngày sinh<input v-model="form.ngay_sinh" type="date" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
            <label class="grid gap-2 text-sm text-slate-300">Giới tính<select v-model="form.phai" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"><option value="">Chưa cập nhật</option><option value="nam">Nam</option><option value="nu">Nữ</option><option value="khac">Khác</option></select></label>
            <label class="grid gap-2 text-sm text-slate-300">Số điện thoại<input v-model.trim="form.dien_thoai" type="tel" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
            <label class="grid gap-2 text-sm text-slate-300 sm:col-span-2">Địa chỉ<input v-model.trim="form.dia_chi" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
            <p v-if="error" role="alert" class="text-sm text-rose-300 sm:col-span-2">{{ error }}</p>
            <p v-if="saved" role="status" class="text-sm text-emerald-300 sm:col-span-2">Đã cập nhật hồ sơ.</p>
            <div class="sm:col-span-2"><button :disabled="saving" class="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50">{{ saving ? "Đang lưu..." : "Lưu thay đổi" }}</button></div>
        </form>
    </section>
</template>
