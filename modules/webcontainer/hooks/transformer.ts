import type { FileSystemTree, WebContainer } from "@webcontainer/api"
import type { TemplateFolder } from "../../playground/lib/path-to-json"
import { nameOf, indexTree } from "../../playground/lib"

export function transformToWebContainerFormat(folder: TemplateFolder): FileSystemTree {
  return Object.fromEntries(folder.items.map(item => [nameOf(item), "items" in item
    ? { directory: transformToWebContainerFormat(item) }
    : { file: { contents: item.content } }]))
}

export async function syncFiles(fs: WebContainer["fs"], before: TemplateFolder, after: TemplateFolder) {
  const old = indexTree(before)
  const next = indexTree(after)
  for (const [path, node] of [...old].reverse()) {
    const updated = next.get(path)
    if (path && (!updated || ("items" in node) !== ("items" in updated)))
      await fs.rm(path, { recursive: true, force: true })
  }
  for (const [path, node] of next) {
    if (!path) continue
    const previous = old.get(path)
    if ("items" in node) {
      if (!previous || !("items" in previous)) await fs.mkdir(path, { recursive: true })
    } else if (!previous || "items" in previous || previous.content !== node.content) {
      await fs.writeFile(path, node.content)
    }
  }
}
