"use client";
// Context đồng bộ persona công khai giữa 5 section `pp20s`, `c19`, `m19`, `b19`, `for16`
// ngay cả khi Admin CMS thay đổi thứ tự hoặc ẩn/hiện bất kỳ block nào.
// LƯU Ý BẢO MẬT: Persona công khai CHỈ cá nhân hóa nội dung hiển thị công khai,
// tuyệt đối không cấp quyền dashboard hay thay đổi trạng thái xác thực backend.
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { PersonaProfile } from "./landing-schema";

interface PersonaContextValue {
  personas: PersonaProfile[];
  selectedCode: string;
  activePersona: PersonaProfile;
  setSelectedCode: (code: string) => void;
}

const PersonaContext = createContext<PersonaContextValue | null>(null);

export function PersonaProvider({
  personas,
  defaultCode,
  children,
}: {
  personas: PersonaProfile[];
  defaultCode: string;
  children: ReactNode;
}) {
  const [selectedCode, setSelectedCode] = useState(defaultCode);

  const value = useMemo<PersonaContextValue>(() => {
    const activePersona = personas.find((p) => p.code === selectedCode) ?? personas[0];
    return {
      personas,
      selectedCode: activePersona.code,
      activePersona,
      setSelectedCode,
    };
  }, [personas, selectedCode]);

  return <PersonaContext.Provider value={value}>{children}</PersonaContext.Provider>;
}

export function usePersona(): PersonaContextValue {
  const ctx = useContext(PersonaContext);
  if (!ctx) {
    throw new Error("usePersona phải được dùng bên trong <PersonaProvider>");
  }
  return ctx;
}
