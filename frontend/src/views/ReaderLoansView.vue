<script setup>
    import { computed, onMounted, ref } from "vue"
    import { api } from "../api"
    import { formatDate, loanStatusLabels } from "../utils/format"

    const loans = ref ([])
    const filter = ref ("all")
    const error = ref ("")
    const loading = ref (true)
    const filtered_loans = computed (() => filter.value === "all" ? loans.value : loans.value.filter (loan => loan.tinh_trang === filter.value))

    async function load () {
        loading.value = true
        error.value = ""
        try {
            loans.value = await api.get ("/reader/loans")
        } catch (load_error) {
            error.value = load_error.message
        } finally {
            loading.value = false
        }
    }

    async function cancel (loan) {
        if (!window.confirm (`Hủy yêu cầu ${loan.ma_phieu}?`)) return
        error.value = ""
        try {
            await api.put (`/reader/loans/${loan._id}/cancel`)
            await load ()
        } catch (cancel_error) {
            error.value = cancel_error.message
        }
    }

    onMounted (load)
</script>

<template>
    <section class="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">LỊCH SỬ CỦA BẠN</p>
        <h1 class="mt-2 text-3xl font-bold">Phiếu mượn</h1>
        <p class="mt-2 text-slate-400">Theo dõi yêu cầu giữ sách, hạn trả và lịch sử mượn.</p>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <div class="mt-6 flex flex-wrap gap-2">
            <button v-for="item in [{ value: 'all', label: 'Tất cả' }, ...Object.entries (loanStatusLabels).map (([value, label]) => ({ value, label }))]" :key="item.value" class="rounded-full border px-4 py-2 text-sm" :class="filter === item.value ? 'border-cyan-300 bg-cyan-300/10 text-cyan-200' : 'border-slate-700 text-slate-400'" @click="filter = item.value">{{ item.label }}</button>
        </div>
        <p v-if="loading" class="py-12 text-center text-slate-400">Đang tải phiếu mượn...</p>
        <div v-else-if="filtered_loans.length" class="mt-5 grid gap-4">
            <article v-for="loan in filtered_loans" :key="loan._id" class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div class="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p class="font-mono text-sm text-cyan-300">{{ loan.ma_phieu }}</p>
                        <h2 class="mt-2 text-xl font-semibold">{{ loan.sach?.ten_sach || "Đầu sách không còn tồn tại" }}</h2>
                        <p class="mt-1 text-sm text-slate-400">Cuốn {{ String (loan.ma_cuon_sach).slice (-8) }}</p>
                    </div>
                    <span class="rounded-full bg-slate-800 px-3 py-1.5 text-sm text-slate-300">{{ loanStatusLabels[loan.tinh_trang] }}</span>
                </div>
                <dl class="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                    <div><dt class="text-slate-500">Ngày tạo</dt><dd class="mt-1">{{ formatDate (loan.ngay_tao) }}</dd></div>
                    <div><dt class="text-slate-500">Hạn giữ chỗ</dt><dd class="mt-1">{{ formatDate (loan.han_giu_cho) }}</dd></div>
                    <div><dt class="text-slate-500">Ngày mượn</dt><dd class="mt-1">{{ formatDate (loan.ngay_muon) }}</dd></div>
                    <div><dt class="text-slate-500">Hạn trả</dt><dd class="mt-1">{{ formatDate (loan.han_tra) }}</dd></div>
                    <div><dt class="text-slate-500">Ngày trả</dt><dd class="mt-1">{{ formatDate (loan.ngay_tra) }}</dd></div>
                </dl>
                <button v-if="loan.tinh_trang === 'cho_duyet'" class="mt-4 rounded-lg border border-rose-900 px-3 py-2 text-sm text-rose-300 hover:bg-rose-950" @click="cancel (loan)">Hủy yêu cầu</button>
            </article>
        </div>
        <div v-else class="mt-5 rounded-2xl border border-dashed border-slate-700 py-14 text-center text-slate-400">Không có phiếu mượn trong mục này.</div>
    </section>
</template>
