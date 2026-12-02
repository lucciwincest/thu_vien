<script setup>
    import { useAuthStore } from "../stores/auth"

    const auth = useAuthStore ()
</script>

<template>
    <div class="min-h-screen bg-slate-950 text-slate-100">
        <header class="border-b border-slate-800 bg-slate-950/90">
            <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
                <RouterLink to="/" class="flex items-center gap-3 text-lg font-semibold">
                    <span class="grid size-10 place-items-center rounded-xl bg-cyan-400/15 text-xl text-cyan-300">▤</span>
                    Hệ thống quản lý mượn sách
                </RouterLink>
                <nav class="flex items-center gap-2 text-sm">
                    <RouterLink to="/" class="rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-800">Tra cứu sách</RouterLink>
                    <template v-if="auth.user">
                        <RouterLink
                            :to="auth.user.role === 'reader' ? '/reader' : '/staff'"
                            class="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400"
                        >Khu vực của tôi</RouterLink>
                    </template>
                    <template v-else>
                        <RouterLink to="/login" class="rounded-lg px-3 py-2 text-slate-300 hover:bg-slate-800">Đăng nhập</RouterLink>
                        <RouterLink to="/register" class="rounded-lg bg-cyan-500 px-4 py-2 font-medium text-slate-950 hover:bg-cyan-400">Tạo tài khoản</RouterLink>
                    </template>
                </nav>
            </div>
        </header>
        <RouterView />
        <footer class="border-t border-slate-800 px-5 py-6 text-center text-sm text-slate-500">
            Hệ thống quản lý mượn sách · Không gian đọc dành cho mọi người
        </footer>
    </div>
</template>
