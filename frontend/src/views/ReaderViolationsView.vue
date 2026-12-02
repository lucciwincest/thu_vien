<script setup>
    import { onMounted, ref } from "vue"
    import { api } from "../api"
    import { formatDate, violationStatusLabels, violationTypeLabels } from "../utils/format"

    const violations = ref ([])
    const error = ref ("")
    onMounted (async () => {
        try {
            violations.value = await api.get ("/reader/violations")
        } catch (load_error) {
            error.value = load_error.message
        }
    })
</script>

<template>
    <section class="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">LỊCH SỬ TÀI KHOẢN</p>
        <h1 class="mt-2 text-3xl font-bold">Vi phạm</h1>
        <p class="mt-2 text-slate-400">Lịch sử này chỉ có thể được cập nhật bởi nhân viên thư viện.</p>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <div v-else-if="violations.length" class="mt-6 grid gap-4">
            <article v-for="item in violations" :key="item._id" class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div><span class="rounded-full bg-amber-400/10 px-3 py-1 text-sm text-amber-200">{{ violationTypeLabels[item.loai_vi_pham] }}</span><p class="mt-3 text-sm text-slate-400">Phiếu {{ item.ma_phieu }} · {{ formatDate (item.ngay_vi_pham) }}</p></div>
                    <span class="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{{ violationStatusLabels[item.tinh_trang] }}</span>
                </div>
                <p class="mt-4 leading-6 text-slate-300">{{ item.mo_ta }}</p>
                <p v-if="item.ngay_xu_ly" class="mt-3 text-xs text-slate-500">Xử lý ngày {{ formatDate (item.ngay_xu_ly) }}</p>
            </article>
        </div>
        <div v-else class="mt-6 rounded-2xl border border-dashed border-slate-700 py-14 text-center text-slate-400">Bạn chưa có vi phạm nào được ghi nhận.</div>
    </section>
</template>
