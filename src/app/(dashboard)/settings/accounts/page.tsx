"use client";

import { useEffect, useState, useCallback } from "react";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2 } from "lucide-react";

interface Account {
  id: string;
  name: string;
  username: string;
  threadsUserId: string | null;
  persona: string | null;
  systemInstruction: string | null;
  modelPreference: string;
  isActive: boolean;
}

const emptyForm = {
  name: "",
  username: "",
  accessToken: "",
  threadsUserId: "",
  persona: "",
  systemInstruction: "",
  modelPreference: "claude-sonnet-4-6",
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  const fetchAccounts = useCallback(async () => {
    const res = await fetch("/api/accounts");
    setAccounts(await res.json());
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  function openNew() {
    setEditingId(null);
    setForm(emptyForm);
    setOpen(true);
  }

  function openEdit(account: Account) {
    setEditingId(account.id);
    setForm({
      name: account.name,
      username: account.username,
      accessToken: "",
      threadsUserId: account.threadsUserId || "",
      persona: account.persona || "",
      systemInstruction: account.systemInstruction || "",
      modelPreference: account.modelPreference,
    });
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const body: Record<string, string> = { ...form };
    if (editingId && !body.accessToken) {
      delete body.accessToken;
    }

    const url = editingId ? `/api/accounts/${editingId}` : "/api/accounts";
    const method = editingId ? "PATCH" : "POST";

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    setLoading(false);
    setOpen(false);
    fetchAccounts();
  }

  async function handleDelete(id: string) {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    await fetch(`/api/accounts/${id}`, { method: "DELETE" });
    fetchAccounts();
  }

  return (
    <>
      <Header title="계정 관리" />
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Threads 계정 {accounts.length}개
          </p>
          <Button onClick={openNew} size="sm">
            <Plus className="mr-1 h-4 w-4" />
            계정 추가
          </Button>
        </div>

        <div className="rounded-md border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>유저네임</TableHead>
                <TableHead>페르소나</TableHead>
                <TableHead>모델</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-medium">{account.name}</TableCell>
                  <TableCell>@{account.username}</TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {account.persona || "-"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {account.modelPreference}
                  </TableCell>
                  <TableCell>
                    <Badge variant={account.isActive ? "default" : "secondary"}>
                      {account.isActive ? "활성" : "비활성"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(account)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(account.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    등록된 계정이 없습니다.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingId ? "계정 수정" : "계정 추가"}</SheetTitle>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label>이름</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="인탁 뷰티"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>유저네임</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="intalk_beauty"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>액세스 토큰 {editingId && "(변경 시에만 입력)"}</Label>
              <Input
                value={form.accessToken}
                onChange={(e) =>
                  setForm({ ...form, accessToken: e.target.value })
                }
                placeholder="IGQVJ..."
                required={!editingId}
              />
            </div>
            <div className="space-y-2">
              <Label>Threads User ID</Label>
              <Input
                value={form.threadsUserId}
                onChange={(e) =>
                  setForm({ ...form, threadsUserId: e.target.value })
                }
                placeholder="17841400..."
              />
            </div>
            <div className="space-y-2">
              <Label>페르소나</Label>
              <Input
                value={form.persona}
                onChange={(e) => setForm({ ...form, persona: e.target.value })}
                placeholder="뷰티 전문가"
              />
            </div>
            <div className="space-y-2">
              <Label>시스템 인스트럭션</Label>
              <Textarea
                value={form.systemInstruction}
                onChange={(e) =>
                  setForm({ ...form, systemInstruction: e.target.value })
                }
                placeholder="당신은 뷰티 분야 전문 콘텐츠 크리에이터입니다..."
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label>모델</Label>
              <Select
                value={form.modelPreference}
                onValueChange={(v) =>
                  v && setForm({ ...form, modelPreference: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="claude-sonnet-4-6">Claude Sonnet 4.6</SelectItem>
                  <SelectItem value="claude-haiku-4-5-20251001">Claude Haiku 4.5</SelectItem>
                  <SelectItem value="claude-opus-4-6">Claude Opus 4.6</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "저장 중..." : "저장"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
