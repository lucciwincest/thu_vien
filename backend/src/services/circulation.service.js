const { randomBytes } = require ("node:crypto")
const { collection } = require ("../database")
const { object_id, require_object_id } = require ("../utils/ids")
const { safe_user } = require ("../utils/passwords")
const { client_error } = require ("../utils/errors")
const { parse_date } = require ("../utils/dates")

const HOLD_LIMIT = 3 * 24 * 60 * 60 * 1000
const VIOLATION_TYPES = ["mat_sach", "qua_han"]
const VIOLATION_STATUSES = ["chua_xu_ly", "da_xu_ly"]

// hàm này dùng để lâyddanh sách phiếu mượn, có hỗ trợ nhận filter
async function list_loans (filter = {}) {
    const conditions = {}
    // Đổi các trường liên quan đến ID thành obj_id
    for (const field of ["ma_doc_gia", "ma_cuon_sach", "ma_nhan_vien"]) {
        if (filter[field]) conditions[field] = require_object_id (filter[field])
    }
    // Nếu filter có nhận  lọc  theo  tình trạng thì phải đảm bảo tình trạng đó phải dc cho phép
    if (filter.tinh_trang) {
        if (!["cho_duyet", "da_duyet", "da_huy", "da_tra"].includes (filter.tinh_trang)) {
            throw client_error ("Trạng thái phiếu không hợp lệ")
        }
        conditions.tinh_trang = filter.tinh_trang
    }
    // Trả về kết quả dạng array
    return collection ("theo_doi_muon_sach").aggregate ([
        // Lọc qua filter trước
        { $match: conditions },

        // join với doc_gia và giấu mật khẩu, đây là liên kết N - 1 nên unwind để bỏ mảng, giữ obj đơn
        { $lookup: { from: "doc_gia", localField: "ma_doc_gia", foreignField: "_id", as: "doc_gia" } },
        { $unwind: { path: "$doc_gia", preserveNullAndEmptyArrays: true } },
        { $project: { "doc_gia.password_hash": 0, "doc_gia.mat_khau": 0 } },

        // join với cuon_sach,cũng unwind
        { $lookup: { from: "cuon_sach", localField: "ma_cuon_sach", foreignField: "_id", as: "cuon_sach" } },
        { $unwind: { path: "$cuon_sach", preserveNullAndEmptyArrays: true } },

        // join với sách để lấy thông tin về cuốn sách đó
        { $lookup: { from: "sach", localField: "cuon_sach.ma_sach", foreignField: "_id", as: "sach" } },
        { $unwind: { path: "$sach", preserveNullAndEmptyArrays: true } },

        // join với nhân viên và giấu mật khẩu
        { $lookup: { from: "nhan_vien", localField: "ma_nhan_vien", foreignField: "_id", as: "nhan_vien" } },
        { $unwind: { path: "$nhan_vien", preserveNullAndEmptyArrays: true } },
        { $project: { "nhan_vien.password_hash": 0, "nhan_vien.mat_khau": 0, "nhan_vien.password": 0 } },

        // sort theo ngày tạo, -1 nghĩa là giảm dần, ưu tiên mấy cái phiếu  mới  tạo trước, mấy cái phiếu  cũ quá  thì kệ nó
        { $sort: { ngay_tao: -1 } }
    ]).toArray ()
}

// Dùng để tạo yêu cầu mượn sách mới cho độc giả
async function create_loan_request (reader_id, input) {
    const reader_object_id = require_object_id (reader_id)
    const copy_id = require_object_id (input.ma_cuon_sach)
    const now = new Date ()
    const hold_until = input.han_giu_cho
        ? parse_date (input.han_giu_cho, true)
        : new Date (now.getTime () + HOLD_LIMIT)
    // Nếu thời điểm giữ mà trước hiện tại hoặc quá 3 ngày tính từ hiện tại => ko dc
    if (
        hold_until <= now 
        || hold_until > new Date (now.getTime () + HOLD_LIMIT)
    ) throw client_error ("Hạn giữ chỗ phải nằm trong 3 ngày kể từ hiện tại")

    // Ko thấy độc giả trong db => ko dc
    if (!await collection("doc_gia").findOne ({ _id: reader_object_id })) throw client_error ("Không tìm thấy độc giả")
    // Quá 3 vi phạm của đọc giả này mà chưa xử lý => ko dc
    if (await collection("vi_pham").countDocuments ({ ma_doc_gia: reader_object_id, tinh_trang: "chua_xu_ly" }) >= 3) {
        throw client_error ("Tài khoản bị giới hạn vì có từ 3 vi phạm chưa xử lý")
    }

    // Update tình trạng của cuốn sách này
    const reserved = await collection("cuon_sach").updateOne (
        { _id: copy_id, tinh_trang: "san_sang" },
        { $set: { tinh_trang: "khong_san_sang" } }
    )
    // Ko được thì  cuốn sách đó đã ko còn sẵn sàng
    if (!reserved.modifiedCount) throw client_error ("Cuốn sách không còn sẵn sàng")

    try {
        let code
        // Tạo mã hex 8bytes để thêm vào mã phiếu và chỉ cần tra cứu bằng mã này thay vì gõ cả object_id
        while (true) {
            code = randomBytes(8).toString("hex").toUpperCase()
            const existing = await collection("theo_doi_muon_sach").findOne({
                ma_phieu: code
            })
            if (!existing) break
        }
        const loan = {
            ma_phieu: code,
            ma_doc_gia: reader_object_id,
            ma_cuon_sach: copy_id,
            ma_nhan_vien: null,
            ngay_tao: now,
            han_giu_cho: hold_until,
            ngay_muon: null,
            han_tra: null,
            ngay_tra: null,
            tinh_trang: "cho_duyet"
        }
        // Thử thêm phiếu mượn mới vào db
        const result = await collection ("theo_doi_muon_sach").insertOne (loan)
        return { _id: result.insertedId, ma_phieu: code }
    } catch (error) {
        // Nếu ko dc thì rollback tình trạng cuon_sach
        await collection ("cuon_sach").updateOne (
            { _id: copy_id, tinh_trang: "khong_san_sang" },
            { $set: { tinh_trang: "san_sang" } }
        )
        throw error
    }
}

// Dành cho nhân viên đẻ huỷ yêu  cầu mượn sách
async function cancel_loan (_id, reader_id = null) {
    const id = object_id (_id)
    if (!id) return null
    // Phiếu mượn phải đang ở trạng thái chờ duyệt
    const filter = { _id: id, tinh_trang: "cho_duyet" }
    if (reader_id) filter.ma_doc_gia = require_object_id (reader_id)

    // Đổi tình  trạng của phiếu mượng thành đã  huỷ
    const loan = await collection ("theo_doi_muon_sach").findOneAndUpdate (
        filter,
        { $set: { tinh_trang: "da_huy" } },
        { returnDocument: "before" }
    )
    if (!loan) return null

    // Đảm bảo cuốn sách này ko còn các phiếu mượn  nào khác => Chuyển trạng thái của  cuốn sách  thành sẵn sàng
    const another_active_loan = await collection ("theo_doi_muon_sach").findOne ({
        ma_cuon_sach: loan.ma_cuon_sach,
        tinh_trang: { $in: ["cho_duyet", "da_duyet"] }
    })
    if (!another_active_loan) await collection ("cuon_sach").updateOne (
        { _id: loan.ma_cuon_sach, tinh_trang: "khong_san_sang" },
        { $set: { tinh_trang: "san_sang" } }
    )
    return { success: true }
}

// Tìm toàn bộ phiếu mượn đã hết hạn giữ  chỗ để huỷ
async function expire_holds () {
    const expired = await collection ("theo_doi_muon_sach").find ({
        tinh_trang: "cho_duyet",
        han_giu_cho: { $lt: new Date () }
    }).toArray ()
    for (const loan of expired) await cancel_loan (loan._id)
    return expired.length
}

// dùng  đẻ nhân viên xác nhận mượn cho độc giả
async function approve_loan (raw_id, employee_id, due_date) {
    const id = require_object_id (raw_id)
    const staff_id = require_object_id (employee_id)
    const now = new Date ()
    const due = parse_date (due_date, true)
    if (due <= now) throw client_error ("Hạn trả phải sau ngày hiện tại")
    
    // Tìm xem có tồn tại phiếu mượn này hay ko =>  ko  thì ko dc
    const loan = await collection("theo_doi_muon_sach").findOne ({ _id: id, tinh_trang: "cho_duyet", han_giu_cho: { $gt: now } })
    if (!loan) return null

    // Và nếu cuốn sách đó ko săn sàng => ko dc
    if (!await collection ("cuon_sach").findOne ({ _id: loan.ma_cuon_sach, tinh_trang: "khong_san_sang" })) {
        throw client_error ("Cuốn sách không còn được phiếu này giữ")
    }

    const result = await collection("theo_doi_muon_sach").updateOne (
        { _id: id, tinh_trang: "cho_duyet", han_giu_cho: { $gt: now } },
        { $set: { ma_nhan_vien: staff_id, ngay_muon: now, han_tra: due, tinh_trang: "da_duyet" } }
    )
    return result.modifiedCount ? { success: true } : null
}

// Dùng khi xác nhận trả sách
async function return_loan (raw_id, condition) {
    const id = require_object_id (raw_id)
    if (!["san_sang", "dang_bao_tri", "hong_mat"].includes (condition)) {
        throw client_error ("Tình trạng sách khi trả không hợp lệ")
    }

    // ko tồn tại phiếu mượng => ko trả dc
    const loan = await collection("theo_doi_muon_sach").findOne ({ _id: id, tinh_trang: "da_duyet", ngay_tra: null })
    if (!loan) return null

    // có thì update lại tình trạng phiếu mượn sang đã trả
    const result = await collection("theo_doi_muon_sach").updateOne (
        { _id: id, tinh_trang: "da_duyet", ngay_tra: null },
        { $set: { tinh_trang: "da_tra", ngay_tra: new Date () } }
    )
    if (!result.modifiedCount) return null

    // nếu ko còn  phiếu mượn nào đang chiếm hữu cuốn sách => đổi tình trạng cuốn sách sang trạng thái ko sẵn sàng
    const active_loan = await collection("theo_doi_muon_sach").findOne ({
        ma_cuon_sach: loan.ma_cuon_sach,
        tinh_trang: { $in: ["cho_duyet", "da_duyet"] }
    })
    if (!active_loan) {
        await collection ("cuon_sach").updateOne (
            { _id: loan.ma_cuon_sach, tinh_trang: "khong_san_sang" },
            { $set: { tinh_trang: condition } }
        )
    }
    return { success: true }
}

// Cho ra danh  sach phiếu mượn của độc giả cụ thể
async function list_reader_loans (reader_id) {
    const loans = await list_loans ({ ma_doc_gia: require_object_id (reader_id, "Mã độc giả") })
    return loans.map (({ nhan_vien, ...loan }) => ({
        ...loan,
        doc_gia: loan.doc_gia ? { ho_ten: loan.doc_gia.ho_ten } : null
    }))
}

// Số lượng  phiếu mượn của độc giả này
// Số lượng  sách đang mượn của  độc giả này
// Số lượng vi phạm chưa xử lý của độc giả này
// List ra 5 phiếu mượn mới nhất
async function get_reader_dashboard (reader_id) {
    const id = require_object_id (reader_id, "Mã độc giả")
    const now = new Date ()
    const [total_loans, overdue_loans, unresolved_violations, recent_loans] = await Promise.all ([
        collection("theo_doi_muon_sach").countDocuments ({ ma_doc_gia: id }),
        collection("theo_doi_muon_sach").countDocuments ({ ma_doc_gia: id, tinh_trang: "da_duyet", han_tra: { $lt: now }, ngay_tra: null }),
        collection("vi_pham").countDocuments ({ ma_doc_gia: id, tinh_trang: "chua_xu_ly" }),
        collection("theo_doi_muon_sach").find ({ ma_doc_gia: id }).sort ({ ngay_tao: -1 }).limit (5).toArray ()
    ])
    return { total_loans, overdue_loans, unresolved_violations, recent_loans }
}

// Dùng để độc giả update thông tin cá nhân
async function update_reader_profile (reader_id, input) {
    const id = require_object_id (reader_id, "Mã độc giả")
    const allowed_fields = ["ho_ten", "ngay_sinh", "phai", "dia_chi", "dien_thoai"]
    // lọc ra các changes
    const changes = Object.fromEntries (allowed_fields
        .filter (field => input[field] !== undefined)
        .map (field => [field, input[field]]))
    for (const field of ["ho_ten", "phai", "dia_chi", "dien_thoai"]) {
        if (changes[field] !== undefined) {
            if (typeof changes[field] !== "string") throw client_error (`${field} phải là văn bản`)
            changes[field] = changes[field].trim ()
        }
    }
    if (changes.ho_ten !== undefined && !changes.ho_ten) throw client_error ("Họ tên không được để trống")
    if (changes.ngay_sinh !== undefined) {
        changes.ngay_sinh = parse_date (changes.ngay_sinh, "Ngày sinh")
    }
    if (changes.phai && !["nam", "nu", "khac"].includes (changes.phai)) throw client_error ("Giới tính không hợp lệ")
    const updated = await collection ("doc_gia").findOneAndUpdate ({ _id: id }, { $set: changes }, { returnDocument: "after" })
    return updated ? safe_user (updated, "reader") : null
}

// List ra toàn bộ các vi  phạm theo  filter, có  giấu mật khẩu, và sort theo gần đây
async function list_violations (filter = {}) {
    const conditions = {}
    if (filter.ma_doc_gia) conditions.ma_doc_gia = require_object_id (filter.ma_doc_gia, "Mã độc giả")
    if (filter.tinh_trang) {
        if (!["chua_xu_ly", "da_xu_ly"].includes (filter.tinh_trang)) throw client_error ("Trạng thái vi phạm không hợp lệ")
        conditions.tinh_trang = filter.tinh_trang
    }
    if (filter.loai_vi_pham) {
        if (!VIOLATION_TYPES.includes (filter.loai_vi_pham)) throw client_error ("Loại vi phạm không hợp lệ")
        conditions.loai_vi_pham = filter.loai_vi_pham
    }
    return collection ("vi_pham").aggregate ([
        { $match: conditions },
        { $lookup: { from: "doc_gia", localField: "ma_doc_gia", foreignField: "_id", as: "doc_gia" } },
        { $unwind: { path: "$doc_gia", preserveNullAndEmptyArrays: true } },
        { $project: { "doc_gia.password_hash": 0, "doc_gia.mat_khau": 0 } },
        { $sort: { ngay_vi_pham: -1 } }
    ]).toArray ()
}

async function create_violation (input) {
    const reader_id = require_object_id (input.ma_doc_gia)
    const loan_id = require_object_id (input.loan_id)
    const type = input.loai_vi_pham
    const description = typeof input.mo_ta === "string" ? input.mo_ta.trim () : ""
    if (!VIOLATION_TYPES.includes (type) || !description) throw client_error ("Thông tin vi phạm không hợp lệ")
    
    // ko thấy phiếu mượn hoặc đã tồn tại => ko dc
    const loan = await collection("theo_doi_muon_sach").findOne ({ _id: loan_id, ma_doc_gia: reader_id })
    if (!loan) throw client_error ("Không tìm thấy phiếu mượn của độc giả này")
    if (await collection("vi_pham").findOne ({ ma_phieu: loan.ma_phieu, loai_vi_pham: type })) {
        throw client_error ("Vi phạm này đã được ghi nhận")
    }

    // ngày vi phạm chỉ có thể là hiện tại hoặc quá khứ
    const date = input.ngay_vi_pham ? parse_date (input.ngay_vi_pham, true) : new Date ()
    if (date > new Date ()) throw client_error ("Ngày vi phạm không hợp lệ hoặc nằm trong tương lai")
    const violation = {
        ma_doc_gia: reader_id,
        ma_phieu: loan.ma_phieu,
        loai_vi_pham: type,
        ngay_vi_pham: date,
        mo_ta: description,
        tinh_trang: "chua_xu_ly",
        ngay_xu_ly: null,
        ma_nhan_vien_xu_ly: null
    }
    const result = await collection("vi_pham").insertOne (violation)
    if (type === "mat_sach") {
        // Khi mất sách thì đổi lại tình trạng của sách là hỏng/mất
        await collection ("cuon_sach").updateOne ({ _id: loan.ma_cuon_sach }, { $set: { tinh_trang: "hong_mat" } })
        // Nếu phiếu mượn vẫn chưa được duyệt => huỷ luôn
        if (loan.tinh_trang === "cho_duyet") {
            await collection("theo_doi_muon_sach").updateOne ({ _id: loan_id, tinh_trang: "cho_duyet" }, { $set: { tinh_trang: "da_huy" } })
        } else if (loan.tinh_trang === "da_duyet") {
            // Nếu đã duyệt rôi thì đổi sang đã trả
            await collection("theo_doi_muon_sach").updateOne (
                { _id: loan_id, tinh_trang: "da_duyet", ngay_tra: null },
                { $set: { tinh_trang: "da_tra", ngay_tra: date } }
            )
        }
    }
    return { _id: result.insertedId, ...violation }
}

// Đổi lại trạng thái của vi phạm từ chưa xử lý sang đã xử lý
// Đây là xác thực từ nhân viên khi độc giả đền bù/ tích đức/ làm chuyện công ích
async function resolve_violation (raw_id, employee_id) {
    const id = require_object_id (raw_id)
    const staff_id = require_object_id (employee_id)
    const result = await collection ("vi_pham").updateOne (
        { _id: id, tinh_trang: "chua_xu_ly" },
        { $set: { tinh_trang: "da_xu_ly", ngay_xu_ly: new Date (), ma_nhan_vien_xu_ly: staff_id } }
    )
    return result.modifiedCount ? { success: true } : null
}

module.exports = {
    list_loans,
    create_loan_request,
    cancel_loan,
    expire_holds,
    approve_loan,
    return_loan,
    list_reader_loans,
    get_reader_dashboard,
    update_reader_profile,
    list_violations,
    create_violation,
    resolve_violation
}
