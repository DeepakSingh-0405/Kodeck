import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { getPlaygroundByID, saveAndUpdatePlayground, type Revision } from "../actions"
import { applyChange, indexTree, type Change } from "../lib"
import { createWorkspace } from "./useFileExplorer"

type Project = Awaited<ReturnType<typeof getPlaygroundByID>>

export function usePlayground(id: string) {
  const [useWorkspace] = useState(() => createWorkspace())
  const workspace = useWorkspace()
  const [playgroundData, setProject] = useState<Pick<Project, "title" | "template">>()
  const [error, setError] = useState("")
  const version = useRef<Revision | null>(null)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      const project = await getPlaygroundByID(id)
      let tree = project.templateFiles[0]?.content
      if (typeof tree === "string") tree = JSON.parse(tree)
      if (tree == null) {
        const response = await fetch("/api/template/" + id, { signal: controller.signal })
        if (!response.ok) throw Error("Unavailable template")
        tree = (await response.json()).templateData
      }
      if (controller.signal.aborted) return
      const data = tree as unknown as import("../lib/path-to-json").TemplateFolder
      indexTree(data)
      version.current = { project: project.updatedAt, files: project.templateFiles[0]?.updatedAt ?? null }
      setProject({ title: project.title, template: project.template })
      useWorkspace.setState({ templateData: data })
    }
    load().catch(() => {
      if (!controller.signal.aborted) setError("Could not load this project. Check your session and connection.")
    })
    return () => controller.abort()
  }, [id, useWorkspace])

  const commit = useCallback(async (change: Change) => {
    if (busy.current) return toast.info("Save in progress. Try again shortly.")
    const { templateData } = useWorkspace.getState()
    if (!templateData || !version.current) return
    busy.current = true
    setSaving(true)
    try {
      const { tree, updated, remap } = applyChange(templateData, change)
      version.current = await saveAndUpdatePlayground(id, tree, version.current)
      useWorkspace.setState(state => {
        const openFiles = state.openFiles.flatMap(tab => {
          const id = remap(tab.id)
          const file = updated.get(id)
          if (!file || "items" in file) return []
          return [{ ...file, id, originalContent: file.content, content: tab.content, hasUnsavedChanges: tab.content !== file.content }]
        })
        const active = remap(state.activeFileID ?? "")
        return { templateData: tree, openFiles, activeFileID: active || openFiles.at(-1)?.id || null }
      })
      toast.success("Project saved")
    } catch {
      toast.error("Save failed. Check filenames, connection and project version. Copy unsaved edits before reloading.")
    } finally {
      busy.current = false
      setSaving(false)
    }
  }, [id, useWorkspace])

  return { ...workspace, playgroundData, error, commit, saving }
}
