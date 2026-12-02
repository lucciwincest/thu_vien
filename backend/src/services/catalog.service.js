const { collection } = require ("../database")

// List ra đầy đủ thông tin về sách gồm nxb, bao nhiêu cuốn, và giấu luôn email và sđt của nxb (thật ra ko có gì để giấu chỉ tại nó ko cần thiết)
async function list_public_books () {
    return collection ("sach").aggregate ([
        { $lookup: { from: "nha_xuat_ban", localField: "ma_nxb", foreignField: "_id", as: "nha_xuat_ban" } },
        { $unwind: { path: "$nha_xuat_ban", preserveNullAndEmptyArrays: true } },
        { $lookup: { from: "cuon_sach", localField: "_id", foreignField: "ma_sach", as: "cuon_sach" } },
        { $project: { "nha_xuat_ban.email": 0, "nha_xuat_ban.dien_thoai": 0 } },
        // Sort theo tên sách (a, b, c, d, ...)
        { $sort: { ten_sach: 1 } }
    ]).toArray ()
}

module.exports = { list_public_books }
