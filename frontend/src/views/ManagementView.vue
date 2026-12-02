<script setup>
    import { computed, onMounted, ref, watch } from "vue"
    import { api } from "../api"

    const props = defineProps ({ resource: { type: String, required: true } })
    const definitions = {
        publishers: {
            title: "Nhà xuất bản", endpoint: "/staff/publishers", searchable: "ten_nxb",
            fields: [
                { key: "ten_nxb", label: "Tên nhà xuất bản", required: true },
                { key: "dia_chi", label: "Địa chỉ" },
                { key: "dien_thoai", label: "Điện thoại", type: "tel" },
                { key: "email", label: "Email", type: "email" }
            ]
        },
        books: {
            title: "Đầu sách", endpoint: "/staff/books", searchable: ["ten_sach", "tac_gia"],
            fields: [
                { key: "ten_sach", label: "Tên sách", required: true },
                { key: "tac_gia", label: "Tác giả", required: true },
                { key: "ma_nxb", label: "Nhà xuất bản", options: "/staff/publishers", option_label: "ten_nxb", required: true },
                { key: "nam_xuat_ban", label: "Năm xuất bản", type: "number", required: true },
                { key: "so_trang", label: "Số trang", type: "number", required: true },
                { key: "don_gia", label: "Đơn giá (VNĐ)", type: "number", min: 0, step: "any", required: true },
                { key: "the_loai", label: "Thể loại" },
                { key: "mo_ta", label: "Mô tả", type: "textarea" }
            ]
        },
        copies: {
            title: "Cuốn sách", endpoint: "/staff/copies", searchable: "ma_sach",
            fields: [
                { key: "ma_sach", label: "Đầu sách", options: "/staff/books", option_label: "ten_sach", required: true, create_only: true },
                { key: "tinh_trang", label: "Tình trạng", required: true, choices: [
                    { value: "san_sang", label: "Sẵn sàng" },
                    { value: "khong_san_sang", label: "Đang giữ / cho mượn" },
                    { value: "dang_bao_tri", label: "Đang bảo trì" },
                    { value: "hong_mat", label: "Hỏng / mất" }
                ] }
            ]
        },
        readers: {
            title: "Độc giả", endpoint: "/staff/readers", searchable: "ho_ten",
            fields: [
                { key: "username", label: "Tên đăng nhập", read_only: true },
                { key: "ho_ten", label: "Họ tên", required: true },
                { key: "ngay_sinh", label: "Ngày sinh", type: "date" },
                { key: "phai", label: "Giới tính", choices: [
                    { value: "nam", label: "Nam" }, { value: "nu", label: "Nữ" }, { value: "khac", label: "Khác" }
                ] },
                { key: "dia_chi", label: "Địa chỉ" },
                { key: "dien_thoai", label: "Điện thoại", type: "tel" }
            ]
        },
        employees: {
            title: "Nhân viên", endpoint: "/staff/employees", searchable: "ho_ten",
            fields: [
                { key: "username", label: "Tên đăng nhập", required: true },
                { key: "password", label: "Mật khẩu", type: "password", create_only: true, required: true },
                { key: "ho_ten", label: "Họ tên", required: true },
                { key: "chuc_vu", label: "Chức vụ", required: true, placeholder: "Nhân viên hoặc Quản trị viên" },
                { key: "ngay_sinh", label: "Ngày sinh", type: "date" },
                { key: "phai", label: "Giới tính", choices: [
                    { value: "nam", label: "Nam" }, { value: "nu", label: "Nữ" }, { value: "khac", label: "Khác" }
                ] },
                { key: "dia_chi", label: "Địa chỉ" },
                { key: "dien_thoai", label: "Điện thoại", type: "tel" }
            ]
        }
    }
    const definition = computed (() => definitions[props.resource])
    const rows = ref ([])
    const options = ref ({})
    const query = ref ("")
    const editing_id = ref ("")
    const form = ref ({})
    const error = ref ("")
    const loading = ref (true)
    const saving = ref (false)

    const visible_rows = computed (() => {
        const normalized_query = query.value.trim ().toLocaleLowerCase ()
        if (!normalized_query) return rows.value
        const searchable_fields = Array.isArray (definition.value.searchable)
            ? definition.value.searchable
            : [definition.value.searchable]
        return rows.value.filter (row => {
            return searchable_fields.some (key => {
                const field = definition.value.fields.find (item => item.key === key)
                if (field?.options) {
                    const option = options.value[field.key]?.find (item => String (item.value) === String (row[field.key]))
                    return option?.label.toLocaleLowerCase ().includes (normalized_query)
                }
                return String (row[key] || "").toLocaleLowerCase ().includes (normalized_query)
            })
        })
    })

    function reset_form () {
        editing_id.value = ""
        form.value = Object.fromEntries (definition.value.fields
            .filter (field => !field.read_only && !field.create_only)
            .map (field => [field.key, ""]))
        error.value = ""
    }

    async function load () {
        if (!definition.value) return
        loading.value = true
        error.value = ""
        try {
            const option_fields = definition.value.fields.filter (field => field.options)
            const [items, ...option_data] = await Promise.all ([
                api.get (definition.value.endpoint),
                ...option_fields.map (field => api.get (field.options))
            ])
            rows.value = items
            options.value = Object.fromEntries (option_fields.map ((field, index) => [
                field.key,
                option_data[index].map (option => ({ value: option._id, label: option[field.option_label] }))
            ]))
        } catch (load_error) {
            error.value = load_error.message
        } finally {
            loading.value = false
        }
    }

    function edit (row) {
        editing_id.value = row._id
        error.value = ""
        form.value = Object.fromEntries (definition.value.fields
            .filter (field => !field.create_only)
            .map (field => {
                const value = row[field.key]
                if (field.type === "date" && value) return [field.key, new Date (value).toISOString ().slice (0, 10)]
                return [field.key, value && typeof value === "object" ? value.toString () : value ?? ""]
            }))
    }

    async function save () {
        saving.value = true
        error.value = ""
        try {
            const payload = {}
            for (const field of definition.value.fields) {
                if (field.read_only || (field.create_only && editing_id.value)) continue
                const value = form.value[field.key]
                if (value === undefined) continue
                payload[field.key] = field.type === "number" && value !== "" ? Number (value) : value
            }
            if (editing_id.value) await api.put (`${definition.value.endpoint}/${editing_id.value}`, payload)
            else await api.post (definition.value.endpoint, payload)
            reset_form ()
            await load ()
        } catch (save_error) {
            error.value = save_error.message
        } finally {
            saving.value = false
        }
    }

    async function remove (row) {
        const name = row.ten_sach || row.ten_nxb || row.ho_ten || row.username || row._id
        if (!window.confirm (`Xóa bản ghi "${name}"?`)) return
        error.value = ""
        try {
            await api.delete (`${definition.value.endpoint}/${row._id}`)
            await load ()
        } catch (remove_error) {
            error.value = remove_error.message
        }
    }

    watch (() => props.resource, () => {
        query.value = ""
        reset_form ()
        load ()
    })
    onMounted (() => {
        reset_form ()
        load ()
    })
</script>

<template>
    <section v-if="definition" class="mx-auto max-w-7xl px-5 py-8 sm:py-10">
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div><p class="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">DỮ LIỆU THƯ VIỆN</p><h1 class="mt-2 text-3xl font-bold">Quản lý {{ definition.title.toLocaleLowerCase () }}</h1></div>
            <button v-if="resource !== 'readers'" class="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950" @click="reset_form">＋ Thêm mới</button>
        </div>
        <p v-if="error" role="alert" class="mt-5 rounded-xl bg-rose-950 p-4 text-rose-200">{{ error }}</p>
        <form v-if="resource !== 'readers' || editing_id" class="mt-6 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:grid-cols-2 xl:grid-cols-3" @submit.prevent="save">
            <label v-for="field in definition.fields.filter (item => !item.create_only || !editing_id)" :key="field.key" class="grid gap-2 text-sm text-slate-300" :class="field.type === 'textarea' ? 'sm:col-span-2' : ''">
                {{ field.label }}
                <select v-if="field.choices || field.options" v-model="form[field.key]" :required="field.required" :disabled="field.read_only" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 disabled:opacity-60">
                    <option value="" disabled>Chọn {{ field.label.toLocaleLowerCase () }}</option>
                    <option v-for="choice in field.choices || options[field.key]" :key="choice.value" :value="choice.value" :disabled="resource === 'copies' && !editing_id && choice.value === 'khong_san_sang'">{{ choice.label }}</option>
                </select>
                <textarea v-else-if="field.type === 'textarea'" v-model="form[field.key]" :required="field.required" rows="3" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"></textarea>
                <input v-else v-model="form[field.key]" :required="field.required" :type="field.type || 'text'" :placeholder="field.placeholder" :readonly="field.read_only" :min="field.min ?? (field.type === 'number' ? 1 : undefined)" :step="field.step" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
            </label>
            <div class="flex items-end gap-2">
                <button :disabled="saving" class="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{{ saving ? "Đang lưu..." : editing_id ? "Lưu thay đổi" : "Tạo bản ghi" }}</button>
                <button v-if="editing_id" type="button" class="rounded-xl border border-slate-700 px-4 py-3 text-slate-300" @click="reset_form">Hủy</button>
            </div>
        </form>
        <div class="mt-7 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4">
                <h2 class="font-semibold">{{ definition.title }} <span class="text-sm font-normal text-slate-500">({{ visible_rows.length }})</span></h2>
                <input v-model="query" type="search" :placeholder="`Tìm ${definition.title.toLocaleLowerCase ()}...`" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm sm:w-80">
            </div>
            <p v-if="loading" class="p-8 text-center text-slate-400">Đang tải dữ liệu...</p>
            <div v-else class="overflow-x-auto">
                <table class="w-full min-w-[700px] text-left text-sm">
                    <thead class="bg-slate-800/70 text-xs uppercase tracking-wide text-slate-400"><tr><th class="p-3">Mã</th><th v-for="field in definition.fields.filter (item => (!item.create_only || (resource === 'copies' && item.key === 'ma_sach')) && !item.read_only)" :key="field.key" class="p-3">{{ field.label }}</th><th class="p-3">Thao tác</th></tr></thead>
                    <tbody>
                        <tr v-for="row in visible_rows" :key="row._id" class="border-t border-slate-800">
                            <td class="p-3 font-mono text-xs text-slate-500">{{ String (row._id).slice (-8) }}</td>
                            <td v-for="field in definition.fields.filter (item => (!item.create_only || (resource === 'copies' && item.key === 'ma_sach')) && !item.read_only)" :key="field.key" class="max-w-xs p-3">
                                <span v-if="field.options">{{ options[field.key]?.find (option => String (option.value) === String (row[field.key]))?.label || "—" }}</span>
                                <span v-else-if="field.choices">{{ field.choices.find (choice => choice.value === row[field.key])?.label || "—" }}</span>
                                <span v-else-if="field.type === 'date'">{{ row[field.key] ? new Date (row[field.key]).toLocaleDateString ("vi-VN") : "—" }}</span>
                                <span v-else class="line-clamp-2">{{ row[field.key] ?? "—" }}</span>
                            </td>
                            <td class="p-3"><div class="flex gap-3"><button class="text-cyan-300 hover:text-cyan-100" @click="edit (row)">Sửa</button><button class="text-rose-300 hover:text-rose-100" @click="remove (row)">Xóa</button></div></td>
                        </tr>
                        <tr v-if="!visible_rows.length"><td :colspan="definition.fields.filter (item => (!item.create_only || (resource === 'copies' && item.key === 'ma_sach')) && !item.read_only).length + 2" class="p-8 text-center text-slate-500">Không có dữ liệu phù hợp.</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </section>
</template>
