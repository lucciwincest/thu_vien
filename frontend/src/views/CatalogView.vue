<script setup>
    import { computed, onMounted, ref, watch } from "vue"
    import { useRoute, useRouter } from "vue-router"
    import { api } from "../api"
    import { useAuthStore } from "../stores/auth"
    import { copyStatusLabels, formatCurrency } from "../utils/format"

    const auth = useAuthStore ()
    const route = useRoute ()
    const router = useRouter ()
    const books = ref ([])
    const query = ref ("")
    const genre = ref ("")
    const publisher = ref ("")
    const availability = ref ("")
    const sort_by = ref ("name")
    const current_page = ref (1)
    const selected_copy = ref (null)
    const loading = ref (true)
    const error = ref ("")
    const result_code = ref ("")
    const submitting = ref (false)
    const available_copies = book => book.cuon_sach?.filter (copy => copy.tinh_trang === "san_sang") || []

    const genres = computed (() => [...new Set (books.value.map (book => book.the_loai).filter (Boolean))].sort ())
    const publishers = computed (() => [...new Set (books.value.map (book => book.nha_xuat_ban?.ten_nxb).filter (Boolean))].sort ())
    const filtered_books = computed (() => books.value.filter (book => {
        const text = `${book.ten_sach} ${book.tac_gia || ""} ${book.the_loai || ""} ${book.nha_xuat_ban?.ten_nxb || ""}`.toLocaleLowerCase ()
        const has_available_copy = available_copies (book).length > 0
        return text.includes (query.value.trim ().toLocaleLowerCase ()) &&
            (!genre.value || book.the_loai === genre.value) &&
            (!publisher.value || book.nha_xuat_ban?.ten_nxb === publisher.value) &&
            (!availability.value || has_available_copy === (availability.value === "available"))
    }))
    const sorted_books = computed (() => [...filtered_books.value].sort ((first, second) =>
        sort_by.value === "year"
            ? Number (second.nam_xuat_ban || 0) - Number (first.nam_xuat_ban || 0)
            : String (first.ten_sach).localeCompare (String (second.ten_sach), "vi")
    ))
    const page_size = 9
    const total_pages = computed (() => Math.max (1, Math.ceil (sorted_books.value.length / page_size)))
    const visible_books = computed (() => sorted_books.value.slice ((current_page.value - 1) * page_size, current_page.value * page_size))

    async function load_books () {
        loading.value = true
        error.value = ""
        try {
            books.value = await api.get ("/public/books")
        } catch (load_error) {
            error.value = load_error.message
        } finally {
            loading.value = false
        }
    }

    async function begin_borrow (copy) {
        if (auth.user?.role === "employee" || auth.user?.role === "admin") {
            error.value = "Chỉ tài khoản độc giả mới có thể đăng ký mượn sách."
            return
        }
        if (!auth.user) {
            await router.push ({ name: "login", query: { redirect: `/?borrow=${copy._id}` } })
            return
        }
        selected_copy.value = { ...copy, ten_sach: copy.book_title || books.value.find (book => book.cuon_sach?.some (item => item._id === copy._id))?.ten_sach }
    }

    async function confirm_borrow () {
        if (!selected_copy.value || submitting.value) return
        submitting.value = true
        error.value = ""
        try {
            const result = await api.post ("/reader/loan-requests", { ma_cuon_sach: selected_copy.value._id })
            result_code.value = result.ma_phieu
            selected_copy.value = null
            await load_books ()
        } catch (request_error) {
            error.value = request_error.message
        } finally {
            submitting.value = false
        }
    }

    watch ([() => route.query.borrow, () => books.value.length, () => auth.user], ([borrow_id]) => {
        if (!borrow_id || !auth.user || !books.value.length) return
        const book = books.value.find (item => item.cuon_sach?.some (copy => copy._id === borrow_id))
        const copy = book?.cuon_sach.find (item => item._id === borrow_id)
        if (copy && auth.user.role === "reader") selected_copy.value = { ...copy, ten_sach: book.ten_sach }
        router.replace ({ path: "/", query: {} })
    }, { immediate: true })
    watch ([query, genre, publisher, availability, sort_by], () => { current_page.value = 1 })

    onMounted (load_books)
</script>

<template>
    <main class="mx-auto max-w-7xl px-5 py-10 sm:py-14">
        <section class="relative overflow-hidden rounded-3xl border border-cyan-900/50 bg-gradient-to-br from-cyan-950 via-slate-900 to-slate-900 px-7 py-10 sm:px-12 sm:py-14">
            <div class="absolute -right-16 -top-24 size-80 rounded-full bg-cyan-400/10 blur-3xl"></div>
            <p class="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-300">Mở một trang sách, mở một chân trời</p>
            <h1 class="mt-4 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">Tìm cuốn sách tiếp theo của bạn.</h1>
            <p class="mt-4 max-w-xl text-slate-300">Khám phá danh mục sách và kiểm tra tình trạng từng cuốn trong thư viện.</p>
            <div class="mt-8 grid max-w-4xl gap-3 sm:grid-cols-2">
                <input v-model="query" type="search" placeholder="Tìm tên sách, tác giả, thể loại, nhà xuất bản..." class="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 outline-none focus:border-cyan-400">
                <select v-model="genre" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-200"><option value="">Tất cả thể loại</option><option v-for="item in genres" :key="item" :value="item">{{ item }}</option></select>
                <select v-model="publisher" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-200"><option value="">Tất cả nhà xuất bản</option><option v-for="item in publishers" :key="item" :value="item">{{ item }}</option></select>
                <select v-model="availability" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-200"><option value="">Mọi tình trạng</option><option value="available">Còn cuốn sẵn sàng</option><option value="unavailable">Hết cuốn sẵn sàng</option></select>
                <select v-model="sort_by" class="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-200 sm:col-span-2 sm:justify-self-end"><option value="name">Sắp xếp: Tên sách</option><option value="year">Sắp xếp: Năm xuất bản mới nhất</option></select>
            </div>
        </section>

        <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
            <div>
                <p class="text-sm text-cyan-300">DANH MỤC</p>
                <h2 class="mt-1 text-2xl font-bold">Sách trong thư viện</h2>
            </div>
            <p class="text-sm text-slate-400">{{ filtered_books.length }} đầu sách</p>
        </div>

        <p v-if="result_code" class="mt-5 rounded-xl border border-emerald-800 bg-emerald-950/60 p-4 text-emerald-200">
            Đã gửi yêu cầu mượn thành công. Mã phiếu <strong>{{ result_code }}</strong>.
            Theo dõi trạng thái trong mục Phiếu mượn.
            <RouterLink to="/reader/loans" class="ml-2 underline">Xem phiếu</RouterLink>
        </p>
        <p v-if="error" role="alert" class="mt-5 rounded-xl border border-rose-900 bg-rose-950/60 p-4 text-rose-200">{{ error }}</p>
        <p v-if="loading" class="py-16 text-center text-slate-400">Đang tải danh mục...</p>
        <section v-else-if="visible_books.length" class="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <article v-for="book in visible_books" :key="book._id" class="flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:-translate-y-0.5 hover:border-slate-700">
                <div class="mb-5 grid h-36 place-items-center rounded-xl bg-gradient-to-br from-indigo-950 to-cyan-950 text-5xl text-cyan-200/80">▤</div>
                <p class="text-xs font-semibold uppercase tracking-wider text-cyan-300">{{ book.the_loai || "Chưa phân loại" }}</p>
                <h3 class="mt-2 text-xl font-semibold">{{ book.ten_sach }}</h3>
                <p class="mt-1 text-sm text-slate-300">Tác giả: {{ book.tac_gia || "Chưa cập nhật" }}</p>
                <p class="mt-1 text-sm text-slate-400">{{ book.nha_xuat_ban?.ten_nxb || "Chưa rõ nhà xuất bản" }} · {{ book.nam_xuat_ban || "Năm chưa rõ" }}</p>
                <p v-if="book.don_gia !== undefined && book.don_gia !== null && Number.isFinite (Number (book.don_gia))" class="mt-2 font-semibold text-emerald-300">{{ formatCurrency (Number (book.don_gia)) }} <span class="text-xs font-normal text-slate-500">/ cuốn</span></p>
                <p v-if="book.so_trang" class="mt-1 text-xs text-slate-500">{{ book.so_trang }} trang</p>
                <p class="mt-3 line-clamp-3 min-h-16 text-sm leading-6 text-slate-400">{{ book.mo_ta || "Chưa có mô tả cho đầu sách này." }}</p>
                <div class="mt-4 border-t border-slate-800 pt-4">
                    <div class="mb-3 flex justify-between text-sm">
                        <span class="text-slate-400">Cuốn sẵn sàng</span>
                        <strong class="text-emerald-300">{{ available_copies (book).length }} / {{ book.cuon_sach?.length || 0 }}</strong>
                    </div>
                    <div v-if="book.cuon_sach?.length" class="grid gap-2">
                        <div v-for="copy in book.cuon_sach" :key="copy._id" class="flex items-center justify-between gap-3 rounded-lg bg-slate-950 px-3 py-2">
                            <span class="text-xs text-slate-400">Cuốn {{ String (copy._id).slice (-6) }}</span>
                            <button v-if="copy.tinh_trang === 'san_sang'" class="rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300" @click="begin_borrow (copy)">Đăng ký mượn</button>
                            <span v-else class="text-xs text-slate-500">{{ copyStatusLabels[copy.tinh_trang] || copy.tinh_trang }}</span>
                        </div>
                    </div>
                    <p v-else class="text-xs text-slate-500">Chưa có cuốn sách được nhập kho.</p>
                </div>
            </article>
        </section>
        <nav v-if="total_pages > 1" aria-label="Phân trang danh mục" class="mt-8 flex items-center justify-center gap-3">
            <button :disabled="current_page === 1" class="rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:opacity-40" @click="current_page -= 1">Trước</button>
            <span class="text-sm text-slate-400">Trang {{ current_page }} / {{ total_pages }}</span>
            <button :disabled="current_page === total_pages" class="rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:opacity-40" @click="current_page += 1">Tiếp</button>
        </nav>
        <div v-if="!loading && !visible_books.length" class="mt-5 rounded-2xl border border-dashed border-slate-700 py-16 text-center text-slate-400">
            Không tìm thấy đầu sách phù hợp.
        </div>

        <div v-if="selected_copy" class="fixed inset-0 z-20 grid place-items-center bg-black/70 p-4" @click.self="selected_copy = null">
            <section class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                <p class="text-sm font-semibold text-cyan-300">XÁC NHẬN MƯỢN</p>
                <h2 class="mt-2 text-xl font-bold">{{ selected_copy.ten_sach || "Đăng ký giữ sách" }}</h2>
                <p class="mt-3 text-sm leading-6 text-slate-400">Yêu cầu sẽ giữ cuốn sách tối đa 3 ngày để nhân viên duyệt.</p>
                <p class="mt-5 rounded-lg bg-slate-950 p-3 text-sm text-slate-300">Mã cuốn: <span class="font-mono">{{ selected_copy._id }}</span></p>
                <div class="mt-6 flex justify-end gap-3">
                    <button class="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-slate-800" @click="selected_copy = null">Để sau</button>
                    <button :disabled="submitting" class="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50" @click="confirm_borrow">{{ submitting ? "Đang gửi..." : "Gửi yêu cầu" }}</button>
                </div>
            </section>
        </div>
    </main>
</template>
