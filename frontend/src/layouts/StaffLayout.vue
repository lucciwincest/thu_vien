<script setup>
    import { computed } from "vue"
    import { useRouter } from "vue-router"
    import { useAuthStore } from "../stores/auth"

    const auth = useAuthStore ()
    const router = useRouter ()
    const links = computed (() => [
        { to: "/staff", label: "Tổng quan", icon: "⌂" },
        { to: "/staff/loans", label: "Phiếu mượn", icon: "↔" },
        { to: "/staff/violations", label: "Vi phạm", icon: "!" },
        { to: "/staff/books", label: "Đầu sách", icon: "▤" },
        { to: "/staff/copies", label: "Cuốn sách", icon: "▥" },
        { to: "/staff/publishers", label: "Nhà xuất bản", icon: "⌑" },
        { to: "/staff/readers", label: "Độc giả", icon: "◉" },
        ...(auth.user?.role === "admin" ? [{ to: "/staff/employees", label: "Nhân viên", icon: "♙" }] : [])
    ])

    async function logout () {
        await auth.logout ()
        await router.push ("/")
    }
</script>

<template>
    <div class="min-h-screen bg-slate-950 text-slate-100 lg:flex">
        <aside class="border-b border-slate-800 bg-slate-900 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
            <div class="p-5">
                <RouterLink to="/" class="text-lg font-bold text-cyan-300">▤ Hệ thống quản lý mượn sách</RouterLink>
                <p class="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Quản trị thư viện</p>
                <p class="mt-3 truncate font-medium">{{ auth.user?.ho_ten }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ auth.user?.chuc_vu }}</p>
                <nav class="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-1">
                    <RouterLink
                        v-for="link in links"
                        :key="link.to"
                        :to="link.to"
                        class="rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                        active-class="bg-cyan-400/10 text-cyan-200"
                        exact-active-class="bg-cyan-400/10 text-cyan-200"
                    ><span class="mr-2">{{ link.icon }}</span>{{ link.label }}</RouterLink>
                    <RouterLink to="/" class="rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800">⌕ Danh mục công khai</RouterLink>
                </nav>
            </div>
            <button class="m-5 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800" @click="logout">
                Đăng xuất
            </button>
        </aside>
        <main class="min-w-0 flex-1"><RouterView /></main>
    </div>
</template>
