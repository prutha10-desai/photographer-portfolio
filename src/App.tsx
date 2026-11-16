import { useLayoutEffect } from "react";
import { useRoute } from "./hooks/useRoute";
import { useTheme } from "./hooks/useTheme";
import { HomePage } from "./pages/HomePage";
import { ExhibitionPage } from "./pages/ExhibitionPage";
import { InfoPage } from "./pages/InfoPage";

export default function App() {
  const route = useRoute();
  const { theme, toggle } = useTheme();

  // home + exhibitions lock page scroll (they scroll inside); the Info page scrolls normally
  useLayoutEffect(() => {
    document.documentElement.dataset.page = route;
  }, [route]);

  if (route === "info") return <InfoPage />;
  if (route === "videos" || route === "photography") {
    const type = route === "videos" ? "video" : "photography";
    return <ExhibitionPage key={type} type={type} theme={theme} onToggleTheme={toggle} />;
  }
  return <HomePage theme={theme} onToggleTheme={toggle} />;
}
