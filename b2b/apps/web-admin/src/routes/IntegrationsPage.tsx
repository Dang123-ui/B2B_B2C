import { getIntegrations } from "@fudii/api-client";
import { Badge } from "@fudii/ui/components/badge";
import { useQuery } from "@tanstack/react-query";

export function IntegrationsPage() {
  const items = useQuery({ queryKey: ["integrations"], queryFn: getIntegrations });
  return (
    <>
      <h1 className="text-2xl font-bold">Tích hợp</h1>
      <p className="text-sm text-muted-foreground">
        Trạng thái cấu hình kênh bên ngoài. Chưa kết nối dịch vụ thật — mỗi tích hợp là một nhiệm vụ
        riêng cần duyệt.
      </p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {items.data?.map((i) => (
          <li key={i.code} className="rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{i.name}</h2>
              <Badge variant={i.configured ? "default" : "secondary"}>
                {i.configured ? "Đã cấu hình" : "Chưa cấu hình"}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{i.purpose}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
