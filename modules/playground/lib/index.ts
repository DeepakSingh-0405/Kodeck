import type { TemplateFile, TemplateFolder, TemplateItem } from "./path-to-json"

export function nameOf(item: TemplateItem) {
  return "items" in item ? item.folderName : item.filename + (item.fileExtension ? "." + item.fileExtension : "")
}

export const joinPath = (parent: string, name: string) => parent ? parent + "/" + name : name

export function indexTree(root: TemplateFolder) {
  const nodes = new Map<string, TemplateItem>()
  function visit(folder: TemplateFolder, parent: string) {
    if (typeof folder.folderName !== "string" || !Array.isArray(folder.items)) throw Error("Invalid folder")
    nodes.set(parent, folder)
    for (const item of folder.items) {
      if (!("items" in item) && (typeof item.filename !== "string" || typeof item.content !== "string" ||
          typeof item.fileExtension !== "string" || "folderName" in item)) throw Error("Invalid file")
      const name = nameOf(item)
      const path = joinPath(parent, name)
      if (!name?.trim() || [".", ".."].includes(name) || /[\\/\0]/.test(name) || nodes.has(path))
        throw Error("Invalid or duplicate path")
      if ("items" in item) visit(item, path)
      else nodes.set(path, item)
    }
  }
  visit(root, "")
  return nodes
}

export type Change =
  | { edits: { id: string; content: string }[] }
  | { parent: string; add: TemplateItem }
  | { parent: string; remove: TemplateItem; rename?: TemplateItem }

export function applyChange(root: TemplateFolder, change: Change) {
  const tree = structuredClone(root)
  const nodes = indexTree(tree)
  let from = "", to = ""
  if ("edits" in change) {
    for (const { id, content } of change.edits) {
      const file = nodes.get(id)
      if (!file || "items" in file) throw Error("Missing file")
      file.content = content
    }
  } else {
    const folder = nodes.get(change.parent)
    if (!folder || !("items" in folder)) throw Error("Missing folder")
    if ("add" in change) folder.items.push(change.add)
    else {
      from = joinPath(change.parent, nameOf(change.remove))
      const item = nodes.get(from)
      if (!item) throw Error("Missing item")
      if (change.rename) {
        if ("items" in item) item.folderName = nameOf(change.rename)
        else Object.assign(item, change.rename, { content: item.content })
        to = joinPath(change.parent, nameOf(item))
      } else folder.items.splice(folder.items.indexOf(item), 1)
    }
  }
  const updated = indexTree(tree)
  const remap = (id: string) => from && (id === from || id.startsWith(from + "/"))
    ? to && to + id.slice(from.length) : id
  return { tree, updated, remap }
}

export type OpenFile = TemplateFile & { id: string; hasUnsavedChanges: boolean; originalContent: string }
