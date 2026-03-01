// Velmora — Cart, Wishlist, Search, Login, Region & Currency

(function () {
  const STORAGE_CART = 'velmora_cart';
  const STORAGE_WISHLIST = 'velmora_wishlist';
  const STORAGE_USER = 'velmora_user';
  const STORAGE_REGION = 'velmora_region';

  const COUNTRIES = window.VELMORA_COUNTRIES || [];

  function getRegion() {
    try {
      const saved = localStorage.getItem(STORAGE_REGION);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return { name: "India", currency: "INR", symbol: "₹", rate: 83.12 };
  }

  function setRegion(region) {
    localStorage.setItem(STORAGE_REGION, JSON.stringify(region));
    updateAllPrices();
  }

  function formatPrice(usdAmount) {
    const r = getRegion();
    const value = usdAmount * r.rate;
    const decimals = r.currency === "JPY" || r.currency === "KRW" ? 0 : 2;
    return r.symbol + (typeof r.symbol === "string" && r.symbol.length > 1 ? " " : "") + value.toFixed(decimals);
  }

  function updateAllPrices() {
    const r = getRegion();
    const display = document.getElementById("regionDisplay");
    if (display) display.textContent = r.name + " (" + r.symbol + ")";

    document.querySelectorAll(".product-card").forEach((card) => {
      const priceEl = card.querySelector(".product-price");
      if (priceEl && card.dataset.price) priceEl.textContent = formatPrice(Number(card.dataset.price));
    });

    updateCartUI();
    updateWishlistUI();
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CART) || '[]');
    } catch {
      return [];
    }
  }

  function setCart(items) {
    localStorage.setItem(STORAGE_CART, JSON.stringify(items));
    updateCartUI();
  }

  function getWishlist() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_WISHLIST) || '[]');
    } catch {
      return [];
    }
  }

  function setWishlist(ids) {
    localStorage.setItem(STORAGE_WISHLIST, JSON.stringify(ids));
    updateWishlistUI();
  }

  function getProductData(card) {
    return {
      id: card.dataset.id,
      name: card.dataset.name,
      price: Number(card.dataset.price),
      category: card.dataset.category,
      img: card.querySelector('.product-img')?.style?.backgroundImage || ''
    };
  }

  function updateCartUI() {
    const cart = getCart();
    const countEl = document.getElementById('cartCount');
    const cartItemsEl = document.getElementById('cartItems');
    const cartEmptyEl = document.getElementById('cartEmpty');
    const cartFooter = document.getElementById('cartFooter');
    const cartTotalEl = document.getElementById('cartTotal');

    if (countEl) {
      countEl.textContent = cart.length;
      countEl.classList.toggle('hidden', cart.length === 0);
    }

    if (cart.length === 0) {
      if (cartEmptyEl) cartEmptyEl.classList.remove('hidden');
      if (cartFooter) cartFooter.classList.add('hidden');
      if (cartItemsEl) {
        cartItemsEl.innerHTML = '';
        cartItemsEl.appendChild(cartEmptyEl);
      }
      return;
    }

    if (cartEmptyEl) cartEmptyEl.classList.add('hidden');
    if (cartFooter) cartFooter.classList.remove('hidden');

    let total = 0;
    const html = cart.map((item, index) => {
      total += item.price * (item.qty || 1);
      const qty = item.qty || 1;
      return `
        <div class="cart-row" data-cart-index="${index}">
          <div class="cart-row-img" style="background-image: ${item.img || 'none'}; background-color: #eee;"></div>
          <div class="cart-row-info">
            <h4>${escapeHtml(item.name)}</h4>
            <p>${formatPrice(item.price)} × ${qty}</p>
          </div>
          <div class="cart-row-actions">
            <button type="button" class="remove-cart">Remove</button>
          </div>
        </div>
      `;
    }).join('');

    if (cartItemsEl) {
      cartItemsEl.innerHTML = html;
      cartItemsEl.querySelectorAll('.remove-cart').forEach((btn, i) => {
        btn.addEventListener('click', () => removeFromCart(i));
      });
    }

    if (cartTotalEl) cartTotalEl.textContent = formatPrice(total);
  }

  function removeFromCart(index) {
    const cart = getCart();
    cart.splice(index, 1);
    setCart(cart);
  }

  function updateWishlistUI() {
    const ids = getWishlist();
    const countEl = document.getElementById('wishlistCount');
    const wishlistItemsEl = document.getElementById('wishlistItems');
    const wishlistEmptyEl = document.getElementById('wishlistEmpty');

    if (countEl) {
      countEl.textContent = ids.length;
      countEl.classList.toggle('hidden', ids.length === 0);
    }

    document.querySelectorAll('.product-card').forEach(card => {
      const btn = card.querySelector('.btn-wishlist');
      if (btn) btn.classList.toggle('in-wishlist', ids.includes(card.dataset.id));
    });

    if (wishlistItemsEl) {
      if (ids.length === 0) {
        wishlistItemsEl.innerHTML = '';
        wishlistItemsEl.appendChild(wishlistEmptyEl);
        wishlistEmptyEl.classList.remove('hidden');
        return;
      }
      wishlistEmptyEl.classList.add('hidden');
      const cards = document.querySelectorAll('.product-card');
      const items = ids.map(id => {
        const card = Array.from(cards).find(c => c.dataset.id === id);
        if (!card) return null;
        const data = getProductData(card);
        return { id, ...data };
      }).filter(Boolean);

      wishlistItemsEl.innerHTML = items.map(item => `
        <div class="wishlist-row" data-wishlist-id="${item.id}">
          <div class="wishlist-row-img" style="background-image: ${item.img || 'none'}; background-color: #eee;"></div>
          <div class="wishlist-row-info">
            <h4>${escapeHtml(item.name)}</h4>
            <p>${formatPrice(item.price)}</p>
          </div>
          <div class="wishlist-row-actions">
            <button type="button" class="add-cart-from-wishlist">Add to Cart</button>
            <button type="button" class="remove-wishlist">Remove</button>
          </div>
        </div>
      `).join('');

      wishlistItemsEl.querySelectorAll('.remove-wishlist').forEach((btn) => {
        btn.addEventListener('click', () => {
          const row = btn.closest('.wishlist-row');
          const id = row?.dataset.wishlistId;
          if (id) setWishlist(getWishlist().filter(x => x !== id));
        });
      });
      wishlistItemsEl.querySelectorAll('.add-cart-from-wishlist').forEach((btn) => {
        btn.addEventListener('click', () => {
          const row = btn.closest('.wishlist-row');
          const id = row?.dataset.wishlistId;
          const card = document.querySelector(`.product-card[data-id="${id}"]`);
          if (card) addToCart(getProductData(card));
        });
      });
    }
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function addToCart(product) {
    const cart = getCart();
    const existing = cart.find(i => i.id === product.id);
    if (existing) existing.qty = (existing.qty || 1) + 1;
    else cart.push({ ...product, qty: 1 });
    setCart(cart);
  }

  // ——— Cart events ———
  document.getElementById('cartToggle')?.addEventListener('click', () => {
    document.getElementById('cartDrawer').classList.add('is-open');
    document.getElementById('drawerBackdrop').classList.add('is-open');
  });
  document.getElementById('cartClose')?.addEventListener('click', closeDrawers);
  document.getElementById('drawerBackdrop')?.addEventListener('click', closeDrawers);

  function closeDrawers() {
    document.querySelectorAll('.drawer').forEach(d => d.classList.remove('is-open'));
    document.getElementById('drawerBackdrop').classList.remove('is-open');
  }

  document.querySelectorAll('.product-card .btn-cart').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      if (card) addToCart(getProductData(card));
    });
  });

  // ——— Wishlist events ———
  document.getElementById('wishlistToggle')?.addEventListener('click', () => {
    document.getElementById('wishlistDrawer').classList.add('is-open');
    document.getElementById('drawerBackdrop').classList.add('is-open');
  });
  document.getElementById('wishlistClose')?.addEventListener('click', closeDrawers);

  document.querySelectorAll('.product-card .btn-wishlist').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      if (!card) return;
      const id = card.dataset.id;
      const ids = getWishlist();
      if (ids.includes(id)) setWishlist(ids.filter(x => x !== id));
      else setWishlist([...ids, id]);
    });
  });

  // ——— Search ———
  const searchOverlay = document.getElementById('searchOverlay');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');

  document.getElementById('searchToggle')?.addEventListener('click', () => {
    searchOverlay.classList.add('is-open');
    searchOverlay.setAttribute('aria-hidden', 'false');
    searchInput.value = '';
    searchResults.innerHTML = '';
    setTimeout(() => searchInput.focus(), 100);
  });

  document.getElementById('searchClose')?.addEventListener('click', closeSearch);

  function closeSearch() {
    searchOverlay.classList.remove('is-open');
    searchOverlay.setAttribute('aria-hidden', 'true');
  }

  const allProducts = () => Array.from(document.querySelectorAll('.product-card')).map(card => ({
    ...getProductData(card),
    element: card
  }));

  searchInput?.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    searchResults.innerHTML = '';
    if (q.length < 2) return;
    const products = allProducts().filter(p =>
      p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
    products.slice(0, 8).forEach(p => {
      const a = document.createElement('a');
      a.href = '#' + p.category;
      a.className = 'search-result-item';
      a.innerHTML = escapeHtml(p.name) + '<small>' + p.category + ' · ' + formatPrice(p.price) + '</small>';
      a.addEventListener('click', () => { closeSearch(); closeDrawers(); });
      searchResults.appendChild(a);
    });
  });

  // ——— Login / Logout ———
  const loginOverlay = document.getElementById('loginOverlay');
  const loginForm = document.getElementById('loginForm');

  function updateLoginUI() {
    const user = localStorage.getItem(STORAGE_USER);
    const logoutBtn = document.getElementById('logoutBtn');
    if (user && logoutBtn) {
      logoutBtn.classList.remove('hidden');
    } else if (logoutBtn) {
      logoutBtn.classList.add('hidden');
    }
  }

  document.getElementById('userToggle')?.addEventListener('click', () => {
    if (localStorage.getItem(STORAGE_USER)) return; // already logged in, could show account menu
    loginOverlay.classList.add('is-open');
    loginOverlay.setAttribute('aria-hidden', 'false');
  });

  document.getElementById('loginClose')?.addEventListener('click', () => {
    loginOverlay.classList.remove('is-open');
    loginOverlay.setAttribute('aria-hidden', 'true');
  });

  loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    if (email) {
      localStorage.setItem(STORAGE_USER, email);
      loginOverlay.classList.remove('is-open');
      loginOverlay.setAttribute('aria-hidden', 'true');
      updateLoginUI();
    }
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_USER);
    updateLoginUI();
  });

  // ——— Region / country selector ———
  const regionOverlay = document.getElementById('regionOverlay');
  const regionList = document.getElementById('regionList');
  const regionSearch = document.getElementById('regionSearch');

  function renderRegionList(filter) {
    if (!regionList) return;
    const q = (filter || '').trim().toLowerCase();
    const list = q
      ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(q))
      : COUNTRIES;
    regionList.innerHTML = list
      .map(
        (c) =>
          `<li><button type="button" data-name="${escapeHtml(c.name)}" data-currency="${escapeHtml(c.currency)}" data-symbol="${escapeHtml(c.symbol)}" data-rate="${c.rate}">${escapeHtml(c.name)}<small>${escapeHtml(c.currency)} (${escapeHtml(c.symbol)})</small></button></li>`
      )
      .join("");

    regionList.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const region = {
          name: btn.dataset.name,
          currency: btn.dataset.currency,
          symbol: btn.dataset.symbol,
          rate: parseFloat(btn.dataset.rate, 10)
        };
        setRegion(region);
        regionOverlay.classList.remove("is-open");
        regionOverlay.setAttribute("aria-hidden", "true");
        regionSearch.value = "";
        renderRegionList("");
      });
    });
  }

  document.getElementById('regionChangeBtn')?.addEventListener('click', () => {
    regionOverlay.classList.add('is-open');
    regionOverlay.setAttribute('aria-hidden', 'false');
    renderRegionList('');
    setTimeout(() => regionSearch?.focus(), 100);
  });

  document.getElementById('regionClose')?.addEventListener('click', () => {
    regionOverlay.classList.remove('is-open');
    regionOverlay.setAttribute('aria-hidden', 'true');
  });

  regionSearch?.addEventListener('input', () => renderRegionList(regionSearch.value));

  regionOverlay?.addEventListener('click', (e) => {
    if (e.target === regionOverlay) {
      regionOverlay.classList.remove('is-open');
      regionOverlay.setAttribute('aria-hidden', 'true');
    }
  });

  // ——— Nav active link on scroll ———
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.section');

  function setActiveLink() {
    const scrollY = window.scrollY;
    const windowMid = scrollY + window.innerHeight * 0.35;

    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      if (windowMid >= top && windowMid < top + height) {
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
      }
    });
  }

  window.addEventListener('scroll', setActiveLink);
  setActiveLink();

  // ——— Init ———
  updateAllPrices();
  updateLoginUI();
})();
