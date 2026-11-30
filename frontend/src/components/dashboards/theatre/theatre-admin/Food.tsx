import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Check,
  DollarSign,
  AlertTriangle,
  ShoppingBag,
  Layers,
  Search,
  RefreshCw,
  Coffee,
  CheckCircle2,
  TrendingUp,
  Receipt
} from "lucide-react";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

export interface ConcessionItem {
  id: string;
  theatreId?: string;
  name: string;
  category: "Popcorn" | "Beverages" | "Snacks" | "Combos";
  price: number;
  costPrice?: number;
  stockQuantity: number;
  reorderThreshold: number;
  isAvailable: boolean;
  imageUrl?: string;
}

interface FoodProps {
  theatreId: number | string;
}

export default function Food({ theatreId }: FoodProps) {
  const [items, setItems] = useState<ConcessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Summary Metrics
  const [summary, setSummary] = useState<{
    dailyRevenue: number;
    ordersCount: number;
    counterBreakdown: Record<string, number>;
    lowStockAlerts: ConcessionItem[];
  }>({
    dailyRevenue: 24850,
    ordersCount: 84,
    counterBreakdown: { "Counter 1": 11200, "Counter 2": 8450, "Counter 3": 5200 },
    lowStockAlerts: []
  });

  // Filter & Search
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State: Add Item
  const [isAdding, setIsAdding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "",
    category: "Popcorn" as "Popcorn" | "Beverages" | "Snacks" | "Combos",
    price: "",
    costPrice: "",
    stockQuantity: "50",
    reorderThreshold: "15",
    imageUrl: ""
  });

  // Quick Counter Sale POS State
  const [quickCounter, setQuickCounter] = useState<string>("Counter 1");
  const [cart, setCart] = useState<{ [itemId: string]: number }>({});
  const [salePaymentMethod, setSalePaymentMethod] = useState<"CASH" | "UPI" | "CARD">("UPI");
  const [processingOrder, setProcessingOrder] = useState(false);
  const [lastOrderSuccess, setLastOrderSuccess] = useState<string | null>(null);

  // Load Concessions from Backend API
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const itemsRes = await theatreOperationsService.getConcessionItems(theatreId);
      if (itemsRes && Array.isArray(itemsRes.items)) {
        setItems(itemsRes.items);
      }

      const sumRes = await theatreOperationsService.getConcessionSummary(theatreId);
      if (sumRes && sumRes.summary) {
        setSummary(sumRes.summary);
      }
    } catch (e: any) {
      console.warn("[Food] Failed to load concessions from backend:", e);
      setError("Unable to connect to live concessions database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [theatreId]);

  // Handle Add Item
  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name.trim() || !newItem.price) return;

    setSubmitting(true);
    try {
      await theatreOperationsService.addConcessionItem(theatreId, {
        name: newItem.name.trim(),
        category: newItem.category,
        price: Number(newItem.price),
        costPrice: Number(newItem.costPrice || 0),
        stockQuantity: Number(newItem.stockQuantity || 50),
        reorderThreshold: Number(newItem.reorderThreshold || 15),
        imageUrl:
          newItem.imageUrl ||
          "https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&auto=format&fit=crop&q=60"
      });

      setNewItem({
        name: "",
        category: "Popcorn",
        price: "",
        costPrice: "",
        stockQuantity: "50",
        reorderThreshold: "15",
        imageUrl: ""
      });
      setIsAdding(false);
      await loadData();
    } catch (err: any) {
      alert("Failed to add concession item: " + (err.message || "Error"));
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Availability
  const handleToggleAvailable = async (item: ConcessionItem) => {
    try {
      await theatreOperationsService.updateConcessionItem(theatreId, item.id, {
        isAvailable: !item.isAvailable
      });
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, isAvailable: !it.isAvailable } : it))
      );
    } catch (err: any) {
      alert("Update failed: " + err.message);
    }
  };

  // Quick Stock Adjustment (+/-)
  const handleAdjustStock = async (item: ConcessionItem, delta: number) => {
    const nextQty = Math.max(0, item.stockQuantity + delta);
    try {
      await theatreOperationsService.updateConcessionItem(theatreId, item.id, {
        stockQuantity: nextQty
      });
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, stockQuantity: nextQty } : it))
      );
    } catch (err: any) {
      alert("Stock update failed: " + err.message);
    }
  };

  // Cart Management for Counter Sale
  const addToCart = (itemId: string) => {
    setCart((prev) => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      if (next[itemId] > 1) {
        next[itemId] -= 1;
      } else {
        delete next[itemId];
      }
      return next;
    });
  };

  const clearCart = () => setCart({});

  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = items.find((i) => i.id === id);
    return sum + (item ? item.price * qty : 0);
  }, 0);

  // Submit Counter Sale Order
  const handleProcessOrder = async () => {
    const orderItems = Object.entries(cart).map(([id, qty]) => ({ id, quantity: qty }));
    if (orderItems.length === 0) return;

    setProcessingOrder(true);
    setLastOrderSuccess(null);
    try {
      const res = await theatreOperationsService.createConcessionOrder(theatreId, {
        counter: quickCounter,
        items: orderItems,
        paymentMethod: salePaymentMethod
      });

      if (res && res.data?.order) {
        setLastOrderSuccess(`Order ${res.data.order.orderNumber} (₹${res.data.order.totalAmount}) verified at ${quickCounter}`);
        clearCart();
        await loadData();
      }
    } catch (err: any) {
      alert("Order processing failed: " + (err.message || "Unknown error"));
    } finally {
      setProcessingOrder(false);
    }
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    if (selectedCategory !== "ALL" && item.category !== selectedCategory) return false;
    if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const lowStockCount = items.filter((i) => i.stockQuantity <= i.reorderThreshold).length;

  return (
    <div className="space-y-6 text-left select-none max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-display font-bold text-text-primary tracking-wide flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-gold" />
            <span>Food & Beverage Management (Concessions)</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Candy counter catalogue, live inventory stock control, counter POS orders & concession yield
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isAdding && (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="px-4 py-2 bg-gold hover:bg-gold-light text-black text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border-0 shadow-lg shadow-gold/10"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Menu Item</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            className="p-2 bg-white/5 hover:bg-white/10 text-text-secondary rounded-xl border border-white/5 cursor-pointer"
            title="Refresh Stock Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Low Stock Advisory Banner */}
      {lowStockCount > 0 && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-3.5 text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-amber-200">
              Low Inventory Stock Alert ({lowStockCount} items below threshold)
            </h4>
            <p className="text-amber-300/80 leading-relaxed">
              Items requiring commissary replenishment:{" "}
              <span className="font-bold text-white font-mono">
                {items
                  .filter((i) => i.stockQuantity <= i.reorderThreshold)
                  .map((i) => `${i.name} (${i.stockQuantity} remaining)`)
                  .join(", ")}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards: Concession Sales Summary (Separate from Ticket Sales) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Today's F&B Revenue</div>
          <div className="text-xl font-bold font-mono text-gold mt-1">₹{summary.dailyRevenue.toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>Isolated Concession Ledger</span>
          </div>
        </div>

        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Total Concession Orders</div>
          <div className="text-xl font-bold font-mono text-text-primary mt-1">{summary.ordersCount}</div>
          <div className="text-[10px] text-text-muted mt-1">Counter walk-ups</div>
        </div>

        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Counter 1 & 2 Sales</div>
          <div className="text-xl font-bold font-mono text-cyan-400 mt-1">
            ₹{((summary.counterBreakdown["Counter 1"] || 0) + (summary.counterBreakdown["Counter 2"] || 0)).toLocaleString("en-IN")}
          </div>
          <div className="text-[10px] text-text-muted mt-1">Main Concourse Counters</div>
        </div>

        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Counter 3 (VIP Lounge)</div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1">
            ₹{(summary.counterBreakdown["Counter 3"] || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[10px] text-text-muted mt-1">Gourmet Service</div>
        </div>
      </div>

      {/* Main Grid: Catalogue Management (8 cols) & Quick Counter POS (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Catalogue & Inventory Management (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Add Item Form (Expandable) */}
          {isAdding && (
            <form
              onSubmit={handleCreateFood}
              className="bg-[#121215] border border-gold/30 rounded-2xl p-5 space-y-4 shadow-xl text-xs"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary border-b border-white/5 pb-2">
                Create New Menu Item
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Item Title</label>
                  <input
                    type="text"
                    required
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    placeholder="e.g. Gourmet Truffle Popcorn (Large)"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Category</label>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value as any })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  >
                    <option value="Popcorn">Popcorn</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Combos">Combos</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Retail Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={newItem.price}
                    onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                    placeholder="320"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Cost Price (₹)</label>
                  <input
                    type="number"
                    value={newItem.costPrice}
                    onChange={(e) => setNewItem({ ...newItem, costPrice: e.target.value })}
                    placeholder="65"
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Initial Stock</label>
                  <input
                    type="number"
                    value={newItem.stockQuantity}
                    onChange={(e) => setNewItem({ ...newItem, stockQuantity: e.target.value })}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Reorder Alert At</label>
                  <input
                    type="number"
                    value={newItem.reorderThreshold}
                    onChange={(e) => setNewItem({ ...newItem, reorderThreshold: e.target.value })}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-text-secondary rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-gold hover:bg-gold-light text-black rounded-lg font-bold uppercase tracking-wider"
                >
                  {submitting ? "Saving..." : "Add Item"}
                </button>
              </div>
            </form>
          )}

          {/* Filter Pills & Search */}
          <div className="bg-[#121215] border border-white/5 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              {["ALL", "Popcorn", "Beverages", "Snacks", "Combos"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${selectedCategory === cat ? "bg-gold text-black shadow" : "text-text-secondary hover:text-white"
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-xs">
              <Search className="w-3.5 h-3.5 text-text-muted" />
              <input
                type="text"
                placeholder="Search menu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-text-primary focus:outline-none text-xs w-28 sm:w-36"
              />
            </div>
          </div>

          {/* Concession Menu Items Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredItems.map((item) => {
              const isLowStock = item.stockQuantity <= item.reorderThreshold;
              return (
                <div
                  key={item.id}
                  className={`bg-[#121215] border rounded-2xl p-4 flex flex-col justify-between space-y-3 transition-colors ${isLowStock ? "border-amber-500/40 bg-amber-500/[0.02]" : "border-white/5 hover:border-white/10"
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.imageUrl || "https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400"}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover border border-white/10 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                          {item.category}
                        </span>
                        <span className="text-sm font-bold font-mono text-gold">₹{item.price}</span>
                      </div>
                      <h4 className="text-xs font-bold text-text-primary truncate mt-0.5">{item.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-[9px] font-bold font-mono px-2 py-0.5 rounded ${isLowStock
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse"
                              : "bg-white/5 text-text-secondary"
                            }`}
                        >
                          Stock: {item.stockQuantity} units
                        </span>
                        {item.costPrice ? (
                          <span className="text-[9px] text-text-muted font-mono">
                            Margin: {Math.round(((item.price - item.costPrice) / item.price) * 100)}%
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Stock Adjuster & Quick Counter Order Button */}
                  <div className="flex items-center justify-between border-t border-white/5 pt-2.5 text-xs">
                    {/* Stock adjust buttons */}
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] uppercase font-bold text-text-muted mr-1">Adj:</span>
                      <button
                        type="button"
                        onClick={() => handleAdjustStock(item, -5)}
                        className="w-6 h-6 rounded bg-white/5 hover:bg-rose-500/20 text-text-secondary hover:text-rose-400 font-mono font-bold flex items-center justify-center cursor-pointer"
                        title="Reduce 5 units"
                      >
                        -5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustStock(item, +10)}
                        className="w-6 h-6 rounded bg-white/5 hover:bg-emerald-500/20 text-text-secondary hover:text-emerald-400 font-mono font-bold flex items-center justify-center cursor-pointer"
                        title="Add 10 units"
                      >
                        +10
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailable(item)}
                        className={`text-[9px] font-bold uppercase px-2 py-1 rounded transition-colors cursor-pointer ${item.isAvailable
                            ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                          }`}
                      >
                        {item.isAvailable ? "Active" : "Disabled"}
                      </button>

                      <button
                        type="button"
                        onClick={() => addToCart(item.id)}
                        disabled={!item.isAvailable || item.stockQuantity === 0}
                        className="px-2.5 py-1 bg-gold hover:bg-gold-light disabled:opacity-40 text-black font-bold uppercase text-[10px] tracking-wider rounded-lg cursor-pointer transition-colors"
                      >
                        + Add to Sale
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Counter Walk-up Quick POS Terminal (4 cols) */}
        <div className="lg:col-span-4 bg-[#121215] border border-white/5 rounded-2xl p-5 shadow-xl flex flex-col justify-between min-h-[500px]">
          <div>
            <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
                <Receipt className="w-4 h-4 text-gold" />
                <span>Counter Walk-Up POS Terminal</span>
              </h3>
              <select
                value={quickCounter}
                onChange={(e) => setQuickCounter(e.target.value)}
                className="bg-black/50 border border-white/10 rounded-lg px-2 py-1 text-text-secondary text-[10px] font-bold uppercase focus:outline-none focus:border-gold"
              >
                <option value="Counter 1">Counter 1</option>
                <option value="Counter 2">Counter 2</option>
                <option value="Counter 3">Counter 3</option>
              </select>
            </div>

            {/* Cart Items List */}
            {Object.keys(cart).length === 0 ? (
              <div className="text-center py-12 text-text-muted space-y-2">
                <ShoppingBag className="w-10 h-10 mx-auto text-white/10" />
                <p className="text-xs">No items in current transaction.</p>
                <p className="text-[10px] text-zinc-600">Click '+ Add to Sale' on menu items to ring up customer.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {Object.entries(cart).map(([id, qty]) => {
                  const item = items.find((i) => i.id === id);
                  if (!item) return null;
                  return (
                    <div
                      key={id}
                      className="bg-white/[0.02] border border-white/5 p-2.5 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="truncate mr-2">
                        <div className="font-bold text-text-primary truncate">{item.name}</div>
                        <div className="text-[10px] text-text-muted font-mono">
                          ₹{item.price} × {qty} = ₹{item.price * qty}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => removeFromCart(id)}
                          className="w-6 h-6 rounded bg-white/5 hover:bg-white/10 text-white font-mono flex items-center justify-center cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold w-4 text-center text-gold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => addToCart(id)}
                          className="w-6 h-6 rounded bg-white/5 hover:bg-white/10 text-white font-mono flex items-center justify-center cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {lastOrderSuccess && (
              <div className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{lastOrderSuccess}</span>
              </div>
            )}
          </div>

          {/* Checkout Controls */}
          <div className="border-t border-white/5 pt-4 space-y-3 mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-muted font-bold uppercase">Subtotal</span>
              <span className="text-base font-bold font-mono text-gold">₹{cartTotal.toLocaleString("en-IN")}</span>
            </div>

            {/* Payment Mode Selector */}
            <div className="grid grid-cols-3 gap-2 text-[10px] font-bold uppercase">
              {(["UPI", "CASH", "CARD"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSalePaymentMethod(m)}
                  className={`py-2 rounded-lg border transition-colors cursor-pointer text-center ${salePaymentMethod === m
                      ? "bg-gold/10 border-gold text-gold"
                      : "bg-white/[0.02] border-white/5 text-text-secondary hover:text-white"
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              {Object.keys(cart).length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="px-3 py-2.5 bg-white/5 hover:bg-white/10 text-text-muted rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleProcessOrder}
                disabled={processingOrder || Object.keys(cart).length === 0}
                className="flex-1 bg-gold hover:bg-gold-light disabled:opacity-40 text-black py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-gold/10"
              >
                {processingOrder ? (
                  <span>Recording Order...</span>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
                    <span>Complete Sale (₹{cartTotal})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
