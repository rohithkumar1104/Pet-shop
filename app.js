(() => {
  const FRAME_COUNT = 240;
  const INITIAL_READY_THRESHOLD = 36;
  const framePath = (index) =>
    `frames/ezgif-frame-${String(index).padStart(3, "0")}.jpg`;

  // DOM References
  const preloader = document.getElementById("preloader");
  const preloaderBar = document.getElementById("preloader-bar");
  const preloaderStatus = document.getElementById("preloader-status");
  const header = document.getElementById("site-header");
  const stage = document.getElementById("story-stage");
  const canvas = document.getElementById("scroll-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const beats = Array.from(document.querySelectorAll(".story-beat"));
  const hudProgress = document.getElementById("hud-progress");
  const hudChapter = document.getElementById("hud-chapter");
  const hudFrame = document.getElementById("hud-frame");

  // Canvas & Animation State
  const images = new Array(FRAME_COUNT);
  let loadedCount = 0;
  let preloaderDismissed = false;
  let targetFrame = 0;
  let currentFrame = 0;
  let lastDrawnIndex = -1;
  let canvasWidth = 0;
  let canvasHeight = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.floor(canvasWidth * dpr);
    canvas.height = Math.floor(canvasHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastDrawnIndex = -1;
    drawFrame(Math.round(currentFrame));
  }

  function findNearestLoaded(index) {
    if (images[index] && images[index].complete && images[index].naturalWidth > 0) {
      return images[index];
    }
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = index - offset;
      if (prev >= 0 && images[prev]?.complete && images[prev].naturalWidth > 0) {
        return images[prev];
      }
      const next = index + offset;
      if (next < FRAME_COUNT && images[next]?.complete && images[next].naturalWidth > 0) {
        return images[next];
      }
    }
    return null;
  }

  function drawFrame(index) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, index));
    if (clamped === lastDrawnIndex) return;
    const img = findNearestLoaded(clamped);
    if (!img) return;

    const scale = Math.max(canvasWidth / img.naturalWidth, canvasHeight / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = (canvasWidth - drawW) / 2;
    const drawY = Math.min(0, (canvasHeight - drawH) * 0.05);

    ctx.fillStyle = "#14110f";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    lastDrawnIndex = clamped;
  }

  function dismissPreloader() {
    if (preloaderDismissed) return;
    preloaderDismissed = true;
    preloader.classList.add("is-hidden");
  }

  function preloadFrames() {
    let nextIndex = 0;
    const concurrency = 10;

    function loadNext() {
      if (nextIndex >= FRAME_COUNT) return;
      const idx = nextIndex++;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        loadedCount++;
        if (idx === 0) {
          drawFrame(0);
        }
        const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
        if (!preloaderDismissed) {
          const readyPct = Math.min(100, Math.round((loadedCount / INITIAL_READY_THRESHOLD) * 100));
          preloaderBar.style.width = `${readyPct}%`;
          preloaderStatus.textContent = `Preparing frames… ${pct}%`;
          if (loadedCount >= INITIAL_READY_THRESHOLD && images[0]?.complete) {
            dismissPreloader();
          }
        }
        loadNext();
      };
      img.onerror = () => {
        loadedCount++;
        loadNext();
      };
      img.src = framePath(idx + 1);
      images[idx] = img;
    }

    for (let i = 0; i < concurrency; i++) {
      loadNext();
    }

    // Safety fallback so preloader never blocks indefinitely
    setTimeout(dismissPreloader, 4500);
  }

  function getScrollProgress() {
    const rect = stage.getBoundingClientRect();
    const scrollable = stage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    const progress = -rect.top / scrollable;
    return Math.max(0, Math.min(1, progress));
  }

  function updateBeatsAndHud(progress) {
    beats.forEach((beat) => {
      const start = parseFloat(beat.dataset.start);
      const end = parseFloat(beat.dataset.end);
      const active = progress >= start && progress <= end;
      beat.classList.toggle("is-active", active);
    });

    hudProgress.style.width = `${(progress * 100).toFixed(1)}%`;
    const frameNum = Math.min(FRAME_COUNT, Math.max(1, Math.round(currentFrame) + 1));
    hudFrame.textContent = `${String(frameNum).padStart(3, "0")} / ${FRAME_COUNT}`;

    if (progress < 0.22) {
      hudChapter.textContent = "Chapter 01 · Welcome";
    } else if (progress < 0.48) {
      hudChapter.textContent = "Chapter 02 · Wholesome Pantry";
    } else if (progress < 0.75) {
      hudChapter.textContent = "Chapter 03 · Gentle Spa";
    } else {
      hudChapter.textContent = "Chapter 04 · Crafted Goods";
    }
  }

  function onScroll() {
    const progress = getScrollProgress();
    targetFrame = progress * (FRAME_COUNT - 1);
    updateBeatsAndHud(progress);

    const pastHero = window.scrollY > stage.offsetHeight - window.innerHeight * 0.85;
    header.classList.toggle("is-scrolled", pastHero || window.scrollY > 40);
  }

  function animate() {
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) > 0.05) {
      currentFrame += diff * 0.16;
      drawFrame(Math.round(currentFrame));
    } else if (currentFrame !== targetFrame) {
      currentFrame = targetFrame;
      drawFrame(Math.round(currentFrame));
    }
    requestAnimationFrame(animate);
  }

  // Boutique Products Data
  const products = [
    {
      id: "wild-salmon-kibble",
      name: "Wild Salmon & Oat Kibble",
      category: "nutrition",
      categoryLabel: "Nutrition",
      price: 42,
      emoji: "🥣",
      bg: "linear-gradient(135deg, #f3e4d2, #e5cbb0)",
      desc: "Slow-baked whole salmon, ancient oats, and pumpkin for sensitive tummies."
    },
    {
      id: "duck-freeze-treats",
      name: "Freeze-Dried Duck Bites",
      category: "treats",
      categoryLabel: "Treats",
      price: 18,
      emoji: "🦴",
      bg: "linear-gradient(135deg, #efe7da, #dccab3)",
      desc: "Single-ingredient pasture-raised duck breast. High-value training rewards."
    },
    {
      id: "bridle-leash",
      name: "Bridle Leather Field Leash",
      category: "gear",
      categoryLabel: "Toys & Gear",
      price: 58,
      emoji: "🐕",
      bg: "linear-gradient(135deg, #e7dfd4, #d1c0ad)",
      desc: "Hand-stitched vegetable-tanned leather with solid cast-brass clasp."
    },
    {
      id: "oat-chamomile-wash",
      name: "Chamomile & Oat Coat Wash",
      category: "grooming",
      categoryLabel: "Care",
      price: 24,
      emoji: "🫧",
      bg: "linear-gradient(135deg, #e2ece3, #c8dbc9)",
      desc: "Tear-free botanical shampoo that calms itchy skin and leaves coats velvety."
    },
    {
      id: "hemp-knot-toy",
      name: "Organic Hemp Knot Tug",
      category: "gear",
      categoryLabel: "Toys & Gear",
      price: 22,
      emoji: "🧶",
      bg: "linear-gradient(135deg, #eee5d8, #d9cbb6)",
      desc: "Naturally antimicrobial woven hemp rope built for enthusiastic chewers."
    },
    {
      id: "bone-broth-topper",
      name: "Grass-Fed Bone Broth Topper",
      category: "nutrition",
      categoryLabel: "Nutrition",
      price: 16,
      emoji: "🍲",
      bg: "linear-gradient(135deg, #f2e2cf, #e0c3a4)",
      desc: "Rich in natural collagen and glucosamine to support joint mobility."
    }
  ];

  // State
  let activeFilter = "all";
  const cart = new Map();

  const productGrid = document.getElementById("product-grid");
  const filterPills = Array.from(document.querySelectorAll(".filter-pills .pill"));
  const cartDrawer = document.getElementById("cart-drawer");
  const cartItemsEl = document.getElementById("cart-items");
  const cartBadge = document.getElementById("cart-badge");
  const cartSubtotal = document.getElementById("cart-subtotal");
  const toastEl = document.getElementById("toast");

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2600);
  }

  function renderProducts() {
    const visible =
      activeFilter === "all"
        ? products
        : products.filter((p) => p.category === activeFilter);

    productGrid.innerHTML = visible
      .map(
        (p) => `
        <article class="product-card">
          <div class="product-art" style="background: ${p.bg}">
            <span class="product-cat">${p.categoryLabel}</span>
            <div class="product-emoji" aria-hidden="true">${p.emoji}</div>
          </div>
          <div class="product-body">
            <div class="product-title-row">
              <h3>${p.name}</h3>
              <span class="product-price">$${p.price}</span>
            </div>
            <p class="product-desc">${p.desc}</p>
            <button type="button" class="btn-outline btn-full add-to-cart-btn" data-id="${p.id}">
              Add to Bag — $${p.price}
            </button>
          </div>
        </article>
      `
      )
      .join("");
  }

  function renderCart() {
    let totalQty = 0;
    let totalAmount = 0;
    const entries = Array.from(cart.values());

    if (entries.length === 0) {
      cartItemsEl.innerHTML = `<p class="cart-empty">Your bag is currently empty.<br/>Add treats or essentials from the boutique.</p>`;
    } else {
      cartItemsEl.innerHTML = entries
        .map(({ product, qty }) => {
          totalQty += qty;
          totalAmount += product.price * qty;
          return `
            <div class="cart-item">
              <div>
                <h4>${product.name}</h4>
                <span>$${product.price} each</span>
              </div>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-qty-id="${product.id}" data-delta="-1" aria-label="Decrease quantity">−</button>
                <strong>${qty}</strong>
                <button type="button" class="qty-btn" data-qty-id="${product.id}" data-delta="1" aria-label="Increase quantity">+</button>
              </div>
            </div>
          `;
        })
        .join("");
    }

    cartBadge.textContent = String(totalQty);
    cartSubtotal.textContent = `$${totalAmount.toFixed(2)}`;
  }

  function openCart() {
    cartDrawer.classList.add("is-open");
    cartDrawer.setAttribute("aria-hidden", "false");
  }

  function closeCart() {
    cartDrawer.classList.remove("is-open");
    cartDrawer.setAttribute("aria-hidden", "true");
  }

  // Booking Modal
  const bookingModal = document.getElementById("booking-modal");
  const bookingServiceSelect = document.getElementById("booking-service");
  const bookingForm = document.getElementById("booking-form");

  function openBooking(serviceName) {
    if (serviceName) {
      bookingServiceSelect.value = serviceName;
    }
    bookingModal.classList.add("is-open");
    bookingModal.setAttribute("aria-hidden", "false");
  }

  function closeBooking() {
    bookingModal.classList.remove("is-open");
    bookingModal.setAttribute("aria-hidden", "true");
  }

  // Event Listeners
  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.dataset.filter;
      filterPills.forEach((p) => p.classList.toggle("active", p === pill));
      renderProducts();
    });
  });

  document.querySelectorAll("[data-filter-jump]").forEach((link) => {
    link.addEventListener("click", () => {
      const targetFilter = link.dataset.filterJump;
      const targetPill = filterPills.find((p) => p.dataset.filter === targetFilter);
      if (targetPill) targetPill.click();
    });
  });

  productGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".add-to-cart-btn");
    if (!btn) return;
    const product = products.find((p) => p.id === btn.dataset.id);
    if (!product) return;
    const existing = cart.get(product.id);
    cart.set(product.id, { product, qty: existing ? existing.qty + 1 : 1 });
    renderCart();
    showToast(`Added ${product.name} to your bag`);
  });

  cartItemsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".qty-btn");
    if (!btn) return;
    const id = btn.dataset.qtyId;
    const delta = parseInt(btn.dataset.delta, 10);
    const entry = cart.get(id);
    if (!entry) return;
    const nextQty = entry.qty + delta;
    if (nextQty <= 0) {
      cart.delete(id);
    } else {
      entry.qty = nextQty;
    }
    renderCart();
  });

  document.getElementById("cart-trigger").addEventListener("click", openCart);
  document.getElementById("close-cart-btn").addEventListener("click", closeCart);
  document.getElementById("cart-backdrop").addEventListener("click", closeCart);

  document.getElementById("checkout-btn").addEventListener("click", () => {
    if (cart.size === 0) {
      showToast("Your bag is empty — add a treat first!");
      return;
    }
    cart.clear();
    renderCart();
    closeCart();
    showToast("Order received! Your pup's goodies are being packed.");
  });

  document.getElementById("open-booking-btn").addEventListener("click", () => openBooking());
  document.getElementById("hero-book-btn").addEventListener("click", () => openBooking());
  document.getElementById("close-booking-btn").addEventListener("click", closeBooking);
  document.getElementById("booking-backdrop").addEventListener("click", closeBooking);

  document.querySelectorAll(".book-service-btn").forEach((btn) => {
    btn.addEventListener("click", () => openBooking(btn.dataset.service));
  });

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const pet = document.getElementById("booking-pet").value.trim();
    const service = bookingServiceSelect.value;
    closeBooking();
    bookingForm.reset();
    showToast(`Spa request sent for ${pet} (${service})`);
  });

  document.getElementById("newsletter-form").addEventListener("submit", (e) => {
    e.preventDefault();
    e.target.reset();
    showToast("Welcome to the Hearth & Hound pack!");
  });

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("scroll", onScroll, { passive: true });

  // Initialize
  resizeCanvas();
  renderProducts();
  renderCart();
  onScroll();
  preloadFrames();
  requestAnimationFrame(animate);
})();
