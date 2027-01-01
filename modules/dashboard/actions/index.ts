"use server"

import { db } from "@/lib/db"
import { requireUserId } from "@/lib/session"
import { revalidatePath } from "next/cache"
import type { data } from "../types"

function fields({ title, description }: data) {
  if (!title?.trim()) throw new Error("Project title required")
  return { title: title.trim(), description: description?.trim() }
}

export async function getAllPlaygroundForCurrentUser() {
  const projects = await db.playground.findMany({
    where: { userId: await requireUserId() },
    include: {
      user: { select: { name: true, image: true } },
      templateFiles: { select: { updatedAt: true } },
    },
  })
  return projects.map(({ templateFiles, ...project }) => {
    const saved = templateFiles[0]?.updatedAt
    if (saved && saved > project.updatedAt) project.updatedAt = saved
    return project
  }).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
}

export async function createPlayground(input: data) {
  const project = await db.playground.create({
    data: { ...fields(input), template: input.template, userId: await requireUserId() },
    select: { id: true },
  })
  revalidatePath("/dashboard")
  return project
}

export async function deletePlayground(id: string) {
  await db.playground.delete({ where: { id, userId: await requireUserId() } })
  revalidatePath("/dashboard")
}

export async function updatePlayground(id: string, input: data) {
  await db.playground.update({
    where: { id, userId: await requireUserId() },
    data: fields(input),
  })
  revalidatePath("/dashboard")
}

export async function duplicatePlayground(id: string) {
  const userId = await requireUserId()
  const source = await db.playground.findUniqueOrThrow({
    where: { id, userId }, include: { templateFiles: true },
  })
  const content = source.templateFiles[0]?.content
  await db.playground.create({
    data: {
      userId, title: source.title + "-copy", description: source.description, template: source.template,
      templateFiles: content != null ? { create: { content } } : undefined,
    },
  })
  revalidatePath("/dashboard")
}
