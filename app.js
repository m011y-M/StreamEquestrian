const names = { live: "Live", replay: "Replays", news: "News", podcast: "Podcasts", event: "Events" };
const type = new URLSearchParams(location.search).get("type");
const list = document.getElementById("list");
const search = document.getElementById("search");
const discipline = document.getElementById("discipline");

if (search && names[type]) {
  document.getElementById("title").textContent = names[type];
  document.title = names[type] + " | StreamEquestrian";
}

function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.appendChild(el);
  return el;
}

function render() {
  const words = search ? search.value.trim().toLowerCase() : "";
  let items = CONTENT.filter(item =>
    (!search || !names[type] || item.type === type) &&
    (!discipline || !discipline.value || item.discipline === discipline.value) &&
    `${item.title} ${item.summary || ""}`.toLowerCase().includes(words)
  ).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  if (type === "event") items.reverse(); // earliest date first
  if (!search) {
    const today = new Date().toLocaleDateString("en-CA");
    items = items.filter(i => i.type === "event" && (i.endDate || i.date) >= today).reverse().slice(0, 8);
  }

  const count = document.getElementById("count");
  if (count) count.textContent = items.length === 1 ? "1 result" : `${items.length} results`;
  list.textContent = "";
  if (!items.length) {
    add(list, "li", CONTENT.length ? "Nothing matches yet. Try another search or section." : "Content is coming soon.");
    return;
  }
  for (const item of items) {
    const li = add(list, "li", "");
    const link = add(li, /^https?:\/\//.test(item.url) ? "a" : "strong", item.title);
    if (link.tagName === "A") link.href = item.url;
    add(li, "p", [names[item.type], item.discipline, item.endDate ? `${item.date} to ${item.endDate}` : item.date].filter(Boolean).join(", "));
    if (item.summary) add(li, "p", item.summary);
  }
}

if (search) search.addEventListener("input", render);
if (discipline) discipline.addEventListener("change", render);
const clear = document.getElementById("clear");
if (clear) clear.addEventListener("click", () => {
  search.value = "";
  discipline.value = "";
  render();
});
for (const a of document.querySelectorAll("nav a")) {
  if (search && a.getAttribute("href") === `browse.html?type=${type}`) a.setAttribute("aria-current", "page");
}
render();
