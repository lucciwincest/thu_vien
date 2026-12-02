const test = require("node:test")
const assert = require("node:assert/strict")
const { ObjectId } = require("mongodb")
const database = require("../src/database")

const stores = new Map()
const original_collection = database.collection
database.collection = name => stores.get(name)

const { initialize_admin, login } = require("../src/services/auth.service")
const { hash_password } = require("../src/utils/passwords")

test.after(() => {
    database.collection = original_collection
})

test.beforeEach(() => {
    stores.clear()
})

test("authenticates an employee and returns the employee role", async () => {
    const employee = {
        _id: new ObjectId(),
        username: "staff01",
        ho_ten: "Nhân viên",
        chuc_vu: "Nhân viên",
        password_hash: await hash_password("password-123")
    }
    stores.set("doc_gia", { findOne: async () => null })
    stores.set("nhan_vien", { findOne: async () => employee })

    const user = await login(" staff01 ", "password-123")
    assert.equal(user.role, "employee")
    assert.equal(user.username, "staff01")
    assert.equal("password_hash" in user, false)
})

test("migrates a legacy employee password before login", async () => {
    const employee = { _id: new ObjectId(), username: "legacy", mat_khau: "old-password" }
    let update
    const employee_collection = {
        find: () => (async function* () { yield employee })(),
        updateOne: async (...args) => { update = args },
        findOne: async () => ({ ...employee, password_hash: update[1].$set.password_hash, mat_khau: undefined })
    }
    stores.set("doc_gia", {
        find: () => (async function* () {})(),
        updateOne: async () => {},
        findOne: async () => null
    })
    stores.set("nhan_vien", employee_collection)

    await initialize_admin()
    assert.equal(update[0].mat_khau, "old-password")
    assert.equal(update[1].$unset.mat_khau, "")

    const user = await login("legacy", "old-password")
    assert.equal(user.role, "employee")
})

test("does not overwrite an existing initial administrator password", async () => {
    const previous_username = process.env.INITIAL_EMPLOYEE_USERNAME
    const previous_password = process.env.INITIAL_EMPLOYEE_PASSWORD
    let seed_update
    stores.set("doc_gia", {
        find: () => (async function* () {})(),
        updateOne: async () => {}
    })
    stores.set("nhan_vien", {
        find: () => (async function* () {})(),
        updateOne: async (...args) => { seed_update = args }
    })

    process.env.INITIAL_EMPLOYEE_USERNAME = "admin"
    process.env.INITIAL_EMPLOYEE_PASSWORD = "initial-password"
    try {
        await initialize_admin()
        assert.deepEqual(seed_update[1].$setOnInsert.username, "admin")
        assert.equal(seed_update[1].$set, undefined)
    } finally {
        if (previous_username === undefined) delete process.env.INITIAL_EMPLOYEE_USERNAME
        else process.env.INITIAL_EMPLOYEE_USERNAME = previous_username
        if (previous_password === undefined) delete process.env.INITIAL_EMPLOYEE_PASSWORD
        else process.env.INITIAL_EMPLOYEE_PASSWORD = previous_password
    }
})

test("returns an authentication failure for malformed credentials", async () => {
    assert.equal(await login(null, "password"), null)
    assert.equal(await login("staff", 123), null)
})
