"use server"

import { db } from "@/lib/db"
import { requireUserId } from "@/lib/session"
import type { TemplateFolder } from "../lib/path-to-json"
import { indexTree } from "../lib"

export async function getPlaygroundByID(id: string) {
  return db.playground.findUniqueOrThrow({
    where: { id, userId: await requireUserId() },
    select: { title: true, template: true, updatedAt: true, templateFiles: { select: { content: true } } },
  })
}

export async function saveAndUpdatePlayground(id: string, data: TemplateFolder, version: Date) {
  if (!(version instanceof Date)) throw Error("Missing project version")
  indexTree(data)
  const content = JSON.stringify(data)
  const userId = await requireUserId()
  return db.playground.update({
    where: { id, userId, updatedAt: version },
    data: {
      updatedAt: new Date(Math.max(Date.now(), version.getTime() + 1)),
      templateFiles: { upsert: {
        where: { playgroundId: id }, create: { content }, update: { content },
      } },
    },
    select: { updatedAt: true },
  })
}
