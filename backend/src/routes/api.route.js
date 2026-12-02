const express = require ("express")
const auth = require ("../middleware/auth")
const auth_controller = require ("../controllers/auth.controller")
const catalog_controller = require ("../controllers/catalog.controller")
const circulation_controller = require ("../controllers/circulation.controller")
const management_controller = require ("../controllers/management.controller")

const router = express.Router ()
const reader_only = auth.require_auth ("reader")
const staff_only = auth.require_auth ("employee", "admin")
const admin_only = auth.require_auth ("admin")

router.post ("/auth/register", auth_controller.register)
router.post ("/auth/login", auth_controller.login)
router.post ("/auth/logout", auth.require_auth (), auth_controller.logout)
router.get ("/auth/me", auth.require_auth (), auth_controller.current_user)

router.get ("/public/books", catalog_controller.list_books)

router.get ("/reader/dashboard", reader_only, circulation_controller.reader_dashboard)
router.get ("/reader/profile", reader_only, auth_controller.current_user)
router.put ("/reader/profile", reader_only, circulation_controller.update_profile)
router.get ("/reader/loans", reader_only, circulation_controller.reader_loans)
router.post ("/reader/loan-requests", reader_only, circulation_controller.request_loan)
router.put ("/reader/loans/:id/cancel", reader_only, circulation_controller.cancel_reader_loan)
router.get ("/reader/violations", reader_only, circulation_controller.reader_violations)

router.get ("/staff/dashboard", staff_only, circulation_controller.staff_dashboard)
router.get ("/staff/loans", staff_only, circulation_controller.staff_loans)
router.put ("/staff/loans/:id/approve", staff_only, circulation_controller.approve_loan)
router.put ("/staff/loans/:id/cancel", staff_only, circulation_controller.cancel_loan)
router.put ("/staff/loans/:id/return", staff_only, circulation_controller.return_loan)
router.get ("/staff/violations", staff_only, circulation_controller.staff_violations)
router.post ("/staff/violations", staff_only, circulation_controller.create_violation)
router.put ("/staff/violations/:id/resolve", staff_only, circulation_controller.resolve_violation)

for (const resource of ["publishers", "books", "copies", "readers"]) {
    const handlers = management_controller.create_handlers (resource)
    const resource_router = express.Router ()
    resource_router.use (staff_only)
    resource_router.get ("/", handlers.list)
    resource_router.post ("/", handlers.create)
    resource_router.put ("/:id", handlers.update)
    resource_router.delete ("/:id", handlers.remove)
    router.use (`/staff/${resource}`, resource_router)
}

const employees = management_controller.create_handlers ("employees")
router.get ("/staff/employees", admin_only, employees.list)
router.post ("/staff/employees", admin_only, employees.create)
router.put ("/staff/employees/:id", admin_only, employees.update)
router.delete ("/staff/employees/:id", admin_only, employees.remove)

module.exports = router
