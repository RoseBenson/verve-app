// Quick capture: one small dialog, reachable from every page, to jot an idea (with an optional voice note), a reminder,
// a link, or a picture for the inspiration wall. Voice notes are recorded and kept on this device; nothing is transcribed or sent.
import { ctx } from "./ctx.js";
import { today, validateIdea, addIdea, validateReminder, addReminder, validateInspo, makeId } from "./core.js";
import { putImage, getImage } from "./images.js";
import { h, icon, put, field, val, photoField } from "./ui.js";

const KINDS = [["idea", "Idea"], ["reminder", "Reminder"], ["link", "Link"], ["photo", "Picture"]];
const MAX_SECONDS = 90;
export const canRecord = () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

function recorder(state, onChange) {
  const box = h("div", { class: "voice" }); let rec = null, stream = null, timer = null, secs = 0, msg = "", live = false;
  const stop = () => { if (rec && rec.state !== "inactive") rec.stop(); };
  async function start() {
    msg = ""; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { msg = "Verve could not use the microphone. Check the browser's permission for this site."; paint(); return; }
    const chunks = []; rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 }); rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = async () => { clearInterval(timer); live = false; stream?.getTracks().forEach((t) => t.stop()); const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      if (blob.size < 200) { msg = "Nothing was recorded."; paint(); return; } const url = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
      if (url.length > 2_400_000) { msg = "That recording is too long to keep. Try a shorter one."; paint(); return; } const id = "a" + makeId(); await putImage(id, url); state.audio = id; msg = "Voice note saved with the idea."; paint(); onChange?.(); };
    secs = 0; live = true; rec.start(); timer = setInterval(() => { secs++; if (secs >= MAX_SECONDS) stop(); paint(); }, 1000); paint();
  }
  function paint() {
    put(box, h("p", { class: "hint", id: "voice-hint" }, "Optional. Up to 90 seconds, kept on this device."),
      live ? h("div", { class: "actions" }, h("button", { class: "btn danger", type: "button", onclick: stop }, "Stop recording"), h("span", { class: "rec", role: "timer" }, h("span", { class: "recdot", "aria-hidden": "true" }), ` ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`)) :
      h("div", { class: "actions" }, h("button", { class: "btn ghost small", type: "button", "aria-describedby": "voice-hint", onclick: start }, icon("bell"), state.audio ? "Record again" : "Record a voice note"), state.audio ? h("button", { class: "btn ghost small", type: "button", onclick: () => { state.audio = ""; msg = "Voice note removed."; paint(); } }, "Remove voice note") : null),
      state.audio ? h("audio", { controls: true, id: "voice-audio" }) : null, msg ? h("p", { class: "small muted", role: "status" }, msg) : null);
    if (state.audio) getImage(state.audio).then((u) => { const a = box.querySelector("#voice-audio"); if (a && u) a.src = u; });
  }
  paint(); box.cleanup = () => { clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); }; return box;
}

export function openCapture(opener) {
  let kind = "idea"; let errors = {}; const state = { audio: "", img: "" }; const dlg = h("dialog", { class: "sharedlg capturedlg", "aria-labelledby": "cap-h" }); let rec = null;
  const done = (m) => { rec?.cleanup?.(); dlg.close(); ctx.say(m); ctx.refresh(); };
  function paint() {
    rec?.cleanup?.(); rec = null;
    const seg = h("div", { class: "seg", role: "group", "aria-label": "What to capture" }, ...KINDS.map(([k, l]) => h("button", { class: "segbtn", type: "button", "aria-pressed": String(k === kind), onclick: () => { kind = k; errors = {}; paint(); } }, l)));
    const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); submit(form); } });
    const err = (id) => (errors[id] ? h("p", { class: "err", role: "alert" }, errors[id]) : null);
    if (kind === "idea") { rec = canRecord() ? recorder(state) : null; form.append(field({ id: "cp-title", label: "The idea, in a few words", required: true }, errors), field({ id: "cp-note", label: "A note (optional)" }, errors), rec ?? h("p", { class: "hint" }, "Voice notes are not available in this browser.")); }
    else if (kind === "reminder") form.append(field({ id: "cp-title", label: "Remind me to", required: true }, errors), field({ id: "cp-date", label: "On", type: "date", value: today() }, errors));
    else if (kind === "link") form.append(field({ id: "cp-title", label: "What is it (optional)" }, errors), field({ id: "cp-url", label: "The link", required: true, hint: "Paste a full link, starting with https://", errKey: "cp-url" }, errors));
    else form.append(photoField(state, { id: "cp-photo", label: "A picture for the inspiration wall", hint: "Stays on this device." }), err("img"), field({ id: "cp-title", label: "Caption (optional)" }, errors));
    form.append(h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, "Save"), h("button", { class: "btn ghost", type: "button", onclick: () => dlg.close() }, "Cancel")));
    put(dlg, h("h2", { id: "cap-h" }, "Quick capture"), seg, form);
    form.querySelector("input,textarea")?.focus();
  }
  function submit(form) {
    errors = {};
    if (kind === "idea") { const r = validateIdea({ title: val(form, "cp-title"), note: val(form, "cp-note"), tag: "" }); if (!r.ok) { errors = { "cp-title": r.errors.title, "cp-note": r.errors.note }; return paint(); } const a = addIdea(ctx.data, { ...r.value, audio: state.audio }); if (!a.ok) { errors = { "cp-title": a.error }; return paint(); } ctx.commit(a.value); return done("Idea saved."); }
    if (kind === "reminder") { const r = validateReminder({ title: val(form, "cp-title"), date: val(form, "cp-date"), time: "", repeat: "none", postId: "" }, ctx.data); if (!r.ok) { errors = { "cp-title": r.errors.title, "cp-date": r.errors.date }; return paint(); } const a = addReminder(ctx.data, r.value); if (!a.ok) { errors = { "cp-title": a.error }; return paint(); } ctx.commit(a.value); return done("Reminder saved."); }
    if (kind === "link") { const url = val(form, "cp-url").trim(); if (!/^https?:\/\/\S+$/i.test(url)) { errors = { "cp-url": "Paste a full link that starts with http:// or https://." }; return paint(); } let host = "Saved link"; try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* keep the generic title */ }
      const r = validateIdea({ title: val(form, "cp-title") || host, note: url.slice(0, 560), tag: "link" }); if (!r.ok) { errors = { "cp-url": r.errors.title ?? r.errors.note }; return paint(); } const a = addIdea(ctx.data, r.value); if (!a.ok) { errors = { "cp-url": a.error }; return paint(); } ctx.commit(a.value); return done("Link saved to your ideas."); }
    const r = validateInspo({ caption: val(form, "cp-title"), tag: "", img: state.img }); if (!r.ok) { errors = { img: r.errors.img, "cp-title": r.errors.caption }; return paint(); } ctx.commit({ ...ctx.data, inspo: [...ctx.data.inspo, { id: makeId(), ...r.value }] }); done("Added to the wall.");
  }
  dlg.addEventListener("close", () => { rec?.cleanup?.(); dlg.remove(); opener?.focus(); }); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg); paint(); dlg.showModal();
}
