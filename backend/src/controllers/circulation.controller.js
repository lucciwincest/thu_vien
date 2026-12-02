const circulation = require ("../services/circulation.service")
const management = require ("../services/management.service")

async function reader_dashboard (req, res) {
    res.json (await circulation.get_reader_dashboard (req.user._id))
}

async function reader_loans (req, res) {
    res.json (await circulation.list_reader_loans (req.user._id))
}

async function request_loan (req, res) {
    res.status (201).json (await circulation.create_loan_request (req.user._id, req.body))
}

async function cancel_reader_loan (req, res) {
    const result = await circulation.cancel_loan (req.params.id, req.user._id)
    if (!result) return res.status (409).json ({ message: "Phiếu không thuộc tài khoản hoặc không còn chờ duyệt" })
    res.json (result)
}

async function update_profile (req, res) {
    const user = await circulation.update_reader_profile (req.user._id, req.body)
    if (!user) return res.status (404).json ({ message: "Không tìm thấy hồ sơ độc giả" })
    res.json (user)
}

async function reader_violations (req, res) {
    res.json (await circulation.list_violations ({ ma_doc_gia: req.user._id }))
}

async function staff_dashboard (req, res) {
    res.json (await management.get_staff_dashboard ())
}

async function staff_loans (req, res) {
    await circulation.expire_holds ()
    res.json (await circulation.list_loans (req.query))
}

async function approve_loan (req, res) {
    const result = await circulation.approve_loan (req.params.id, req.user._id, req.body.han_tra)
    if (!result) return res.status (409).json ({ message: "Phiếu đã thay đổi, hết hạn giữ chỗ hoặc cuốn sách không còn hợp lệ" })
    res.json (result)
}

async function cancel_loan (req, res) {
    const result = await circulation.cancel_loan (req.params.id)
    if (!result) return res.status (409).json ({ message: "Phiếu không còn ở trạng thái chờ duyệt" })
    res.json (result)
}

async function return_loan (req, res) {
    const result = await circulation.return_loan (req.params.id, req.body.tinh_trang_cuon_sach)
    if (!result) return res.status (409).json ({ message: "Phiếu không thể xác nhận trả sách" })
    res.json (result)
}

async function staff_violations (req, res) {
    res.json (await circulation.list_violations (req.query))
}

async function create_violation (req, res) {
    res.status (201).json (await circulation.create_violation (req.body))
}

async function resolve_violation (req, res) {
    const result = await circulation.resolve_violation (req.params.id, req.user._id)
    if (!result) return res.status (409).json ({ message: "Vi phạm đã được xử lý hoặc không tồn tại" })
    res.json (result)
}

module.exports = {
    reader_dashboard,
    reader_loans,
    request_loan,
    cancel_reader_loan,
    update_profile,
    reader_violations,
    staff_dashboard,
    staff_loans,
    approve_loan,
    cancel_loan,
    return_loan,
    staff_violations,
    create_violation,
    resolve_violation
}
