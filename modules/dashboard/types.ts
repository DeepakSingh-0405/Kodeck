import type { Playground } from "@/generated/prisma/client"

export type User = { name: string | null; image: string | null }
export type Project = Playground & { user: User }

export interface data{
    title: string
    description? : string
    template?: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR"
}