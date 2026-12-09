import "./styles.css";
import { ApiProvider } from "@fudii/api-client/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { CreatorLayout } from "./layouts/CreatorLayout";
import { LoginPage } from "./routes/LoginPage";
import { NotFoundPage } from "./routes/NotFoundPage";
import { OverviewPage } from "./routes/OverviewPage";
import { ResourcesPage } from "./routes/ResourcesPage";

const router = createBrowserRouter([
  { path: "/dang-nhap", element: <LoginPage /> },
  {
    path: "/",
    element: <CreatorLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "tai-nguyen", element: <ResourcesPage /> },
      { path: "*", element: <NotFoundPage /> },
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
