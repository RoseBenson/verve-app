// A made-up creator's planner, so a visitor can look around a lived-in Verve. Every name, plan and picture here is invented.
// The "photos" are small generated artworks, so nothing is downloaded and nothing real is shown.
import { newData, addDays, weekStart } from "./core.js";
import { art } from "./art.js";

export function buildExample(t) {
  const d = newData(); const images = {}; let n = 0;
  const pic = (kind) => { const id = "ex" + n; images[id] = art(n, kind ?? n); n++; return id; };
  const ws = weekStart(t); const day = (o) => addDays(ws, o);
  d.profile.name = "Maya (example)";
  d.meta.example = true;

  // the closet and two saved looks
  const piece = (name, category, colour, vibes, occasions, weight) => { const id = "c" + d.closet.length; d.closet.push({ id, name, category, colour, vibes, occasions, weight, img: pic() }); return id; };
  const knit = piece("Cream oversized knit", "top", "cream", ["soft", "minimal"], ["everyday", "brunch"], 2);
  const shirt = piece("Crisp white shirt", "top", "white", ["sharp", "minimal", "polished"], ["work", "brunch", "everyday"], 1);
  const tee = piece("Black boxy tee", "top", "black", ["minimal", "edgy", "sporty"], ["everyday", "travel"], 1);
  const trousers = piece("Pleated camel trousers", "bottom", "camel", ["sharp", "polished", "minimal"], ["work", "brunch", "event"], 2);
  const jeans = piece("Dark straight jeans", "bottom", "navy", ["minimal", "edgy"], ["everyday", "night", "travel"], 2);
  const skirt = piece("Lilac satin skirt", "bottom", "lilac", ["romantic", "playful", "soft"], ["night", "event"], 1);
  const dress = piece("Black slip dress", "dress", "black", ["edgy", "romantic", "polished"], ["night", "event"], 1);
  const blazer = piece("Oversized grey blazer", "outerwear", "grey", ["sharp", "polished", "minimal"], ["work", "event", "night"], 2);
  const mac = piece("Stone mac", "outerwear", "cream", ["minimal", "polished"], ["everyday", "work", "travel"], 2);
  const coat = piece("Long navy wool coat", "outerwear", "navy", ["sharp", "polished"], ["work", "everyday"], 3);
  const loafers = piece("Chunky black loafers", "shoes", "black", ["sharp", "edgy", "polished"], ["work", "everyday", "night"], 2);
  const trainers = piece("White leather trainers", "shoes", "white", ["minimal", "sporty", "soft"], ["everyday", "travel", "gym"], 2);
  const bag = piece("Soft tan shoulder bag", "bag", "camel", ["minimal", "soft"], ["everyday", "brunch", "work"], 2);
  const hoops = piece("Gold hoops", "jewellery", "metallic", ["polished", "minimal"], ["everyday", "night", "event"], 1);
  d.looks.push({ id: "l0", name: "Sunday market", items: [knit, jeans, trainers, bag], occasion: "everyday", notes: "Tone on tone, easy to repeat.", img: pic(1) });
  d.looks.push({ id: "l1", name: "Night in the city", items: [dress, blazer, loafers, hoops], occasion: "night", notes: "Fluid with structured.", img: pic(2) });

  // the content plan: every status, this week and the weeks around it
  const post = (title, platform, format, status, off, time, extra = {}) => d.posts.push({ id: "p" + d.posts.length, title, platform, format, status, date: off == null ? "" : day(off), time: time || "", caption: "", hashtags: [], collab: "", notes: "", lookId: "", img: extra.noimg ? "" : pic(), ...extra });
  post("Sunday market haul", "instagram", "carousel", "posted", -5, "10:00", { hashtags: ["#marketday", "#slowliving"], lookId: "l0" });
  post("Five-minute morning routine", "tiktok", "reel", "posted", -3, "08:15", { hashtags: ["#morningroutine"] });
  post("Get ready with me: city night", "instagram", "reel", "edited", 1, "18:30", { lookId: "l1", caption: "Fluid, structured, and out the door by seven.", hashtags: ["#grwm", "#nightout"] });
  post("What I ate in a day", "youtube", "video", "shot", 2, "17:00", { notes: "Film the market stop and the late dinner." });
  post("Autumn capsule wardrobe", "pinterest", "carousel", "scheduled", 3, "09:00", { collab: "A knitwear label (example)", hashtags: ["#capsulewardrobe"] });
  post("Soft Sunday, tone on tone", "instagram", "photo", "drafting", 5, "11:00", { notes: "Window light, lilac and cream.", lookId: "l0" });
  post("Q&A: your questions, answered", "instagram", "story", "idea", 8, "", { noimg: true });
  post("Five things in my bag", "tiktok", "reel", "idea", 10, "", { noimg: true });
  post("Weekly reset routine", "blog", "article", "drafting", null, "", { notes: "Needs a date and a hero photo." });
  post("Thank you for 10k", "instagram", "reel", "idea", null, "", { noimg: true });

  // ideas on sticky notes and an inspiration wall
  const idea = (title, note, tag) => d.ideas.push({ id: "i" + d.ideas.length, title, note, tag, colour: d.ideas.length % 6, promoted: "" });
  idea("A day told only through food", "Plate by plate, no talking.", "food");
  idea("One blazer, five ways", "Work, brunch, night, travel, couch.", "style");
  idea("Studio tour", "Shelves, light, the corner I love.", "home");
  idea("Recreate a look from 2019", "Side-by-side, then and now.", "style");
  idea("Five-ingredient pasta", "The one I make most.", "recipe");
  idea("Pack with me: weekend away", "One bag, no checked luggage.", "travel");
  idea("Answer the question I get most", "Pin it to the profile.", "talk");
  idea("Colour of the week: lilac", "Wear it, eat it, shoot it.", "colour");
  const wall = [["Soft lilac light", "colour"], ["Arched doorway", "space"], ["Tonal knits", "style"], ["Peach and cream table", "food"], ["Gold hour", "mood"], ["Pleats and proportion", "style"]];
  wall.forEach(([caption, tag], i) => d.inspo.push({ id: "n" + i, caption, tag, img: pic(i) }));

  // reminders, including repeating ones
  const rem = (title, off, time, repeat, extra = {}) => d.reminders.push({ id: "r" + d.reminders.length, title, date: day(off), time: time || "", repeat: repeat || "none", postId: "", done: false, ...extra });
  rem("Send the capsule wardrobe pitch", -1, "", "none");
  rem("Film the market stop", 0, "16:00", "none");
  rem("Post the city night reel", 1, "18:30", "none", { postId: "p2" });
  rem("Weekly planning hour", 0, "09:00", "weekly");
  rem("Invoice the knitwear label", 4, "", "none");
  rem("Back up the planner", 12, "", "monthly");
  rem("Order backdrop paper", -3, "", "none", { done: true });

  // brand deals
  const deal = (brand, what, fee, stage, o = {}) => d.deals.push({ id: "d" + d.deals.length, brand, what, fee, currency: "GBP", stage, deadline: "", invoiceDue: "", paidOn: "", contact: "", notes: "", ...o });
  deal("A knitwear label (example)", "Autumn capsule: carousel and two stories", 1200, "creating", { deadline: day(3), contact: "Priya, partnerships" });
  deal("A skincare brand (example)", "Three reels over a month", 2400, "negotiating", { notes: "They want exclusivity for 60 days." });
  deal("A coffee roaster (example)", "One reel", 450, "invoiced", { invoiceDue: addDays(t, -2), deadline: day(-10) });
  deal("A homeware shop (example)", "Studio tour feature", 800, "paid", { paidOn: day(-2), deadline: day(-14) });
  deal("A travel app (example)", "Pitch: weekend away series", 3000, "pitch");
  d.reminders.push({ id: "r" + d.reminders.length, title: "Chase payment: A coffee roaster (example)", date: addDays(t, -2), time: "", repeat: "none", postId: "", dealId: "d2", done: false });

  // today and yesterday in the food diary
  const meal = (off, type, what, time, feeling, notes) => d.meals.push({ id: "m" + d.meals.length, date: addDays(t, off), type, what, time, notes: notes || "", feeling: feeling || "", img: pic() });
  meal(0, "breakfast", "Yoghurt, figs and toasted seeds", "08:10", "radiant", "Honey from the market.");
  meal(0, "drink", "Iced oat flat white", "10:30", "steady");
  meal(-1, "lunch", "Miso aubergine bowl", "13:15", "steady");
  meal(-1, "dinner", "Tomato and burrata pasta", "20:00", "radiant", "Made the sauce with the leftover tomatoes.");
  meal(-1, "snack", "Dark chocolate and almonds", "16:30", "sleepy");

  // a small recipe box
  const rec = (title, serves, time, tags, ingredients, steps, fav, notes) => d.recipes.push({ id: "e" + d.recipes.length, title, serves, time, tags, ingredients, steps, notes: notes || "", fav: !!fav, img: pic() });
  rec("Five-ingredient tomato pasta", 2, 20, ["pasta", "quick", "vegetarian"], ["200 g spaghetti", "2 tbsp olive oil", "1 tin chopped tomatoes", "2 cloves garlic", "1/2 tsp chilli flakes"], ["Boil the pasta in well-salted water.", "Soften the garlic and chilli in the oil.", "Add the tomatoes and simmer for ten minutes.", "Toss with the pasta and a splash of cooking water."], true, "Finish with torn basil if you have it.");
  rec("Miso aubergine bowl", 2, 35, ["bowl", "vegan", "dinner"], ["2 aubergines", "3 tbsp white miso", "1 tbsp maple syrup", "2 tbsp rice vinegar", "300 g cooked rice"], ["Halve the aubergines and score the flesh.", "Mix the miso, syrup and vinegar and brush over.", "Roast at 200C for 30 minutes.", "Serve over rice."], true);
  rec("Lilac latte", 1, 5, ["drink", "quick"], ["1 tsp butterfly pea powder", "250 ml oat milk", "1 tsp honey"], ["Warm the milk.", "Whisk in the powder and honey.", "Pour over ice if you like."], false, "Squeeze in a little lemon and watch it change colour.");
  rec("Overnight oats with figs", 2, 10, ["breakfast", "make ahead", "vegetarian"], ["100 g rolled oats", "250 ml milk of choice", "2 tbsp yoghurt", "4 figs", "1 tbsp honey"], ["Stir the oats, milk and yoghurt together.", "Chill overnight.", "Top with sliced figs and honey."], false);
  rec("Peach and ricotta toast", 2, 8, ["breakfast", "quick", "vegetarian"], ["4 slices sourdough", "150 g ricotta", "2 peaches", "1 tbsp honey", "1 pinch flaky salt"], ["Toast the bread.", "Spread with ricotta.", "Top with sliced peach, honey and salt."], true);
  rec("Sunday focaccia", 6, 180, ["bread", "weekend", "vegan"], ["500 g strong bread flour", "400 ml warm water", "7 g fast-action yeast", "10 g salt", "4 tbsp olive oil"], ["Mix everything into a loose dough and rest for an hour.", "Fold, rest, then tip into an oiled tin.", "Dimple, drizzle with oil and prove for an hour.", "Bake at 220C for 25 minutes."], false);

  // the studio: prices and wears, results, shoots, boards, contacts and the rest
  const prices = [58, 45, 22, 95, 80, 40, 110, 140, 120, 210, 130, 95, 160, 48]; d.closet.forEach((c, i) => { c.price = prices[i]; c.bought = addDays(t, -(70 + i * 11)); });
  const wearLog = [[-9, [knit, jeans, trainers, bag]], [-8, [tee, trousers, loafers]], [-7, [shirt, trousers, loafers, bag]], [-6, [knit, jeans, trainers]], [-5, [knit, jeans, trainers, bag], "l0"], [-3, [tee, jeans, trainers]], [-2, [shirt, trousers, loafers, blazer]], [-1, [dress, blazer, loafers, hoops], "l1"], [0, [knit, jeans, trainers]]];
  wearLog.forEach(([off, items, lookId], i) => d.wears.push({ id: "w" + i, date: addDays(t, off), items, lookId: lookId || "" }));
  const older = (title, platform, format, off, time, stats, img) => d.posts.push({ id: "p" + d.posts.length, title, platform, format, status: "posted", date: addDays(t, off), time, caption: "", hashtags: [], collab: "", notes: "", lookId: "", img: img ? pic() : "", paid: false, disclosed: false, checks: [], stats: { ...stats, on: addDays(t, off + 3) } });
  older("Spring tote edit", "instagram", "reel", -12, "19:00", { views: 15200, likes: 1210, comments: 88, saves: 402, shares: 120 }, true);
  older("Three ways to wear a blazer", "instagram", "carousel", -19, "18:30", { views: 9800, likes: 860, comments: 51, saves: 390, shares: 77 }, true);
  older("Slow morning, soft light", "tiktok", "reel", -26, "08:30", { views: 6100, likes: 420, comments: 22, saves: 96, shares: 40 }, false);
  Object.assign(d.posts[0], { stats: { views: 12400, likes: 980, comments: 64, saves: 310, shares: 88, on: day(-2) } }); Object.assign(d.posts[1], { stats: { views: 7300, likes: 530, comments: 31, saves: 140, shares: 52, on: day(0) } });
  Object.assign(d.posts[4], { paid: true });
  d.captions.push({ id: "k0", name: "Soft launch", kind: "caption", platform: "instagram", text: "A small change that made my whole week easier. Save this for later and tell me what you would add." }, { id: "k1", name: "Style hashtags", kind: "hashtags", platform: "any", text: "#ootd #styleinspo #wardrobeplanning #capsulewardrobe #slowfashion" }, { id: "k2", name: "Bio line", kind: "bio", platform: "any", text: "Style, slow mornings and good food. New posts most days." });
  d.shoots.push({ id: "s0", title: "Autumn lookbook", date: addDays(t, 2), callTime: "10:00", location: "The studio and the street outside", looks: ["l0", "l1"], shots: ["Wide: full look, window light", "Detail: knit texture", "Walking shot on the corner", "Flat lay of the bag contents"], props: ["Tripod", "Steamer", "Reflector"], notes: "Charge both batteries the night before.", packed: [], shotsDone: [] });
  d.contacts.push({ id: "t0", name: "Priya", brand: "A knitwear label (example)", role: "Partnerships", email: "priya@example.invalid", phone: "", lastContact: addDays(t, -41), every: 30, notes: "Prefers a short summary before a call." }, { id: "t1", name: "Sam", brand: "A coffee roaster (example)", role: "Marketing", email: "", phone: "", lastContact: addDays(t, -6), every: 60, notes: "" });
  d.wishlist.push({ id: "wl0", name: "Navy tailored blazer", category: "outerwear", colour: "navy", price: 160, target: 120, url: "", note: "For the autumn capsule.", bought: false }, { id: "wl1", name: "Cream leather ankle boots", category: "shoes", colour: "cream", price: 95, target: 110, url: "", note: "", bought: false }, { id: "wl2", name: "Olive wide-leg trousers", category: "bottom", colour: "olive", price: "", target: "", url: "", note: "", bought: false });
  d.clients.push({ id: "cl0", name: "Jordan (example)", email: "", sizes: "Height 175 cm, UK 10, shoe 7.", brief: "A wedding guest look and two smart-casual outfits for a new job. Loves neutrals, dislikes heavy prints.", fittings: [addDays(t, -14) + ": First fitting. Shoulders are right; take the trousers up 2 cm."], looks: ["l0", "l1"] });
  d.challenges.push({ id: "ch0", name: "30 days, 30 outfits", days: 30, start: addDays(t, -9), kind: "outfit", done: [] }, { id: "ch1", name: "A week of new silhouettes", days: 7, start: addDays(t, -2), kind: "custom", done: [addDays(t, -2), addDays(t, -1)] });
  d.boards.push({ id: "b0", name: "Autumn palette", notes: "Warm neutrals and one lilac.", tiles: [{ id: "bt1", t: "img", img: "ex" + (n - 1), colour: "", text: "", x: 6, y: 8, w: 40 }, { id: "bt2", t: "colour", img: "", colour: "camel", text: "", x: 52, y: 10, w: 18 }, { id: "bt3", t: "colour", img: "", colour: "lilac", x: 74, y: 10, w: 18, text: "" }, { id: "bt4", t: "note", img: "", colour: "", text: "Tonal knits, soft light, one bold accessory", x: 52, y: 34, w: 40 }, { id: "bt5", t: "colour", img: "", colour: "cream", x: 8, y: 62, w: 22, text: "" }] });
  d.kit = { handle: "Maya", tagline: "Style, slow mornings and good food.", bio: "I make calm, considered content about getting dressed and eating well. Everything here is an invented example.", email: "hello@example.invalid", website: "", location: "London", audience: ["Instagram: 48k followers, about 4% engagement", "TikTok: 21k followers"], rates: ["Reel: £800", "Carousel: £600", "Story set: £300"], offers: ["Styling and outfit content", "Recipe and food content", "Reviews and event coverage"], bizName: "Maya Studio (example)", bizAddress: "1 Example Street\nLondon", payment: "Bank transfer. Details are sent with the invoice.", vat: 0, terms: "Payment due within 30 days.", prefix: "INV-", next: 1 };

  return { data: d, images };
}
