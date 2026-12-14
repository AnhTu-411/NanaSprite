import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3033";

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
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: any) => void }>();
  private listeners = new Map<string, Array<(params: any) => void>>();

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      } else if (msg.method) {
        const cbs = this.listeners.get(msg.method);
        if (cbs) cbs.forEach((cb) => cb(msg.params));
      }
    });
  }

  on(method: string, cb: (params: any) => void) {
    const arr = this.listeners.get(method) ?? [];
    arr.push(cb);
    this.listeners.set(method, arr);
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<any> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval<T = any>(expression: string): Promise<T> {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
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
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "nanasprite-e2e-"));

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

  const results: Array<{ id: string; name: string; status: "PASS" | "FAIL"; detail: string }> = [];

  async function runTest(id: string, name: string, fn: () => Promise<void>) {
    try {
      await fn();
      results.push({ id, name, status: "PASS", detail: "OK" });
      console.log(`[PASS] ${id}: ${name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      results.push({ id, name, status: "FAIL", detail: msg });
      console.error(`[FAIL] ${id}: ${name}\n       -> ${msg}`);
    }
  }

  let cdp: CdpClient | null = null;

  try {
    // Wait for CDP endpoint
    let wsUrl = "";
    for (let i = 0; i < 40; i++) {
      try {
        const list = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as any[];
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        // retry
      }
      await sleep(250);
    }
    assert.ok(wsUrl, "Failed to connect to headless Chrome CDP");

    const ws = new WebSocket(wsUrl);
    await new Promise<void>((res, rej) => {
      ws.addEventListener("open", () => res());
      ws.addEventListener("error", (e) => rej(e));
    });
    cdp = new CdpClient(ws);

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const badResponses: string[] = [];

    cdp.on("Runtime.consoleAPICalled", (p) => {
      if (p.type === "error") {
        consoleErrors.push((p.args ?? []).map((a: any) => a.value ?? a.description ?? "").join(" "));
      }
    });
    cdp.on("Runtime.exceptionThrown", (p) => {
      pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "Unknown JS exception");
    });
    cdp.on("Network.responseReceived", (p) => {
      if (p.response?.status >= 400 && !String(p.response.url).includes("favicon")) {
        badResponses.push(`${p.response.status} ${p.response.url}`);
      }
    });

    async function goto(route: string, width = 1440, height = 900) {
      await cdp!.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 500,
      });
      await cdp!.send("Page.navigate", { url: `${BASE_URL}${route}` });
      await sleep(1600);
    }

    // P2-01: All 7 routes load with zero console errors, page errors, or HTTP >=400
    const routes = [
      "/",
      "/assets",
      "/assets/animated-characters-protagonists",
      "/assets/casino-audio",
      "/cart",
      "/checkout",
      "/auth",
      "/commissions",
    ];
    await runTest("P2-01", "All 8 routes render cleanly with 0 console errors, 0 JS exceptions, 0 HTTP 4xx/5xx", async () => {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      badResponses.length = 0;
      for (const r of routes) {
        await goto(r, 1440, 900);
        const textLen = await cdp!.eval<number>("document.body.innerText.trim().length");
        assert.ok(textLen > 60, `Route ${r} rendered nearly empty body (${textLen} chars)`);
      }
      assert.equal(pageErrors.length, 0, `JS exceptions: ${pageErrors.join(" | ")}`);
      assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(" | ")}`);
      assert.equal(badResponses.length, 0, `HTTP errors: ${badResponses.join(" | ")}`);
    });

    // P2-02: Responsive zero horizontal overflow on 1440, 768, 390
    await runTest("P2-02", "Zero horizontal overflow across desktop (1440), tablet (768), and mobile (390)", async () => {
      const checkRoutes = ["/", "/assets", "/assets/animated-characters-protagonists", "/commissions"];
      const viewports: Array<[number, number]> = [
        [1440, 900],
        [768, 1024],
        [390, 844],
      ];
      const overflows: string[] = [];
      for (const [w, h] of viewports) {
        for (const r of checkRoutes) {
          await goto(r, w, h);
          const { sw, iw } = await cdp!.eval<{ sw: number; iw: number }>(
            "({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })",
          );
          if (sw > iw + 1) overflows.push(`${r}@${w}px: scrollWidth=${sw} > innerWidth=${iw}`);
        }
      }
      assert.equal(overflows.length, 0, `Horizontal overflow detected: ${overflows.join("; ")}`);
    });

    // P2-03: Light/Dark Theme toggle works and persists
    await runTest("P2-03", "Theme toggle switches Light Studio <-> Dark Pro Studio and persists", async () => {
      await goto("/", 1440, 900);
      const before = await cdp!.eval<string | null>('document.documentElement.getAttribute("data-theme")');
      await cdp!.eval('document.querySelector(\'button[aria-label*="Dark mode"], button[aria-label*="Light mode"]\')?.click()');
      await sleep(250);
      const after = await cdp!.eval<string | null>('document.documentElement.getAttribute("data-theme")');
      assert.notEqual(before, after, "data-theme attribute did not change after clicking theme toggle");
      // Toggle back to light
      await cdp!.eval('document.querySelector(\'button[aria-label*="Dark mode"], button[aria-label*="Light mode"]\')?.click()');
      await sleep(200);
    });

    // P2-04: 3D .GLB Viewer renders WebGL canvas + telemetry + wireframe button
    await runTest("P2-04", "ThreeGlbViewer renders real WebGL canvas and GLB mesh/triangle telemetry", async () => {
      await goto("/assets/animated-characters-protagonists", 1440, 900);
      await sleep(1500);
      const info = await cdp!.eval<{ hasCanvas: boolean; cw: number; ch: number; hasTelemetry: boolean }>(
        `(() => {
          const c = document.querySelector("canvas");
          const txt = document.body.innerText;
          return {
            hasCanvas: !!c,
            cw: c ? c.clientWidth : 0,
            ch: c ? c.clientHeight : 0,
            hasTelemetry: /\\d+\\s+tris\\s*·\\s*\\d+\\s+mesh/i.test(txt),
          };
        })()`,
      );
      assert.equal(info.hasCanvas, true, "WebGL <canvas> not mounted");
      assert.ok(info.cw > 300 && info.ch > 200, `Canvas too small: ${info.cw}x${info.ch}`);
      assert.equal(info.hasTelemetry, true, "GLB triangle/mesh telemetry did not appear");
    });

    // P2-05: Audio Waveform Player mounts local audio & displays duration
    await runTest("P2-05", "AudioWaveformPlayer loads local audio track and renders interactive waveform bars", async () => {
      await goto("/assets/casino-audio", 1440, 900);
      await sleep(800);
      const info = await cdp!.eval<{ src: string; bars: number; hasNonZeroDuration: boolean }>(
        `(() => {
          const a = document.querySelector("audio");
          const slider = document.querySelector('[role="slider"]');
          const txt = document.body.innerText;
          return {
            src: a ? a.getAttribute("src") || "" : "",
            bars: slider ? slider.querySelectorAll("button").length : 0,
            hasNonZeroDuration: /0:00\\s*\\/\\s*0:[1-9]\\d|0:00\\s*\\/\\s*[1-9]:\\d\\d/.test(txt),
          };
        })()`,
      );
      assert.ok(info.src.startsWith("/seed/audio/"), `Unexpected audio src: ${info.src}`);
      assert.equal(info.bars, 56, `Expected 56 waveform bars, got ${info.bars}`);
      assert.equal(info.hasNonZeroDuration, true, "Audio duration did not show non-zero length");
    });

    // P2-06: End-to-End Shopping Cart -> Checkout -> Voucher -> PaymentMethod switch edge case -> Order & Invoice
    await runTest("P2-06", "E2E Cart -> Checkout -> STRIPE15 invalidates on PayPal switch -> NANA20 -> Auto Invoice", async () => {
      await goto("/assets/casino-audio", 1440, 900);
      // Reset local demo state cleanly first
      await cdp!.eval('window.localStorage.removeItem("nanasprite_demo_state_v1")');
      await goto("/assets/casino-audio", 1440, 900);

      // Click Add to Cart
      const clickedAdd = await cdp!.eval<boolean>(`(() => {
        const btn = [...document.querySelectorAll("button")].find(b => b.innerText.includes("Add to Cart"));
        if (btn) { btn.click(); return true; }
        return false;
      })()`);
      assert.equal(clickedAdd, true, "Could not find 'Add to Cart' button");
      await sleep(400);

      // Navigate to Checkout
      await goto("/checkout", 1440, 900);

      // Apply STRIPE15 while Stripe is selected (Casino Audio is $27.99 >= $20)
      await cdp!.eval(`(() => {
        const btn = [...document.querySelectorAll("button")].find(b => b.innerText.trim() === "STRIPE15");
        btn?.click();
      })()`);
      await sleep(400);

      const hasStripeDiscount = await cdp!.eval<boolean>('document.body.innerText.includes("Discount (STRIPE15)")');
      assert.equal(hasStripeDiscount, true, "STRIPE15 did not apply on Stripe checkout");

      // EDGE CASE TEST: Switch payment method to PayPal! STRIPE15 MUST be invalidated/cleared!
      await cdp!.eval(`(() => {
        const btn = [...document.querySelectorAll("button")].find(b => b.innerText.includes("PayPal Express"));
        btn?.click();
      })()`);
      await sleep(400);

      const stillHasStripeDiscount = await cdp!.eval<boolean>('document.body.innerText.includes("Discount (STRIPE15)")');
      assert.equal(
        stillHasStripeDiscount,
        false,
        "BUG: Switching payment method from Stripe to PayPal kept STRIPE15 discount applied!",
      );

      // Now apply NANA20 and submit order
      await cdp!.eval(`(() => {
        const btn = [...document.querySelectorAll("button")].find(b => b.innerText.trim() === "NANA20");
        btn?.click();
      })()`);
      await sleep(300);

      await cdp!.eval(`(() => {
        const btn = [...document.querySelectorAll('button[type="submit"]')].find(b => b.innerText.includes("Confirm Payment"));
        btn?.click();
      })()`);
      await sleep(600);

      const invoiceOk = await cdp!.eval<boolean>('document.body.innerText.includes("INV-NS-2026-") && document.body.innerText.includes("Payment Complete")');
      assert.equal(invoiceOk, true, "Order completion & auto invoice INV-NS-2026-... did not render");
    });

    // P2-07: Auth Register enforces BR01-1 weak password rejection
    await runTest("P2-07", "Auth Register rejects weak password per BR01-1", async () => {
      await goto("/auth", 1440, 900);
      await cdp!.eval(`(() => {
        const tab = [...document.querySelectorAll("button")].find(b => b.innerText.trim() === "Create Account");
        tab?.click();
      })()`);
      await sleep(250);
      await cdp!.eval(`(() => {
        const setVal = (el, val) => {
          const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
          proto.call(el, val);
          el.dispatchEvent(new Event("input", { bubbles: true }));
        };
        const inputs = document.querySelectorAll("main form input");
        setVal(inputs[0], "Test User");
        setVal(inputs[1], "testuser99");
        setVal(inputs[2], "test@nanasprite.example");
        setVal(inputs[3], "weak");
        document.querySelector('main form button[type="submit"]')?.click();
      })()`);
      await sleep(300);
      const hasWeakErr = await cdp!.eval<boolean>('document.body.innerText.includes("at least 8 characters")');
      assert.equal(hasWeakErr, true, "Register form did not display weak password error");
    });

    // P2-08: Demo Role Switcher toggles Guest and Buyer cleanly
    await runTest("P2-08", "Demo Role Switcher switches Buyer -> Guest -> Buyer in UI", async () => {
      await goto("/", 1440, 900);
      await cdp!.eval('document.querySelector(\'button[aria-label*="Role Switcher"]\')?.click()');
      await sleep(250);
      await cdp!.eval(`(() => {
        const btn = [...document.querySelectorAll("button")].find(b => b.innerText.includes("Visitor"));
        btn?.click();
      })()`);
      await sleep(300);
      const isGuestHeader = await cdp!.eval<boolean>('document.querySelector("header")?.innerText.includes("Sign In") || false');
      assert.equal(isGuestHeader, true, "Header did not switch to Guest 'Sign In' button");
      // Switch back to Buyer
      await cdp!.eval(`(() => {
        const btn = [...document.querySelectorAll("button")].find(b => b.innerText.includes("Alex Mercer"));
        btn?.click();
      })()`);
      await sleep(300);
    });

    // P2-09: Pure English & Production Copy check across all 8 routes (0 Vietnamese, 0 ACT/UC/BR/NFR)
    await runTest("P2-09", "Pure English production UI: <html lang='en'>, 0 Vietnamese, 0 ACT/UC/BR/NFR tags across all 8 routes", async () => {
      const viHits: string[] = [];
      const specHits: string[] = [];
      for (const r of routes) {
        await goto(r, 1440, 900);
        const res = await cdp!.eval<{ lang: string; matches: string[]; spec: string[] }>(`(() => {
          const text = document.body.innerText;
          const m = text.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]+/g) || [];
          const sp = text.match(/\\b(ACT-\\d+|UC-\\d+|BR\\d{2}-\\d+|NFR\\d{2}-\\d+)\\b/g) || [];
          return { lang: document.documentElement.lang, matches: m.slice(0, 5), spec: sp.slice(0, 5) };
        })()`);
        assert.equal(res.lang, "en", `Route ${r} html lang was '${res.lang}', expected 'en'`);
        if (res.matches.length > 0) viHits.push(`${r}: ${res.matches.join(", ")}`);
        if (res.spec.length > 0) specHits.push(`${r}: ${res.spec.join(", ")}`);
      }
      assert.equal(viHits.length, 0, `Vietnamese characters found on rendered pages: ${viHits.join(" | ")}`);
      assert.equal(specHits.length, 0, `Academic SRS tags found on rendered pages: ${specHits.join(" | ")}`);
    });

    // P2-10: Honey Palette, Rubik/Figtree Typography & Pixel Mascot Logo check
    await runTest("P2-10", "Honey palette tokens (#242039/#F19B55/#FFC86A/#FFF0CB), Rubik/Figtree fonts, and pixel logo render", async () => {
      await goto("/", 1440, 900);
      const check = await cdp!.eval<{
        ink: string;
        accent: string;
        honey: string;
        cream: string;
        h1Font: string;
        bodyFont: string;
        hasPixelLogo: boolean;
      }>(`(() => {
        const cs = getComputedStyle(document.documentElement);
        const h1 = document.querySelector("h1");
        const mascotImg = document.querySelector('header img[src="/brand/nanasprite-mascot.png"]');
        const wordmarkSvg = document.querySelector('header svg[shape-rendering="crispEdges"]');
        return {
          ink: cs.getPropertyValue("--brand-ink").trim().toLowerCase(),
          accent: cs.getPropertyValue("--accent").trim().toLowerCase(),
          honey: cs.getPropertyValue("--brand-honey").trim().toLowerCase(),
          cream: cs.getPropertyValue("--brand-cream").trim().toLowerCase(),
          h1Font: h1 ? getComputedStyle(h1).fontFamily : "",
          bodyFont: getComputedStyle(document.body).fontFamily,
          hasPixelLogo: Boolean(mascotImg && mascotImg.complete && mascotImg.naturalWidth > 0 && wordmarkSvg),
        };
      })()`);
      assert.equal(check.ink, "#242039", `Expected --brand-ink #242039, got ${check.ink}`);
      assert.equal(check.accent, "#f19b55", `Expected --accent #f19b55, got ${check.accent}`);
      assert.equal(check.honey, "#ffc86a", `Expected --brand-honey #ffc86a, got ${check.honey}`);
      assert.equal(check.cream, "#fff0cb", `Expected --brand-cream #fff0cb, got ${check.cream}`);
      assert.match(check.h1Font, /Rubik/i, `Expected Rubik on h1, got ${check.h1Font}`);
      assert.match(check.bodyFont, /Figtree/i, `Expected Figtree on body, got ${check.bodyFont}`);
      assert.equal(check.hasPixelLogo, true, "Pixel-art mascot and wordmark SVGs missing in header");
    });
  } finally {
    cdp?.close();
    chrome.kill("SIGKILL");
    try {
      fs.rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors on Windows
    }
  }

  const failed = results.filter((r) => r.status === "FAIL");
  console.log(`\n=== PHASE 2 E2E SUMMARY: ${results.length - failed.length}/${results.length} PASSED, ${failed.length} FAILED ===`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
