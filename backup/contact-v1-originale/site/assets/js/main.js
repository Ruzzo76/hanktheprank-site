// Hanktheprank — menu, filters, carousel, lightbox, contact form
(() => {
  // ---- mobile menu ----
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Chiudi menu" : "Apri menu");
      nav.classList.toggle("is-open", open);
    });
  }

  // ---- home filters (state kept in the URL hash, e.g. #master) ----
  const filters = document.querySelectorAll(".filter");
  const cards = document.querySelectorAll("#works .card");
  function applyFilter(key) {
    if (![...filters].some((f) => f.dataset.filter === key)) key = "all";
    filters.forEach((f) => {
      const on = f.dataset.filter === key;
      f.classList.toggle("is-active", on);
      f.setAttribute("aria-pressed", String(on));
    });
    cards.forEach((c) => {
      c.hidden = key !== "all" && !c.dataset.cats.split(" ").includes(key);
    });
  }
  if (filters.length) {
    filters.forEach((f) => f.addEventListener("click", () => {
      const key = f.dataset.filter;
      history.replaceState(null, "", key === "all" ? location.pathname : `#${key}`);
      applyFilter(key);
    }));
    applyFilter(location.hash.slice(1) || "all");
  }

  // ---- carousels ----
  document.querySelectorAll(".carousel").forEach((car) => {
    const track = car.querySelector(".carousel__track");
    const prev = car.querySelector(".carousel__btn--prev");
    const next = car.querySelector(".carousel__btn--next");
    const step = () => (track.querySelector(".slide")?.getBoundingClientRect().width || 300) + 30;
    const update = () => {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      const hide = track.scrollWidth <= track.clientWidth + 2;
      prev.hidden = next.hidden = hide;
    };
    prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  // ---- lightbox (YouTube videos + images) ----
  const box = document.querySelector(".lightbox");
  const frame = box && box.querySelector(".lightbox__frame");
  let lastFocus = null;
  function openBox(html) {
    lastFocus = document.activeElement;
    frame.innerHTML = html;
    box.hidden = false;
    document.body.style.overflow = "hidden";
    box.querySelector(".lightbox__close").focus();
  }
  function closeBox() {
    box.hidden = true;
    frame.innerHTML = ""; // stops the video
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  if (box) {
    document.addEventListener("click", (e) => {
      const yt = e.target.closest("[data-yt]");
      const img = e.target.closest("[data-img]");
      if (yt) {
        const id = encodeURIComponent(yt.dataset.yt);
        // Opened from disk (file://): YouTube refuses embeds without a referrer (error 153),
        // so open the video on YouTube instead.
        if (location.protocol === "file:") {
          window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener");
          return;
        }
        openBox(`<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&playsinline=1" title="Video" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
      } else if (img) {
        openBox(`<img src="${img.dataset.img}" alt="">`);
      }
    });
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".lightbox__close")) closeBox(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) closeBox(); });
  }

  // ---- contact form: opens the visitor's mail client with the message pre-filled ----
  const form = document.getElementById("contact-form");
  if (form) {
    form.querySelectorAll(".field").forEach((f) => {
      const label = f.querySelector("label");
      const input = f.querySelector("input, textarea");
      if (label && input) input.placeholder = label.textContent;
    });
    const ta = form.querySelector("textarea");
    ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const subject = `Contatto dal sito — ${d.get("name")}`;
      const body = `${d.get("message")}\n\n${d.get("name")} <${d.get("email")}>`;
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      form.querySelector(".form-note").textContent = "Si sta aprendo il tuo programma di posta per inviare il messaggio.";
    });
  }
})();
