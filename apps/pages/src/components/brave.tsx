import * as React from "react";
import { toastManager } from "@tilli.dev/ui-atoms/toast";

export const Brave: React.FC = () => {
  const onThemeChange = React.useEffectEvent(
    ([themeMutation]: MutationRecord[]) => {
      const theme = (themeMutation?.target as HTMLElement)?.getAttribute(
        "data-theme",
      );

      const title = theme === "light" ? "Watch out!" : "Ah, much better.";
      const description =
        theme === "light"
          ? "Your eyes might hurt. Consider dimming your brightness?"
          : "";

      toastManager.add({
        id: "theme-change",
        title: title,
        description: description,
        timeout: 2000,
        type: theme === "light" ? "warning" : "success",
        priority: theme === "light" ? "high" : "low",
      });
    },
  );

  const onAttributeChange = React.useEffectEvent(
    (mutations: MutationRecord[]) => {
      if (
        mutations.filter((m) => m.attributeName !== "data-theme").length > 0
      ) {
        toastManager.add({
          id: "mutation-observed",
          title: "What changed?",
          description: (
            <code className="text-xs">
              {JSON.stringify(
                mutations
                  .filter((m) => m.attributeName)
                  .map((m) => [
                    m.attributeName,
                    `${m.oldValue} => ${m.target instanceof HTMLElement ? m.target.getAttribute(m.attributeName as string) : ""}`,
                  ]),
              )}
            </code>
          ),
          actionProps: {
            children: "Undo",
            onClick: () => {
              mutations.forEach((m) => {
                if (m.attributeName && m.oldValue !== null)
                  (m.target as HTMLElement)?.setAttribute(
                    m.attributeName,
                    m.oldValue,
                  );
              });
            },
          },
          type: "info",
        });
      }
    },
  );

  React.useEffect(() => {
    const themeObserver = new MutationObserver(onThemeChange);
    const attributeObserver = new MutationObserver(onAttributeChange);

    themeObserver.observe(document.documentElement, {
      childList: false,
      subtree: false,
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    attributeObserver.observe(document.documentElement, {
      childList: false,
      subtree: false,
      attributes: true,
      attributeOldValue: true,
    });

    return () => {
      themeObserver.disconnect();
      attributeObserver.disconnect();
    };
  }, []);

  return null;
};
