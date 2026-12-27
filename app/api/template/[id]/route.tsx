import { db } from "@/lib/db"
import { sessionUserId } from "@/lib/session"
import { templatePaths } from "@/lib/template-path"
import { scanTemplateDirectory } from "@/modules/playground/lib/path-to-json"
import path from "node:path"

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId()
  if (!userId) return new Response(null, { status: 401 })
  const { id } = await params
  if (!/^[a-f0-9]{24}$/i.test(id)) return new Response(null, { status: 400 })
  const project = await db.playground.findUnique({ where: { id, userId }, select: { template: true } })
  if (!project) return new Response(null, { status: 404 })
  const directory = path.join(process.cwd(), "starter-templates", templatePaths[project.template])
  const templateData = await scanTemplateDirectory(directory)
  return Response.json({ success: true, templateData })
}
