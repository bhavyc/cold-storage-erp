"use client";

import React, { useEffect, useState } from "react";
import { StatCard } from "@/components/dashboard/stat-card";
import { ArrowDownCircle, ArrowUpCircle, Receipt, Box, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { DashboardStats } from "@/types/dashboard";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [seedStatus, setSeedStatus] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/dashboard/summary");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        
        // Map the summary API fields to the stats state
        setStats({
          totalMR: data.mrCount,
          totalGP: data.gpCount,
          totalBills: data.billCount,
          totalStock: data.totalBal,
          lastUpdate: new Date().toISOString()
        });
      } catch (err) {
        console.error("Dashboard Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const handleSeedDemoData = async () => {
    setSeeding(true);
    setSeedStatus(null);
    try {
      const res = await fetch("/api/admin/seed-demo-data", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSeedStatus({
          success: true,
          message: "Demo Data Ready! Mobile: 1234567890 | OTP: 123456 (380 Bags, 2 Lots, Ledger Active)"
        });
      } else {
        setSeedStatus({
          success: false,
          message: data.error || "Failed to seed demo data"
        });
      }
    } catch (e: any) {
      setSeedStatus({
        success: false,
        message: e.message || "Network error while seeding demo data"
      });
    } finally {
      setSeeding(false);
    }
  };

  if (loading) return <div className="p-8 font-medium animate-pulse">Loading System Data...</div>;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b pb-4 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
          <p className="text-sm text-gray-500">Real-time Cold Storage Analytics</p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <button
            onClick={handleSeedDemoData}
            disabled={seeding}
            className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            title="Create/Reset Apple App Store Reviewer demo party & stock data"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{seeding ? "Setting up Demo Data..." : "Setup App Store Demo Data"}</span>
          </button>
          <div className="text-right text-[11px] text-gray-400 font-mono">
            Last Updated: {stats?.lastUpdate ? new Date(stats.lastUpdate).toLocaleString() : "N/A"}
          </div>
        </div>
      </div>

      {seedStatus && (
        <div
          className={`flex items-center gap-2.5 p-3.5 rounded-lg text-xs font-medium border ${
            seedStatus.success
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {seedStatus.success ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{seedStatus.message}</span>
        </div>
      )}

      {/* 4 Color Widgets - Exactly like Cold Storage */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Today's Arrival (MR)"
          value={stats?.totalMR || 0}
          icon={ArrowDownCircle}
          colorClass="bg-green-500"
          subValue="Total Receipts Generated Today"
        />
        <StatCard
          title="Today's Dispatch (GP)"
          value={stats?.totalGP || 0}
          icon={ArrowUpCircle}
          colorClass="bg-blue-500"
          subValue="Gate Passes Cleared Today"
        />
        <StatCard
          title="Billing Summary"
          value={stats?.totalBills || 0}
          icon={Receipt}
          colorClass="bg-yellow-500"
          subValue="Invoices Raised Today"
        />
        <StatCard
          title="Total Live Balance"
          value={stats?.totalStock?.toLocaleString() || 0}
          icon={Box}
          colorClass="bg-orange-500"
          subValue="Active Stock Currently in Chambers"
        />
      </div>

      {/* Placeholder for Graphs and Activity Tables (Next Step) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-12">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm h-64 flex items-center justify-center text-gray-300 italic">
          Arrival vs Dispatch Graph (Coming Soon)
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm h-64 flex items-center justify-center text-gray-300 italic">
          Recent Transactions Feed (Coming Soon)
        </div>
      </div>
    </div>
  );
}
