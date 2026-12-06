import type * as React from "react";
import { Badge } from "@tilli.dev/ui-atoms/badge";
import { ToastProvider } from "@tilli.dev/ui-atoms/toast";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { Brave } from "./components/brave";
import { Chapters } from "./components/chapters";
import { ThemeButton } from "./components/theme-button";

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <div className="flex size-full min-h-dvh w-full flex-col items-center justify-center gap-4 p-4">
        <AnimatePresence>
          <motion.div
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            className="absolute top-4 right-4"
            key="theme-toggle"
          >
            <ThemeButton />
          </motion.div>
        </AnimatePresence>

        <div className="relative flex flex-col items-start justify-center gap-4">
          <motion.div
            variants={badgeVariants}
            initial="initial"
            animate="chapters"
            className="absolute"
          >
            <Badge className="font-header ml-2">@tilli.dev/ui-atoms</Badge>
          </motion.div>
          <Chapters />
        </div>
      </div>
      <Brave />
    </ToastProvider>
  );
};

const badgeVariants: Variants = {
  initial: {
    translateX: "-50%",
    translateY: "-50%",
    left: "50%",
    top: "50%",
  },
  chapters: {
    translateX: 0,
    translateY: 0,
    left: 0,
    top: "-2.5rem",
    transition: { delay: 0.6 },
  },
};
