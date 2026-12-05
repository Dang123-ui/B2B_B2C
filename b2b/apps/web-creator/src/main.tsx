import "./styles.css";
import { ApiProvider } from "@fudii/api-client/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { CreatorLayout } from "./layouts/CreatorLayout";
import { LoginPage } from "./routes/LoginPage";
import { OverviewPage } from "./routes/OverviewPage";

const router = createBrowserRouter([
  { path: "/dang-nhap", element: <LoginPage /> },
  {
    path: "/",
    element: <CreatorLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "*", element: <OverviewPage /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ApiProvider>
      <RouterProvider router={router} />
    </ApiProvider>
  </StrictMode>,
);
