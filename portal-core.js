/* ==========================================================================
   HAIDER FAST FOOD & BBQ — SHARED POS & PORTAL CORE
   Manages shared state in localStorage, live clock, barcode SVG, and Gmail
   ========================================================================== */

(function () {
  const STORAGE_KEY = "HAIDER_POS_STATE_V1";

  function flattenMenuData() {
    const data = window.HAIDER_DATA || {};
    const items = [];
    let idx = 1;

    // Coming soon / Momos
    if (data.comingSoon && Array.isArray(data.comingSoon.momosItems)) {
      data.comingSoon.momosItems.forEach((m) => {
        items.push({
          id: m.id || `momo-${idx++}`,
          name: m.name,
          category: "New Arrivals & Momos",
          price: m.price,
          oldPrice: Math.round(m.price * 1.15),
          desc: m.desc,
          image: "assets/momos-introduced.jpg",
          isNew: true,
          isDeal: false,
          available: true
        });
      });
    }

    // Main menu categories
    if (Array.isArray(data.menuCategories)) {
      data.menuCategories.forEach((cat) => {
        (cat.items || []).forEach((it) => {
          const price = typeof it.price === "number" ? it.price : (it.fullPrice || it.halfPrice || 499);
          items.push({
            id: it.id || `item-${idx++}`,
            name: it.name,
            category: cat.name,
            price: price,
            oldPrice: it.oldPrice || null,
            desc: it.desc || cat.subtitle || "",
            image: it.image || cat.image || "assets/food/bbq.jpg",
            isNew: !!it.isNew,
            isDeal: false,
            available: true
          });
        });
      });
    }

    // Deals
    if (Array.isArray(data.deals)) {
      data.deals.forEach((d) => {
        items.push({
          id: d.id || `deal-${idx++}`,
          name: d.title || d.name,
          category: "Deals & Midnight",
          price: d.price || 999,
          oldPrice: d.oldPrice || Math.round((d.price || 999) * 1.2),
          desc: Array.isArray(d.items) ? d.items.join(" • ") : (d.desc || ""),
          image: d.image || "assets/food/zinger.jpg",
          isNew: !!d.isNew,
          isDeal: true,
          available: true
        });
      });
    }

    return items;
  }

  function getInitialState() {
    const now = Date.now();
    return {
      menu: flattenMenuData(),
      orders: [
        {
          id: "ORD-1041",
          type: "Dine-In",
          table: "T-04",
          customerName: "Ali Raza",
          customerEmail: "ali.raza@gmail.com",
          customerPhone: "0300-1234567",
          deliveryLocation: "Rooftop Table 4",
          items: [
            { id: "m1", name: "Chicken Tikka Chest", qty: 2, price: 480 },
            { id: "m2", name: "Garlic Mayo Zinger", qty: 1, price: 450 }
          ],
          total: 1410,
          status: "Preparing", // Pending | Preparing | Ready | Delivered | Cancelled
          paymentStatus: "Unpaid", // Unpaid | Paid
          paymentMethod: "Pending", // Cash | Online Barcode | Card
          createdAt: new Date(now - 14 * 60000).toISOString()
        },
        {
          id: "ORD-1042",
          type: "Delivery",
          table: null,
          customerName: "Sara Khan",
          customerEmail: "sara.khan@gmail.com",
          customerPhone: "0335-9876543",
          deliveryLocation: "House 14-B, Gulistan-e-Rafi Malir #15, Karachi",
          items: [
            { id: "m3", name: "Makhni Handi (Full)", qty: 1, price: 1850 },
            { id: "m4", name: "Steam Momos (6 Pcs)", qty: 2, price: 450 }
          ],
          total: 2750,
          status: "Pending",
          paymentStatus: "Unpaid",
          paymentMethod: "COD",
          createdAt: new Date(now - 5 * 60000).toISOString()
        },
        {
          id: "ORD-1043",
          type: "Delivery",
          table: null,
          customerName: "Usman Tariq",
          customerEmail: "usman.tariq@gmail.com",
          customerPhone: "0310-5551234",
          deliveryLocation: "Flat 302, Al-Noor Heights, Malir Cantt",
          items: [
            { id: "m5", name: "Midnight Zinger Deal", qty: 2, price: 650 }
          ],
          total: 1300,
          status: "Ready",
          paymentStatus: "Paid",
          paymentMethod: "Online Barcode",
          createdAt: new Date(now - 24 * 60000).toISOString()
        }
      ],
      feedback: [
        {
          id: "FB-1",
          name: "Hamza Siddiqui",
          email: "hamza.s@gmail.com",
          rating: 5,
          comment: "Amazing rooftop vibes and the Steam Momos were super fresh!",
          createdAt: new Date(now - 3600000).toISOString()
        }
      ],
      customerSession: null
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = getInitialState();
        saveState(init);
        return init;
      }
      const parsed = JSON.parse(raw);
      if (!parsed.menu || parsed.menu.length === 0) {
        parsed.menu = flattenMenuData();
      }
      return parsed;
    } catch (e) {
      return getInitialState();
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function formatRs(num) {
    return "Rs. " + Number(num || 0).toLocaleString("en-PK");
  }

  function startLiveClock(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    function tick() {
      const now = new Date();
      el.textContent = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }) + " • " + now.toLocaleDateString("en-PK", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    }
    tick();
    setInterval(tick, 1000);
  }

  function renderBarcodeSVG(codeText) {
    const clean = String(codeText || "HFF-PAY-0001");
    let bars = "";
    let x = 10;
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i);
      const w1 = (code % 3) + 1.5;
      const w2 = ((code >> 2) % 2) + 1;
      bars += `<rect x="${x}" y="8" width="${w1}" height="48" fill="#111"/>`;
      x += w1 + 2;
      bars += `<rect x="${x}" y="8" width="${w2}" height="48" fill="#111"/>`;
      x += w2 + 2.5;
    }
    const totalW = Math.max(x + 10, 180);
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 76" width="100%" height="76" style="background:#fff;border-radius:8px;padding:4px;">
        ${bars}
        <text x="${totalW / 2}" y="70" text-anchor="middle" font-family="monospace" font-size="11" font-weight="700" fill="#111">${clean}</text>
      </svg>
    `;
  }

  function createOrder(orderPayload) {
    const state = loadState();
    const nextNum = 1041 + state.orders.length;
    const newOrder = {
      id: "ORD-" + nextNum,
      type: orderPayload.type || "Delivery",
      table: orderPayload.table || null,
      customerName: orderPayload.customerName || "Walk-in Guest",
      customerEmail: orderPayload.customerEmail || "",
      customerPhone: orderPayload.customerPhone || "",
      deliveryLocation: orderPayload.deliveryLocation || "Dine-In",
      items: orderPayload.items || [],
      total: orderPayload.total || 0,
      status: "Pending",
      paymentStatus: orderPayload.paymentStatus || "Unpaid",
      paymentMethod: orderPayload.paymentMethod || "Pending",
      createdAt: new Date().toISOString()
    };
    state.orders.unshift(newOrder);
    saveState(state);
    return newOrder;
  }

  function updateOrder(orderId, patch) {
    const state = loadState();
    const idx = state.orders.findIndex((o) => o.id === orderId);
    if (idx !== -1) {
      state.orders[idx] = { ...state.orders[idx], ...patch };
      saveState(state);
      return state.orders[idx];
    }
    return null;
  }

  function addMenuItem(item) {
    const state = loadState();
    const newItem = {
      id: "custom-" + Date.now(),
      name: item.name,
      category: item.category || "Specials",
      price: Number(item.price) || 500,
      oldPrice: item.oldPrice ? Number(item.oldPrice) : null,
      desc: item.desc || "",
      image: item.image || "assets/food/bbq.jpg",
      isNew: !!item.isNew,
      isDeal: !!item.isDeal,
      available: true
    };
    state.menu.unshift(newItem);
    saveState(state);
    return newItem;
  }

  function toggleMenuAvailability(itemId) {
    const state = loadState();
    const it = state.menu.find((m) => m.id === itemId);
    if (it) {
      it.available = !it.available;
      saveState(state);
    }
    return state.menu;
  }

  function addFeedback(fb) {
    const state = loadState();
    const entry = {
      id: "FB-" + (state.feedback.length + 1),
      name: fb.name || "Customer",
      email: fb.email || "",
      rating: Number(fb.rating) || 5,
      comment: fb.comment || "",
      createdAt: new Date().toISOString()
    };
    state.feedback.unshift(entry);
    saveState(state);
    return entry;
  }

  function requireStaffAuth(role) {
    try {
      const raw = localStorage.getItem("HAIDER_STAFF_SESSION");
      if (!raw) {
        window.location.href = "staff-login.html?role=" + encodeURIComponent(role);
        return false;
      }
      const sess = JSON.parse(raw);
      if (!sess || (sess.role !== role && sess.role !== "superadmin")) {
        window.location.href = "staff-login.html?role=" + encodeURIComponent(role);
        return false;
      }
      return true;
    } catch (e) {
      window.location.href = "staff-login.html?role=" + encodeURIComponent(role);
      return false;
    }
  }

  function logoutStaff() {
    localStorage.removeItem("HAIDER_STAFF_SESSION");
    window.location.href = "staff-login.html";
  }

  window.HAIDER_POS = {
    loadState,
    saveState,
    formatRs,
    startLiveClock,
    renderBarcodeSVG,
    createOrder,
    updateOrder,
    addMenuItem,
    toggleMenuAvailability,
    addFeedback,
    requireStaffAuth,
    logoutStaff
  };
})();
