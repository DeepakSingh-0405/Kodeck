import assert from "node:assert/strict"
import test from "node:test"

const origin = new URL("http://127.0.0.1:" + (process.env.PORT || 3000))

for (const [path, status] of Object.entries({
  "/": 200,
  "/auth/sign-in": 200,
  "/auth/sign-up": 200,
  "/api/auth/providers": 200,
  "/api/auth/session": 200,
  "/api/template/audit": 401,
  "/dashboard": 307,
  "/playground/audit": 307,
})) {
  test("signed out " + path, async () => {
    const response = await fetch(new URL(path, origin), {
      redirect: "manual", signal: AbortSignal.timeout(60000),
    })
    assert.equal(response.status, status)
    if (status === 307) {
      assert.equal(new URL(response.headers.get("location"), origin).href, new URL("/auth/sign-in", origin).href)
    } else if (path === "/api/auth/session") {
      assert.equal(await response.json(), null)
    } else if (path === "/api/auth/providers") {
      assert.equal((await response.json()).credentials.type, "credentials")
    } else if (status === 200) {
      assert.match(await response.text(), /<\/html>/)
    }
    if (!response.bodyUsed) await response.body?.cancel()
  })
}

