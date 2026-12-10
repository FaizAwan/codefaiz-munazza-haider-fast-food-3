(() => {
  const data = window.HAIDER_DATA;
  if (!data) return;

  const urlCat = new URLSearchParams(window.location.search).get("cat");
  const validCat = urlCat && data.categories.some((c) => c.id === urlCat) ? urlCat : "all";

  const state = {
    dealTab: "all",
    menuCat: validCat,
    search: "",
    galleryTab: "all",
    cart: loadCart()
  };

  function loadCart() {
    try {
      const saved = localStorage.getItem("haider_cart_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem("haider_cart_v1", JSON.stringify(state.cart));
    } catch {
      // ignore storage quota errors
    }
  }

  // Live Open / Midnight Status
  function updateLiveStatus() {
    const dot = document.getElementById("statusDot");
    const label = document.getElementById("statusLabel");
    if (!dot || !label) return;

    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    const isOpen = mins >= 18 * 60 + 30 || mins <= 3 * 60 + 30;
    const isMidnightDeal = mins >= 60 && mins <= 3 * 60 + 30;

    if (isMidnightDeal) {
      dot.classList.remove("closed");
      label.textContent = "Open Now • Midnight Deals Live (Until 3:30 AM)";
    } else if (isOpen) {
      dot.classList.remove("closed");
      label.textContent = "Open Now • Rooftop & Free Delivery Until 3:30 AM";
    } else {
      dot.classList.add("closed");
      label.textContent = "Opens Daily 6:30 PM – 3:30 AM • Pre-Order / Book Ahead";
    }
  }

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  // Cart Operations
  function addToCart(id, name, price) {
    if (typeof price !== "number" || Number.isNaN(price)) {
      showToast(`${name} is billed at market rate — mention in order notes!`);
      return;
    }
    const existing = state.cart.find((item) => item.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id, name, price, qty: 1 });
    }
    saveCart();
    renderCart();
    showToast(`Added: ${name}`);
  }

  function updateQty(id, delta) {
    const item = state.cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.id !== id);
    }
    saveCart();
    renderCart();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    renderCart();
  }

  function renderCart() {
    const countEl = document.getElementById("cartCount");
    const listEl = document.getElementById("cartItemsList");
    const totalEl = document.getElementById("cartTotal");
    const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    if (countEl) countEl.textContent = String(totalQty);
    if (totalEl) totalEl.textContent = `Rs. ${totalPrice.toLocaleString()}/-`;
    if (!listEl) return;

    if (state.cart.length === 0) {
      listEl.innerHTML = `
        <div style="text-align:center; padding: 36px 14px; color: var(--text-muted);">
          <p style="font-size:1rem; font-weight:700; color: var(--gold-light); margin-bottom:6px;">Your order tray is empty</p>
          <p style="font-size:0.86rem;">Tap <strong>+ Add</strong> on any Karhai, BBQ, Burger, Roll, or Deal to build your order.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.cart
      .map(
        (item) => `
      <div class="cart-item">
        <div>
          <strong style="font-size:0.92rem; display:block;">${escapeHtml(item.name)}</strong>
          <span class="font-mono" style="font-size:0.8rem; color:var(--gold-light);">Rs. ${item.price}/- each</span>
        </div>
        <div class="qty-controls">
          <button type="button" aria-label="Decrease quantity" data-qty-id="${escapeAttr(item.id)}" data-delta="-1">−</button>
          <span class="font-mono" style="font-size:0.86rem; font-weight:700;">${item.qty}</span>
          <button type="button" aria-label="Increase quantity" data-qty-id="${escapeAttr(item.id)}" data-delta="1">+</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  // Deals Rendering
  function renderDeals() {
    const grid = document.getElementById("dealsGrid");
    if (!grid) return;

    const baseList =
      state.dealTab === "all"
        ? data.deals
        : data.deals.filter((d) => d.group === state.dealTab);
    const limit = Number(grid.dataset.limit || 0);
    const list = limit > 0 ? baseList.filter((d) => d.highlight).slice(0, limit) : baseList;

    grid.innerHTML = list
      .map(
        (deal) => `
      <article class="deal-card ${deal.highlight ? "highlight" : ""}">
        ${
          deal.image
            ? `<div class="deal-thumb" data-lightbox-src="${escapeAttr(deal.image)}" data-lightbox-caption="${escapeAttr(deal.tag + " — " + deal.title)}">
                <img src="${escapeAttr(deal.image)}" alt="${escapeAttr(deal.title)}" loading="lazy" />
              </div>`
            : ""
        }
        <div class="deal-card-body">
          <div>
            <span class="deal-tag">${escapeHtml(deal.tag)}</span>
            <h3>${escapeHtml(deal.title)}</h3>
            <ul class="deal-items">
              ${deal.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
            </ul>
          </div>
          <div class="deal-footer">
            <div class="price-block">
              ${deal.oldPrice ? `<span class="price-old">Rs. ${deal.oldPrice}/-</span>` : ""}
              <span class="price-now">Rs. ${deal.price}/-</span>
            </div>
            <button type="button" class="add-mini-btn" data-add-id="${escapeAttr(deal.id)}" data-add-name="${escapeAttr(deal.tag + " - " + deal.title)}" data-add-price="${deal.price}">
              + Add Deal
            </button>
          </div>
        </div>
      </article>
    `
      )
      .join("");
  }

  // Digital Menu Rendering
  function renderCategoryPills() {
    const wrap = document.getElementById("categoryPills");
    if (!wrap) return;

    const allBtn = `<button type="button" class="cat-btn ${state.menuCat === "all" ? "active" : ""}" data-cat="all">All Categories</button>`;
    const catBtns = data.categories
      .map(
        (c) =>
          `<button type="button" class="cat-btn ${state.menuCat === c.id ? "active" : ""}" data-cat="${escapeAttr(c.id)}">${escapeHtml(c.name)}</button>`
      )
      .join("");

    wrap.innerHTML = allBtn + catBtns;
  }

  function renderMenu() {
    const container = document.getElementById("menuSectionsWrap");
    if (!container) return;

    const q = state.search.trim().toLowerCase();
    const visibleCats = data.categories
      .filter((cat) => state.menuCat === "all" || cat.id === state.menuCat)
      .map((cat) => {
        const filteredItems = cat.items.filter((item) => {
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q) ||
            (item.desc && item.desc.toLowerCase().includes(q))
          );
        });
        return { ...cat, items: filteredItems };
      })
      .filter((cat) => cat.items.length > 0);

    if (visibleCats.length === 0) {
      container.innerHTML = `
        <div class="menu-category-block" style="text-align:center; padding: 48px 20px;">
          <h3 style="color:var(--yellow-electric); margin-bottom:8px;">No dishes matched "${escapeHtml(state.search)}"</h3>
          <p style="color:var(--text-muted);">Try searching for Karhai, Zinger, Roll, Alfredo, Broast, or Tikka.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = visibleCats
      .map(
        (cat) => `
      <section class="menu-category-block" id="cat-${escapeAttr(cat.id)}">
        <div class="menu-category-head">
          <div class="menu-cat-title-wrap">
            ${
              cat.image
                ? `<img src="${escapeAttr(cat.image)}" alt="${escapeAttr(cat.name)}" class="menu-cat-thumb" loading="lazy" data-lightbox-src="${escapeAttr(cat.image)}" data-lightbox-caption="${escapeAttr(cat.name + " — " + cat.note)}" />`
                : ""
            }
            <h3>${escapeHtml(cat.name)}</h3>
          </div>
          <span>${escapeHtml(cat.note)} • ${cat.items.length} items</span>
        </div>
        <div class="menu-items-grid">
          ${cat.items
            .map((item) => {
              const slug = `${cat.id}-${item.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
              let priceHtml = "";
              let buttonsHtml = "";

              if (typeof item.half === "number" && typeof item.full === "number") {
                priceHtml = `<span class="menu-price">Rs. ${item.half} / ${item.full}/-</span>`;
                buttonsHtml = `
                  <div class="portion-btns">
                    <button type="button" class="portion-add" data-add-id="${slug}-half" data-add-name="${escapeAttr(item.name + " (Half)")}" data-add-price="${item.half}">+ Half</button>
                    <button type="button" class="portion-add" data-add-id="${slug}-full" data-add-name="${escapeAttr(item.name + " (Full)")}" data-add-price="${item.full}">+ Full</button>
                  </div>
                `;
              } else if (typeof item.price === "number") {
                priceHtml = `<span class="menu-price">Rs. ${item.price}/-</span>`;
                buttonsHtml = `
                  <div class="portion-btns">
                    <button type="button" class="portion-add" data-add-id="${slug}" data-add-name="${escapeAttr(item.name)}" data-add-price="${item.price}">+ Add</button>
                  </div>
                `;
              } else if (item.comingSoon) {
                priceHtml = `<span class="menu-price" style="color:var(--yellow-electric);">Coming Soon</span>`;
                buttonsHtml = `
                  <div class="portion-btns">
                    <a href="coming-soon.html" class="portion-add is-soon">Notify Me</a>
                  </div>
                `;
              } else {
                priceHtml = `<span class="menu-price">${escapeHtml(item.priceLabel || "On Order")}</span>`;
                buttonsHtml = `
                  <div class="portion-btns">
                    <button type="button" class="portion-add" data-add-id="${slug}" data-add-name="${escapeAttr(item.name)}" data-add-price="market">Note</button>
                  </div>
                `;
              }

              return `
                <div class="menu-item-row">
                  <div class="menu-item-info">
                    <div class="menu-item-name">
                      <span>${escapeHtml(item.name)}</span>
                      ${item.chefSpecial ? `<span class="chef-badge">Chef's Special</span>` : ""}
                      ${item.comingSoon ? `<span class="coming-soon-badge">Coming Soon</span>` : ""}
                    </div>
                    ${item.desc ? `<p class="menu-item-desc">${escapeHtml(item.desc)}</p>` : ""}
                  </div>
                  <div class="menu-item-actions">
                    ${priceHtml}
                    ${buttonsHtml}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </section>
    `
      )
      .join("");
  }

  // Gallery Rendering
  function renderGallery() {
    const grid = document.getElementById("galleryGrid");
    if (!grid) return;

    const items =
      state.galleryTab === "all"
        ? data.gallery
        : data.gallery.filter((g) => g.tag.toLowerCase() === state.galleryTab);

    grid.innerHTML = items
      .map(
        (g) => `
      <figure class="gallery-card" data-lightbox-src="${escapeAttr(g.src)}" data-lightbox-caption="${escapeAttr(g.title)}">
        <img src="${escapeAttr(g.src)}" alt="${escapeAttr(g.title)}" loading="lazy" />
        <figcaption class="gallery-overlay">
          <strong>${escapeHtml(g.title)}</strong>
          <span>${escapeHtml(g.tag)}</span>
        </figcaption>
      </figure>
    `
      )
      .join("");
  }

  // Cuisine Highlights (Home Page)
  function renderCuisineHighlights() {
    const grid = document.getElementById("cuisineHighlightsGrid");
    if (!grid || !data.cuisineHighlights) return;

    grid.innerHTML = data.cuisineHighlights
      .map(
        (c) => `
      <a href="menu.html?cat=${escapeAttr(c.id)}" class="cuisine-card reveal">
        <img src="${escapeAttr(c.image)}" alt="${escapeAttr(c.title)}" loading="lazy" />
        <div class="cuisine-card-overlay">
          <strong>${escapeHtml(c.title)}</strong>
          <span>${escapeHtml(c.subtitle)}</span>
        </div>
      </a>
    `
      )
      .join("");
  }

  // Momos Trio & Pizza Coming Soon Rendering
  function renderComingSoonSections() {
    const momosGrid = document.getElementById("momosTrioGrid");
    if (momosGrid && data.comingSoon?.momosItems) {
      momosGrid.innerHTML = data.comingSoon.momosItems
        .map(
          (m) => `
        <article class="royal-dish-card reveal">
          <div>
            <span class="deal-tag">${escapeHtml(m.serving)}</span>
            <h3>${escapeHtml(m.name)}</h3>
            <p>${escapeHtml(m.desc)}</p>
          </div>
          <div class="deal-footer">
            <div class="price-block">
              <span class="price-now">Rs. ${m.price}/-</span>
            </div>
            <button type="button" class="add-mini-btn" data-add-id="${escapeAttr(m.id)}" data-add-name="${escapeAttr(m.name + " (6 Pcs)")}" data-add-price="${m.price}">
              + Add to Tray
            </button>
          </div>
        </article>
      `
        )
        .join("");
    }

    const pizzaGrid = document.getElementById("pizzaTeaserGrid");
    if (pizzaGrid && data.comingSoon?.pizzaTeasers) {
      pizzaGrid.innerHTML = data.comingSoon.pizzaTeasers
        .map(
          (p) => `
        <article class="pizza-teaser-card reveal">
          <div>
            <span class="coming-soon-badge">★ ${escapeHtml(p.tag)}</span>
            <h3 class="font-serif" style="color:var(--gold-light); font-size:1.28rem; margin:10px 0 6px;">${escapeHtml(p.name)}</h3>
            <p style="font-size:0.87rem; color:var(--text-muted);">${escapeHtml(p.desc)}</p>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; padding-top:12px; border-top:1px dashed var(--border-gold);">
            <span class="font-mono" style="font-size:0.8rem; color:var(--yellow-electric); font-weight:700;">Launching Soon</span>
            <a href="#notifyFormCard" class="portion-add is-soon" data-notify-pizza="${escapeAttr(p.name)}">Get Alert</a>
          </div>
        </article>
      `
        )
        .join("");
    }
  }

  // Lightbox
  function openLightbox(src, caption) {
    const lb = document.getElementById("lightbox");
    const img = document.getElementById("lightboxImg");
    const cap = document.getElementById("lightboxCaption");
    if (!lb || !img || !cap) return;
    img.src = src;
    img.alt = caption || "Haider Fast Food & BBQ";
    cap.textContent = caption || "";
    lb.classList.add("open");
  }

  function closeLightbox() {
    const lb = document.getElementById("lightbox");
    if (lb) lb.classList.remove("open");
  }

  // Drawer Toggle
  function toggleCart(open) {
    const drawer = document.getElementById("cartDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    if (!drawer || !backdrop) return;
    drawer.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
  }

  // Event Delegation
  function bindEvents() {
    document.getElementById("mobileToggle")?.addEventListener("click", () => {
      document.getElementById("navLinks")?.classList.toggle("open");
    });

    document.querySelectorAll("#navLinks a").forEach((a) => {
      a.addEventListener("click", () => {
        document.getElementById("navLinks")?.classList.remove("open");
      });
    });

    document.getElementById("openCartBtn")?.addEventListener("click", () => toggleCart(true));
    document.getElementById("closeCartBtn")?.addEventListener("click", () => toggleCart(false));
    document.getElementById("drawerBackdrop")?.addEventListener("click", () => toggleCart(false));
    document.getElementById("clearCartBtn")?.addEventListener("click", clearCart);

    // Deals tabs
    document.getElementById("dealsTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-deal-tab]");
      if (!btn) return;
      state.dealTab = btn.dataset.dealTab;
      document.querySelectorAll("#dealsTabs .tab-pill").forEach((b) => b.classList.toggle("active", b === btn));
      renderDeals();
    });

    // Menu category pills
    document.getElementById("categoryPills")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.menuCat = btn.dataset.cat;
      renderCategoryPills();
      renderMenu();
    });

    // Menu search
    document.getElementById("menuSearch")?.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderMenu();
    });

    // Gallery tabs
    document.getElementById("galleryTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-gallery-tab]");
      if (!btn) return;
      state.galleryTab = btn.dataset.galleryTab;
      document.querySelectorAll("#galleryTabs .tab-pill").forEach((b) => b.classList.toggle("active", b === btn));
      renderGallery();
    });

    // Global add-to-cart & lightbox clicks
    document.body.addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-add-id]");
      if (addBtn) {
        const priceAttr = addBtn.dataset.addPrice;
        const price = priceAttr === "market" ? NaN : Number(priceAttr);
        addToCart(addBtn.dataset.addId, addBtn.dataset.addName, price);
        return;
      }

      const qtyBtn = e.target.closest("[data-qty-id]");
      if (qtyBtn) {
        updateQty(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.delta));
        return;
      }

      const lbTrigger = e.target.closest("[data-lightbox-src]");
      if (lbTrigger) {
        openLightbox(lbTrigger.dataset.lightboxSrc, lbTrigger.dataset.lightboxCaption);
        return;
      }

      const notifyTrigger = e.target.closest("[data-notify-pizza]");
      if (notifyTrigger) {
        const interestEl = document.getElementById("csInterest");
        if (interestEl) {
          interestEl.value = notifyTrigger.dataset.notifyPizza;
        }
      }
    });

    document.getElementById("closeLightbox")?.addEventListener("click", closeLightbox);
    document.getElementById("lightbox")?.addEventListener("click", (e) => {
      if (e.target.id === "lightbox") closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        toggleCart(false);
      }
    });

    // WhatsApp Order Dispatch
    document.getElementById("whatsappOrderBtn")?.addEventListener("click", () => {
      if (state.cart.length === 0) {
        showToast("Please add at least one item to your order first.");
        return;
      }
      const mode = document.getElementById("orderMode")?.value || "Free Delivery";
      const customerName = document.getElementById("orderCustomerName")?.value.trim() || "Guest";
      const address = document.getElementById("orderAddress")?.value.trim() || "Malir / Karachi";
      const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);

      const lines = [
        `*New Order — Haider Fast Food & BBQ*`,
        `Type: ${mode}`,
        `Name: ${customerName}`,
        mode === "Free Delivery" ? `Address: ${address}` : `Table / Note: ${address}`,
        ``,
        `*Items:*`,
        ...state.cart.map((i) => `• ${i.qty}x ${i.name} — Rs. ${i.price * i.qty}/-`),
        ``,
        `*Estimated Total: Rs. ${total.toLocaleString()}/-*`
      ];

      const url = `https://wa.me/${data.restaurant.whatsappPrimary}?text=${encodeURIComponent(lines.join("\n"))}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });

    // Event / Rooftop Booking Form
    document.getElementById("bookingForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("bkName").value.trim();
      const phone = document.getElementById("bkPhone").value.trim();
      const guests = document.getElementById("bkGuests").value;
      const date = document.getElementById("bkDate").value;
      const time = document.getElementById("bkTime").value;
      const occasion = document.getElementById("bkOccasion").value;
      const notes = document.getElementById("bkNotes").value.trim();

      const msg = [
        `*Rooftop Table / Event Request — Haider Fast Food & BBQ*`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Guests: ${guests}`,
        `Date & Time: ${date} at ${time}`,
        `Occasion: ${occasion}`,
        notes ? `Notes: ${notes}` : ""
      ]
        .filter(Boolean)
        .join("\n");

      const box = document.getElementById("bookingConfirmation");
      if (box) {
        const waLink = `https://wa.me/${data.restaurant.whatsappPrimary}?text=${encodeURIComponent(msg)}`;
        box.style.display = "block";
        box.innerHTML = `
          <strong>Request Prepared for ${escapeHtml(name)} (${escapeHtml(guests)} Guests)</strong><br/>
          Click below to confirm immediately on WhatsApp with Haider's Rooftop Desk (<span class="font-mono">0335-6266-444</span>):<br/>
          <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="margin-top:10px; padding:9px 18px; font-size:0.82rem;">Send Booking via WhatsApp</a>
        `;
      }
      showToast("Booking details ready to send!");
    });

    // Coming Soon VIP Launch Alert Form
    document.getElementById("comingSoonNotifyForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("csName")?.value.trim() || "Guest";
      const phone = document.getElementById("csPhone")?.value.trim() || "";
      const interest = document.getElementById("csInterest")?.value || "Pizza & Momos Launch";
      const msg = [
        `*Coming Soon Launch Alert — Haider Fast Food & BBQ*`,
        `Name: ${name}`,
        phone ? `WhatsApp: ${phone}` : "",
        `Interested In: ${interest}`,
        `Please notify me when Pizza & new flavors launch!`
      ]
        .filter(Boolean)
        .join("\n");

      const box = document.getElementById("csConfirmation");
      if (box) {
        const waLink = `https://wa.me/${data.restaurant.whatsappPrimary}?text=${encodeURIComponent(msg)}`;
        box.style.display = "block";
        box.innerHTML = `
          <strong>VIP Alert Ready for ${escapeHtml(name)}!</strong><br/>
          Tap below to register on WhatsApp for first-bite updates on Pizza &amp; Momos:<br/>
          <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="margin-top:10px; padding:9px 18px; font-size:0.82rem;">Send Launch Alert via WhatsApp</a>
        `;
      }
      showToast("VIP launch alert prepared!");
    });
  }

  // Royal UX: Scroll Progress, Back-to-Top, Reveal Observer & Active Nav
  function initRoyalUX() {
    // Active Nav Link
    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("#navLinks a").forEach((a) => {
      const href = a.getAttribute("href") || "";
      const targetFile = href.split("#")[0] || "index.html";
      if (targetFile === currentFile || (currentFile === "" && targetFile === "index.html")) {
        a.classList.add("active");
      }
    });

    // Scroll Progress Bar & Back to Top
    const progressEl = document.createElement("div");
    progressEl.className = "scroll-progress";
    document.body.prepend(progressEl);

    const topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "back-to-top";
    topBtn.setAttribute("aria-label", "Back to top");
    topBtn.textContent = "↑";
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    document.body.appendChild(topBtn);

    let ticking = false;
    const updateScrollUI = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      progressEl.style.width = `${Math.min(100, (scrollTop / maxScroll) * 100)}%`;
      topBtn.classList.toggle("visible", scrollTop > 420);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(updateScrollUI);
          ticking = true;
        }
      },
      { passive: true }
    );
    updateScrollUI();

    // Smooth Scroll Reveal
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length > 0) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
      reveals.forEach((el) => obs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  // Initialize
  updateLiveStatus();
  setInterval(updateLiveStatus, 60000);
  renderDeals();
  renderCategoryPills();
  renderMenu();
  renderGallery();
  renderCuisineHighlights();
  renderComingSoonSections();
  renderCart();
  bindEvents();
  initRoyalUX();
})();
