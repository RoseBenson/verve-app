// About: a plain-language page on what Verve is, how to use it, and what happens to your information.
import { h, eyebrow } from "./ui.js";
import { PHOTOS } from "./credits.js";
import { QUICK } from "./recipes-library.js";

const sec = (id, title, ...kids) => h("section", { class: "about-sec", "aria-labelledby": id }, h("h2", { id }, title), ...kids);

export function viewAbout() {
  return h("div", { class: "view about" },
    h("section", { class: "hero" }, eyebrow("About Verve"), h("h1", { tabindex: "-1" }, "One considered place for ", h("em", {}, "everything you create.")),
      h("p", { class: "lede" }, "Verve brings a content planner, an ideas board, a closet and style studio, a recipe box and a food diary together in one calm, beautiful space.")),
    sec("ab-glance", "At a glance", h("ul", { class: "plain" },
      h("li", {}, h("b", {}, "Today. "), "Your day, your week, what is next, and reminders that repeat."),
      h("li", {}, h("b", {}, "Plan. "), "A calendar and a pipeline that carries each post from idea to posted."),
      h("li", {}, h("b", {}, "Ideas. "), "Sticky notes, a spark when you are stuck, and a polaroid inspiration wall."),
      h("li", {}, h("b", {}, "Style. "), "Describe a look in plain words and get outfits from your own closet."),
      h("li", {}, h("b", {}, "Kitchen. "), "Your recipe box, a library of quick meals ready in 30 to 60 minutes, and a gentle food diary."),
      h("li", {}, h("b", {}, "Deals. "), "Follow brand collaborations from pitch to paid, with reminders to chase payment."),
      h("li", {}, h("b", {}, "Studio. "), "Shoot days, moodboards, a caption bank, your wardrobe in numbers, capsules, a wishlist, clients and lookbooks, a media kit, invoices and brand contacts."),
      h("li", {}, h("b", {}, "Recap. "), "A weekly summary you can print or save, and a colour palette drawn from your inspiration wall."))),
    sec("ab-who", "Who it is for", h("p", {}, "Creators, presenters and anyone who shares their work and their life with an audience, and wants to keep it organised without losing the joy.")),
    sec("ab-how", "How to begin", h("ol", { class: "steps" },
      h("li", {}, "Visit Today and add your first reminder."),
      h("li", {}, "Open Plan and add a post. Give it a stage and, when you know it, a day."),
      h("li", {}, "Add a few pieces to your closet, then ask Style for a look."),
      h("li", {}, "Keep a recipe or log a meal in Kitchen."),
      h("li", {}, "Use Back up in the menu to keep a copy of everything."))),
    sec("ab-style", "How style search works", h("p", {}, "Verve reads your request for an occasion, a mood and the weather, then builds outfits from the pieces you have added. It also offers a small library of looks to borrow from, and links that open a picture search on another site. It does not generate or fetch pictures itself, and it is a styling aid, not a stylist."),),
    sec("ab-info", "Your information", h("p", {}, "Everything you add, including your photos, stays in this browser on this device. You can add a PIN lock as a privacy screen, and install Verve to your home screen. Verve has no accounts and sends nothing anywhere. Because of that, clearing your browser data removes it, so use Back up from time to time. A backup is a single file you can restore on any device.")),
    sec("ab-a11y", "Accessibility", h("p", {}, "Verve works with a keyboard and a screen reader, has clear focus markers and strong contrast, and offers light and dark themes. The drifting bubbles and celebrations are decoration only. They switch off automatically if your device asks for reduced motion, and you can turn them off any time from the menu.")),
    sec("ab-credits", "Photo credits", h("p", {}, "Photographs in Quick meals are shared under open licences. ", h("a", { href: "#/credits" }, "See who took them"), ".")),
    sec("ab-begin", "Begin", h("p", {}, h("a", { class: "btn", href: "#/" }, "Go to Today"))));
}

export function viewCredits() {
  const rows = QUICK.filter((q) => PHOTOS[q.id]);
  return h("div", { class: "view about" }, h("section", { class: "hero slim" }, eyebrow("About"), h("h1", { tabindex: "-1" }, "Photo ", h("em", {}, "credits")),
    h("p", { class: "lede" }, "The photographs in Quick meals come from Wikimedia Commons and are shared by their photographers under open licences. Thank you to everyone listed here.")),
    rows.length ? h("ul", { class: "plain credits" }, ...rows.map((q) => { const p = PHOTOS[q.id]; return h("li", {}, h("b", {}, q.title), ": ", p.author, ", ", p.licenseUrl ? h("a", { href: p.licenseUrl, target: "_blank", rel: "noopener noreferrer" }, p.license, h("span", { class: "sr" }, " (opens in a new tab)")) : p.license, ". ", h("a", { href: p.page, target: "_blank", rel: "noopener noreferrer" }, "Original", h("span", { class: "sr" }, " (opens in a new tab)"))); })) : h("p", { class: "muted" }, "No photographs to credit yet."),
    h("p", { class: "muted small" }, "Recipes without a photograph show a generated illustration instead."));
}
