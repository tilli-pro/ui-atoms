import * as React from "react";
import { Badge } from "@tilli.dev/ui-atoms/badge";
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@tilli.dev/ui-atoms/progress";
import { Spinner } from "@tilli.dev/ui-atoms/spinner";
import { ToastProvider } from "@tilli.dev/ui-atoms/toast";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { Brave } from "./components/brave";
import { Chapters } from "./components/chapters";
import { ThemeButton } from "./components/theme-button";
import { loadData, randomInteger } from "./lhc/data";

export const App: React.FC = () => {
  const [loaded, setLoaded] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [current, setCurrent] = React.useState<string>("");
  const [data, setData] = React.useState<unknown[]>([]);

  const handleLoadData = (incoming: unknown) => {
    setData((_data) => [..._data, incoming]);
    if (
      incoming &&
      typeof incoming === "object" &&
      "endpoint" in incoming &&
      typeof incoming.endpoint === "string"
    ) {
      setCurrent(incoming.endpoint);
    }
    setProgress((_progress) => Math.min(_progress + randomInteger(3, 8), 100));
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: :(
  React.useEffect(() => {
    void loadData(handleLoadData).then(() => {
      if (progress < 100) {
        setProgress(100);
        setTimeout(() => setLoaded(true), 800);
      } else {
        setLoaded(true);
      }
    });
  }, []);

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

        <AnimatePresence>
          {!loaded && (
            <motion.div
              animate={{ opacity: 1, translateY: 0 }}
              exit={{ opacity: 0 }}
              initial={{ opacity: 0, translateY: 12 }}
              key="progress"
            >
              <Progress
                aria-label="Loading..."
                className="w-64 max-w-[80vw]"
                max={100}
                value={progress}
              >
                <div className="flex items-center justify-between gap-2">
                  <ProgressLabel className="flex items-center">
                    <Spinner className="size-4" />
                    <span className="ml-2 text-sm">
                      {current.toUpperCase()}
                    </span>
                  </ProgressLabel>
                  <ProgressValue>
                    {(_formatted, value) => `${value} / 100`}
                  </ProgressValue>
                </div>
                <ProgressTrack>
                  <ProgressIndicator />
                </ProgressTrack>
              </Progress>
            </motion.div>
          )}

          <AnimatePresence>
            {!!loaded && (
              <motion.div
                animate={{
                  opacity: 1,
                  translateY: 0,
                  transition: { delay: 2 },
                }}
                className="flex flex-col items-start justify-center gap-4"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0, translateY: 12 }}
                key="loaded"
              >
                <Badge className="font-header ml-2">@tilli.dev/ui-atoms</Badge>
                <Chapters />
              </motion.div>
            )}
          </AnimatePresence>
        </AnimatePresence>
      </div>
      <Brave />
    </ToastProvider>
  );
};

const topLevelMotionVariants: Variants = {
  hidden: { opacity: 0, translateY: 12 },
  visible: { opacity: 1, translateY: 0 },
};
