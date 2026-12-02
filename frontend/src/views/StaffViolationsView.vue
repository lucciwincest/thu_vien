<script setup>
    import { computed, onMounted, ref } from "vue"
    import { api } from "../api"
    import { formatDate, violationStatusLabels, violationTypeLabels } from "../utils/format"

    const violations = ref ([])
    const loans = ref ([])
    const filter = ref ("")
    const type_filter = ref ("")
    const show_form = ref (false)
    const selected_loan_id = ref ("")
    const form = ref ({ loai_vi_pham: "qua_han", ngay_vi_pham: new Date ().toLocaleDateString ("sv-SE"), mo_ta: "" })
    const today = new Date ().toLocaleDateString ("sv-SE")
    const error = ref ("")
    const loading = ref (true)
    const selected_loan = computed (() => loans.value.find (loan => loan._id === selected_loan_id.value))
    const visible_violations = computed (() => violations.value.filter (item =>
        (!filter.value || item.tinh_trang === filter.value) &&
        (!type_filter.value || item.loai_vi_pham === type_filter.value)
    ))

    async function load () {
        loading.value = true
        error.value = ""
        try {
            const [violation_data, loan_data] = await Promise.all ([api.get ("/staff/violations"), api.get ("/staff/loans")])
            violations.value = violation_data
            loans.value = loan_data
        } catch (load_error) {
            error.value = load_error.message
        } finally {
            loading.value = false
        }
    }

    async function create () {
        if (!selected_loan.value) return
        if (form.value.loai_vi_pham === "mat_sach" && !window.confirm ("Xác nhận ghi nhận mất sách và khóa cuốn sách này khỏi cho mượn?")) return
        error.value = ""
        try {
            await api.post ("/staff/violations", {
                ma_doc_gia: selected_loan.value.ma_doc_gia,
                loan_id: selected_loan.value._id,
                loai_vi_pham: form.value.loai_vi_pham,
                ngay_vi_pham: form.value.ngay_vi_pham,
                mo_ta: form.value.mo_ta
            })
            show_form.value = false
            selected_loan_id.value = ""
            form.value.mo_ta = ""
            await load ()
        } catch (create_error) {
            error.value = create_error.message
        }
    }

    async function resolve (item) {
        error.value = ""
        try {
            await api.put (`/staff/violations/${item._id}/resolve`)
            await load ()
        } catch (resolve_error) {
            error.value = resolve_error.message
        }
    }

    onMounted (load)
</script>

<template>
    <section class="mx-auto max-w-7xl px-5 py-8 sm:py-10">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div><p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">QUẢN LÝ SỰ VIỆC</p><h1 class="mt-2 text-3xl font-bold">Vi phạm</h1></div>
            <button class="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950" @click="show_form = !show_form">{{ show_form ? "Đóng biểu mẫu" : "＋ Ghi nhận vi phạm" }}</button>
        </div>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <form v-if="show_form" class="mt-6 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-2" @submit.prevent="create">
            <label class="grid gap-2 text-sm text-slate-300">Phiếu mượn
                <select v-model="selected_loan_id" required class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
                    <option value="" disabled>Chọn phiếu liên quan</option>
                    <option v-for="loan in loans" :key="loan._id" :value="loan._id">{{ loan.ma_phieu }} · {{ loan.doc_gia?.ho_ten }} · {{ loan.sach?.ten_sach }}</option>
                </select>
            </label>
            <label class="grid gap-2 text-sm text-slate-300">Loại vi phạm<select v-model="form.loai_vi_pham" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"><option value="qua_han">Quá hạn</option><option value="mat_sach">Mất sách</option></select></label>
            <label class="grid gap-2 text-sm text-slate-300">Ngày vi phạm<input v-model="form.ngay_vi_pham" required type="date" :max="today" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></label>
            <label class="grid gap-2 text-sm text-slate-300 md:col-span-2">Mô tả<textarea v-model.trim="form.mo_ta" required rows="3" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></textarea></label>
            <div class="md:col-span-2"><button class="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950">Lưu vi phạm</button></div>
        </form>
        <div class="mt-6 flex gap-2">
            <button v-for="item in [{ value: '', label: 'Tất cả' }, ...Object.entries (violationStatusLabels).map (([value, label]) => ({ value, label }))]" :key="item.value" class="rounded-full border px-4 py-2 text-sm" :class="filter === item.value ? 'border-cyan-300 bg-cyan-300/10 text-cyan-200' : 'border-slate-700 text-slate-400'" @click="filter = item.value">{{ item.label }}</button>
        </div>
        <div class="mt-3 flex gap-2">
            <button v-for="item in [{ value: '', label: 'Mọi loại' }, ...Object.entries (violationTypeLabels).map (([value, label]) => ({ value, label }))]" :key="item.value" class="rounded-full border px-4 py-2 text-sm" :class="type_filter === item.value ? 'border-violet-300 bg-violet-300/10 text-violet-200' : 'border-slate-700 text-slate-400'" @click="type_filter = item.value">{{ item.label }}</button>
        </div>
        <p v-if="loading" class="py-12 text-center text-slate-400">Đang tải vi phạm...</p>
        <div v-else-if="visible_violations.length" class="mt-5 grid gap-4">
            <article v-for="item in visible_violations" :key="item._id" class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <div class="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div class="flex flex-wrap items-center gap-2"><span class="rounded-full bg-amber-400/10 px-3 py-1 text-sm text-amber-200">{{ violationTypeLabels[item.loai_vi_pham] }}</span><span class="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{{ violationStatusLabels[item.tinh_trang] }}</span></div>
                        <h2 class="mt-3 font-semibold">{{ item.doc_gia?.ho_ten || "Độc giả" }} <span class="font-normal text-slate-500">· Phiếu {{ item.ma_phieu }}</span></h2>
                        <p class="mt-1 text-sm text-slate-500">Ghi nhận {{ formatDate (item.ngay_vi_pham) }}<span v-if="item.ngay_xu_ly"> · Xử lý {{ formatDate (item.ngay_xu_ly) }}</span></p>
                        <p class="mt-3 text-sm leading-6 text-slate-300">{{ item.mo_ta }}</p>
                    </div>
                    <button v-if="item.tinh_trang === 'chua_xu_ly'" class="rounded-lg border border-emerald-800 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-950" @click="resolve (item)">Đánh dấu đã xử lý</button>
                </div>
            </article>
        </div>
        <div v-else-if="!loading" class="mt-5 rounded-2xl border border-dashed border-slate-700 py-14 text-center text-slate-400">Chưa có vi phạm phù hợp.</div>
    </section>
</template>
