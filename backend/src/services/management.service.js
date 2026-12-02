const { collection } = require ("../database")
const { object_id, require_object_id } = require ("../utils/ids")
const { hash_password, safe_user } = require ("../utils/passwords")
const { client_error } = require ("../utils/errors")
const { parse_date } = require ("../utils/dates")
const { is_admin } = require ("./auth.service")


// Toàn bộ  services này chỉ là CRUD tổng quát cho từng bảng (đây là api bj giới hạn cho nhân viên để có thể hoàn toàn manipulate db)


const COLLECTIONS = {
    publishers: "nha_xuat_ban",
    books: "sach",
    copies: "cuon_sach",
    readers: "doc_gia",
    employees: "nhan_vien"
}
const COPY_STATUSES = ["san_sang", "khong_san_sang", "dang_bao_tri", "hong_mat"]
const WRITABLE_FIELDS = {
    publishers: ["ten_nxb", "dia_chi", "dien_thoai", "email"],
    books: ["ten_sach", "tac_gia", "ma_nxb", "nam_xuat_ban", "so_trang", "don_gia", "the_loai", "mo_ta"],
    copies: ["tinh_trang"],
    readers: ["ho_ten", "ngay_sinh", "phai", "dia_chi", "dien_thoai"],
    employees: ["username", "password", "ho_ten", "ngay_sinh", "phai", "dia_chi", "dien_thoai", "chuc_vu"]
}

function escape_regex (value) {
    return String (value).replace (/[.*+?^${}()|[\]\\]/g, "\\$&")
}

async function list_records (name, query = "") {
    const table = collection (COLLECTIONS[name])
    const filters = {
        publishers: { ten_nxb: query },
        readers: { ho_ten: query },
        employees: { ho_ten: query }
    }
    let filter = {}
    if (name === "copies" && query) {
        const matches = await collection ("sach").find (
            { ten_sach: { $regex: escape_regex (query), $options: "i" } },
            { projection: { _id: 1 } }
        ).toArray ()
        filter.ma_sach = { $in: matches.map (book => book._id) }
    } else if (name === "books" && query) {
        const search = { $regex: escape_regex (query), $options: "i" }
        filter.$or = [{ ten_sach: search }, { tac_gia: search }]
    } else if (filters[name] && query) {
        const [field] = Object.keys (filters[name])
        filter[field] = { $regex: escape_regex (query), $options: "i" }
    }
    const records = await table.find (filter).sort ({ _id: -1 }).toArray ()
    if (name === "readers" || name === "employees") {
        return records.map (record => safe_user (record, name === "readers" ? "reader" : "employee"))
    }
    return records
}

function normalize_text (record, fields) {
    for (const field of fields) {
        if (record[field] === undefined || record[field] === null) continue
        if (typeof record[field] !== "string") throw client_error (`${field} phải là văn bản`)
        record[field] = record[field].trim ()
    }
}

async function create_record (name, input) {
    const table = collection (COLLECTIONS[name])
    const create_fields = name === "copies" ? ["ma_sach", ...WRITABLE_FIELDS.copies] : WRITABLE_FIELDS[name]
    const record = Object.fromEntries (
        create_fields
            .filter (field => input[field] !== undefined)
            .map (field => [field, input[field]])
    )

    if (name === "publishers") {
        normalize_text (record, ["ten_nxb", "dia_chi", "dien_thoai", "email"])
        if (!record.ten_nxb) throw client_error ("Tên nhà xuất bản là bắt buộc")
    } else if (name === "books") {
        normalize_text (record, ["ten_sach", "tac_gia", "the_loai", "mo_ta"])
        const publisher_id = object_id (record.ma_nxb)
        if (!record.ten_sach || !record.tac_gia || !publisher_id) throw client_error ("Tên sách, tác giả và nhà xuất bản là bắt buộc")
        if (!await collection ("nha_xuat_ban").findOne ({ _id: publisher_id })) throw client_error ("Nhà xuất bản không tồn tại")
        record.ma_nxb = publisher_id
        record.nam_xuat_ban = Number (record.nam_xuat_ban)
        record.so_trang = Number (record.so_trang)
        record.don_gia = Number (record.don_gia)
        if (!Number.isInteger (record.nam_xuat_ban) || record.nam_xuat_ban < 1 ||
            !Number.isInteger (record.so_trang) || record.so_trang < 1 ||
            input.don_gia === "" || input.don_gia === undefined || input.don_gia === null ||
            !Number.isFinite (record.don_gia) || record.don_gia < 0) {
            throw client_error ("Năm xuất bản, số trang hoặc đơn giá không hợp lệ")
        }
    } else if (name === "copies") {
        const book_id = object_id (record.ma_sach)
        if (!book_id || !await collection ("sach").findOne ({ _id: book_id })) throw client_error ("Đầu sách không tồn tại")
        record.ma_sach = book_id
        record.tinh_trang ||= "san_sang"
        if (!COPY_STATUSES.includes (record.tinh_trang) || record.tinh_trang === "khong_san_sang") {
            throw client_error ("Cuốn sách mới không thể được tạo ở trạng thái đang giữ hoặc cho mượn")
        }
    } else if (name === "readers") {
        throw client_error ("Độc giả cần tự đăng ký tài khoản")
    } else if (name === "employees") {
        normalize_text (record, ["ho_ten", "chuc_vu", "phai", "dia_chi", "dien_thoai"])
        record.username = typeof record.username === "string" ? record.username.trim () : ""
        if (record.username.length < 3 || typeof record.password !== "string" || record.password.length < 8 ||
            !record.ho_ten || !record.chuc_vu) {
            throw client_error ("Tên đăng nhập, họ tên, chức vụ và mật khẩu tối thiểu 8 ký tự là bắt buộc")
        }
        const duplicate = await Promise.all ([
            collection ("doc_gia").findOne ({ username: record.username }),
            table.findOne ({ username: record.username })
        ])
        if (duplicate.some (Boolean)) throw client_error ("Tên đăng nhập đã tồn tại")
        record.password_hash = await hash_password (record.password)
        delete record.password
        record.ngay_sinh = parse_date (record.ngay_sinh)
    }
    const result = await table.insertOne (record)
    return { _id: result.insertedId }
}

async function update_record (name, raw_id, input, actor) {
    const id = require_object_id (raw_id)
    const table = collection (COLLECTIONS[name])
    const changes = Object.fromEntries (
        WRITABLE_FIELDS[name]
            .filter (field => input[field] !== undefined)
            .map (field => [field, input[field]])
    )
    if (name === "publishers") {
        normalize_text (changes, ["ten_nxb", "dia_chi", "dien_thoai", "email"])
        if (changes.ten_nxb !== undefined) {
            if (!changes.ten_nxb) throw client_error ("Tên nhà xuất bản là bắt buộc")
        }
    } else if (name === "books") {
        normalize_text (changes, ["ten_sach", "tac_gia", "the_loai", "mo_ta"])
        if (changes.ten_sach !== undefined) {
            if (!changes.ten_sach) throw client_error ("Tên sách là bắt buộc")
        }
        if (changes.tac_gia !== undefined && !changes.tac_gia) throw client_error ("Tác giả không được để trống")
        if (changes.ma_nxb !== undefined) {
            changes.ma_nxb = object_id (changes.ma_nxb)
            if (!changes.ma_nxb || !await collection ("nha_xuat_ban").findOne ({ _id: changes.ma_nxb })) {
                throw client_error ("Nhà xuất bản không tồn tại")
            }
        }
        for (const field of ["nam_xuat_ban", "so_trang", "don_gia"]) {
            if (changes[field] !== undefined) {
                if (field === "don_gia" && (
                    changes[field] === null ||
                    typeof changes[field] === "string" && !changes[field].trim ()
                )) {
                    throw client_error ("don_gia không hợp lệ")
                }
                changes[field] = Number (changes[field])
                if ((field !== "don_gia" && !Number.isInteger (changes[field])) ||
                    (field === "so_trang" && changes[field] < 1) ||
                    (field === "nam_xuat_ban" && changes[field] < 1) ||
                    (field === "don_gia" && (!Number.isFinite (changes[field]) || changes[field] < 0))) {
                    throw client_error (`${field} không hợp lệ`)
                }
            }
        }
    } else if (name === "copies") {
        const current = await table.findOne ({ _id: id })
        if (!current) return null
        if (changes.tinh_trang && !COPY_STATUSES.includes (changes.tinh_trang)) throw client_error ("Tình trạng cuốn sách không hợp lệ")
        if (changes.tinh_trang === "khong_san_sang" && current.tinh_trang !== "khong_san_sang") {
            throw client_error ("Chỉ yêu cầu mượn mới có thể chuyển cuốn sách sang trạng thái đang giữ")
        }
        if (changes.tinh_trang && changes.tinh_trang !== current.tinh_trang && current.tinh_trang === "khong_san_sang") {
            const active = await collection ("theo_doi_muon_sach").findOne ({
                ma_cuon_sach: id,
                tinh_trang: { $in: ["cho_duyet", "da_duyet"] }
            })
            if (active) throw client_error ("Cuốn sách đang được giữ hoặc đang mượn")
        }
    } else if (name === "readers") {
        for (const field of ["username", "password_hash", "mat_khau", "password", "role"]) delete changes[field]
        normalize_text (changes, ["ho_ten", "phai", "dia_chi", "dien_thoai"])
        if (changes.ngay_sinh !== undefined) changes.ngay_sinh = parse_date (changes.ngay_sinh)
        if (changes.phai && !["nam", "nu", "khac"].includes (changes.phai)) throw client_error ("Giới tính không hợp lệ")
    } else if (name === "employees") {
        if (String (actor._id) === String (id)) throw client_error ("Không thể tự sửa tài khoản đang đăng nhập")
        const current = await table.findOne ({ _id: id })
        if (!current) return null
        for (const field of ["username", "password_hash", "mat_khau", "password", "role"]) delete changes[field]
        normalize_text (changes, ["ho_ten", "phai", "dia_chi", "dien_thoai", "chuc_vu"])
        if (changes.ngay_sinh !== undefined) changes.ngay_sinh = parse_date (changes.ngay_sinh)
        if (changes.phai && !["nam", "nu", "khac"].includes (changes.phai)) throw client_error ("Giới tính không hợp lệ")
        if (changes.chuc_vu !== undefined && !changes.chuc_vu) throw client_error ("Chức vụ không được để trống")
        if (is_admin (current) && changes.chuc_vu !== undefined && !is_admin ({ chuc_vu: changes.chuc_vu })) {
            const admins = await table.countDocuments ({ chuc_vu: { $regex: /^(admin|quản trị viên)$/i } })
            if (admins <= 1) throw client_error ("Không thể hạ quyền quản trị viên cuối cùng")
        }
    }
    const result = await table.updateOne ({ _id: id }, { $set: changes })
    return result.matchedCount ? { success: true } : null
}

async function delete_record (name, raw_id, actor) {
    const id = require_object_id (raw_id)
    if (name === "publishers" && await collection ("sach").findOne ({ ma_nxb: id })) {
        throw client_error ("Không thể xóa nhà xuất bản đang được sử dụng")
    }
    if (name === "books" && await collection ("cuon_sach").findOne ({ ma_sach: id })) {
        throw client_error ("Không thể xóa đầu sách đang có cuốn sách")
    }
    if (name === "copies" && await collection ("theo_doi_muon_sach").findOne ({ ma_cuon_sach: id })) {
        throw client_error ("Không thể xóa cuốn sách đã có lịch sử mượn")
    }
    if (name === "readers" && await collection ("theo_doi_muon_sach").findOne ({ ma_doc_gia: id })) {
        throw client_error ("Không thể xóa độc giả đã có lịch sử mượn")
    }
    if (name === "readers" && await collection ("vi_pham").findOne ({ ma_doc_gia: id })) {
        throw client_error ("Không thể xóa độc giả đã có lịch sử vi phạm")
    }
    if (name === "employees" && String (actor._id) === String (id)) throw client_error ("Không thể xóa tài khoản đang đăng nhập")
    if (name === "employees") {
        const employee = await collection ("nhan_vien").findOne ({ _id: id })
        if (employee && is_admin (employee)) {
            const admins = await collection ("nhan_vien").countDocuments ({ chuc_vu: { $regex: /^(admin|quản trị viên)$/i } })
            if (admins <= 1) throw client_error ("Không thể xóa quản trị viên cuối cùng")
        }
        if (await collection ("theo_doi_muon_sach").findOne ({ ma_nhan_vien: id }) ||
            await collection ("vi_pham").findOne ({ ma_nhan_vien_xu_ly: id })) {
            throw client_error ("Không thể xóa nhân viên đã xử lý phiếu hoặc vi phạm")
        }
    }
    const result = await collection (COLLECTIONS[name]).deleteOne ({ _id: id })
    return result.deletedCount ? { success: true } : null
}

async function get_staff_dashboard () {
    const [books, available_copies, pending_loans, overdue_loans, unresolved_violations] = await Promise.all ([
        collection ("sach").countDocuments (),
        collection ("cuon_sach").countDocuments ({ tinh_trang: "san_sang" }),
        collection ("theo_doi_muon_sach").countDocuments ({ tinh_trang: "cho_duyet" }),
        collection ("theo_doi_muon_sach").countDocuments ({ tinh_trang: "da_duyet", han_tra: { $lt: new Date () }, ngay_tra: null }),
        collection ("vi_pham").countDocuments ({ tinh_trang: "chua_xu_ly" })
    ])
    return { books, available_copies, pending_loans, overdue_loans, unresolved_violations }
}

module.exports = { list_records, create_record, update_record, delete_record, get_staff_dashboard }
