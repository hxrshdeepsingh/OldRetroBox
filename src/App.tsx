import { useEffect } from "react";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";

import { HomePage } from "./pages/home/page";
import { ScreenPage } from "./pages/screen/page";
import { SettingsPage } from "./pages/settings/page";

export default function App() {
  useEffect(() => {
    const preventContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    document.addEventListener("contextmenu", preventContextMenu);

    return () => {
      document.removeEventListener("contextmenu", preventContextMenu);
    };
  }, []);
  return (
    <HashRouter>
      <Routes>
        <Route>
          <Route path="/" element={<HomePage />} />
          <Route path="/screen" element={<ScreenPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
