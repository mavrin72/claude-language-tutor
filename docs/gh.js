// Збереження прогресу в приватний репозиторій GitHub (mavrin72/english-progress).
// Токен живе лише в цьому браузері (localStorage), у коді його немає.
(function () {
  const OWNER = "mavrin72", REPO = "english-progress", API = "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/";
  const token = () => { try { return localStorage.getItem("ghToken") || ""; } catch (e) { return ""; } };
  const enc = s => btoa(unescape(encodeURIComponent(s)));
  const dec = b => decodeURIComponent(escape(atob(String(b).replace(/\n/g, ""))));
  const shas = {};
  async function req(path, opt = {}) {
    const t = token(); if (!t) throw new Error("no-token");
    const r = await fetch(API + path + (opt.method ? "" : "?t=" + Date.now()), { ...opt, cache: "no-store", headers: { Authorization: "Bearer " + t, Accept: "application/vnd.github+json", ...(opt.body ? { "Content-Type": "application/json" } : {}) } });
    return r;
  }
  async function get(path) {
    const r = await req(path);
    if (r.status === 404) { shas[path] = null; return null; }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json(); shas[path] = j.sha;
    return JSON.parse(dec(j.content));
  }
  async function put(path, obj, msg) {
    const body = { message: msg || ("update " + path), content: enc(JSON.stringify(obj)) };
    if (shas[path]) body.sha = shas[path];
    const r = await req(path, { method: "PUT", body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) { const e = new Error("conflict"); e.conflict = true; throw e; }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json(); shas[path] = j.content && j.content.sha; return true;
  }
  // save = прочитати свіже → злити → записати (1 повтор при конфлікті)
  async function save(path, local, merge, msg) {
    for (let i = 0; i < 2; i++) {
      try { const remote = await get(path); const merged = remote ? merge(remote, local) : local; await put(path, merged, msg); return merged; }
      catch (e) { if (!e.conflict || i) throw e; }
    }
  }
  async function check() { try { const r = await fetch("https://api.github.com/repos/" + OWNER + "/" + REPO, { headers: { Authorization: "Bearer " + token(), Accept: "application/vnd.github+json" } }); return r.status; } catch (e) { return 0; } }
  window.GH = { token, setToken: t => { try { t ? localStorage.setItem("ghToken", t.trim()) : localStorage.removeItem("ghToken"); } catch (e) {} }, get, put, save, check };
})();
