import React from "react";
import { createRoot } from "react-dom/client";
import { AssetGalleryApp } from "./AssetGalleryApp";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AssetGalleryApp />
  </React.StrictMode>
);
