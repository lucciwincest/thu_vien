<script setup>
    import { onMounted, ref } from "vue"
    import { api } from "../api"
    import { useAuthStore } from "../stores/auth"
    import { formatDate, loanStatusLabels } from "../utils/format"

    const auth = useAuthStore ()
    const dashboard = ref (null)
    const error = ref ("")
    onMounted (async () => {
        try {
            dashboard.value = await api.get ("/reader/dashboard")
        } catch (load_error) {
            error.value = load_error.message
        }
    })
</script>

<template>
    <section class="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">TỔNG QUAN</p>
        <h1 class="mt-2 text-3xl font-bold">Chào {{ auth.user?.ho_ten || "bạn" }}</h1>
        <p class="mt-2 text-slate-400">Theo dõi những cuốn sách và hoạt động gần đây của bạn.</p>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <div v-if="dashboard" class="mt-8 grid gap-4 sm:grid-cols-3">
            <article class="rounded-2xl border border-slate-800 bg-slate-900 p-5"><p class="text-sm text-slate-400">Tổng phiếu mượn</p><strong class="mt-3 block text-3xl">{{ dashboard.total_loans }}</strong></article>
            <article class="rounded-2xl border border-amber-900/70 bg-amber-950/30 p-5"><p class="text-sm text-amber-200">Sách quá hạn</p><strong class="mt-3 block text-3xl">{{ dashboard.overdue_loans }}</strong></article>
            <article class="rounded-2xl border border-rose-900/70 bg-rose-950/30 p-5"><p class="text-sm text-rose-200">Vi phạm chưa xử lý</p><strong class="mt-3 block text-3xl">{{ dashboard.unresolved_violations }}</strong></article>
        </div>
        <section v-if="dashboard" class="mt-8 rounded-2xl border border-slate-800 bg-slate-900">
            <div class="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                <h2 class="font-semibold">Phiếu mượn gần đây</h2>
                <RouterLink to="/reader/loans" class="text-sm text-cyan-300 hover:text-cyan-200">Xem tất cả →</RouterLink>
            </div>
            <div v-if="dashboard.recent_loans.length" class="divide-y divide-slate-800">
                <div v-for="loan in dashboard.recent_loans" :key="loan._id" class="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div><p class="font-mono text-sm">{{ loan.ma_phieu }}</p><p class="mt-1 text-xs text-slate-500">Tạo ngày {{ formatDate (loan.ngay_tao) }}</p></div>
                    <span class="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">{{ loanStatusLabels[loan.tinh_trang] }}</span>
                </div>
            </div>
            <p v-else class="px-5 py-8 text-sm text-slate-400">Bạn chưa có phiếu mượn nào. <RouterLink to="/" class="text-cyan-300">Khám phá sách</RouterLink></p>
        </section>
        <div class="mt-8 flex flex-wrap gap-3">
            <RouterLink to="/" class="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950">Tìm sách</RouterLink>
            <RouterLink to="/reader/profile" class="rounded-xl border border-slate-700 px-4 py-3 text-slate-200 hover:bg-slate-900">Cập nhật hồ sơ</RouterLink>
        </div>
    </section>
</template>
