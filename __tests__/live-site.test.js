// The live site serves one app on the newest UI, and the voucher code never appears in the repo.
const fs = require("fs");
const path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const app = read("app.jsx");
const worker = read("cloudflare-worker.js");

const uiFor = (hostname, search, stored) => {
  const store = { ...stored };
  const localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; },
    removeItem: k => { delete store[k]; },
  };
  const top = app.slice(app.indexOf("const isLocalHost"), app.indexOf("\n", app.indexOf("const DEV =")));
  const ui = app.slice(app.indexOf("const UI_V2 ="), app.indexOf("})();", app.indexOf("const UI_V2 =")) + 5);
  return new Function("location", "localStorage", `${top}\n${ui}\nreturn { v2: UI_V2, dev: DEV };`)(
    { hostname, search }, localStorage);
};

test("live site: always v2, no dev panel, old opt-outs ignored", () => {
  expect(uiFor("badbadbadbadger.github.io", "?ui=v1&dev", { ui_v2: "0" })).toEqual({ v2: true, dev: false });
});

test("local dev server: ?ui=v1 and ?dev still work", () => {
  expect(uiFor("localhost", "?ui=v1&dev", {})).toEqual({ v2: false, dev: true });
  expect(uiFor("192.168.1.20", "?dev", {}).dev).toBe(true);
  expect(uiFor("10.evil.com", "?dev", {}).dev).toBe(false);
});

test("voucher: matches only the secret, and refuses everything when it is unset", async () => {
  const src = worker.slice(worker.indexOf("async function sha256"), worker.indexOf("function corsHeaders"));
  const matches = new Function("crypto", "TextEncoder", `${src}\nreturn voucherMatches;`)(
    require("crypto").webcrypto, require("util").TextEncoder);
  const env = { VOUCHER_CODE: "Test-Only-Code" };
  expect(await matches(env, " test-only-code ")).toBe(true);
  expect(await matches(env, "wrong")).toBe(false);
  expect(await matches({}, "")).toBe(false);
  expect(await matches({}, "undefined")).toBe(false);
  expect(worker).not.toMatch(/VOUCHER_CODE\s*[:=]\s*["'`]/);
});
