import Github from "next-auth/providers/github"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import type { NextAuthConfig } from "next-auth"
import { db } from "@/lib/db"
import bcrypt from "bcrypt"

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET)
export const githubEnabled = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET)

export async function authorizeCredentials(credentials: Partial<Record<"email" | "password", unknown>>) {
  const { email, password } = credentials
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password || Buffer.byteLength(password) > 72) return null
  const user = await db.user.findUnique({
      where: { email: email.trim() },
      select: { id: true, name: true, email: true, image: true, hashedPassword: true },
  })
  if (!user?.hashedPassword || !await bcrypt.compare(password, user.hashedPassword)) return null
  return { id: user.id, name: user.name, email: user.email, image: user.image }
}

export default {
    providers: [
        ...(githubEnabled ? [Github] : []),
        ...(googleEnabled ? [Google] : []),
        Credentials({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email", placeholder: "Email" },
                password: { label: "Password", type: "password", placeholder: "Password" },
            },
            authorize: authorizeCredentials,
        })
    ]
} satisfies NextAuthConfig