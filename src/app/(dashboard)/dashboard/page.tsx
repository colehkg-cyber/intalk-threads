"use client";

import { useEffect, useState, useCallback } from "react";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Eye, Heart, MessageCircle, Users, RefreshCw } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { format } from "date-fns";

interface KPI {
  totalViews: number;
  totalLikes: number;
  totalReplies: number;
  totalFollowers: number;
}

interface AccountSummary {
  id: string;
  name: string;
  username: string;
  views?: number;
  likes?: number;
  replies?: number;
  followers?: number;
}

interface TopPost {
  views: number;
  likes: number;
  content: string;
  permalink: string | null;
  account: string;
}

interface TrendItem {
  measuredAt: string;
  views: number;
  likes: number;
  replies: number;
  followers: number;
  account: { name: string };
}

export default function DashboardPage() {
  const [kpi, setKpi] = useState<KPI>({
    totalViews: 0,
    totalLikes: 0,
    totalReplies: 0,
    totalFollowers: 0,
  });
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [topPosts, setTopPosts] = useState<TopPost[]>([]);
  const [trendData, setTrendData] = useState<{ date: string; views: number; likes: number }[]>([]);
  const [syncing, setSyncing] = useState(false);

  const fetchInsights = useCallback(async () => {
    const res = await fetch("/api/insights?days=7");
    const data = await res.json();
    setKpi(data.kpi);
    setAccounts(data.accounts);
    setTopPosts(data.topPosts);

    // Aggregate trend by date
    const dateMap = new Map<string, { views: number; likes: number }>();
    for (const item of data.trend as TrendItem[]) {
      const date = format(new Date(item.measuredAt), "MM/dd");
      const existing = dateMap.get(date) || { views: 0, likes: 0 };
      dateMap.set(date, {
        views: existing.views + item.views,
        likes: existing.likes + item.likes,
      });
    }
    setTrendData(
      Array.from(dateMap.entries()).map(([date, vals]) => ({ date, ...vals }))
    );
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  async function handleSync() {
    setSyncing(true);
    await fetch("/api/insights/sync", { method: "POST" });
    await fetchInsights();
    setSyncing(false);
  }

  const kpiCards = [
    { label: "총 조회수", value: kpi.totalViews, icon: Eye, color: "text-blue-600" },
    { label: "총 좋아요", value: kpi.totalLikes, icon: Heart, color: "text-red-500" },
    { label: "총 ���글", value: kpi.totalReplies, icon: MessageCircle, color: "text-green-600" },
    { label: "총 팔로워", value: kpi.totalFollowers, icon: Users, color: "text-purple-600" },
  ];

  return (
    <>
      <Header title="대시보드" />
      <div className="p-6 space-y-6">
        {/* Sync button */}
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSync}
            disabled={syncing}
          >
            <RefreshCw className={`mr-1 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "동기화 중..." : "메트릭 동��화"}
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.label}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        {card.label}
                      </p>
                      <p className="text-2xl font-bold">
                        {card.value.toLocaleString()}
                      </p>
                    </div>
                    <Icon className={`h-8 w-8 ${card.color} opacity-60`} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">7일간 트렌드</CardTitle>
          </CardHeader>
          <CardContent>
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="views"
                    name="조회수"
                    stroke="#3b82f6"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="likes"
                    name="좋아요"
                    stroke="#ef4444"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">
                메트릭 데이터가 없습니다. 동기화를 실행해주세요.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Account Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">계정별 현황</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>계정</TableHead>
                    <TableHead className="text-right">조회</TableHead>
                    <TableHead className="text-right">좋아요</TableHead>
                    <TableHead className="text-right">팔로워</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{a.name}</p>
                          <p className="text-xs text-muted-foreground">
                            @{a.username}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {(a.views || 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {(a.likes || 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {(a.followers || 0).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {accounts.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground"
                      >
                        등록된 계정이 없습니다.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Top Posts */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">인기 게시물 TOP 10</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>내용</TableHead>
                    <TableHead className="text-right">조회</TableHead>
                    <TableHead className="text-right">좋아���</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topPosts.map((post, i) => (
                    <TableRow key={i}>
                      <TableCell className="max-w-[250px]">
                        <p className="truncate text-sm">{post.content}</p>
                        <p className="text-xs text-muted-foreground">
                          {post.account}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        {post.views.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {post.likes.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {topPosts.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center text-muted-foreground"
                      >
                        데이터가 없습니다.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
