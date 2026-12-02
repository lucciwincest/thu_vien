import { createRouter, createWebHistory } from "vue-router"
import { useAuthStore } from "../stores/auth"

const router = createRouter ({
    history: createWebHistory (),
    routes: [
        {
            path: "/",
            component: () => import ("../layouts/PublicLayout.vue"),
            children: [
                { path: "", name: "catalog", component: () => import ("../views/CatalogView.vue") }
            ]
        },
        {
            path: "/login",
            component: () => import ("../layouts/PublicLayout.vue"),
            children: [{ path: "", name: "login", component: () => import ("../views/LoginView.vue"), meta: { public: true } }]
        },
        {
            path: "/register",
            component: () => import ("../layouts/PublicLayout.vue"),
            children: [{ path: "", name: "register", component: () => import ("../views/RegisterView.vue"), meta: { public: true } }]
        },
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
        { path: "/:pathMatch(.*)*", name: "not-found", component: () => import ("../views/NotFoundView.vue") }
    ]
})

function home_for_role (role) {
    if (role === "reader") return "/reader"
    if (role === "employee" || role === "admin") return "/staff"
    return null
}

router.beforeEach (async to => {
    const auth = useAuthStore ()
    try {
        await auth.initialize ()
    } catch {
        if (to.name === "login") return true
        return { name: "login", query: { error: "session" } }
    }

    if (to.meta.public && auth.user) {
        const home = home_for_role (auth.user.role)
        if (home) return home
        auth.clear_session ()
    }

    if (to.meta.roles && !auth.user) return { name: "login", query: { redirect: to.fullPath } }
    if (to.meta.roles && !to.meta.roles.includes (auth.user.role)) {
        const home = home_for_role (auth.user.role)
        if (home && home !== to.path) return home
        auth.clear_session ()
        return { name: "login", query: { error: "role" } }
    }

    return true
})

export default router
