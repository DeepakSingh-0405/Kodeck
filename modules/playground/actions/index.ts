"use server"

import { auth } from "@/auth"
import { db } from "@/lib/db"
import { requireUserId } from "@/lib/session"
import type { TemplateFolder } from "../lib/path-to-json"
import { indexTree } from "../lib"

export async function getPlaygroundByID(id: string) {
  return db.playground.findUniqueOrThrow({
    where: { id, userId: await requireUserId() },
    select: { title: true, template: true, updatedAt: true, templateFiles: { select: { content: true, updatedAt: true } } },
  })
}

export type Revision = { project: Date; files: Date | null }

export async function saveAndUpdatePlayground(id: string, tree: TemplateFolder, revision: Revision) {
  const userId = (await auth())?.user?.id
  if (!userId) throw Error("Sign in required")
  if (!(revision.project instanceof Date) || !(revision.files === null || revision.files instanceof Date))
    throw Error("Missing project version")

  indexTree(tree)
  const owner = { id, userId, user: { is: { id: userId } }, updatedAt: revision.project }
  const updatedAt = new Date(Math.max(Date.now(), (revision.files ?? revision.project).getTime() + 1))
  const data = { content: JSON.stringify(tree), updatedAt }

  if (revision.files === null) {
    // Create the first snapshot through its owner. A second create cannot replace it.
    await db.playground.update({
      where: owner,
      data: { updatedAt, templateFiles: { create: data } },
      select: { id: true },
    })
    return { project: updatedAt, files: updatedAt }
  }

  // Later saves only touch the snapshot. Match both revisions and the signed-in owner.
  const result = await db.templateFile.updateMany({
    where: { playgroundId: id, updatedAt: revision.files, playground: { is: owner } },
    data,
  })
  if (result.count !== 1) throw Error("Project changed or unavailable")
  return { project: revision.project, files: updatedAt }
}
