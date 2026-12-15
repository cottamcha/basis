"use client";
import dynamic from "next/dynamic";
const loading = () => (
  <div className="panel loading" role="status">
    Opening…
  </div>
);
const Profiles = dynamic(() => import("./Profiles"), { loading }),
  Library = dynamic(() => import("./Library"), { loading }),
  Portfolio = dynamic(() => import("./Portfolio"), { loading }),
  Insights = dynamic(() => import("./Insights"), { loading });
const Strategies = dynamic(() => import("./Strategies"), { loading });
const Widgets = dynamic(() => import("./Widgets"), { loading });
const Workspace = dynamic(() => import("./Workspace"), { loading });
const Journal = dynamic(() => import("./Journal"), { loading });
const Settings = dynamic(() => import("./Settings"), { loading });
const Simulators = dynamic(() => import("./Simulators"), { loading });
const Glossary = dynamic(() => import("./Glossary"));
const Diagnostics =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("./Diagnostics"))
    : null;
export function Modules({ path, index }: { path: string; index: number }) {
  if (path === "/simulators/compare") return <Strategies />;
  if (index >= 0) return <Simulators index={index} />;
  switch (path) {
    case "/profiles":
      return <Profiles />;
    case "/library":
      return <Library />;
    case "/portfolio":
      return <Portfolio />;
    case "/insights":
      return <Insights />;
    case "/widgets":
      return <Widgets />;
    case "/workspace":
      return <Workspace />;
    case "/journal":
      return <Journal />;
    case "/settings":
      return <Settings />;
    case "/glossary":
      return <Glossary />;
    case "/dev/diagnostics":
      return Diagnostics ? <Diagnostics /> : null;
    default:
      return null;
  }
}
