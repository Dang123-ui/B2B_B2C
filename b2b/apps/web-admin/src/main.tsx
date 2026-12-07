import "./styles.css";
import { ApiProvider } from "@fudii/api-client/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { AdminLayout } from "./layouts/AdminLayout";
import { AccountsPage } from "./routes/AccountsPage";
import { IntegrationsPage } from "./routes/IntegrationsPage";
import { LoginPage } from "./routes/LoginPage";
import { NotFoundPage } from "./routes/NotFoundPage";
import { OverviewPage } from "./routes/OverviewPage";

const router = createBrowserRouter([
  { path: "/dang-nhap", element: <LoginPage /> },
  {
    path: "/",
    element: <AdminLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "tai-khoan", element: <AccountsPage /> },
      { path: "tich-hop", element: <IntegrationsPage /> },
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
