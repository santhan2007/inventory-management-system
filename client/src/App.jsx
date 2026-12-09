import React, { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const emptyForm = {
  productId: "",
  productName: "",
  category: "",
  unitPrice: "",
  quantity: "",
};
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || "The request could not be completed.");
    error.fields = result.errors || {};
    throw error;
  }
  return result;
}

function Icon({ name }) {
  const paths = {
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5" /><path d="M3 8v9l9 5 9-5V8" /><path d="M12 13v9" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5" /><path d="m3 16 9 5 9-5" /></>,
    tag: <><path d="M20.6 13.4 11 3.8A2.7 2.7 0 0 0 9.1 3H4a1 1 0 0 0-1 1v5.1a2.7 2.7 0 0 0 .8 1.9l9.6 9.6a2 2 0 0 0 2.8 0l4.4-4.4a2 2 0 0 0 0-2.8Z" /><circle cx="7.5" cy="7.5" r="1" /></>,
    trend: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function App() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      setProducts(await request("/api/products"));
      setNotice("");
    } catch (error) {
      setNotice(error.message);
      return false;
    } finally {
      setLoading(false);
    }
    return true;
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort((a, b) => a.localeCompare(b)),
    [products],
  );
  const visibleProducts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === "all" || product.category === category;
      const matchesSearch = !needle || [product.productId, product.productName, product.category]
        .some((value) => value.toLowerCase().includes(needle));
      return matchesCategory && matchesSearch;
    });
  }, [category, products, search]);
  const inventoryValue = products.reduce(
    (total, product) => total + product.unitPrice * product.quantity,
    0,
  );
  const lowStock = products.filter((product) => product.quantity < 5).length;
  const totalUnits = products.reduce((total, product) => total + product.quantity, 0);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setFieldErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setNotice("");
    const editing = editingId !== null;
    try {
      await request(
        editing ? `/api/products/${encodeURIComponent(editingId)}` : "/api/products",
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify({
            ...form,
            unitPrice: Number(form.unitPrice),
            quantity: Number(form.quantity),
          }),
        },
      );
      resetForm();
      if (await loadProducts()) {
        setNotice(editing ? "Product updated successfully." : "Product added to inventory.");
      }
    } catch (error) {
      setNotice(error.message);
      setFieldErrors(error.fields || {});
    } finally {
      setSaving(false);
    }
  }

  function startEditing(product) {
    setEditingId(product.productId);
    setForm({
      productId: product.productId,
      productName: product.productName,
      category: product.category,
      unitPrice: String(product.unitPrice),
      quantity: String(product.quantity),
    });
    setFieldErrors({});
    document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.productName}" from inventory?`)) return;
    setNotice("");
    try {
      await request(`/api/products/${encodeURIComponent(product.productId)}`, { method: "DELETE" });
      if (editingId === product.productId) resetForm();
      if (await loadProducts()) setNotice("Product deleted.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Stockroom home">
          <span className="brand-mark"><Icon name="box" /></span>
          <span>stockroom<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-right">
          <span className="live-indicator"><i /> Inventory overview</span>
          <span className="avatar">S</span>
        </div>
      </header>

      <section className="page-heading">
        <div>
          <div className="eyebrow">YOUR BUSINESS AT A GLANCE</div>
          <h1>Inventory</h1>
          <p className="page-subtitle">Keep track of what you have, and what you need.</p>
        </div>
        <button className="button button-primary heading-add" onClick={() => {
          resetForm();
          document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
          document.getElementById("product-name")?.focus({ preventScroll: true });
        }}>
          <Icon name="plus" /> Add product
        </button>
      </section>

      {notice && (
        <div className={`notice ${notice.includes("success") || notice.includes("added") || notice.includes("deleted") ? "notice-success" : "notice-error"}`}
          role="status">
          <span>{notice}</span>
          <button aria-label="Dismiss message" onClick={() => setNotice("")}><Icon name="close" /></button>
        </div>
      )}

      <section className="stats-grid" aria-label="Inventory summary">
        <article className="stat-card">
          <span className="stat-icon stat-violet"><Icon name="layers" /></span>
          <div className="stat-copy"><span className="stat-label">Total products</span><strong>{products.length}</strong><span className="stat-note">Unique items in catalog</span></div>
          <span className="stat-decoration">01</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon stat-blue"><Icon name="box" /></span>
          <div className="stat-copy"><span className="stat-label">Units in stock</span><strong>{totalUnits.toLocaleString()}</strong><span className="stat-note">Across all products</span></div>
          <span className="stat-decoration">02</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon stat-green"><Icon name="trend" /></span>
          <div className="stat-copy"><span className="stat-label">Inventory value</span><strong>{currency.format(inventoryValue)}</strong><span className="stat-note">At current unit prices</span></div>
          <span className="stat-decoration">03</span>
        </article>
        <article className={`stat-card ${lowStock ? "stat-card-alert" : ""}`}>
          <span className="stat-icon stat-amber"><Icon name="tag" /></span>
          <div className="stat-copy"><span className="stat-label">Running low</span><strong>{lowStock}</strong><span className="stat-note">Products below 5 units</span></div>
          <span className="stat-decoration">04</span>
        </article>
      </section>

      <section className="content-grid">
        <section className="panel inventory-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">PRODUCT CATALOG</div>
              <h2>All products <span className="count-pill">{products.length}</span></h2>
            </div>
            <label className="search-box">
              <Icon name="search" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products..." aria-label="Search products" />
              {search && <button aria-label="Clear search" onClick={() => setSearch("")}><Icon name="close" /></button>}
            </label>
          </div>
          <div className="toolbar">
            <div className="filter-label"><span className="filter-symbol">≡</span> Filter by category</div>
            <label className="select-wrap">
              <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
                <option value="all">All categories</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <span className="select-chevron">⌄</span>
            </label>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>PRODUCT</th><th>CATEGORY</th><th>UNIT PRICE</th><th>QUANTITY</th><th>STOCK VALUE</th><th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="6"><div className="table-message"><span className="spinner" /> Loading products...</div></td></tr>
                ) : visibleProducts.length === 0 ? (
                  <tr><td colSpan="6"><div className="empty-state">
                    <span className="empty-icon"><Icon name="box" /></span>
                    <strong>{products.length === 0 ? "Your inventory is empty" : "No products found"}</strong>
                    <span>{products.length === 0 ? "Add your first product to get started." : "Try adjusting your search or category filter."}</span>
                  </div></td></tr>
                ) : visibleProducts.map((product) => {
                  const isLow = product.quantity < 5;
                  return (
                    <tr className={isLow ? "low-stock-row" : ""} key={product.productId}>
                      <td><div className="product-cell"><span className={`product-avatar hue-${[...product.productId].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5}`}>{product.productName.slice(0, 1).toUpperCase()}</span><div><span className="product-name">{product.productName}</span><span className="product-id">ID: {product.productId}</span></div></div></td>
                      <td><span className="category-chip">{product.category}</span></td>
                      <td className="numeric">{currency.format(product.unitPrice)}</td>
                      <td><span className={`quantity-pill ${isLow ? "quantity-low" : ""}`}>{isLow && <i />}{product.quantity} {isLow && <span className="low-label">LOW</span>}</span></td>
                      <td className="numeric stock-value">{currency.format(product.unitPrice * product.quantity)}</td>
                      <td><div className="row-actions">
                        <button className="icon-button" aria-label={`Edit ${product.productName}`} title="Edit product" onClick={() => startEditing(product)}><Icon name="edit" /></button>
                        <button className="icon-button delete-button" aria-label={`Delete ${product.productName}`} title="Delete product" onClick={() => deleteProduct(product)}><Icon name="trash" /></button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            <span>Showing <strong>{visibleProducts.length}</strong> of <strong>{products.length}</strong> products</span>
            <span className="footer-status"><i /> Up to date</span>
          </div>
        </section>

        <aside className="panel form-panel" id="product-form">
          <div className="form-heading">
            <span className="form-icon"><Icon name={editingId !== null ? "edit" : "plus"} /></span>
            <div><div className="section-kicker">{editingId !== null ? "MAKE A CHANGE" : "GROW YOUR CATALOG"}</div><h2>{editingId !== null ? "Edit product" : "Add a product"}</h2></div>
            {editingId !== null && <button className="icon-button form-close" aria-label="Cancel editing" onClick={resetForm}><Icon name="close" /></button>}
          </div>
          <p className="form-intro">{editingId !== null ? "Update the details below and save your changes." : "Add a new item to your inventory."}</p>
          <form onSubmit={handleSubmit} noValidate>
            <label className="field-label" htmlFor="product-id">Product ID <span>*</span></label>
            <input id="product-id" className={`form-input ${fieldErrors.productId ? "input-error" : ""}`} value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })} placeholder="e.g. PRD-001" disabled={editingId !== null} required maxLength={64} />
            {fieldErrors.productId && <span className="field-error">{fieldErrors.productId}</span>}
            <label className="field-label" htmlFor="product-name">Product name <span>*</span></label>
            <input id="product-name" className={`form-input ${fieldErrors.productName ? "input-error" : ""}`} value={form.productName} onChange={(event) => setForm({ ...form, productName: event.target.value })} placeholder="e.g. Wireless headphones" required />
            {fieldErrors.productName && <span className="field-error">{fieldErrors.productName}</span>}
            <label className="field-label" htmlFor="product-category">Category <span>*</span></label>
            <input id="product-category" className={`form-input ${fieldErrors.category ? "input-error" : ""}`} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="e.g. Electronics" required />
            {fieldErrors.category && <span className="field-error">{fieldErrors.category}</span>}
            <div className="field-row">
              <div><label className="field-label" htmlFor="unit-price">Unit price <span>*</span></label><div className={`input-with-prefix ${fieldErrors.unitPrice ? "input-error" : ""}`}><span>$</span><input id="unit-price" type="number" min="0" step="0.01" value={form.unitPrice} onChange={(event) => setForm({ ...form, unitPrice: event.target.value })} placeholder="0.00" required /></div>{fieldErrors.unitPrice && <span className="field-error">{fieldErrors.unitPrice}</span>}</div>
              <div><label className="field-label" htmlFor="quantity">Quantity <span>*</span></label><input id="quantity" className={`form-input ${fieldErrors.quantity ? "input-error" : ""}`} type="number" min="0" step="1" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} placeholder="0" required />{fieldErrors.quantity && <span className="field-error">{fieldErrors.quantity}</span>}</div>
            </div>
            <div className="form-hint"><span className="hint-bulb">i</span> Products with fewer than 5 units are flagged as low stock.</div>
            <button type="submit" className="button button-primary form-submit" disabled={saving}>
              {saving ? <><span className="spinner spinner-light" /> Saving...</> : <>{editingId !== null ? "Save changes" : "Add to inventory"} <Icon name="arrow" /></>}
            </button>
            {editingId !== null && <button type="button" className="cancel-button" onClick={resetForm}>Cancel editing</button>}
          </form>
        </aside>
      </section>
      <footer className="page-footer"><span>stockroom<span className="brand-period">.</span> <span>Inventory made simple.</span></span><span>PRODUCTS · STOCK · VALUE</span></footer>
    </main>
  );
}

export default App;
