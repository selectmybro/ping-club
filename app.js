const $ = (id) => document.getElementById(id);
$("menu").onclick = () =>
  $("menu").setAttribute("aria-expanded", $("nav").classList.toggle("show"));
$("nav").onclick = () => {
  $("nav").classList.remove("show");
  $("menu").setAttribute("aria-expanded", "false");
};
let photo = 0;
const images = ["club", "0", "1", "2"];
document.querySelectorAll("[data-step]").forEach(
  (button) =>
    (button.onclick = () => {
      photo =
        (photo + Number(button.dataset.step) + images.length) % images.length;
      document.querySelector(".scene").style.backgroundImage =
        `url(assets/${images[photo]}.webp)`;
      $("caption").textContent = [
        "Визуализация клуба",
        "Общий зал · визуализация",
        "Bootcamp · визуализация",
        "PS5 · визуализация",
      ][photo];
      $("counter").textContent = `0${photo + 1}`;
      document.querySelector(".track div").style.width = `${25 * (photo + 1)}%`;
    }),
);
let start;
const gallery = document.querySelector(".hero");
gallery.addEventListener(
  "touchstart",
  (e) => {
    start = e.touches[0];
  },
  { passive: true },
);
gallery.addEventListener(
  "touchend",
  (e) => {
    if (!start) return;
    const t = e.changedTouches[0],
      dx = start.clientX - t.clientX;
    if (
      Math.abs(dx) > 50 &&
      Math.abs(dx) > Math.abs(start.clientY - t.clientY) * 2
    )
      document.querySelector(`[data-step="${Math.sign(dx)}"]`).click();
    start = null;
  },
  { passive: true },
);
const tariffs = [
  [
    ["1 час", 140],
    ["3 часа", 400],
    ["5 часов", 550],
    ["Ночь", 600],
    ["Сутки", 1450],
  ],
  [
    ["1 час", 330],
    ["Ночь", 1599],
  ],
];
const money = (n) => n.toLocaleString("ru-RU") + " ₽";
const zone = $("zone"),
  rate = $("rate"),
  day = $("day"),
  hour = $("hour");
let qty = 1,
  limit = 22,
  previousTime = "";
const isTV = () => zone.selectedIndex === 2;
const current = () => tariffs[Number(isTV())][rate.selectedIndex];
let pcs = 1,
  hours = 1;
function showPrice() {
  if (!isTV()) pcs = qty;
  else if (current()[0] !== "Ночь") hours = qty;
  $("breakdown").textContent =
    qty > 1 ? `${qty} ${isTV() ? "ч" : "ПК"} × ${money(current()[1])}` : "";
  $("count").value = qty;
  $("minus").disabled = qty <= 1;
  $("plus").disabled = qty >= limit;
  $("sum").value = money(current()[1] * qty);
}
function changeRate() {
  const night = current()[0] === "Ночь";
  if (night && !hour.readOnly) {
    previousTime = hour.value;
    hour.value = "22:00";
  }
  if (!night && hour.readOnly) hour.value = previousTime;
  hour.readOnly = night;
  hour.setCustomValidity("");
  day.setCustomValidity("");
  limit = isTV() ? (night ? 1 : 24) : [22, 5][zone.selectedIndex];
  qty = Math.min(isTV() ? hours : pcs, limit);
  $("quantity").textContent = isTV()
    ? night
      ? "Количество ночей"
      : "Количество часов"
    : "Количество ПК";
  $("quantity").parentElement.style.display = isTV() && night ? "none" : "flex";
  showPrice();
}
function changeZone(index = 0) {
  rate.replaceChildren(
    ...tariffs[Number(isTV())].map(
      ([name]) => new Option(name === "Ночь" ? "Ночь 22–08" : name),
    ),
  );
  rate.selectedIndex = index;
  changeRate();
}
zone.onchange = () =>
  changeZone(
    isTV() || rate.options.length !== tariffs[0].length
      ? 0
      : rate.selectedIndex,
  );
rate.onchange = changeRate;
$("minus").onclick = () => {
  qty = Math.max(1, qty - 1);
  showPrice();
};
$("plus").onclick = () => {
  qty = Math.min(limit, qty + 1);
  showPrice();
};
function select(z, i) {
  zone.selectedIndex = z;
  changeZone(i);
  location.hash = "book";
  $("book").scrollIntoView();
}
document
  .querySelectorAll("[data-zone]")
  .forEach((b) => (b.onclick = () => select(+b.dataset.zone, 0)));
$("night").onclick = () => select(zone.selectedIndex === 1 ? 1 : 0, 3);
tariffs.forEach((group, g) => {
  const heading = document.createElement("h3");
  heading.textContent = g ? "ТВ-зона PS5" : "Общий зал и Bootcamp";
  $("list").append(heading);
  group.forEach(([name, price], i) => {
    const b = document.createElement("button");
    b.innerHTML = `${name === "Ночь" ? "Ночь · 22:00–08:00" : name}<b>${money(price)}</b>`;
    if (!g && name === "Ночь") {
      b.className = "night";
      b.innerHTML = `<span>Ночь · 22:00–08:00<small>10 часов по ${money(price / 10)} · экономия ${money(group[0][1] * 10 - price)}</small></span><b>${money(price)}</b>`;
    }
    b.onclick = () => select(g ? 2 : zone.selectedIndex === 1 ? 1 : 0, i);
    $("list").append(b);
  });
});
function moscow() {
  const t = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Moscow",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date());
  return t.replace(" ", "T");
}
day.min = moscow().slice(0, 10);
day.value = day.min;
changeZone();
day.oninput = hour.oninput = () => day.setCustomValidity("");
$("tel").oninput = () => $("tel").setCustomValidity("");
$("book").onsubmit = (e) => {
  e.preventDefault();
  const phone = $("tel").value.trim();
  if (day.value + "T" + hour.value <= moscow())
    day.setCustomValidity("Выберите будущее время по Москве");
  if (
    !/^[+()\d .-]+$/.test(phone) ||
    !/^([78])?\d{10}$/.test(phone.replace(/\D/g, ""))
  )
    $("tel").setCustomValidity("Укажите российский номер с кодом оператора");
  if (!e.target.reportValidity()) return;
  const text = `Здравствуйте! Хочу забронировать место в PING.\n${zone.selectedOptions[0].text}, ${current()[0] === "Ночь" ? "Ночь 22:00–08:00" : current()[0]}\n${$("quantity").textContent}: ${qty}\n${day.value.split("-").reverse().join(".")} в ${hour.value} (МСК)\nИтого: ${$("sum").value}\n${$("client").value.trim()}, ${phone}`;
  window.open(
    "https://wa.me/79652677033?text=" + encodeURIComponent(text),
    "_blank",
    "noopener",
  );
};
// Don't cover the form with its own shortcut on small screens.
new IntersectionObserver(([entry]) => {
  document.querySelector(".dock").hidden = entry.isIntersecting;
}).observe($("book"));
