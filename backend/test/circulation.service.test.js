const test = require("node:test")
const assert = require("node:assert/strict")
const { ObjectId } = require("mongodb")
const database = require("../src/database")

const stores = new Map()
const original_collection = database.collection
database.collection = name => stores.get(name)

const circulation = require("../src/services/circulation.service")
const { is_admin, register_reader } = require("../src/services/auth.service")

test.after(() => {
    database.collection = original_collection
})

test.beforeEach(() => {
    stores.clear()
})

test("cancel_loan updates a waiting loan and releases its copy", async () => {
    const loan_id = new ObjectId()
    const copy_id = new ObjectId()
    const loan = { _id: loan_id, ma_cuon_sach: copy_id }
    let update_filter
    let copy_update

    stores.set("theo_doi_muon_sach", {
        findOneAndUpdate: async filter => {
            update_filter = filter
            return loan
        },
        findOne: async () => null
    })
    stores.set("cuon_sach", {
        updateOne: async (...args) => {
            copy_update = args
        }
    })

    assert.deepEqual(await circulation.cancel_loan(loan_id.toHexString()), { success: true })
    assert.deepEqual(update_filter, { _id: loan_id, tinh_trang: "cho_duyet" })
    assert.deepEqual(copy_update[0], { _id: copy_id, tinh_trang: "khong_san_sang" })
    assert.deepEqual(copy_update[1], { $set: { tinh_trang: "san_sang" } })
})

test("create_loan_request releases the copy if creating the loan fails", async () => {
    const reader_id = new ObjectId()
    const copy_id = new ObjectId()
    const insert_error = new Error("insert failed")
    const copy_states = []

    stores.set("doc_gia", { findOne: async () => ({ _id: reader_id }) })
    stores.set("vi_pham", { countDocuments: async () => 0 })
    stores.set("cuon_sach", {
        updateOne: async (_filter, update) => {
            copy_states.push(update.$set.tinh_trang)
            return { modifiedCount: 1 }
        }
    })
    stores.set("theo_doi_muon_sach", {
        findOne: async () => null,
        insertOne: async () => {
            throw insert_error
        }
    })

    await assert.rejects(
        circulation.create_loan_request(reader_id.toHexString(), { ma_cuon_sach: copy_id.toHexString() }),
        error => error === insert_error
    )
    assert.deepEqual(copy_states, ["khong_san_sang", "san_sang"])
})

test("recognizes the Vietnamese administrator job title", () => {
    assert.equal(is_admin({ chuc_vu: "Quản trị viên" }), true)
    assert.equal(is_admin({ chuc_vu: "Nhân viên" }), false)
})

test("rejects an invalid registration body as a client error", async () => {
    await assert.rejects(register_reader(null), error => error.status === 400)
})
