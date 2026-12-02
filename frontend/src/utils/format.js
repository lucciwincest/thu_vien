export function formatDate (value) {
    return value ? new Date (value).toLocaleDateString ("vi-VN") : "—"
}

export function formatCurrency (value) {
    return new Intl.NumberFormat ("vi-VN", { style: "currency", currency: "VND" }).format (value)
}

export const loanStatusLabels = {
    cho_duyet: "Chờ duyệt",
    da_duyet: "Đang mượn",
    da_huy: "Đã hủy",
    da_tra: "Đã trả"
}

export const copyStatusLabels = {
    san_sang: "Sẵn sàng",
    khong_san_sang: "Đang giữ / cho mượn",
    dang_bao_tri: "Đang bảo trì",
    hong_mat: "Hỏng / mất"
}

export const violationTypeLabels = {
    qua_han: "Quá hạn",
    mat_sach: "Mất sách"
}

export const violationStatusLabels = {
    chua_xu_ly: "Chưa xử lý",
    da_xu_ly: "Đã xử lý"
}
