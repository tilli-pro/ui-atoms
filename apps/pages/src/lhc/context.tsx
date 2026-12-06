import * as React from "react";
import { loadData, randomInteger } from "./data";

interface LHCContext {
  loaded: boolean;
  progress: number;
  current: string;
  data: unknown[];
}

const LHCContext = React.createContext<LHCContext | undefined>(undefined);

export const useLHCContext = () => {
  const context = React.useContext(LHCContext);
  if (!context) {
    throw new Error("useLHCContext must be used within a LHCProvider");
  }
  return context;
};

export const LHCProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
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

  const value = { loaded, progress, current, data };
  return <LHCContext.Provider value={value}>{children}</LHCContext.Provider>;
};
