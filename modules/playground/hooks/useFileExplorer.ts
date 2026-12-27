import { create } from "zustand"
import type { TemplateFile, TemplateFolder } from "../lib/path-to-json"
import type { OpenFile } from "../lib"

interface Workspace {
  templateData: TemplateFolder | null
  openFiles: OpenFile[]
  activeFileID: string | null
  setActiveFileID: (id: string) => void
  openFile: (file: TemplateFile, id: string) => void
  closeFile: (id: string) => void
  closeAllFiles: () => void
  updateFileContent: (id: string, content: string) => void
}

export const createWorkspace = () => create<Workspace>((set, get) => ({
  templateData: null, openFiles: [], activeFileID: null,
  setActiveFileID: activeFileID => set({ activeFileID }),
  openFile(file, id) {
    const { openFiles } = get()
    set({ activeFileID: id, openFiles: openFiles.some(f => f.id === id) ? openFiles :
      [...openFiles, { ...file, id, originalContent: file.content, hasUnsavedChanges: false }] })
  },
  closeFile(id) {
    const { openFiles, activeFileID } = get()
    if (openFiles.some(f => f.id === id && f.hasUnsavedChanges) && !confirm("Discard unsaved changes?")) return
    const rest = openFiles.filter(f => f.id !== id)
    set({ openFiles: rest, activeFileID: activeFileID === id ? rest.at(-1)?.id ?? null : activeFileID })
  },
  closeAllFiles() {
    if (get().openFiles.some(f => f.hasUnsavedChanges) && !confirm("Discard all unsaved changes?")) return
    set({ openFiles: [], activeFileID: null })
  },
  updateFileContent(id, content) {
    set(({ openFiles }) => ({
      openFiles: openFiles.map(file => file.id === id ? { ...file, content, hasUnsavedChanges: file.originalContent !== content } : file),
    }))
  },
}))
