const OPEN_HOUR = 10;
const CLOSE_HOUR = 22;
const STORAGE_KEY = "kbc-bookings-v2";
const WHATSAPP_NUMBER = "xxxxxxxxxxxxxx";

const form = document.getElementById("bookingForm");
const playerNameInput = document.getElementById("playerName");
const bookingDateInput = document.getElementById("bookingDate");
const bookingHoursSelect = document.getElementById("bookingHours");
const bookingTimeSelect = document.getElementById("bookingTime");
const formMessage = document.getElementById("formMessage");
const slotGrid = document.getElementById("slotGrid");
const bookingsList = document.getElementById("bookingsList");
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

function pad(num) {
  return String(num).padStart(2, "0");
}

function formatHour(hour) {
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:00 ${suffix}`;
}

function getTodayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function normalizeDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBookings(nextBookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextBookings));
}

let bookings = loadBookings();

function overlaps(bookingA, bookingB) {
  const aStart = bookingA.startHour;
  const aEnd = bookingA.startHour + bookingA.duration;
  const bStart = bookingB.startHour;
  const bEnd = bookingB.startHour + bookingB.duration;
  return aStart < bEnd && bStart < aEnd;
}

function getBookingsForDate(dateStr) {
  const normalized = normalizeDate(dateStr);
  return bookings
    .filter((booking) => booking.date === normalized)
    .sort((a, b) => a.startHour - b.startHour);
}

function canBook(dateStr, startHour, duration) {
  const candidate = {
    date: normalizeDate(dateStr),
    startHour,
    duration
  };

  return !getBookingsForDate(dateStr).some((booking) => overlaps(booking, candidate));
}

function renderTimeOptions() {
  const selectedDate = bookingDateInput.value;
  const duration = Number(bookingHoursSelect.value);
  const previousValue = bookingTimeSelect.value;
  bookingTimeSelect.innerHTML = "";

  for (let hour = OPEN_HOUR; hour <= CLOSE_HOUR - duration; hour++) {
    const option = document.createElement("option");
    option.value = String(hour);
    option.textContent = `${formatHour(hour)} - ${formatHour(hour + duration)}`;

    if (selectedDate && !canBook(selectedDate, hour, duration)) {
      option.disabled = true;
      option.textContent += " (Booked)";
    }

    bookingTimeSelect.appendChild(option);
  }

  const hasEnabled = Array.from(bookingTimeSelect.options).some((opt) => !opt.disabled);
  if (!hasEnabled) {
    const empty = document.createElement("option");
    empty.textContent = "No available slots";
    empty.disabled = true;
    empty.selected = true;
    bookingTimeSelect.innerHTML = "";
    bookingTimeSelect.appendChild(empty);
    return;
  }

  if (previousValue && Array.from(bookingTimeSelect.options).some((opt) => opt.value === previousValue && !opt.disabled)) {
    bookingTimeSelect.value = previousValue;
  } else {
    const firstEnabled = Array.from(bookingTimeSelect.options).find((opt) => !opt.disabled);
    if (firstEnabled) {
      bookingTimeSelect.value = firstEnabled.value;
    }
  }
}

function renderSlotGrid() {
  const selectedDate = bookingDateInput.value;
  const taken = new Set();

  if (selectedDate) {
    getBookingsForDate(selectedDate).forEach((booking) => {
      for (let h = booking.startHour; h < booking.startHour + booking.duration; h++) {
        taken.add(h);
      }
    });
  }

  slotGrid.innerHTML = "";
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour++) {
    const slot = document.createElement("div");
    slot.className = `slot ${taken.has(hour) ? "booked" : "free"}`;
    slot.textContent = `${formatHour(hour)} ${taken.has(hour) ? "Booked" : "Free"}`;
    slotGrid.appendChild(slot);
  }
}

function renderBookingsList() {
  const sorted = [...bookings].sort((a, b) => {
    if (a.date === b.date) return a.startHour - b.startHour;
    return a.date.localeCompare(b.date);
  });

  bookingsList.innerHTML = "";

  if (sorted.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No bookings yet. Be the first to reserve a court.";
    bookingsList.appendChild(li);
    return;
  }

  sorted.forEach((booking) => {
    const li = document.createElement("li");
    li.textContent = `${booking.name} | ${booking.date} | ${formatHour(booking.startHour)} - ${formatHour(booking.startHour + booking.duration)} (${booking.duration}h)`;
    bookingsList.appendChild(li);
  });
}

function setMessage(text, type) {
  formMessage.textContent = text;
  formMessage.className = "form-message";
  if (type) {
    formMessage.classList.add(type);
  }
}

function initRevealAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12
    }
  );

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

function closeMobileMenu() {
  document.body.classList.remove("menu-open");
  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "false");
  }
}

function initMobileMenu() {
  if (!menuToggle || !navLinks) {
    return;
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMobileMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (!document.body.classList.contains("menu-open")) {
      return;
    }
    if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) {
      closeMobileMenu();
    }
  });
}

function sendBookingToWhatsApp(booking) {
  const message = [
    "New Court Booking",
    `Name: ${booking.name}`,
    `Date: ${booking.date}`,
    `Time: ${formatHour(booking.startHour)} - ${formatHour(booking.startHour + booking.duration)}`,
    `Hours: ${booking.duration}`,
    "Club: KBC badminton club Kolathur, near Nlps kolathur school"
  ].join("\n");

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}

function handleBookingSubmit(event) {
  event.preventDefault();

  const name = playerNameInput.value.trim();
  const date = bookingDateInput.value;
  const duration = Number(bookingHoursSelect.value);
  const startHour = Number(bookingTimeSelect.value);

  if (!name || !date || Number.isNaN(duration) || Number.isNaN(startHour)) {
    setMessage("Please complete all booking fields.", "error");
    return;
  }

  if (!canBook(date, startHour, duration)) {
    setMessage("That time overlaps an existing booking. Please choose another slot.", "error");
    renderTimeOptions();
    renderSlotGrid();
    return;
  }

  const newBooking = {
    id: crypto.randomUUID(),
    name,
    date: normalizeDate(date),
    startHour,
    duration
  };

  bookings.push(newBooking);
  saveBookings(bookings);
  sendBookingToWhatsApp(newBooking);

  setMessage(`Booked for ${name}: ${newBooking.date}, ${formatHour(startHour)} for ${duration} hour(s).`, "success");
  form.reset();
  bookingDateInput.value = getTodayISO();

  renderTimeOptions();
  renderSlotGrid();
  renderBookingsList();
}

function init() {
  bookingDateInput.min = getTodayISO();
  bookingDateInput.value = getTodayISO();

  bookingDateInput.addEventListener("change", () => {
    renderTimeOptions();
    renderSlotGrid();
  });

  bookingHoursSelect.addEventListener("change", () => {
    renderTimeOptions();
  });

  form.addEventListener("submit", handleBookingSubmit);

  renderTimeOptions();
  renderSlotGrid();
  renderBookingsList();
  initRevealAnimations();
  initMobileMenu();
}

init();
