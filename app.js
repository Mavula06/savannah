// ===== Savannah — stock ordering app =====
// Beverage stock catalog, styled after bulk/agri ordering apps:
// each item carries a SKU, a case size, and a live stock-level gauge.

const PRODUCTS = [
  { id:"BR-001", name:"Savannah Amber Lager",      cat:"Beer",    unit:"case of 24", price:389.00, stock:82,  capacity:120 },
  { id:"BR-014", name:"Highland Pale Ale",          cat:"Beer",    unit:"case of 24", price:415.00, stock:18,  capacity:120 },
  { id:"BR-022", name:"Sundown Wheat Beer",         cat:"Beer",    unit:"case of 24", price:399.00, stock:0,   capacity:100 },
  { id:"WN-005", name:"Clayridge Dry Red",          cat:"Wine",    unit:"case of 6",  price:612.00, stock:44,  capacity:80  },
  { id:"WN-009", name:"Acacia Valley Chenin Blanc", cat:"Wine",    unit:"case of 6",  price:548.00, stock:9,   capacity:80  },
  { id:"WN-013", name:"Dust Road Rosé",             cat:"Wine",    unit:"case of 6",  price:499.00, stock:61,  capacity:80  },
  { id:"SP-002", name:"Baobab Reserve Whisky",      cat:"Spirits", unit:"case of 12", price:1840.00,stock:27,  capacity:60  },
  { id:"SP-007", name:"Karoo Gin",                  cat:"Spirits", unit:"case of 12", price:1420.00,stock:6,   capacity:60  },
  { id:"SP-011", name:"Ember & Oak Brandy",         cat:"Spirits", unit:"case of 12", price:1590.00,stock:33,  capacity:60  },
  { id:"CD-003", name:"Wildgrass Apple Cider",      cat:"Cider",   unit:"case of 24", price:365.00, stock:52,  capacity:100 },
  { id:"CD-006", name:"Thornveld Ginger Cider",     cat:"Cider",   unit:"case of 24", price:372.00, stock:14,  capacity:100 },
];

// ---- state ----
const cart = new Map(); // id -> { product, qty }
let activeFilter = "All";

// ---- helpers ----
const rand = (v) => `R ${v.toFixed(2)}`;
const stockState = (p) => p.stock === 0 ? "out" : p.stock / p.capacity < 0.2 ? "low" : "in";
const stockLabel = { in:"In stock", low:"Low stock", out:"Out of stock" };

function renderCatalog(){
  const grid = document.getElementById("catalogGrid");
  const list = activeFilter === "All" ? PRODUCTS : PRODUCTS.filter(p => p.cat === activeFilter);
  grid.innerHTML = list.map(p => {
    const state = stockState(p);
    const pct = Math.min(100, Math.round((p.stock / p.capacity) * 100));
    const qty = cart.get(p.id)?.qty || 0;
    return `
      <div class="product-card">
        <div class="product-top">
          <div>
            <div class="product-sku">${p.id}</div>
            <h3 class="product-name">${p.name}</h3>
          </div>
          <span class="stock-tag ${state}">${stockLabel[state]}</span>
        </div>
        <div class="product-meta">${p.cat} · ${p.unit}</div>
        <div class="stock-bar"><div class="stock-bar-fill" style="width:${pct}%"></div></div>
        <div class="product-bottom">
          <div class="price">${rand(p.price)} <small>/ ${p.unit.split(" of ")[0]}</small></div>
          <div class="qty-control" data-id="${p.id}">
            <button class="qty-dec" ${qty===0 ? "disabled":""} aria-label="Decrease quantity">−</button>
            <span>${qty}</span>
            <button class="qty-inc" ${state==="out" ? "disabled":""} aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="add-btn" data-add="${p.id}" ${state==="out" ? "disabled":""}>
          ${state==="out" ? "Unavailable" : qty > 0 ? "Update order" : "Add to order"}
        </button>
      </div>`;
  }).join("");
}

function renderFilters(){
  const cats = ["All", ...new Set(PRODUCTS.map(p => p.cat))];
  document.getElementById("filterRow").innerHTML = cats.map(c =>
    `<button class="filter-chip ${c===activeFilter ? "active":""}" data-filter="${c}">${c}</button>`
  ).join("");
}

function tempQty(id){
  return cart.get(id)?.pending ?? cart.get(id)?.qty ?? 0;
}

// quantity stepper adjusts a pending count shown in the card; "Add to order" commits it
const pending = new Map();

function getPending(id){
  if(pending.has(id)) return pending.get(id);
  return cart.get(id)?.qty || 0;
}

function renderCartDrawer(){
  const body = document.getElementById("cartBody");
  const items = [...cart.values()];
  if(items.length === 0){
    body.innerHTML = `<div class="cart-empty">Your order is empty.<br>Add stock from the catalog to get started.</div>`;
  } else {
    body.innerHTML = items.map(({product,qty}) => `
      <div class="cart-item">
        <div>
          <div class="cart-item-name">${product.name}</div>
          <div class="cart-item-meta">${product.id} · ${qty} × ${product.unit}</div>
        </div>
        <div style="text-align:right">
          <div class="price" style="font-size:0.9rem">${rand(product.price * qty)}</div>
          <button class="cart-item-remove" data-remove="${product.id}">Remove</button>
        </div>
      </div>`).join("");
  }
  const subtotal = items.reduce((s,{product,qty}) => s + product.price*qty, 0);
  const delivery = subtotal > 0 ? 150 : 0;
  const total = subtotal + delivery;
  document.getElementById("cartSubtotal").textContent = rand(subtotal);
  document.getElementById("cartDelivery").textContent = rand(delivery);
  document.getElementById("cartTotal").textContent = rand(total);
  document.getElementById("checkoutBtn").disabled = items.length === 0;
  document.getElementById("cartCount").textContent = items.reduce((s,{qty})=>s+qty,0);
}

function openDrawer(){
  document.getElementById("overlay").classList.add("open");
  document.getElementById("drawer").classList.add("open");
}
function closeDrawer(){
  document.getElementById("overlay").classList.remove("open");
  document.getElementById("drawer").classList.remove("open");
}

// ---- event wiring ----
document.addEventListener("click", (e) => {
  const filterBtn = e.target.closest("[data-filter]");
  if(filterBtn){
    activeFilter = filterBtn.dataset.filter;
    renderFilters(); renderCatalog();
    return;
  }

  const inc = e.target.closest(".qty-inc");
  if(inc){
    const id = inc.closest(".qty-control").dataset.id;
    const p = PRODUCTS.find(x => x.id === id);
    const current = getPending(id);
    if(current < p.stock){ pending.set(id, current + 1); renderCatalogQtyOnly(); }
    return;
  }
  const dec = e.target.closest(".qty-dec");
  if(dec){
    const id = dec.closest(".qty-control").dataset.id;
    const current = getPending(id);
    if(current > 0){ pending.set(id, current - 1); renderCatalogQtyOnly(); }
    return;
  }

  const add = e.target.closest("[data-add]");
  if(add){
    const id = add.dataset.add;
    const product = PRODUCTS.find(x => x.id === id);
    const qty = getPending(id);
    if(qty > 0){ cart.set(id, { product, qty }); } else { cart.delete(id); }
    renderCartDrawer();
    return;
  }

  const remove = e.target.closest("[data-remove]");
  if(remove){
    const id = remove.dataset.remove;
    cart.delete(id); pending.delete(id);
    renderCartDrawer(); renderCatalog();
    return;
  }

  if(e.target.closest("#openCart")){ openDrawer(); return; }
  if(e.target.closest("#closeDrawer") || e.target.id === "overlay"){ closeDrawer(); return; }
  if(e.target.closest("#checkoutBtn")){ openCheckout(); return; }
  if(e.target.closest("#modalClose")){ closeCheckout(); return; }
});

function renderCatalogQtyOnly(){
  // lightweight re-render of just the qty controls + add button state, avoids losing scroll position
  document.querySelectorAll(".qty-control").forEach(el => {
    const id = el.dataset.id;
    const qty = getPending(id);
    el.querySelector("span").textContent = qty;
    el.querySelector(".qty-dec").disabled = qty === 0;
    const card = el.closest(".product-card");
    const btn = card.querySelector(".add-btn");
    if(!btn.disabled){
      btn.textContent = qty > 0 ? (cart.has(id) ? "Update order" : "Add to order") : "Add to order";
    }
  });
}

// ================= Yoco checkout =================
// NOTE: this uses Yoco's client-side popup SDK to securely tokenize a card.
// The public key below is a placeholder — swap in your own Yoco test/live
// public key from your Yoco dashboard. Actually settling funds into a real
// bank account requires the token to be charged server-side with your
// SECRET key (see /server/server.js) via a Yoco merchant account you control.
const YOCO_PUBLIC_KEY = "pk_test_00000000aVeYbN00000000"; // <-- replace with your Yoco public key

function openCheckout(){
  document.getElementById("checkoutOverlay").classList.add("open");
  document.getElementById("checkoutStatus").className = "modal-status";
  document.getElementById("checkoutStatus").textContent =
    "Enter your card details in the secure Yoco popup to complete this order.";
  document.getElementById("payNowBtn").style.display = "block";
}
function closeCheckout(){
  document.getElementById("checkoutOverlay").classList.remove("open");
}

function totalInCents(){
  const items = [...cart.values()];
  const subtotal = items.reduce((s,{product,qty}) => s + product.price*qty, 0);
  const delivery = subtotal > 0 ? 150 : 0;
  return Math.round((subtotal + delivery) * 100);
}

function payWithYoco(){
  if(typeof window.YocoSDK === "undefined"){
    setStatus("error", "Yoco SDK failed to load. Check your connection and try again.");
    return;
  }
  const yoco = new window.YocoSDK({ publicKey: YOCO_PUBLIC_KEY });
  yoco.showPopup({
    amountInCents: totalInCents(),
    currency: "ZAR",
    name: "Savannah",
    description: "Beverage stock order",
    callback: async function(result){
      if(result.error){
        setStatus("error", "Payment failed: " + result.error.message);
        return;
      }
      // result.id is a one-time card token — send it to your own server,
      // which charges it using your Yoco SECRET key and your linked
      // settlement bank account.
      setStatus("pending", "Card verified — confirming payment with the server…");
      try{
        const res = await fetch("/api/charge", {
          method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ token: result.id, amountInCents: totalInCents() })
        });
        if(!res.ok) throw new Error("Server declined the charge");
        setStatus("success", "Payment successful. Your order has been placed.");
        cart.clear(); pending.clear();
        renderCartDrawer(); renderCatalog();
      } catch(err){
        setStatus("error",
          "Card verified, but the order server isn't reachable from this preview. " +
          "Run /server/server.js with your Yoco secret key to complete real charges."
        );
      }
    }
  });
}

function setStatus(kind, msg){
  const el = document.getElementById("checkoutStatus");
  el.className = "modal-status " + (kind === "success" ? "success" : kind === "error" ? "error" : "");
  el.textContent = msg;
}

document.addEventListener("click", (e) => {
  if(e.target.closest("#payNowBtn")) payWithYoco();
});

// ---- init ----
renderFilters();
renderCatalog();
renderCartDrawer();
