"use client";

import { useSession } from "next-auth/react";

export function Header({ title }: { title: string }) {
  const { data: session } = useSession();

  return (
    <header className="flex h-14 items-center justify-between border-b bg-white px-6">
      <h1 className="text-lg font-semibold">{title}</h1>
      <span className="text-sm text-muted-foreground">
        {session?.user?.name}
      </span>
    </header>
  );
}
