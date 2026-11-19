/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  Label,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import api from "../api/axiosInstance";
import {
  Skeleton,
  PageHeaderSkeleton,
  StatCardsSkeleton,
} from "../components/Skeleton";
import ErrorState from "../components/ErrorState";
import { getErrorMessage } from "../utils/formHelpers";

// Animates a number from its previous value to the new one.
function CountUp({
  value,
  format = (n) => Math.round(n).toLocaleString("en-IN"),
}) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      fromRef.current = target;
      setDisplay(target);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (target - from) * eased;
      fromRef.current = current;
      setDisplay(current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{format(display)}</>;
}

// Fades and slides its children up when the dashboard first appears.
function Rise({ children, delay = 0, className = "" }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      } ${className}`}
    >
      {children}
    </div>
  );
}

const STATUS_COLORS = {
  pending: "#f59e0b",
  confirmed: "#3b82f6",
  shipped: "#8b5cf6",
  delivered: "#10b981",
  cancelled: "#ef4444",
};

const statusBadge = {
  pending: "bg-amber-500/10 text-amber-400",
  confirmed: "bg-blue-500/10 text-blue-400",
  shipped: "bg-violet-500/10 text-violet-400",
  delivered: "bg-emerald-500/10 text-emerald-400",
  cancelled: "bg-red-500/10 text-red-400",
};

const BAR_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#f97316",
  "#ec4899",
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#0b0e14] border border-[#1e2432] rounded-xl px-4 py-3 shadow-xl">
        <p className="text-[#6b7280] text-xs mb-1">{label}</p>
        <p className="text-white font-bold text-sm">
          ₹{Number(payload[0].value).toLocaleString("en-IN")}
        </p>
      </div>
    );
  }
  return null;
};

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("7d");
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/api/dashboard/stats", {
          params: { range },
        });
        setStats(res.data);
        setLoadError("");
      } catch (error) {
        // A failed refresh keeps showing the numbers already on screen
        setLoadError(getErrorMessage(error, "Could not load the dashboard."));
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [range, reloadKey]);

  if (loading) {
    return (
      <div
        className="font-sans text-[#e7e9ee]"
        role="status"
        aria-label="Loading dashboard..."
      >
        <PageHeaderSkeleton />
        <StatCardsSkeleton count={4} />
        <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
          <Skeleton className="h-4 w-40 mb-5" />
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    );
  }

  if (loadError && !stats) {
    return (
      <div className="font-sans text-[#e7e9ee]">
        <ErrorState
          message={loadError}
          onRetry={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
        />
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Revenue",
      value: Number(stats?.totalRevenue || 0),
      format: (n) => `₹${Math.round(n).toLocaleString("en-IN")}`,
      icon: <TrendingUp size={18} />,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      link: "/payments",
    },
    {
      label: "Total Orders",
      value: stats?.totalOrders || 0,
      icon: <ShoppingBag size={18} />,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      link: "/orders",
    },
    {
      label: "Customers",
      value: stats?.totalCustomers || 0,
      icon: <Users size={18} />,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
      link: "/Users",
    },
    {
      label: "Total Products",
      value: stats?.totalProducts || 0,
      icon: <Package size={18} />,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      link: "/product",
    },
  ];

  const pieData = Object.entries(stats?.ordersByStatus || {})
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({ name: status, value: count }));

  return (
    <div className="font-sans text-[#e7e9ee] space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-[#3b6ee8] tracking-widest uppercase mb-1">
            Overview
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight">Dashboard</h1>
        </div>
        <span className="flex items-center gap-2 text-xs font-semibold text-[#6b7280]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <Rise key={card.label} delay={i * 80} className="h-full">
            <Link
              to={card.link}
              className="h-full bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-5 no-underline text-inherit block hover:border-[#3b6ee8] hover:-translate-y-1 hover:shadow-lg hover:shadow-[#3b6ee8]/10 transition-all duration-200 group"
            >
              <div className="flex items-center justify-between mb-4">
                <div
                  className={`w-10 h-10 rounded-xl ${card.bg} ${card.color} flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}
                >
                  {card.icon}
                </div>
                <ArrowUpRight
                  size={16}
                  className="text-[#2a3042] group-hover:text-[#3b6ee8] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                />
              </div>
              <div className="text-lg sm:text-2xl font-extrabold mb-1 whitespace-nowrap">
                <CountUp value={card.value} format={card.format} />
              </div>
              <div className="text-xs text-[7c8699] font-semibold">
                {card.label}
              </div>
            </Link>
          </Rise>
        ))}
      </div>

      <Rise delay={350}>
        <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-[15px] font-extrabold text-[#f1f2f6]">
                Revenue Overview
              </h2>
              <p className="text-xs text-[7c8699] mt-0.5">
                {range === "12m"
                  ? "Monthly completed payments — last 12 months"
                  : `Daily completed payments — last ${range === "30d" ? 30 : 7} days`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                ["7d", "7 days"],
                ["30d", "30 days"],
                ["12m", "12 months"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setRange(value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border transition-colors hover:text-white ${
                    range === value
                      ? "bg-[#1b2436] text-[#5b8cff] border-[#2c3a55]"
                      : "bg-[#111623] text-[#9aa2b1] border-[#1e2432]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {stats?.revenueChart?.every((d) => d.revenue === 0) ? (
            <div className="flex flex-col items-center justify-center py-12 text-[7c8699]">
              <TrendingUp size={32} className="mb-3 opacity-30" />
              <p className="text-sm">No completed payments in this period</p>
              {range !== "12m" && (
                <p className="text-xs mt-1">Try a longer range above.</p>
              )}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart
                data={stats?.revenueChart || []}
                margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
              >
                <defs>
                  <linearGradient
                    id="revenueGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#3b6ee8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b6ee8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1e2432"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "7c8699", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "7c8699", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${v}`
                  }
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b6ee8"
                  strokeWidth={2.5}
                  fill="url(#revenueGradient)"
                  dot={{
                    fill: "#3b6ee8",
                    r: 4,
                    strokeWidth: 2,
                    stroke: "#111623",
                  }}
                  activeDot={{
                    r: 6,
                    stroke: "#3b6ee8",
                    strokeWidth: 2,
                    fill: "#111623",
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Rise>

      <Rise delay={500}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
            <h2 className="text-[15px] font-extrabold text-[#f1f2f6] mb-1">
              Orders by Status
            </h2>
            <p className="text-xs text-[7c8699] mb-4">
              Distribution across all statuses
            </p>

            {pieData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-[7c8699]">
                <ShoppingBag size={28} className="mb-2 opacity-30" />
                <p className="text-xs">No orders yet</p>
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={STATUS_COLORS[entry.name] || "#6b7280"}
                        />
                      ))}
                      <Label
                        value={pieData.reduce((sum, d) => sum + d.value, 0)}
                        position="center"
                        fill="#f1f2f6"
                        style={{ fontSize: 24, fontWeight: 800 }}
                      />
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b0e14",
                        border: "1px solid #1e2432",
                        borderRadius: 8,
                        fontSize: 11,
                      }}
                      itemStyle={{ color: "#e7e9ee" }}
                      then
                      formatter={(value, name) => [
                        value,
                        name.charAt(0).toUpperCase() + name.slice(1),
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-2 mt-2">
                  {pieData.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: STATUS_COLORS[entry.name] }}
                      />
                      <span className="text-[11px] text-[#6b7280] capitalize">
                        {entry.name} ({entry.value})
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
            <h2 className="text-[15px] font-extrabold text-[#f1f2f6] mb-1">
              Products by Category
            </h2>
            <p className="text-xs text-[7c8699] mb-4">
              Top categories by product count
            </p>

            {!stats?.productsByCategoryChart?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-[7c8699]">
                <Package size={28} className="mb-2 opacity-30" />
                <p className="text-xs">No data yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={stats.productsByCategoryChart}
                  margin={{ top: 5, right: 5, left: -20, bottom: 40 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e2432"
                    horizontal={true}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: "#9aa2b1", fontSize: 11 }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#9aa2b1", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
                    contentStyle={{
                      backgroundColor: "#0b0e14",
                      border: "1px solid #1e2432",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    labelStyle={{ color: "#9aa2b1" }}
                    itemStyle={{ color: "#e7e9ee" }}
                    formatter={(value) => [value, "Products"]}
                  />
                  <Bar dataKey="products" radius={[4, 4, 0, 0]} maxBarSize={32}>
                    {stats.productsByCategoryChart.map((_, index) => (
                      <Cell
                        key={index}
                        fill={BAR_COLORS[index % BAR_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
            <h2 className="text-[15px] font-extrabold text-[#f1f2f6] mb-1">
              Status Breakdown
            </h2>
            <p className="text-xs text-[7c8699] mb-5">
              Total orders per status
            </p>

            <div className="flex flex-col gap-3">
              {Object.entries(stats?.ordersByStatus || {}).map(
                ([status, count]) => {
                  const total = stats?.totalOrders || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={status}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12px] font-semibold capitalize text-[#9aa2b1]">
                          {status}
                        </span>
                        <span className="text-[12px] font-bold text-[#e7e9ee]">
                          {count}
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#1e2432] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: STATUS_COLORS[status] || "#6b7280",
                          }}
                        />
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        </div>
      </Rise>

      <Rise delay={650}>
        <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-4">
          <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-[15px] font-extrabold text-[#f1f2f6]">
                  Recent Orders
                </h2>
                <p className="text-xs text-[7c8699] mt-0.5">
                  Latest 5 transactions
                </p>
              </div>
              <Link
                to="/orders"
                className="text-xs font-bold text-[#3b6ee8] no-underline hover:underline"
              >
                View all →
              </Link>
            </div>

            {!stats?.recentOrders?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-[7c8699]">
                <ShoppingBag size={28} className="mb-2 opacity-30" />
                <p className="text-sm">No orders yet</p>
              </div>
            ) : (
              <>
                <div className="sm:hidden flex flex-col gap-3">
                  {stats.recentOrders.map((o) => (
                    <div
                      key={o.order_id}
                      className="p-3 bg-[#0b0e14] rounded-xl border border-[#1e2432]"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-bold font-mono text-[11px] text-[#3b6ee8] truncate">
                          {o.order_number}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${statusBadge[o.order_status] || "bg-[#161b26] text-[#9aa2b1]"}`}
                        >
                          {o.order_status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] text-[#9aa2b1] truncate">
                          {o.customer_name}
                        </span>
                        <span className="font-bold text-[13px] flex-shrink-0">
                          ₹{Number(o.final_amount).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse">
                    <thead>
                      <tr>
                        {["Order", "Customer", "Amount", "Status"].map(
                          (h, i) => (
                            <th
                              key={h}
                              className={`text-[7c8699] font-bold text-[10px] uppercase tracking-widest pb-3 ${i === 0 ? "text-left" : i === 2 ? "text-right" : "text-left"} px-1 border-b border-[#1e2432]`}
                            >
                              {h}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentOrders.map((o) => (
                        <tr
                          key={o.order_id}
                          className="border-b border-[#1e2432] hover:bg-[#0b0e14] transition-colors"
                        >
                          <td className="py-3 px-1 font-bold font-mono text-[11px] text-[#3b6ee8]">
                            {o.order_number}
                          </td>
                          <td className="py-3 px-1 text-[12px] text-[#9aa2b1]">
                            {o.customer_name}
                          </td>
                          <td className="py-3 px-1 text-right font-bold text-[13px]">
                            ₹{Number(o.final_amount).toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-1">
                            <span
                              className={`text-[10px] font-bold px-2.5 py-1 rounded-full capitalize ${statusBadge[o.order_status] || "bg-[#161b26] text-[#9aa2b1]"}`}
                            >
                              {o.order_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="bg-[#111623] border border-[#1e2432] rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-[15px] font-extrabold text-[#f1f2f6]">
                  Low Stock Alerts
                </h2>
                <p className="text-xs text-[7c8699] mt-0.5">
                  Products below 5 units
                </p>
              </div>
              {stats?.lowStockProducts?.length > 0 && (
                <div className="flex items-center gap-1.5 bg-red-500/10 text-red-400 text-xs font-bold px-2.5 py-1 rounded-full">
                  <AlertTriangle size={11} />
                  {stats.lowStockProducts.length} items
                </div>
              )}
            </div>

            {!stats?.lowStockProducts?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-[7c8699]">
                <Package size={28} className="mb-2 opacity-30" />
                <p className="text-sm">All products well stocked</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {stats.lowStockProducts.map((p) => (
                  <div
                    key={p.product_id}
                    className="flex items-center justify-between p-3 bg-[#0b0e14] rounded-xl border border-[#1e2432]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
                        <AlertTriangle size={14} className="text-red-400" />
                      </div>
                      <span className="text-[13px] font-semibold text-[#e7e9ee] truncate max-w-[150px]">
                        {p.product_name}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full flex-shrink-0 ${
                        p.stock_quantity === 0
                          ? "bg-red-500/20 text-red-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {p.stock_quantity === 0
                        ? "Out of stock"
                        : `${p.stock_quantity} left`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Link
              to="/product"
              className="block text-center text-xs font-bold text-[#3b6ee8] no-underline hover:underline mt-4"
            >
              Manage inventory →
            </Link>
          </div>
        </div>
      </Rise>
    </div>
  );
}

export default Dashboard;
