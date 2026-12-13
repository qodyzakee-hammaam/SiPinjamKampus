"use client";

import { useState } from "react";
import {
  CategoryManagement,
  type ManagedCategory,
} from "@/components/master/category-management";
import {
  UserManagement,
  type ManagedUser,
} from "@/components/master/user-management";

export interface AuditLogItem {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
}

interface AdminTabsProps {
  users: ManagedUser[];
  categories: ManagedCategory[];
  auditLogs: AuditLogItem[];
  currentUserId: string;
}

export function AdminTabs({
  users,
  categories,
  auditLogs,
  currentUserId,
}: AdminTabsProps) {
  const [activeTab, setActiveTab] = useState<"categories" | "users" | "audit">(
    "categories",
  );

  return (
    <div className="grid gap-6">
      <div
        role="tablist"
        aria-label="Bagian administrasi"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "categories"}
          onClick={() => setActiveTab("categories")}
          className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
            activeTab === "categories"
              ? "bg-primary-800 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Kategori & Aturan ({categories.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "users"}
          onClick={() => setActiveTab("users")}
          className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
            activeTab === "users"
              ? "bg-primary-800 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Pengguna ({users.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "audit"}
          onClick={() => setActiveTab("audit")}
          className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
            activeTab === "audit"
              ? "bg-primary-800 text-white"
              : "bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Log Audit Terbaru ({auditLogs.length})
        </button>
      </div>

      {activeTab === "categories" ? (
        <CategoryManagement categories={categories} />
      ) : null}

      {activeTab === "users" ? (
        <UserManagement users={users} currentUserId={currentUserId} />
      ) : null}

      {activeTab === "audit" ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-700">
              <tr>
                <th className="px-4 py-3">Waktu (WIB)</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Entitas</th>
                <th className="px-4 py-3">ID Objek</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-slate-700">{log.createdAt}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{log.entity}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {log.entityId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
