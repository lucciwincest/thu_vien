<script setup>
    import { onMounted, ref } from "vue"
    import { api } from "../api"

    const stats = ref (null)
    const error = ref ("")
    onMounted (async () => {
        try {
            stats.value = await api.get ("/staff/dashboard")
        } catch (load_error) {
            error.value = load_error.message
        }
    })
    const cards = [
        { key: "books", label: "Đầu sách" },
        { key: "available_copies", label: "Cuốn sẵn sàng" },
        { key: "pending_loans", label: "Chờ duyệt" },
        { key: "overdue_loans", label: "Đang quá hạn" },
        { key: "unresolved_violations", label: "Vi phạm chưa xử lý" }
    ]
</script>

<template>
    <section class="mx-auto max-w-7xl px-5 py-8 sm:py-10">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">ĐIỀU HÀNH THƯ VIỆN</p>
        <h1 class="mt-2 text-3xl font-bold">Tổng quan</h1>
        <p class="mt-2 text-slate-400">Tình hình hoạt động và các việc cần xử lý.</p>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <div v-if="stats" class="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <article v-for="card in cards" :key="card.key" class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p class="text-sm text-slate-400">{{ card.label }}</p><strong class="mt-4 block text-3xl">{{ stats[card.key] }}</strong>
            </article>
        </div>
        <div class="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RouterLink to="/staff/loans" class="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-cyan-700"><span class="text-2xl text-cyan-300">↔</span><h2 class="mt-4 font-semibold">Xử lý mượn – trả</h2><p class="mt-2 text-sm text-slate-400">Duyệt yêu cầu, ghi nhận trả sách và theo dõi hạn trả.</p></RouterLink>
            <RouterLink to="/staff/violations" class="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-cyan-700"><span class="text-2xl text-amber-300">!</span><h2 class="mt-4 font-semibold">Quản lý vi phạm</h2><p class="mt-2 text-sm text-slate-400">Theo dõi và xử lý các trường hợp vi phạm.</p></RouterLink>
            <RouterLink to="/staff/books" class="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-cyan-700"><span class="text-2xl text-emerald-300">▤</span><h2 class="mt-4 font-semibold">Quản lý danh mục</h2><p class="mt-2 text-sm text-slate-400">Cập nhật đầu sách, cuốn sách và nhà xuất bản.</p></RouterLink>
        </div>
    </section>
</template>
