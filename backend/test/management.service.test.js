const test = require("node:test")
const assert = require("node:assert/strict")
const { ObjectId } = require("mongodb")
const database = require("../src/database")

const stores = new Map()
const original_collection = database.collection
database.collection = name => stores.get(name)

const management = require("../src/services/management.service")

test.after(() => {
    database.collection = original_collection
})

test.beforeEach(() => {
    stores.clear()
})

test("creates books with normalized author and numeric unit price", async () => {
    const publisher_id = new ObjectId()
    let inserted

    stores.set("sach", { insertOne: async record => {
        inserted = record
        return { insertedId: new ObjectId() }
    } })
    stores.set("nha_xuat_ban", { findOne: async () => ({ _id: publisher_id }) })

    await management.create_record("books", {
        ten_sach: "Sách mẫu",
        tac_gia: "  Tác giả mẫu ",
        ma_nxb: publisher_id.toHexString(),
        nam_xuat_ban: "2025",
        so_trang: "120",
        don_gia: "45000",
        the_loai: "",
        mo_ta: ""
    })

    assert.equal(inserted.tac_gia, "Tác giả mẫu")
    assert.equal(inserted.don_gia, 45000)
    assert.equal(inserted.ma_nxb.toString(), publisher_id.toString())
})

test("rejects books without an author or a valid unit price", async () => {
    const publisher_id = new ObjectId()
    stores.set("sach", { insertOne: async () => assert.fail("Should not insert invalid book") })
    stores.set("nha_xuat_ban", { findOne: async () => ({ _id: publisher_id }) })

    const book = {
        ten_sach: "Sách mẫu",
        tac_gia: "Tác giả mẫu",
        ma_nxb: publisher_id.toHexString(),
        nam_xuat_ban: 2025,
        so_trang: 120,
        don_gia: 45000
    }

    await assert.rejects(
        management.create_record("books", { ...book, tac_gia: "" }),
        error => error.status === 400
    )
    await assert.rejects(
        management.create_record("books", { ...book, don_gia: "không phải số" }),
        error => error.status === 400
    )
})

test("updates author and unit price on existing books", async () => {
    const book_id = new ObjectId()
    let update
    stores.set("sach", {
        updateOne: async (...args) => {
            update = args
            return { matchedCount: 1 }
        }
    })

    await management.update_record("books", book_id.toHexString(), {
        tac_gia: "  Tác giả mới ",
        don_gia: "12500.5"
    })

    assert.deepEqual(update[1], { $set: { tac_gia: "Tác giả mới", don_gia: 12500.5 } })
})
