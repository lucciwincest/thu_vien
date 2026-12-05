import { createRouter, createWebHistory } from "vue-router"
import { useAuthStore } from "../stores/auth"

// Khoi tao router va danh sach cac route cua ung dung.
const router = createRouter ({
    history: createWebHistory (),
    routes: [
        // Trang public va danh sach sach.
        {
            path: "/",
            component: () => import ("../layouts/PublicLayout.vue"),
            children: [
                { path: "", name: "catalog", component: () => import ("../views/CatalogView.vue") }
            ]
        },
        // Trang dang nhap.
        {
            path: "/login",
            component: () => import ("../layouts/PublicLayout.vue"),
            children: [{ path: "", name: "login", component: () => import ("../views/LoginView.vue"), meta: { public: true } }]
        },
        // Trang dang ky.
        {
            path: "/register",
            component: () => import ("../layouts/PublicLayout.vue"),
            children: [{ path: "", name: "register", component: () => import ("../views/RegisterView.vue"), meta: { public: true } }]
        },
        // Nhung trang nay chi dung cho nguoi doc co role reader.
        {
            path: "/reader",
            component: () => import ("../layouts/ReaderLayout.vue"),
            meta: { roles: ["reader"] },
            children: [
                { path: "", name: "reader-dashboard", component: () => import ("../views/ReaderDashboardView.vue") },
                { path: "loans", name: "reader-loans", component: () => import ("../views/ReaderLoansView.vue") },
                { path: "violations", name: "reader-violations", component: () => import ("../views/ReaderViolationsView.vue") },
                { path: "profile", name: "reader-profile", component: () => import ("../views/ProfileView.vue") }
            ]
        },
        // Nhung trang nay dung cho nhan vien va admin.
        {
            path: "/staff",
            component: () => import ("../layouts/StaffLayout.vue"),
            meta: { roles: ["employee", "admin"] },
            children: [
                { path: "", name: "staff-dashboard", component: () => import ("../views/StaffDashboardView.vue") },
                { path: "loans", name: "staff-loans", component: () => import ("../views/StaffLoansView.vue") },
                { path: "violations", name: "staff-violations", component: () => import ("../views/StaffViolationsView.vue") },
                { path: "publishers", name: "publishers", component: () => import ("../views/ManagementView.vue"), props: { resource: "publishers" } },
                { path: "books", name: "books", component: () => import ("../views/ManagementView.vue"), props: { resource: "books" } },
                { path: "copies", name: "copies", component: () => import ("../views/ManagementView.vue"), props: { resource: "copies" } },
                { path: "readers", name: "readers", component: () => import ("../views/ManagementView.vue"), props: { resource: "readers" } },
                { path: "employees", name: "employees", component: () => import ("../views/ManagementView.vue"), props: { resource: "employees" }, meta: { roles: ["admin"] } }
            ]
        },
        // Route catch-all hien thi trang 404 khi URL khong ton tai.
        { path: "/:pathMatch(.*)*", name: "not-found", component: () => import ("../views/NotFoundView.vue") }
    ]
})

// Tra ve trang chu tuong ung voi tung role.
function home_for_role (role) {
    if (role === "reader") return "/reader"
    if (role === "employee" || role === "admin") return "/staff"
    return null
}

// Kiem tra dang nhap va phan quyen truoc moi lan doi route.
router.beforeEach (async to => {
    const auth = useAuthStore ()
    try {
        await auth.initialize ()
    } catch {
        // Neu dang o trang dang nhap thi giu nguyen; cac route khac yeu cau dang nhap lai.
        if (to.name === "login") return true
        return { name: "login", query: { error: "session" } }
    }

    // User da dang nhap khong can truy cap lai cac trang public nhu login/register.
    if (to.meta.public && auth.user) {
        const home = home_for_role (auth.user.role)
        if (home) return home
        auth.clear_session ()
    }

    // Route co yeu cau role nhung user chua dang nhap thi chuyen den trang dang nhap.
    if (to.meta.roles && !auth.user) return { name: "login", query: { redirect: to.fullPath } }
    // User da dang nhap nhung khong dung role thi chuyen ve trang chu cua minh.
    if (to.meta.roles && !to.meta.roles.includes (auth.user.role)) {
        const home = home_for_role (auth.user.role)
        if (home && home !== to.path) return home
        auth.clear_session ()
        return { name: "login", query: { error: "role" } }
    }

    return true
})

export default router
