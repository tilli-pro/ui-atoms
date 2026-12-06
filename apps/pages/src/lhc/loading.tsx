import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@tilli.dev/ui-atoms/progress";
import { Spinner } from "@tilli.dev/ui-atoms/spinner";
import { motion } from "motion/react";

export const Loading: React.FC<{ current: string; progress: number }> = ({
  current,
  progress,
}) => {
  return (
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
            <span className="ml-2 text-sm">{current.toUpperCase()}</span>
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
  );
};
