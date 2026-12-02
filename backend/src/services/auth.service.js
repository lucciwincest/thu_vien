const { collection } = require("../database")
const { hash_password, safe_user, verify_password } = require("../utils/passwords")
const { client_error } = require("../utils/errors")
const { parse_date } = require("../utils/dates")

function is_admin(employee) {
    return /^(admin|quản trị viên)$/i.test(String(employee.chuc_vu || "").trim())
}

// Khởi tạo db thì chạy cái này để nó thiết lập 1 tài khoản để mà có thê truy cập, ko là ko có ai có khả năng tạo tài khoản cho nhân viên
async function migrate_legacy_passwords() {
    for (const name of ["doc_gia", "nhan_vien"]) {
        const accounts = collection(name).find({ mat_khau: { $type: "string" } })
        for await (const account of accounts) {
            const update = account.password_hash
                ? { $unset: { mat_khau: "" } }
                : {
                    $set: { password_hash: await hash_password(account.mat_khau) },
                    $unset: { mat_khau: "" }
                }
            await collection(name).updateOne(
                { _id: account._id, mat_khau: account.mat_khau },
                update
            )
        }
    }
}

async function initialize_admin() {
    await migrate_legacy_passwords()

    const username = process.env.INITIAL_EMPLOYEE_USERNAME?.trim()
    const password = process.env.INITIAL_EMPLOYEE_PASSWORD
    if (!username || !password) return

    await collection("nhan_vien").updateOne(
        { username },
        {
            $setOnInsert: {
                username,
                password_hash: await hash_password(password),
                ho_ten: "Quản trị viên",
                chuc_vu: "admin",
                ngay_sinh: null,
                phai: "",
                dia_chi: "",
                dien_thoai: ""
            }
        },
        // nếu có sẵn thì update, ko thì tạo mới
        { upsert: true }
    )
}

//  cái đống này dành cho đăng ký tài khoản cho độc giả
async function register_reader(input) {
    const details = input && typeof input === "object" && !Array.isArray(input) ? input : {}
    const username = typeof details.username === "string" ? details.username.trim() : ""
    const password = typeof details.password === "string" ? details.password : ""
    const ho_ten = typeof details.ho_ten === "string" ? details.ho_ten.trim() : ""
    const ngay_sinh = parse_date(details.ngay_sinh, "Ngày sinh", true)
    const phai = details.phai
    const dia_chi = typeof details.dia_chi === "string" ? details.dia_chi.trim() : ""
    const dien_thoai = typeof details.dien_thoai === "string" ? details.dien_thoai.trim() : ""

    if (
        username.length < 3
        || password.length < 8
        || !ho_ten
        || !["nam", "nu", "khac"].includes(phai)
        || !dia_chi
        || !dien_thoai
    ) {
        throw client_error("Vui lòng nhập đầy đủ thông tin hợp lệ; mật khẩu cần ít nhất 8 ký tự")
    }

    const [reader, employee] = await Promise.all([
        collection("doc_gia").findOne({ username }),
        collection("nhan_vien").findOne({ username })
    ])

    if (reader || employee) throw client_error("Tên đăng nhập đã được sử dụng")

    const record = {
        username,
        password_hash: await hash_password(password),
        ho_ten,
        ngay_sinh,
        phai,
        dia_chi,
        dien_thoai
    }

    const result = await collection("doc_gia").insertOne(record)
    return safe_user({ ...record, _id: result.insertedId }, "reader")
}

// cái này dùng để đăng nhập  => dùng chung cho nhân viên lẫn độc giả => Hệ thống tự nhận biết
// đọc giả và nhân viên dù tách 2  bảng nhưng sẽ có  ràng buộc cả 2 để ko bị trùng username
async function login(username, password) {
    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) return null
    username = username.trim()

    const [reader, employee] = await Promise.all([
        collection("doc_gia").findOne({ username: username }),
        collection("nhan_vien").findOne({ username: username })
    ])

    const account = employee || reader

    if (!account || !await verify_password(password, account.password_hash)) return null

    const role = employee ? (is_admin(employee) ? "admin" : "employee") : "reader"
    return safe_user(account, role)
}

module.exports = { initialize_admin, register_reader, login, is_admin }
