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

  // ---- contact form: sends through Netlify Forms (recipient set in the Netlify dashboard), falls back to mailto ----
  const form = document.getElementById("contact-form");
  if (form) {
    const note = form.querySelector(".form-note");
    const btn = form.querySelector('button[type="submit"]');
    const btnLabel = btn.querySelector(".btn__label");
    const phone = document.querySelector(".phone");
    const smsText = phone && phone.querySelector(".phone__text");
    const smsTitle = phone && phone.querySelector(".phone__title");
    const msg = form.elements.message;
    const MESSAGES = {
      name: "Scrivi il tuo nome.",
      email: { valueMissing: "Serve un'email per risponderti.", typeMismatch: "Questa email non sembra valida." },
      message: "Scrivi qualcosa nel messaggio.",
    };

    const fieldOf = (input) => input.closest(".field");
    function check(input) {
      const v = input.validity;
      let text = "";
      if (!v.valid) {
        const m = MESSAGES[input.name];
        text = typeof m === "string" ? m : (v.valueMissing ? m.valueMissing : m.typeMismatch);
      }
      fieldOf(input).classList.toggle("is-invalid", !!text);
      input.setAttribute("aria-invalid", String(!!text));
      const err = fieldOf(input).querySelector(".field__error");
      err.textContent = text;
      input.setAttribute("aria-describedby", err.id);
      return !text;
    }
    const inputs = [form.elements.name, form.elements.email, msg];
    inputs.forEach((i) => {
      i.addEventListener("blur", () => { if (i.value) check(i); });
      i.addEventListener("input", () => { if (fieldOf(i).classList.contains("is-invalid")) check(i); });
    });

    // live preview of the message on the phone screen
    const updateSms = () => { if (smsText) smsText.textContent = msg.value.trim() || "Scrivi il tuo messaggio…"; };
    msg.addEventListener("input", updateSms);

    function mailtoHref(d) {
      const subject = `Contatto dal sito — ${d.name}`;
      const body = `${d.message}\n\n${d.name} <${d.email}>`;
      return `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    function setNote(text, kind, html) {
      note.className = "form-note" + (kind ? ` is-${kind}` : "");
      if (html) note.innerHTML = html; else note.textContent = text;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ok = inputs.map(check).every(Boolean);
      if (!ok) { inputs.find((i) => !i.validity.valid).focus(); return; }
      if (form.elements["bot-field"].value) return; // bot

      const d = { name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), message: msg.value.trim() };
      btn.setAttribute("aria-busy", "true"); btn.disabled = true; btnLabel.textContent = "Invio in corso…";
      setNote("", "");
      try {
        // Netlify Forms exists only on the published site: never report a fake success locally
        if (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname)) throw new Error("form attivo solo sul sito online");
        const body = new URLSearchParams(new FormData(form));
        body.set("form-name", form.getAttribute("name"));
        Object.entries(d).forEach(([k, v]) => body.set(k, v));
        const res = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString(),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        form.classList.add("is-sent");
        setNote(`Grazie ${d.name}, messaggio inviato! Ti rispondo al più presto.`, "ok");
        if (phone) { phone.classList.add("is-sent"); smsTitle.textContent = "Inviato ✓"; }
        form.reset();
      } catch (err) {
        console.warn("Invio form fallito:", err);
        const href = mailtoHref(d).replace(/"/g, "&quot;");
        setNote("", "err", `Non sono riuscito a inviare il messaggio. <a href="${href}">Invialo con il tuo programma di posta</a> oppure scrivi a <a href="mailto:${form.dataset.email}">${form.dataset.email}</a>.`);
      } finally {
        btn.removeAttribute("aria-busy"); btn.disabled = false; btnLabel.textContent = "Invia messaggio";
      }
    });
  }

  // ---- copy-to-clipboard buttons ----
  document.querySelectorAll("[data-copy]").forEach((b) => {
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copiata ✓"; }
      catch { b.textContent = "Errore"; }
      setTimeout(() => { b.textContent = "Copia"; }, 1800);
    });
  });
})();
