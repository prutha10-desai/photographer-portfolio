import { useLayoutEffect } from "react";
import { ROUTES, usePath } from "./router";
import { useTheme } from "./hooks/useTheme";
import { HomePage } from "./pages/HomePage";
import { WorkPage } from "./pages/WorkPage";
import { InfoPage } from "./pages/InfoPage";

export default function App() {
  const path = usePath();
  const { theme, toggle } = useTheme();
  const page = path === ROUTES.work ? "work" : path === ROUTES.info ? "info" : "home";

  // the home gallery locks page scroll; inner pages scroll normally
  useLayoutEffect(() => {
    document.documentElement.dataset.page = page;
  }, [page]);

  if (page === "work") return <WorkPage />;
  if (page === "info") return <InfoPage />;
  return <HomePage theme={theme} onToggleTheme={toggle} />;
}
