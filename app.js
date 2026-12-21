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
      $("counter").textContent = `0${photo + 1}`;
      document.querySelector(".track div").style.width = `${25 * (photo + 1)}%`;
    }),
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
function showPrice() {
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
  qty = 1;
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
      ([name]) => new Option(name === "Ночь" ? "Ночь 22:00–08:00" : name),
    ),
  );
  rate.selectedIndex = index;
  changeRate();
}
zone.onchange = () => changeZone();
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
tariffs.forEach((group, g) => {
  const heading = document.createElement("h3");
  heading.textContent = g ? "ТВ-зона PS5" : "Общий зал и Bootcamp";
  $("list").append(heading);
  group.forEach(([name, price], i) => {
    const b = document.createElement("button");
    b.innerHTML = `${name === "Ночь" ? "Ночь · 22:00–08:00" : name}<b>${money(price)}</b>`;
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
  const text = `Здравствуйте! Хочу забронировать место в PING.\n${zone.selectedOptions[0].text}, ${rate.selectedOptions[0].text}\n${$("quantity").textContent}: ${qty}\n${day.value.split("-").reverse().join(".")} в ${hour.value} (МСК)\nИтого: ${$("sum").value}\n${$("client").value.trim()}, ${phone}`;
  window.open(
    "https://wa.me/79652677033?text=" + encodeURIComponent(text),
    "_blank",
    "noopener",
  );
};
