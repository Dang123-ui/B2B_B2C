import {
  approveAccount,
  getAccounts,
  getBusinessTypes,
  rejectAccount,
  type AccountStatus,
} from "@fudii/api-client";
import { Badge } from "@fudii/ui/components/badge";
import { Button } from "@fudii/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fudii/ui/components/table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const STATUS: Record<AccountStatus, string> = {
  pending: "Chờ duyệt",
  active: "Đang hoạt động",
  rejected: "Đã từ chối",
  suspended: "Tạm khóa",
};
const ROLE: Record<string, string> = {
  admin: "Quản trị",
  staff: "Nhân sự",
  business: "Doanh nghiệp",
  kol: "KOL",
  koc: "KOC",
  ctv: "CTV",
}; // fmt: skip

export function AccountsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<AccountStatus | "">("pending");
  const accounts = useQuery({
    queryKey: ["accounts", status],
    queryFn: () => getAccounts(status || undefined),
  });
  const types = useQuery({ queryKey: ["business-types"], queryFn: () => getBusinessTypes() });
  const typeName = (code: string) => types.data?.find((t) => t.code === code)?.name ?? code;
  const change = useMutation({
    mutationFn: ({ id, ok }: { id: string; ok: boolean }) =>
      ok ? approveAccount(id) : rejectAccount(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["accounts"] }),
  });

  return (
    <>
      <h1 className="text-2xl font-bold">Duyệt tài khoản</h1>
      <p className="text-sm text-muted-foreground">
        Thẩm định doanh nghiệp, KOL/KOC/CTV đăng ký trên website. Duyệt thì tài khoản và doanh
        nghiệp được kích hoạt.
      </p>
      <label className="mt-4 flex items-center gap-2 text-sm">
        Trạng thái
        <select
          className="rounded border bg-card px-2 py-1"
          value={status}
          onChange={(e) => setStatus(e.target.value as AccountStatus | "")}
        >
          <option value="">Tất cả</option>
          {Object.entries(STATUS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      {change.isError && (
        <p role="alert" className="mt-2 text-destructive">
          {change.error.message}
        </p>
      )}
      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tài khoản</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Doanh nghiệp</TableHead>
              <TableHead>Đăng ký</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.data?.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <div className="font-medium">{a.full_name || "—"}</div>
                  <div className="text-xs text-muted-foreground">
                    {a.email}
                    {a.phone && ` · ${a.phone}`}
                  </div>
                </TableCell>
                <TableCell>{ROLE[a.role] ?? a.role}</TableCell>
                <TableCell>
                  {a.organization
                    ? `${a.organization.name} (${typeName(a.organization.business_type)})`
                    : "—"}
                </TableCell>
                <TableCell>{new Date(a.created_at).toLocaleDateString("vi-VN")}</TableCell>
                <TableCell>
                  <Badge variant={a.status === "active" ? "default" : "secondary"}>
                    {STATUS[a.status]}
                  </Badge>
                </TableCell>
                <TableCell className="space-x-2 whitespace-nowrap">
                  {a.status !== "active" && (
                    <Button
                      size="sm"
                      disabled={change.isPending}
                      onClick={() => change.mutate({ id: a.id, ok: true })}
                    >
                      Duyệt
                    </Button>
                  )}
                  {a.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={change.isPending}
                      onClick={() => change.mutate({ id: a.id, ok: false })}
                    >
                      Từ chối
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {accounts.data?.length === 0 && (
          <p className="p-4 text-muted-foreground">Không có tài khoản.</p>
        )}
        {accounts.isPending && <p className="p-4 text-muted-foreground">Đang tải…</p>}
      </div>
    </>
  );
}
