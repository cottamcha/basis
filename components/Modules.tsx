"use client";
import dynamic from "next/dynamic";
const loading = () => (
  <div className="panel loading" role="status">
    Opening…
  </div>
);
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
  if (index >= 0) return <Simulators index={index} />;
  switch (path) {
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
