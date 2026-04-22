"use client";

import { useEffect, useState, useCallback } from "react";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Send, Save, Clock } from "lucide-react";

interface Account {
  id: string;
  name: string;
  username: string;
  persona: string | null;
  modelPreference: string;
}

interface Draft {
  content: string;
  parts: string[];
  ctaComment: string;
}

export default function ComposePage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [generating, setGenerating] = useState(false);

  // Editor state
  const [content, setContent] = useState("");
  const [ctaComment, setCtaComment] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fetchAccounts = useCallback(async () => {
    const res = await fetch("/api/accounts");
    const data = await res.json();
    setAccounts(data);
    if (data.length > 0 && !selectedAccountId) {
      setSelectedAccountId(data[0].id);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  async function handleGenerate() {
    if (!selectedAccountId || !topic) return;
    setGenerating(true);
    setDrafts([]);
    setMessage("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          topic,
          style: style || undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "생성 실패");
      }

      const data = await res.json();
      setDrafts(data);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "생성 중 오류 발생");
    } finally {
      setGenerating(false);
    }
  }

  function selectDraft(draft: Draft) {
    setContent(draft.content);
    setCtaComment(draft.ctaComment);
  }

  async function handleSave(status: "DRAFT" | "SCHEDULED") {
    if (!content || !selectedAccountId) return;
    setSaving(true);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          content,
          ctaComment: ctaComment || undefined,
          status,
        }),
      });

      if (!res.ok) throw new Error("저장 실패");

      setMessage(status === "DRAFT" ? "임시저장 완료" : "예약 저장 완료");
      setContent("");
      setCtaComment("");
      setDrafts([]);
    } catch {
      setMessage("저장 중 오류 발생");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!content || !selectedAccountId) return;
    setPublishing(true);
    setMessage("");

    try {
      // First save as draft
      const saveRes = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          content,
          ctaComment: ctaComment || undefined,
          status: "DRAFT",
        }),
      });

      if (!saveRes.ok) throw new Error("저장 실패");
      const post = await saveRes.json();

      // Then publish
      const pubRes = await fetch(`/api/posts/${post.id}/publish`, {
        method: "POST",
      });

      if (!pubRes.ok) {
        const err = await pubRes.json();
        throw new Error(err.error || "발행 실패");
      }

      const result = await pubRes.json();
      setMessage(
        `발행 완료! ${result.permalink ? result.permalink : ""}`
      );
      setContent("");
      setCtaComment("");
      setDrafts([]);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "발행 중 오류 발생");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <>
      <Header title="글 작성" />
      <div className="p-6 space-y-6">
        {message && (
          <div className="rounded-md border bg-blue-50 px-4 py-3 text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: AI Generation */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  AI 초안 생성
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>계정</Label>
                  <Select
                    value={selectedAccountId}
                    onValueChange={(v) => v && setSelectedAccountId(v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="계정 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name} (@{a.username})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>주제</Label>
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="오늘의 뷰티 팁"
                  />
                </div>
                <div className="space-y-2">
                  <Label>스타일 (선택)</Label>
                  <Input
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    placeholder="유머러스, 전문적, 친근한..."
                  />
                </div>
                <Button
                  onClick={handleGenerate}
                  disabled={generating || !selectedAccountId || !topic}
                  className="w-full"
                >
                  {generating ? "생성 중..." : "3개 후보 생성"}
                </Button>
              </CardContent>
            </Card>

            {/* Draft candidates */}
            {drafts.map((draft, i) => (
              <Card
                key={i}
                className="cursor-pointer hover:border-gray-400 transition-colors"
                onClick={() => selectDraft(draft)}
              >
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="secondary">후보 {i + 1}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {draft.content.length}자
                    </span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{draft.content}</p>
                  {draft.ctaComment && (
                    <p className="mt-2 text-xs text-muted-foreground border-t pt-2">
                      CTA: {draft.ctaComment}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Right: Editor */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">편집 & 발행</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>내용</Label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Threads에 발행할 내용을 입력하세요..."
                    rows={8}
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {content.length}/500자
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>CTA 댓글 (선택)</Label>
                  <Input
                    value={ctaComment}
                    onChange={(e) => setCtaComment(e.target.value)}
                    placeholder="여러분은 어떻게 생각하시나요?"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => handleSave("DRAFT")}
                    disabled={saving || !content}
                    className="flex-1"
                  >
                    <Save className="mr-1 h-4 w-4" />
                    임시저장
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleSave("SCHEDULED")}
                    disabled={saving || !content}
                    className="flex-1"
                  >
                    <Clock className="mr-1 h-4 w-4" />
                    예약
                  </Button>
                  <Button
                    onClick={handlePublish}
                    disabled={publishing || !content}
                    className="flex-1"
                  >
                    <Send className="mr-1 h-4 w-4" />
                    {publishing ? "발행 중..." : "즉시 발행"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
