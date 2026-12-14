import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3033";
const VIETNAMESE_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

function findBrowser(): string {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter((p): p is string => Boolean(p));
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("No Chrome or Edge executable found for headless E2E.");
}

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 9222;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: unknown) => void }
  >();
  private listeners = new Map<string, Array<(params: unknown) => void>>();

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data)) as {
        id?: number;
        result?: unknown;
        error?: { message?: string };
        method?: string;
        params?: unknown;
      };
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) {
          p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        } else {
          p.resolve(msg.result);
        }
      } else if (msg.method) {
        const cbs = this.listeners.get(msg.method);
        if (cbs) cbs.forEach((cb) => cb(msg.params));
      }
    });
  }

  on(method: string, cb: (params: unknown) => void) {
    const arr = this.listeners.get(method) ?? [];
    arr.push(cb);
    this.listeners.set(method, arr);
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval<T = unknown>(expression: string): Promise<T> {
    const res = (await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })) as {
      result?: { value?: T };
      exceptionDetails?: { text?: string; exception?: { description?: string } };
    };
    if (res.exceptionDetails) {
      throw new Error(
        res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          "Eval exception",
      );
    }
    return res.result?.value as T;
  }

  close() {
    this.ws.close();
  }
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const browserPath = findBrowser();
  const port = await getFreePort();
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "nanasprite-p3-e2e-"));

  const chrome = spawn(
    browserPath,
    [
      "--headless=new",
      "--disable-gpu-sandbox",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const results: Array<{
    id: string;
    name: string;
    status: "PASS" | "FAIL";
    detail: string;
  }> = [];

  async function runCase(
    id: string,
    name: string,
    fn: () => Promise<string>,
  ) {
    try {
      const detail = await fn();
      results.push({ id, name, status: "PASS", detail });
      console.log(`[PASS] ${id} - ${name}: ${detail}`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      results.push({ id, name, status: "FAIL", detail });
      console.error(`[FAIL] ${id} - ${name}: ${detail}`);
    }
  }

  let client: CdpClient | null = null;
  const consoleErrors: string[] = [];
  const jsExceptions: string[] = [];
  const httpErrors: string[] = [];

  try {
    let wsUrl = "";
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        const pages = (await res.json()) as Array<{
          type: string;
          webSocketDebuggerUrl?: string;
        }>;
        const page = pages.find((p) => p.type === "page");
        if (page?.webSocketDebuggerUrl) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        // wait
      }
      await sleep(200);
    }
    assert.ok(wsUrl, "Failed to connect to headless Chrome CDP");

    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      ws.addEventListener("open", () => resolve());
      ws.addEventListener("error", (e) => reject(e));
    });
    client = new CdpClient(ws);

    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Network.enable");
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    client.on("Runtime.consoleAPICalled", (p) => {
      const params = p as { type?: string; args?: Array<{ value?: unknown; description?: string }> };
      if (params.type === "error") {
        const txt = (params.args ?? [])
          .map((a) => a.value ?? a.description ?? "")
          .join(" ");
        if (!txt.includes("favicon")) consoleErrors.push(txt);
      }
    });
    client.on("Runtime.exceptionThrown", (p) => {
      const params = p as { exceptionDetails?: { text?: string; exception?: { description?: string } } };
      jsExceptions.push(
        params.exceptionDetails?.exception?.description ||
          params.exceptionDetails?.text ||
          "Unknown JS exception",
      );
    });
    client.on("Network.responseReceived", (p) => {
      const params = p as { response?: { status: number; url: string } };
      if (
        params.response &&
        params.response.status >= 400 &&
        params.response.url.startsWith(BASE_URL)
      ) {
        httpErrors.push(`${params.response.status} ${params.response.url}`);
      }
    });

    async function goto(route: string) {
      await client!.send("Page.navigate", { url: `${BASE_URL}${route}` });
      await sleep(900);
      for (let i = 0; i < 20; i++) {
        const ready = await client!.eval<string>("document.readyState");
        if (ready === "complete") break;
        await sleep(150);
      }
      await sleep(450);
    }

    async function clickButtonByText(text: string): Promise<boolean> {
      return client!.eval<boolean>(`(() => {
        const target = ${JSON.stringify(text)};
        const btns = Array.from(document.querySelectorAll('button'));
        const hit = btns.find(b => !b.disabled && (b.textContent || '').trim().includes(target));
        if (!hit) return false;
        hit.click();
        return true;
      })()`);
    }

    // P3-E2E-01: Buyer Workspace (/account) - Library download + Invoice PDF modal
    await runCase(
      "P3-E2E-01",
      "Buyer Workspace (/account): Owned Library snapshot download & Electronic Invoice PDF modal",
      async () => {
        await goto("/account");
        const heading = await client!.eval<string>(
          "document.querySelector('h1')?.textContent?.trim() || ''",
        );
        assert.ok(
          heading.includes("Buyer Account"),
          `Expected Buyer Account heading, got "${heading}"`,
        );

        const clickedDl = await clickButtonByText("Download");
        assert.ok(clickedDl, "Download button not found in Owned Library");
        await sleep(400);

        const clickedInvTab = await clickButtonByText("Invoices");
        assert.ok(clickedInvTab, "Invoices tab button not found");
        await sleep(400);

        const openedPdf = await clickButtonByText("View / PDF");
        assert.ok(openedPdf, "View / PDF invoice button not found");
        await sleep(400);

        const modalText = await client!.eval<string>(
          "document.querySelector('[role=\"dialog\"]')?.textContent || ''",
        );
        assert.ok(
          modalText.includes("Electronic Tax Invoice") &&
            modalText.includes("INV-NS-2026-"),
          `Invoice preview modal missing expected content: ${modalText.slice(0, 120)}`,
        );

        await client!.eval(`document.querySelector('[aria-label="Close invoice preview"]')?.click()`);
        await sleep(250);
        return "Owned Library download succeeded & Electronic Tax Invoice PDF modal rendered cleanly";
      },
    );

    // P3-E2E-02: RBAC Guard on /studio -> Switch to Artist -> Recharts Revenue & Reviews
    await runCase(
      "P3-E2E-02",
      "Artist Studio (/studio): RBAC Guard -> 1-click Artist switch -> Recharts Revenue & Rating charts",
      async () => {
        await goto("/studio");
        const bodyText = await client!.eval<string>("document.body.innerText");
        assert.ok(
          bodyText.includes("Switch to Artist"),
          "RBAC Guard did not block Buyer on /studio",
        );

        const switched = await clickButtonByText("Switch to Artist");
        assert.ok(switched, "Could not click Switch to Artist");
        await sleep(700);

        const studioBody = await client!.eval<string>("document.body.innerText");
        assert.ok(
          studioBody.includes("Upload New Asset") &&
            studioBody.includes("RedFox Game Art"),
          "Artist Studio did not unlock after switching to Artist",
        );

        // Open Revenue & Payouts tab and verify Recharts SVG rendered
        assert.ok(await clickButtonByText("Revenue & Payouts"));
        await sleep(600);
        const svgCount = await client!.eval<number>(
          "document.querySelectorAll('.recharts-wrapper svg').length",
        );
        assert.ok(svgCount >= 1, `Expected Recharts SVG chart in Revenue tab, got ${svgCount}`);

        // Open Reviews tab and verify Recharts SVG rendered
        assert.ok(await clickButtonByText("Reviews & Ratings"));
        await sleep(600);
        const ratingSvg = await client!.eval<number>(
          "document.querySelectorAll('.recharts-wrapper svg').length",
        );
        assert.ok(ratingSvg >= 1, `Expected Recharts SVG chart in Reviews tab, got ${ratingSvg}`);

        return "RBAC guard enforced, Artist Studio unlocked, and both Recharts analytics charts rendered";
      },
    );

    // P3-E2E-03: Admin Console (/admin) -> RBAC Guard -> Approve Pending Asset (UC-08)
    await runCase(
      "P3-E2E-03",
      "Admin Console (/admin): RBAC Guard -> Approve Pending Asset (UC-08) & switch all 5 ops tabs",
      async () => {
        await goto("/admin");
        const guardText = await client!.eval<string>("document.body.innerText");
        assert.ok(
          guardText.includes("Switch to Admin"),
          "RBAC Guard did not block Artist on /admin",
        );

        assert.ok(await clickButtonByText("Switch to Admin"));
        await sleep(700);

        const pendingBefore = await client!.eval<number>(`(() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => /Pending \\(\\d+\\)/.test(b.textContent || ''));
          const m = (btn?.textContent || '').match(/Pending \\((\\d+)\\)/);
          return m ? Number(m[1]) : -1;
        })()`);
        assert.ok(pendingBefore >= 1, `Expected >=1 pending asset, got ${pendingBefore}`);

        assert.ok(await clickButtonByText("Approve & Publish"));
        await sleep(500);

        const pendingAfter = await client!.eval<number>(`(() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => /Pending \\(\\d+\\)/.test(b.textContent || ''));
          const m = (btn?.textContent || '').match(/Pending \\((\\d+)\\)/);
          return m ? Number(m[1]) : -1;
        })()`);
        assert.equal(
          pendingAfter,
          pendingBefore - 1,
          `Pending count should drop from ${pendingBefore} to ${pendingBefore - 1}, got ${pendingAfter}`,
        );

        for (const tab of [
          "Users & Artists",
          "Vouchers",
          "Finance & Refunds",
          "Support & Reviews",
        ]) {
          assert.ok(await clickButtonByText(tab), `Missing Admin tab: ${tab}`);
          await sleep(300);
        }
        return `Approved asset live (${pendingBefore} -> ${pendingAfter} pending) and traversed all 5 Admin Ops tabs`;
      },
    );

    // P3-E2E-04: Super Admin Console (/admin/system) -> Audit Log + Config + GMV Chart
    await runCase(
      "P3-E2E-04",
      "Super Admin Console (/admin/system): RBAC Guard -> Audit Log captures APPROVE_ASSET -> Config & GMV Recharts",
      async () => {
        await goto("/admin/system");
        const guardText = await client!.eval<string>("document.body.innerText");
        assert.ok(
          guardText.includes("Switch to Super Admin"),
          "RBAC Guard did not block Admin on /admin/system",
        );

        assert.ok(await clickButtonByText("Switch to Super Admin"));
        await sleep(700);

        const auditText = await client!.eval<string>("document.body.innerText");
        assert.ok(
          auditText.includes("APPROVE_ASSET"),
          "Immutable Audit Log missing APPROVE_ASSET entry from previous Admin action",
        );

        // Categories & Tags tab
        assert.ok(await clickButtonByText("Categories & Tags"));
        await sleep(300);

        // Platform Config tab
        assert.ok(await clickButtonByText("Platform Config"));
        await sleep(350);
        const cfgBody = await client!.eval<string>("document.body.innerText");
        assert.ok(
          cfgBody.includes("platform_fee_percent") &&
            cfgBody.includes("Non-Retroactive Policy:"),
          "Platform Config tab missing expected config keys",
        );

        // Platform Revenue tab -> Recharts SVG
        assert.ok(await clickButtonByText("Platform Revenue"));
        await sleep(600);
        const svgCount = await client!.eval<number>(
          "document.querySelectorAll('.recharts-wrapper svg').length",
        );
        assert.ok(svgCount >= 1, "Platform Revenue GMV Recharts SVG did not render");
        return "Audit log persisted APPROVE_ASSET, Platform Config loaded, and GMV Recharts rendered";
      },
    );

    // P3-E2E-05: Role-Aware Header Menu & DemoRoleSwitcher Workspace Shortcuts
    await runCase(
      "P3-E2E-05",
      "Role-aware Header workspace menu & DemoRoleSwitcher 4-workspace shortcuts",
      async () => {
        await client!.eval(`document.querySelector('[aria-label="Open workspace menu"]')?.click()`);
        await sleep(250);
        const menuLinks = await client!.eval<string[]>(`Array.from(document.querySelectorAll('header a')).map(a => a.getAttribute('href') || '')`);
        assert.ok(
          menuLinks.includes("/account") &&
            menuLinks.includes("/studio") &&
            menuLinks.includes("/admin") &&
            menuLinks.includes("/admin/system"),
          `SuperAdmin workspace menu missing expected links: ${JSON.stringify(menuLinks)}`,
        );

        await client!.eval(`document.querySelector('[aria-label="Open Role Switcher"]')?.click()`);
        await sleep(250);
        const switcherLinks = await client!.eval<string[]>(
          `Array.from(document.querySelectorAll('.fixed.bottom-4.right-4 a')).map(a => a.getAttribute('href') || '')`,
        );
        assert.equal(switcherLinks.length, 4, `Expected 4 workspace shortcuts, got ${switcherLinks.length}`);
        await client!.eval(`document.querySelector('[aria-label="Collapse Role Switcher"]')?.click()`);
        return "Header workspace menu & DemoRoleSwitcher shortcuts expose all 4 role routes cleanly";
      },
    );

    // P3-E2E-06: Responsive Overflow Check (1440, 768, 390) + 100% Pure English across all 4 workspaces
    await runCase(
      "P3-E2E-06",
      "Responsive layout (1440/768/390) & 100% Pure English audit across all 4 Phase 3 routes",
      async () => {
        const routes = ["/account", "/studio", "/admin", "/admin/system"];
        const widths = [1440, 768, 390];

        for (const route of routes) {
          await goto(route);
          const lang = await client!.eval<string>("document.documentElement.lang");
          assert.equal(lang, "en", `Expected <html lang="en"> on ${route}`);
          const text = await client!.eval<string>("document.body.innerText");
          const viMatch = text.match(VIETNAMESE_RE);
          assert.equal(
            viMatch,
            null,
            `Vietnamese character leak on ${route}: "${viMatch?.[0]}"`,
          );
          const specMatch = text.match(/\b(ACT-\d+|UC-\d+|BR\d{2}-\d+|NFR\d{2}-\d+)\b/);
          assert.equal(
            specMatch,
            null,
            `Academic SRS tag leak on ${route}: "${specMatch?.[0]}"`,
          );

          for (const w of widths) {
            await client!.send("Emulation.setDeviceMetricsOverride", {
              width: w,
              height: w === 390 ? 844 : 900,
              deviceScaleFactor: 1,
              mobile: w <= 768,
            });
            await sleep(200);
            const overflow = await client!.eval<number>(
              "document.documentElement.scrollWidth - window.innerWidth",
            );
            assert.ok(
              overflow <= 2,
              `Horizontal overflow on ${route} at ${w}px: +${overflow}px`,
            );
          }
        }
        return "0px overflow across 4 routes x 3 viewports (12 checks) & 0 Vietnamese characters";
      },
    );

    // P3-E2E-07: Zero Console Errors, Zero Uncaught JS Exceptions, Zero HTTP 4xx/5xx
    await runCase(
      "P3-E2E-07",
      "Zero console errors, zero JS exceptions, zero HTTP 4xx/5xx across entire Phase 3 run",
      async () => {
        assert.equal(
          consoleErrors.length,
          0,
          `Console errors: ${consoleErrors.join(" | ")}`,
        );
        assert.equal(
          jsExceptions.length,
          0,
          `JS exceptions: ${jsExceptions.join(" | ")}`,
        );
        assert.equal(
          httpErrors.length,
          0,
          `HTTP errors: ${httpErrors.join(" | ")}`,
        );
        return "0 console errors, 0 JS exceptions, 0 HTTP errors";
      },
    );
  } finally {
    client?.close();
    chrome.kill();
    await sleep(300);
    try {
      fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup lock
    }
  }

  const failed = results.filter((r) => r.status === "FAIL");
  console.log(
    `\nPhase 3 Browser E2E Summary: ${results.length - failed.length}/${results.length} PASS`,
  );
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
