import { createRouter, createWebHistory } from "vue-router";
import SearchPage from "@/views/SearchPage.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "Search", component: SearchPage },
    // /SetList, /SetList/Personal (old links), /SetList/Example (Starter standards), /SetList/Shared?list=…
    { path: "/SetList/:mode?", name: "SetList", component: () => import("@/views/SetListPage.vue"), props: true },
    { path: "/how-it-works", name: "HowItWorks", component: () => import("@/views/HowItWorks.vue") },
    // The Editions pages became the edition filter (DESIGN.md).
    { path: "/index/:edition", redirect: (to) => ({ path: "/", query: { ed: String(to.params.edition) } }) },
    { path: "/:pathMatch(.*)*", name: "NotFound", component: () => import("@/views/NotFound.vue") },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path !== from.path ? { top: 0 } : undefined),
});

export default router;
