import { Button } from "@tilli.dev/ui-atoms/button";
import { Moon, Sun } from "lucide-react";

const toggleTheme = () => {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const isSystem = currentTheme?.startsWith("system-");
  const theme = isSystem ? currentTheme?.split("-")[1] : currentTheme;
  const newTheme = theme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
};
export const ThemeButton: React.FC = () => {
  return (
    <Button
      className="text-muted-foreground hover:shadow-amber-700 dark:hover:shadow-amber-200"
      onClick={toggleTheme}
      size="icon-sm"
      variant="ghost"
    >
      <Sun className="block size-4 dark:hidden dark:size-0 dark:drop-shadow-none" />
      <Moon className="hidden size-0 dark:block dark:size-4" />
    </Button>
  );
};
