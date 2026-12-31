const SERVICES = {
  single: { name: "單色凝膠", price: 800, duration: 60 },
  art: { name: "造型彩繪", price: 1200, duration: 90 },
  care: { name: "卸甲保養", price: 400, duration: 30 },
};

const STORAGE_KEY = "huayang-nail-bookings";
const WORKS = [
  { name: "奶油玫瑰", color: "#efd4ce" },
  { name: "櫻花微光", color: "#f2dfdc" },
  { name: "午後奶茶", color: "#e5d2bf" },
  { name: "莓果氣泡", color: "#e8c4c6" },
  { name: "海鹽月光", color: "#d8dfe0" },
  { name: "春日花園", color: "#d8e0cf" },
];

const form = document.querySelector("#booking-form");
const nameInput = document.querySelector("#customer-name");
const serviceInput = document.querySelector("#service");
const dateInput = document.querySelector("#booking-date");
const timeInput = document.querySelector("#booking-time");
const message = document.querySelector("#form-message");
const bookingList = document.querySelector("#booking-list");

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readBookings() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  const bookings = JSON.parse(saved);
  if (!Array.isArray(bookings)) {
    throw new Error("預約資料格式不正確。");
  }
  return bookings;
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function makeWorkCards() {
  const grid = document.querySelector("#works-grid");
  WORKS.forEach((work, index) => {
    const card = document.createElement("article");
    card.className = "work-card";

    const imageWrap = document.createElement("div");
    imageWrap.className = "work-image";
    imageWrap.style.setProperty("--work-color", work.color);

    const fallback = document.createElement("span");
    fallback.className = "work-fallback";
    fallback.textContent = work.name;
    imageWrap.append(fallback);

    const image = document.createElement("img");
    image.src = `images/${index + 1}.jpg`;
    image.alt = work.name;
    image.loading = "lazy";
    image.addEventListener("load", () => { fallback.hidden = true; }, { once: true });
    image.addEventListener("error", () => { image.remove(); }, { once: true });
    imageWrap.append(image);

    const number = document.createElement("span");
    number.className = "work-number";
    number.textContent = String(index + 1).padStart(2, "0");
    imageWrap.append(number);

    const title = document.createElement("p");
    title.className = "work-name";
    title.textContent = work.name;
    card.append(imageWrap, title);
    grid.append(card);
  });
}

function setTimePrompt(text) {
  timeInput.replaceChildren(new Option(text, ""));
  timeInput.value = "";
  timeInput.disabled = true;
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function hasBookingConflict(date, startTime, duration, bookings) {
  const start = timeToMinutes(startTime);
  const end = start + duration;
  return bookings.some((booking) => {
    const bookedService = SERVICES[booking.service];
    if (booking.date !== date || !bookedService) return false;
    const bookedStart = timeToMinutes(booking.time);
    const bookedEnd = bookedStart + bookedService.duration;
    return start < bookedEnd && bookedStart < end;
  });
}

function updateTimeOptions() {
  const service = SERVICES[serviceInput.value];
  const selectedDate = dateInput.value;
  if (!service || !selectedDate) {
    setTimePrompt("請先選日期與服務");
    return;
  }

  let bookings;
  try {
    bookings = readBookings();
  } catch (error) {
    setTimePrompt("無法讀取預約資料");
    showMessage("無法讀取預約資料，請確認瀏覽器儲存空間後重新整理。");
    console.error("讀取預約資料失敗：", error);
    return;
  }

  const now = new Date();
  const today = localDateString(now);
  const isToday = selectedDate === today;
  const options = [];
  for (let minutes = 10 * 60; minutes + service.duration <= 19 * 60; minutes += 30) {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    const value = `${String(hours).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
    if (isToday && minutes <= now.getHours() * 60 + now.getMinutes()) continue;
    options.push(value);
  }

  timeInput.replaceChildren(new Option(options.length ? "請選擇開始時段" : "當日已無可預約時段", ""));
  options.forEach((time) => {
    const endMinutes = timeToMinutes(time) + service.duration;
    const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
    const conflicts = hasBookingConflict(selectedDate, time, service.duration, bookings);
    const option = new Option(`${time} – ${endTime}${conflicts ? "（已預約）" : ""}`, time);
    option.disabled = conflicts;
    timeInput.add(option);
  });
  timeInput.disabled = options.length === 0;
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(date);
}

function renderBookings() {
  let bookings;
  try {
    bookings = readBookings();
  } catch (error) {
    bookingList.replaceChildren();
    const errorMessage = document.createElement("p");
    errorMessage.className = "empty-bookings";
    errorMessage.textContent = "無法讀取預約資料，請確認瀏覽器儲存空間後重新整理。";
    bookingList.append(errorMessage);
    console.error("讀取預約資料失敗：", error);
    return;
  }

  bookingList.replaceChildren();
  if (bookings.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-bookings";
    empty.textContent = "目前還沒有預約，挑個喜歡的時段，為自己安排一點美好吧。";
    bookingList.append(empty);
    return;
  }

  bookings.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  bookings.forEach((booking) => {
    const service = SERVICES[booking.service];
    if (!service) return;
    const [hours, minutes] = booking.time.split(":").map(Number);
    const endMinutes = hours * 60 + minutes + service.duration;
    const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;

    const card = document.createElement("article");
    card.className = "booking-card";
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = service.name;
    const dateTime = document.createElement("p");
    dateTime.className = "booking-detail";
    dateTime.textContent = `${formatDate(booking.date)} · ${booking.time} – ${endTime} · NT$ ${service.price.toLocaleString("zh-TW")}`;
    const person = document.createElement("p");
    person.className = "booking-person";
    person.textContent = `預約稱呼：${booking.name}`;
    details.append(title, dateTime, person);

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "cancel-button";
    cancel.dataset.bookingId = booking.id;
    cancel.textContent = "取消預約";
    cancel.setAttribute("aria-label", `取消 ${formatDate(booking.date)} ${booking.time} 的${service.name}預約`);
    card.append(details, cancel);
    bookingList.append(card);
  });
}

function isValidFutureBooking(date, time, duration) {
  const [year, month, day] = date.split("-").map(Number);
  const startMinutes = timeToMinutes(time);
  const hours = Math.floor(startMinutes / 60);
  const minutes = startMinutes % 60;
  const start = new Date(year, month - 1, day, hours, minutes);
  return start.getTime() > Date.now() &&
    startMinutes >= 10 * 60 &&
    startMinutes + duration <= 19 * 60;
}

function showMessage(text) {
  message.textContent = text;
}

makeWorkCards();
dateInput.min = localDateString();
renderBookings();
serviceInput.addEventListener("change", updateTimeOptions);
dateInput.addEventListener("change", updateTimeOptions);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  showMessage("");

  if (!form.reportValidity()) return;
  const service = SERVICES[serviceInput.value];
  const name = nameInput.value.trim();
  if (!service || !name || !dateInput.value || !timeInput.value) {
    showMessage("請完整填寫稱呼、服務、日期與開始時段。");
    return;
  }
  if (dateInput.value < localDateString() || !isValidFutureBooking(dateInput.value, timeInput.value, service.duration)) {
    updateTimeOptions();
    showMessage("請選擇未來且能在營業時間內完成服務的時段。");
    return;
  }

  try {
    const bookings = readBookings();
    if (hasBookingConflict(dateInput.value, timeInput.value, service.duration, bookings)) {
      updateTimeOptions();
      showMessage("這個時段已被預約，請重新選擇。");
      return;
    }
    bookings.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      service: serviceInput.value,
      date: dateInput.value,
      time: timeInput.value,
    });
    saveBookings(bookings);
    renderBookings();
    form.reset();
    setTimePrompt("請先選日期與服務");
    showMessage("預約完成，期待為你服務！");
  } catch (error) {
    showMessage("儲存預約失敗，請確認瀏覽器允許使用本機儲存空間後再試。");
    console.error("儲存預約失敗：", error);
  }
});

bookingList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-booking-id]");
  if (!button) return;
  try {
    const bookings = readBookings();
    const updatedBookings = bookings.filter((booking) => booking.id !== button.dataset.bookingId);
    saveBookings(updatedBookings);
    renderBookings();
    if (serviceInput.value && dateInput.value) updateTimeOptions();
  } catch (error) {
    showMessage("取消預約失敗，請確認瀏覽器儲存空間後再試。");
    console.error("取消預約失敗：", error);
  }
});
