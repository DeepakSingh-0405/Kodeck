import { runtimePlan } from "./modules/webcontainer/hooks/runtime"
import test from "node:test"
import assert from "node:assert/strict"
import { templatePaths, templateScripts } from "./lib/template-path"
import { applyChange, indexTree } from "./modules/playground/lib"
import { scanTemplateDirectory } from "./modules/playground/lib/path-to-json"
import { createWorkspace } from "./modules/playground/hooks/useFileExplorer"
import { syncFiles, transformToWebContainerFormat } from "./modules/webcontainer/hooks/transformer"

const file = { filename: "index", fileExtension: "ts", content: "initial" }
const root = { folderName: "root", items: ["a", "b"].map(folderName => ({ folderName, items: [file] })) }

test("save all uses full paths and keeps the last saved snapshot intact", () => {
  const tree = JSON.parse(JSON.stringify(root))
  const { updated } = applyChange(tree, { edits: [
    { id: "a/index.ts", content: "A" }, { id: "b/index.ts", content: "B" },
  ] })
  assert.deepEqual(updated.get("a/index.ts"), { ...file, content: "A" })
  assert.deepEqual(updated.get("b/index.ts"), { ...file, content: "B" })
  assert.deepEqual(tree, root)
})

test("folder moves update tab paths and synchronize runtime files", async () => {
  const { tree, remap } = applyChange(root, { parent: "", remove: root.items[0],
    rename: { folderName: "c", items: [] } })
  assert.equal(remap("a/index.ts"), "c/index.ts")
  assert.equal(remap("b/index.ts"), "b/index.ts")
  const calls: string[] = []
  const fs = {
    rm: async (path: string) => { calls.push("-" + path) },
    mkdir: async (path: string) => { calls.push("+" + path) },
    writeFile: async (path: string) => { calls.push("=" + path) },
  }
  await syncFiles(fs as unknown as Parameters<typeof syncFiles>[0], root, tree)
  assert.deepEqual(calls, ["-a/index.ts", "-a", "+c", "=c/index.ts"])
  assert.equal(applyChange(tree, { parent: "c", remove: file }).remap("c/index.ts"), "")
})

test("reject collisions, traversal and stale paths", () => {
  assert.throws(() => applyChange(root, { parent: "a", add: file }))
  assert.throws(() => applyChange(root, { parent: "", add: { ...file, filename: "../oops" } }))
  assert.throws(() => applyChange(root, { edits: [{ id: "gone", content: "" }] }))
})

test("independent projects and tabs preserve edits", () => {
  const first = createWorkspace(), second = createWorkspace()
  first.getState().openFile(file, "a/index.ts")
  first.getState().updateFileContent("a/index.ts", "unsaved")
  first.getState().openFile(file, "b/index.ts")
  assert.equal(first.getState().openFiles[0].content, "unsaved")
  assert.equal(second.getState().openFiles.length, 0)
})

test("extensionless files retain their names", () => {
  const data = transformToWebContainerFormat({ folderName: "root", items: [
    { ...file, filename: "LICENSE", fileExtension: "" },
  ] })
  assert.deepEqual(data.LICENSE, { file: { contents: "initial" } })
})

for (const key of Object.keys(templatePaths) as (keyof typeof templatePaths)[]) {
  test(key + " scans, mounts as a tree and has the configured startup script", async () => {
    const tree = await scanTemplateDirectory("starter-templates/" + templatePaths[key])
    indexTree(tree)
    assert.ok(runtimePlan(tree).useCi, key + " needs a matching lockfile")
    const pkg = transformToWebContainerFormat(tree)["package.json"]
    assert.ok("file" in pkg && "contents" in pkg.file)
    assert.ok(JSON.parse(String(pkg.file.contents)).scripts[templateScripts[key]])
  })
}

test("credentials validate bcrypt and withhold the hash and OAuth-only accounts", async t => {
  const bcrypt = await import("bcrypt")
  const user = { id: "test", email: "user@example.test", name: "User", image: null }
  let hashedPassword: string | null = await bcrypt.hash("local-test", 4)
  // Use the same singleton injection point as lib/db.ts. Never connect to a real account.
  const singleton = globalThis as typeof globalThis & { prisma?: unknown }
  const previous = singleton.prisma
  t.after(() => { singleton.prisma = previous })
  singleton.prisma = { user: { findUnique: async () => ({ ...user, hashedPassword }) } }
  const { authorizeCredentials } = await import("./auth.config")
  const credentials = { email: user.email, password: "local-test" }
  assert.deepEqual(await authorizeCredentials(credentials), user)
  assert.equal(await authorizeCredentials({ ...credentials, password: "wrong" }), null)
  assert.equal(await authorizeCredentials({ ...credentials, email: "  " }), null)
  assert.equal(await authorizeCredentials({ ...credentials, password: "?".repeat(37) }), null)
  hashedPassword = null
  assert.equal(await authorizeCredentials(credentials), null)
})

test("legacy projects and changed dependencies use npm install until the lockfile matches", () => {
  const manifest = { filename: "package", fileExtension: "json", content: '{"dependencies":{"a":"1"}}' }
  const lock = { ...manifest, filename: "package-lock", content: '{"packages":{"":{"dependencies":{"a":"2"}}}}' }
  const tree = { folderName: "root", items: [manifest] }
  assert.equal(runtimePlan(tree).useCi, false)
  tree.items.push(lock)
  assert.equal(runtimePlan(tree).useCi, false)
  manifest.content = '{"dependencies":{"a":"2"}}'
  const plan = runtimePlan(tree)
  assert.equal(plan.useCi, true)
  tree.items.push(file)
  assert.equal(runtimePlan(tree).key, plan.key)
  lock.content = "invalid"
  assert.equal(runtimePlan(tree).useCi, false)
})
