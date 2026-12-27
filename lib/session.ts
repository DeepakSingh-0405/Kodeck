import "server-only"
import { auth } from "@/auth"
import { db } from "./db"

export async function sessionUserId() {
  const id = (await auth())?.user?.id
  if (!id) return null
  return (await db.user.findUnique({ where: { id }, select: { id: true } }))?.id ?? null
}

export async function requireUserId() {
  const id = await sessionUserId()
  if (!id) throw new Error("Sign in required")
  return id
}
