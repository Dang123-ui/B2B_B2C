import "./styles.css";
import { ApiProvider } from "@fudii/api-client/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { AdminLayout } from "./layouts/AdminLayout";
import { AccountsPage } from "./routes/AccountsPage";
import { CmsStudioPage } from "./routes/CmsStudioPage";
import { IntegrationsPage } from "./routes/IntegrationsPage";
import { LoginPage } from "./routes/LoginPage";
import { NotFoundPage } from "./routes/NotFoundPage";
import { OverviewPage } from "./routes/OverviewPage";
import { ProductsPage } from "./routes/ProductsPage";
import { WebsiteSeoPage } from "./routes/WebsiteSeoPage";

const router = createBrowserRouter([
  { path: "/dang-nhap", element: <LoginPage /> },
  {
    path: "/",
    element: <AdminLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "tai-khoan", element: <AccountsPage /> },
      { path: "san-pham", element: <ProductsPage /> },
      { path: "tich-hop", element: <IntegrationsPage /> },
      { path: "cms", element: <CmsStudioPage /> },
      { path: "website-seo", element: <WebsiteSeoPage /> },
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
