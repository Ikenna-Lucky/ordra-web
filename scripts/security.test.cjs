const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
class MockResponse extends Response {
  cookies = {
    values: new Map(),
    set: (name, value, options) =>
      this.cookies.values.set(name, { value, ...options }),
  };
  static json(value, options = {}) {
    return new MockResponse(JSON.stringify(value), options);
  }
  static redirect(url) {
    return new MockResponse(null, {
      status: 307,
      headers: { location: String(url) },
    });
  }
  static next() {
    return new MockResponse(null, { status: 200 });
  }
}
function load(file, fetcher, env = {}) {
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(output, {
    exports,
    require: (name) => {
      if (name === "next/server") return { NextResponse: MockResponse };
      if (name === "@/lib/server-session")
        return {
          TENANT_COOKIE: "ordra_tenant_session",
          PLATFORM_COOKIE: "ordra_platform_session",
          cookieOptions: {
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            path: "/",
          },
          backendUrl: () => "http://backend/api",
        };
      throw new Error(name);
    },
    process: { env },
    Headers,
    Response,
    AbortSignal,
    URL,
    Date,
    fetch: fetcher,
  });
  return exports;
}
function req(
  method = "GET",
  cookies = {},
  origin = "http://site",
  url = "http://site/api/backend/auth/me",
) {
  const headers = new Headers();
  if (origin) headers.set("origin", origin);
  return {
    method,
    headers,
    cookies: {
      get: (name) => (cookies[name] ? { value: cookies[name] } : undefined),
    },
    nextUrl: new URL(url),
    url,
    arrayBuffer: async () => new TextEncoder().encode("{}").buffer,
  };
}
const params = (...path) => ({ params: Promise.resolve({ path }) });
test("gateway rejects unsigned requests without contacting backend", async () => {
  const route = load("app/api/backend/[...path]/route.ts", () => {
    throw new Error("must not fetch");
  });
  assert.equal((await route.GET(req(), params("auth", "me"))).status, 401);
});
test("gateway blocks forged and missing origins on mutations", async () => {
  const route = load("app/api/backend/[...path]/route.ts", () => {
    throw new Error("must not fetch");
  });
  for (const origin of ["http://evil", null])
    assert.equal(
      (await route.POST(req("POST", {}, origin), params("auth", "login")))
        .status,
      403,
    );
});
test("password reset works for someone who is signed out", async () => {
  const sent = [];
  const route = load("app/api/backend/[...path]/route.ts", async (url) => {
    sent.push(new URL(url).pathname.split("/").pop());
    return Response.json({ message: "ok" });
  });
  for (const path of ["forgot-password", "reset-password"])
    assert.equal(
      (await route.POST(req("POST"), params("auth", path))).status,
      200,
    );
  assert.deepEqual(sent, ["forgot-password", "reset-password"]);
});
test("login stores token only in HttpOnly cookie, never response JSON", async () => {
  const route = load("app/api/backend/[...path]/route.ts", async () =>
    Response.json({
      accessToken: "private-token",
      expiresAt: "2099-01-01T00:00:00Z",
      tenantId: "t",
      userId: "u",
    }),
  );
  const response = await route.POST(req("POST"), params("auth", "login"));
  const json = await response.json();
  assert.equal(json.accessToken, "cookie-session");
  const cookie = response.cookies.values.get("ordra_tenant_session");
  assert.equal(cookie.value, "private-token");
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.secure, true);
  assert.equal(cookie.sameSite, "lax");
});
test("gateway forwards cookie authentication and ignores browser bearer headers", async () => {
  let sent;
  const route = load(
    "app/api/backend/[...path]/route.ts",
    async (url, options) => {
      sent = options.headers;
      return Response.json({ ok: true });
    },
  );
  const request = req("GET", { ordra_tenant_session: "real" });
  request.headers.set("authorization", "Bearer forged");
  await route.GET(request, params("auth", "me"));
  assert.equal(sent.get("authorization"), "Bearer real");
});
test("tenant cookie cannot authenticate platform operations", async () => {
  const route = load("app/api/backend/[...path]/route.ts", () => {
    throw new Error("must not fetch");
  });
  assert.equal(
    (
      await route.GET(
        req("GET", { ordra_tenant_session: "tenant" }),
        params("platform", "access-requests"),
      )
    ).status,
    401,
  );
});
test("expired sessions clear cookies", async () => {
  const route = load(
    "app/api/backend/[...path]/route.ts",
    async () => new Response("{}", { status: 401 }),
  );
  const response = await route.GET(
    req("GET", { ordra_tenant_session: "expired" }),
    params("auth", "me"),
  );
  assert.equal(response.cookies.values.get("ordra_tenant_session").maxAge, 0);
});
test("gateway never exposes development provisioning", async () => {
  const route = load("app/api/backend/[...path]/route.ts", () => {
    throw new Error("must not fetch");
  });
  assert.equal(
    (await route.POST(req("POST"), params("tenants", "provision"))).status,
    403,
  );
});
test("server rejects anonymous or expired sessions before workspace render", async () => {
  const proxy = load(
    "proxy.ts",
    async () => new Response(null, { status: 401 }),
  ).proxy;
  for (const cookies of [{}, { ordra_tenant_session: "expired" }]) {
    const response = await proxy(
      req("GET", cookies, null, "http://site/orders/new"),
    );
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get("location")).pathname, "/login");
  }
});
test("server verifies live session; backend outage does not render private pages", async () => {
  assert.equal(
    (
      await load("proxy.ts", async () => Response.json({})).proxy(
        req("GET", { ordra_tenant_session: "ok" }),
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await load("proxy.ts", async () => {
        throw new Error("offline");
      }).proxy(req("GET", { ordra_tenant_session: "ok" }))
    ).status,
    503,
  );
});

test("logout forwards revocation and clears its cookie", async () => {
  let forwarded;
  const route = load(
    "app/api/backend/[...path]/route.ts",
    async (url, options) => {
      forwarded = { url, options };
      return Response.json({ revoked: true });
    },
  );
  const response = await route.POST(
    req("POST", { ordra_tenant_session: "active" }),
    params("auth", "logout"),
  );
  assert.equal(forwarded.url, "http://backend/api/auth/logout");
  assert.equal(forwarded.options.headers.get("authorization"), "Bearer active");
  assert.equal(response.cookies.values.get("ordra_tenant_session").maxAge, 0);
});

test("gateway sends the visitor's address with the secret on public routes", async () => {
  let sent;
  const route = load(
    "app/api/backend/[...path]/route.ts",
    async (url, options) => {
      sent = options.headers;
      return Response.json({}, { status: 400 });
    },
    { GATEWAY_SECRET: "shared-secret" },
  );
  const request = req("POST");
  request.headers.set("x-forwarded-for", "203.0.113.7, 10.0.0.1");
  request.headers.set("x-ordra-visitor-ip", "198.51.100.1");
  request.headers.set("x-ordra-gateway-secret", "forged");
  await route.POST(request, params("auth", "login"));
  assert.equal(sent.get("x-ordra-visitor-ip"), "203.0.113.7");
  assert.equal(sent.get("x-ordra-gateway-secret"), "shared-secret");
});
test("gateway sends no visitor address when the secret is not set", async () => {
  let sent;
  const route = load(
    "app/api/backend/[...path]/route.ts",
    async (url, options) => {
      sent = options.headers;
      return Response.json({}, { status: 400 });
    },
  );
  const request = req("POST");
  request.headers.set("x-forwarded-for", "203.0.113.7");
  request.headers.set("x-ordra-visitor-ip", "198.51.100.1");
  await route.POST(request, params("auth", "login"));
  assert.equal(sent.has("x-ordra-visitor-ip"), false);
  assert.equal(sent.has("x-ordra-gateway-secret"), false);
});
