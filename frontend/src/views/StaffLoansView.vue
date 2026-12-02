<script setup>
    import { computed, onMounted, ref } from "vue"
    import { api } from "../api"
    import { copyStatusLabels, formatDate, loanStatusLabels } from "../utils/format"

    const loans = ref ([])
    const query = ref ("")
    const status = ref ("")
    const error = ref ("")
    const loading = ref (true)
    const saving_id = ref ("")
    const due_dates = ref ({})
    const return_conditions = ref ({})
    const filtered = computed (() => loans.value.filter (loan => {
        const text = `${loan.ma_phieu} ${loan.doc_gia?.ho_ten || ""} ${loan.sach?.ten_sach || ""}`.toLocaleLowerCase ()
        return text.includes (query.value.trim ().toLocaleLowerCase ()) && (!status.value || loan.tinh_trang === status.value)
    }))

    function default_due_date () {
        const date = new Date ()
        date.setDate (date.getDate () + 15)
        return date.toLocaleDateString ("sv-SE")
    }

    async function load () {
        loading.value = true
        error.value = ""
        try {
            loans.value = await api.get ("/staff/loans")
            for (const loan of loans.value) {
                due_dates.value[loan._id] ||= default_due_date ()
                return_conditions.value[loan._id] ||= "san_sang"
            }
        } catch (load_error) {
            error.value = load_error.message
        } finally {
            loading.value = false
        }
    }

    async function update_loan (loan, action) {
        error.value = ""
        saving_id.value = loan._id
        try {
            if (action === "approve") {
                await api.put (`/staff/loans/${loan._id}/approve`, { han_tra: due_dates.value[loan._id] })
            } else if (action === "cancel") {
                if (!window.confirm (`Hủy phiếu ${loan.ma_phieu}?`)) return
                await api.put (`/staff/loans/${loan._id}/cancel`)
            } else {
                await api.put (`/staff/loans/${loan._id}/return`, { tinh_trang_cuon_sach: return_conditions.value[loan._id] })
            }
            await load ()
        } catch (action_error) {
            error.value = action_error.message
        } finally {
            saving_id.value = ""
        }
    }

    onMounted (load)
</script>

<template>
    <section class="mx-auto max-w-7xl px-5 py-8 sm:py-10">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">VẬN HÀNH</p>
        <h1 class="mt-2 text-3xl font-bold">Phiếu mượn</h1>
        <p class="mt-2 text-slate-400">Hạn giữ chỗ quá 3 ngày sẽ tự động được hủy khi danh sách được mở.</p>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <div class="mt-6 flex flex-col gap-3 sm:flex-row">
            <input v-model="query" type="search" placeholder="Tìm mã phiếu, độc giả, tên sách..." class="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3">
            <select v-model="status" class="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3"><option value="">Tất cả trạng thái</option><option v-for="(label, key) in loanStatusLabels" :key="key" :value="key">{{ label }}</option></select>
        </div>
        <p v-if="loading" class="py-12 text-center text-slate-400">Đang tải phiếu...</p>
        <div v-else class="mt-5 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
            <table class="w-full min-w-[1050px] text-left text-sm">
                <thead class="bg-slate-800/80 text-xs uppercase tracking-wide text-slate-400"><tr><th class="p-4">Phiếu / độc giả</th><th class="p-4">Sách</th><th class="p-4">Ngày tạo / giữ đến</th><th class="p-4">Mượn / hạn trả</th><th class="p-4">Trạng thái</th><th class="p-4">Thao tác</th></tr></thead>
                <tbody>
                    <tr v-for="loan in filtered" :key="loan._id" class="border-t border-slate-800 align-top">
                        <td class="p-4"><p class="font-mono text-cyan-300">{{ loan.ma_phieu }}</p><p class="mt-2">{{ loan.doc_gia?.ho_ten || "—" }}</p><p class="text-xs text-slate-500">{{ loan.doc_gia?.dien_thoai }}</p></td>
                        <td class="p-4"><p>{{ loan.sach?.ten_sach || "—" }}</p><p class="mt-1 text-xs text-slate-500">Cuốn {{ String (loan.ma_cuon_sach).slice (-8) }}</p></td>
                        <td class="p-4">{{ formatDate (loan.ngay_tao) }}<p class="mt-1 text-xs text-slate-500">Giữ đến {{ formatDate (loan.han_giu_cho) }}</p></td>
                        <td class="p-4">
                            <template v-if="loan.tinh_trang === 'cho_duyet'"><label class="text-xs text-slate-500">Hạn trả</label><input v-model="due_dates[loan._id]" type="date" :min="default_due_date ()" class="mt-1 block rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5"></template>
                            <template v-else>{{ formatDate (loan.ngay_muon) }}<p class="mt-1 text-xs text-slate-500">Hạn {{ formatDate (loan.han_tra) }}</p><p v-if="loan.ngay_tra" class="mt-1 text-xs text-slate-500">Đã trả {{ formatDate (loan.ngay_tra) }}</p></template>
                        </td>
                        <td class="p-4"><span class="rounded-full bg-slate-800 px-3 py-1 text-xs">{{ loanStatusLabels[loan.tinh_trang] }}</span></td>
                        <td class="p-4">
                            <div v-if="loan.tinh_trang === 'cho_duyet'" class="flex flex-wrap gap-2">
                                <button :disabled="saving_id === loan._id" class="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50" @click="update_loan (loan, 'approve')">Duyệt giao sách</button>
                                <button :disabled="saving_id === loan._id" class="rounded-lg border border-rose-900 px-3 py-2 text-xs text-rose-300 disabled:opacity-50" @click="update_loan (loan, 'cancel')">Hủy</button>
                            </div>
                            <div v-else-if="loan.tinh_trang === 'da_duyet'" class="flex items-center gap-2">
                                <select v-model="return_conditions[loan._id]" class="max-w-36 rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs">
                                    <option value="san_sang">{{ copyStatusLabels.san_sang }}</option><option value="dang_bao_tri">{{ copyStatusLabels.dang_bao_tri }}</option><option value="hong_mat">{{ copyStatusLabels.hong_mat }}</option>
                                </select>
                                <button :disabled="saving_id === loan._id" class="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold disabled:opacity-50" @click="update_loan (loan, 'return')">Xác nhận trả</button>
                            </div>
                            <span v-else class="text-slate-600">—</span>
                        </td>
                    </tr>
                    <tr v-if="!filtered.length"><td colspan="6" class="p-10 text-center text-slate-500">Không có phiếu phù hợp.</td></tr>
                </tbody>
            </table>
        </div>
    </section>
</template>
