"use client";

import { useState } from "react";
import {
  AuditLogManagement,
  type AuditLogItem,
} from "@/components/master/audit-log-management";
import {
  CategoryManagement,
  type ManagedCategory,
} from "@/components/master/category-management";
import {
  UserManagement,
  type ManagedUser,
} from "@/components/master/user-management";

export type { AuditLogItem };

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
          className={`btn ${activeTab === "categories" ? "btn-primary" : "btn-ghost"}`}
        >
          Kategori & Aturan ({categories.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "users"}
          onClick={() => setActiveTab("users")}
          className={`btn ${activeTab === "users" ? "btn-primary" : "btn-ghost"}`}
        >
          Pengguna ({users.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "audit"}
          onClick={() => setActiveTab("audit")}
          className={`btn ${activeTab === "audit" ? "btn-primary" : "btn-ghost"}`}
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
        <AuditLogManagement auditLogs={auditLogs} />
      ) : null}
    </div>
  );
}
