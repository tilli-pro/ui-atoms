import * as React from "react";

export const Brave: React.FC = () => {
  React.useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      console.log(mutations);
    });

    observer.observe(document, {
      childList: false,
      subtree: false,
      attributes: true,
      attributeFilter: ["data-*"],
    });

    return () => {
      observer.disconnect();
    };
  }, []);
};
