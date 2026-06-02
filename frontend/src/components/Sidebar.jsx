import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const adminLinks = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/users", label: "Users" },
  { to: "/products", label: "Products" },
  { to: "/sales", label: "Sales" },
  { to: "/inventory", label: "Inventory" },
  { to: "/orders", label: "Orders" },
  { to: "/audit-logs", label: "Audit Logs" },
  { to: "/coupons", label: "Coupons" },
  { to: "/rewards", label: "Rewards" },
  { to: "/notifications", label: "Notifications" },
  { to: "/profile", label: "Profile" },
];

const userLinks = [
  { to: "/user/dashboard", label: "Shop" },
  { to: "/wishlist", label: "Wishlist" },
  { to: "/cart", label: "Cart" },
  { to: "/my-rewards", label: "My Rewards" },
  { to: "/my-orders", label: "My Orders" },
  { to: "/profile", label: "Profile" },
];

const Sidebar = () => {
  const { user } = useAuth();
  const links = user?.role === "admin" ? adminLinks : userLinks;

  return (
    <aside className="sticky top-0 h-screen overflow-y-auto rounded-3xl bg-slate-950 p-6 text-white shadow-panel">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-sky-300">Control Center</p>
        <h2 className="mt-3 text-3xl font-extrabold">StockPilot</h2>
      </div>

      <nav className="space-y-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/admin/dashboard" || link.to === "/user/dashboard"}
            className={({ isActive }) =>
              `block rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                isActive
                  ? "bg-sky-400 text-slate-950"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
