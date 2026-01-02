/* =========================================
   GutopiaPet — app.js (MVP PRO)
   - Single source of truth (no duplicados)
   - Filtros + búsqueda + modal + hero slider
   - Carrito real + WhatsApp con pedido
========================================= */

(() => {
  /* ===============================
     CONFIG
  ================================ */
  const WHATSAPP_PHONE = "573243287276"; // <-- tu número (sin +)
  const CART_KEY = "gutopia_cart_v1"; // localStorage key (opcional)

  /* ===============================
     HELPERS
  ================================ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const formatCOP = (value) => {
    const n = Number(value) || 0;
    try {
      return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
      }).format(n);
    } catch {
      return "$" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
  };

  const clampInt = (v, min, max) => Math.max(min, Math.min(max, v));

  const saveCart = () => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {}
  };

  const loadCart = () => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const openWhatsApp = (message) => {
    const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  /* ===============================
     STATE
  ================================ */
  const state = {
    // tienda
    species: "all",     // all | dog | cat
    benefit: "all",     // all | digestion | defensas | estres
    search: "",

    // cart: [{name, price, qty}]
    cart: loadCart(),

    // dosis
    weightKg: Number($("#weightInput")?.value || 8),

    // hero slider
    heroIndex: 0,
    heroTimer: null,
  };

  /* ===============================
     ELEMENTS
  ================================ */
  // Mobile nav
  const menuBtn = $("#menuBtn");
  const mobileNav = $("#mobileNav");

  // Hero
  const heroSlides = $$(".hero__slide");
  const heroPrev = $("#heroPrev");
  const heroNext = $("#heroNext");
  const heroDots = $("#heroDots");

  // Shop
  const productGrid = $("#productGrid");
  const productCards = $$(".productCard");
  const segmentedBtns = $$(".segmented__btn");
  const chipBtns = $$(".chip");
  const searchInput = $("#productSearch");

  // Summary
  const cartBadge = $("#cartBadge");
  const cartBtn = $("#cartBtn");
  const sumItems = $("#sumItems");
  const sumTotal = $("#sumTotal");
  const clearCartBtn = $("#clearCart");

  // WhatsApp CTA
  const waBtn = $("#waBtn"); // asesoría o confirmar pedido (según carrito)

  // Modal Quick View
  const modal = $("#productModal");
  const modalTitle = $("#modalTitle");
  const modalDesc = $("#modalDesc");
  const modalIngredients = $("#modalIngredients");
  const modalUse = $("#modalUse");

  // Dose
  const weightInput = $("#weightInput");
  const weightValue = $("#weightValue");
  const doseValue = $("#doseValue");

  // Footer year
  const yearEl = $("#year");

  /* ===============================
     CART HELPERS
  ================================ */
  const cartTotals = () => {
    const items = state.cart.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);
    const total = state.cart.reduce(
      (acc, it) => acc + (Number(it.qty) || 0) * (Number(it.price) || 0),
      0
    );
    return { items, total };
  };

  const setCartButtonLabel = () => {
    if (!waBtn) return;
    const { items } = cartTotals();
    waBtn.textContent = items > 0 ? "Confirmar pedido por WhatsApp" : "Escribir por WhatsApp";
  };

  const renderSummary = () => {
    const { items, total } = cartTotals();
    if (cartBadge) cartBadge.textContent = String(items);
    if (sumItems) sumItems.textContent = String(items);
    if (sumTotal) sumTotal.textContent = formatCOP(total);
    setCartButtonLabel();
    saveCart();
  };

  const addToCart = ({ name, price, qty }) => {
    const q = clampInt(Number(qty) || 1, 1, 999);
    const p = Number(price) || 0;
    const found = state.cart.find((x) => x.name === name);

    if (found) found.qty += q;
    else state.cart.push({ name, price: p, qty: q });

    renderSummary();
  };

  const clearCart = () => {
    state.cart = [];
    renderSummary();
  };

  const buildWhatsAppMessage = ({ withCart }) => {
    const kg = state.weightKg || "N/A";
    const { items, total } = cartTotals();

    // Base emocional + guía (marca)
    let msg =
`Hola Gutopia 👋🐾

Quiero asesoría para mi peludito.
• Peso aprox: ${kg} kg
• Objetivo (digestión / defensas / estrés):
• Edad:

`;

    if (!withCart || items === 0) {
      msg += `¿Qué rutina me recomiendan para empezar de forma segura?`;
      return msg;
    }

    // Pedido
    msg += `🛒 Mi pedido:
`;
    state.cart.forEach((it, i) => {
      const line = (Number(it.qty) || 0) * (Number(it.price) || 0);
      msg += `${i + 1}. ${it.name} — ${it.qty} × ${formatCOP(it.price)} = ${formatCOP(line)}\n`;
    });

    msg += `
Total estimado: ${formatCOP(total)} (${items} items)

¿Me confirmas disponibilidad y tiempo de envío?`;
    return msg;
  };

  /* ===============================
     MOBILE NAV
  ================================ */
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("is-open");
      mobileNav.setAttribute("aria-hidden", String(!open));
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    $$(".mobileNav__link").forEach((a) => {
      a.addEventListener("click", () => {
        mobileNav.classList.remove("is-open");
        mobileNav.setAttribute("aria-hidden", "true");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ===============================
     HERO SLIDER
  ================================ */
  const renderHeroDots = () => {
    if (!heroDots) return;
    heroDots.innerHTML = "";
    heroSlides.forEach((_, i) => {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "dot" + (i === state.heroIndex ? " is-active" : "");
      d.setAttribute("aria-label", `Ir al slide ${i + 1}`);
      d.addEventListener("click", () => heroGoTo(i));
      heroDots.appendChild(d);
    });
  };

  const heroGoTo = (index) => {
    if (!heroSlides.length) return;
    heroSlides[state.heroIndex]?.classList.remove("is-active");
    state.heroIndex = (index + heroSlides.length) % heroSlides.length;
    heroSlides[state.heroIndex]?.classList.add("is-active");
    renderHeroDots();
    heroRestartAuto();
  };

  const heroRestartAuto = () => {
    if (state.heroTimer) clearInterval(state.heroTimer);
    state.heroTimer = setInterval(() => heroGoTo(state.heroIndex + 1), 6500);
  };

  if (heroPrev) heroPrev.addEventListener("click", () => heroGoTo(state.heroIndex - 1));
  if (heroNext) heroNext.addEventListener("click", () => heroGoTo(state.heroIndex + 1));
  if (heroSlides.length) {
    // Asegura uno activo
    heroSlides.forEach((s, i) => s.classList.toggle("is-active", i === 0));
    state.heroIndex = 0;
    renderHeroDots();
    heroRestartAuto();
  }

  // Pausar autoplay cuando el usuario está encima (UX)
  const hero = $(".hero");
  if (hero) {
    hero.addEventListener("mouseenter", () => state.heroTimer && clearInterval(state.heroTimer));
    hero.addEventListener("mouseleave", heroRestartAuto);
  }

  /* ===============================
     TIENDA — FILTROS
  ================================ */
  const matchesFilters = (card) => {
    const species = (card.dataset.species || "").trim();
    const benefits = (card.dataset.benefits || "").toLowerCase();
    const title = (card.dataset.title || "").toLowerCase();

    if (state.species !== "all" && species !== state.species) return false;
    if (state.benefit !== "all" && !benefits.includes(state.benefit)) return false;
    if (state.search && !title.includes(state.search)) return false;
    return true;
  };

  const renderProducts = () => {
    productCards.forEach((card) => {
      card.style.display = matchesFilters(card) ? "" : "none";
    });
  };

  segmentedBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      segmentedBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      state.species = btn.dataset.filter || "all";
      renderProducts();
    });
  });

  chipBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      chipBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      state.benefit = btn.dataset.benefit || "all";
      renderProducts();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value.trim().toLowerCase();
      renderProducts();
    });
  }

  /* ===============================
     TIENDA — QTY + ADD TO CART + QUICK VIEW
  ================================ */
  if (productGrid) {
    productGrid.addEventListener("click", (e) => {
      const minus = e.target.closest('[data-qty="minus"]');
      const plus = e.target.closest('[data-qty="plus"]');
      const addBtn = e.target.closest(".addToCart");
      const quickViewBtn = e.target.closest(".quickView");

      // Quantity controls
      if (minus || plus) {
        const qtyWrap = e.target.closest(".qty");
        const input = qtyWrap?.querySelector(".qty__input");
        if (!input) return;

        let value = parseInt(input.value, 10) || 1;
        if (minus) value = Math.max(1, value - 1);
        if (plus) value += 1;
        input.value = value;
        return;
      }

      // Add to cart
      if (addBtn) {
        const card = addBtn.closest(".productCard");
        const name = addBtn.dataset.product || card?.dataset.title || "Producto";
        const price = Number(addBtn.dataset.price || card?.dataset.price || 0);
        const qtyInput = card?.querySelector(".qty__input");
        const qty = Math.max(1, Number(qtyInput?.value || 1));

        addToCart({ name, price, qty });

        // micro-feedback premium
        const original = addBtn.textContent;
        addBtn.textContent = "Agregado ✓";
        addBtn.disabled = true;
        setTimeout(() => {
          addBtn.textContent = original;
          addBtn.disabled = false;
        }, 900);

        return;
      }

      // Quick view modal
      if (quickViewBtn) {
        const card = quickViewBtn.closest(".productCard");
        if (!modal || !card) return;

        modalTitle.textContent = card.dataset.title || "Producto";
        modalDesc.textContent = quickViewBtn.dataset.desc || "";
        modalIngredients.textContent = quickViewBtn.dataset.ingredients || "";
        modalUse.textContent = quickViewBtn.dataset.use || "";

        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";

        // Focus (accesibilidad)
        const closeBtn = $(".modal__close", modal);
        closeBtn?.focus();
      }
    });
  }

  // Modal close
  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target.dataset.close === "true") closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
    });
  }

  /* ===============================
     CART CTA
  ================================ */
  if (clearCartBtn) clearCartBtn.addEventListener("click", clearCart);

  if (cartBtn) {
    cartBtn.addEventListener("click", () => {
      $("#contacto")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // WhatsApp: si hay carrito => enviar pedido, si no => asesoría
  if (waBtn) {
    waBtn.addEventListener("click", () => {
      const { items } = cartTotals();
      const message = buildWhatsAppMessage({ withCart: items > 0 });
      openWhatsApp(message);
    });
  }

  /* ===============================
     DOSE CALCULATOR (MVP)
  ================================ */
  const calcDose = (kg) => {
    // Heurística simple (MVP). Ajusta cuando tengas validación veterinaria.
    if (kg <= 5) return 5;
    if (kg <= 12) return 10;
    if (kg <= 25) return 15;
    return 20;
  };

  const updateDose = () => {
    if (!weightInput) return;
    const kg = Number(weightInput.value || 0);
    state.weightKg = kg;

    if (weightValue) weightValue.textContent = String(kg);
    if (doseValue) doseValue.textContent = `${calcDose(kg)} ml/día`;

    // actualiza texto WA si el usuario cambia peso
    setCartButtonLabel();
  };

  if (weightInput) weightInput.addEventListener("input", updateDose);
  updateDose();

  /* ===============================
     INIT UI
  ================================ */
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Formateo de precios visibles (si tienes .priceNow / data-price)
  $$(".priceNow").forEach((el) => {
    const v = Number(el.dataset.price || el.closest("[data-price]")?.dataset.price || 0);
    el.textContent = formatCOP(v);
  });

  renderProducts();
  renderSummary();
})();
