import { Link, Outlet } from "react-router-dom";

export function Layout() {
  const navItems = [
    { name: "Home", path: "/" },
    { name: "Player", path: "/screen" },
  ];

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between px-6 py-4 border-b">
        <nav className="flex items-center gap-6">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} >
              {item.name}
            </Link>
          ))}
        </nav>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
