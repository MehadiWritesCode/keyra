"use client";

import { useState } from "react";
import { Plus, Search, Eye, EyeOff, Copy, Trash2 } from "lucide-react";
import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

// Mock data for demo
const mockVaultItems = [
  {
    id: "1",
    site: "GitHub",
    username: "mehadi@example.com",
    password: "••••••••••••",
    url: "https://github.com",
    favorite: true,
  },
  {
    id: "2",
    site: "Gmail",
    username: "mehadi@gmail.com",
    password: "••••••••••••",
    url: "https://gmail.com",
    favorite: false,
  },
  {
    id: "3",
    site: "AWS",
    username: "admin",
    password: "••••••••••••",
    url: "https://aws.amazon.com",
    favorite: true,
  },
];

export default function VaultPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showPassword, setShowPassword] = useState<string | null>(null);
  const [favorites, setFavorites] = useState(new Set(["1", "3"]));

  const filteredItems = mockVaultItems.filter(
    (item) =>
      item.site.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.username.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleToggleFavorite = (id: string) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(id)) {
      newFavorites.delete(id);
    } else {
      newFavorites.add(id);
    }
    setFavorites(newFavorites);
  };

  const handleCopyPassword = (password: string) => {
    navigator.clipboard.writeText(password);
    // You can add a toast notification here
  };

  return (
    <DashboardLayout onLogout={() => console.log("logout")}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Your Vault
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              {filteredItems.length}{" "}
              {filteredItems.length === 1 ? "item" : "items"} stored securely
            </p>
          </div>

          <Button
            icon={<Plus className="w-5 h-5" />}
            className="w-full md:w-auto"
          >
            Add Password
          </Button>
        </div>

        {/* Search Bar */}
        <Input
          type="search"
          placeholder="Search passwords..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={<Search className="w-5 h-5" />}
        />

        {/* Vault Items Grid */}
        {filteredItems.length > 0 ? (
          <div className="grid-vault-items">
            {filteredItems.map((item) => (
              <Card key={item.id} variant="outlined" hoverable>
                <CardBody className="space-y-4">
                  {/* Header with site and favorite button */}
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {item.site}
                      </h3>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
                        >
                          {item.url}
                        </a>
                      )}
                    </div>

                    <button
                      onClick={() => handleToggleFavorite(item.id)}
                      className={`px-2 py-1 rounded transition-colors text-xs font-medium ${
                        favorites.has(item.id)
                          ? "text-yellow-500"
                          : "text-slate-400 dark:text-slate-500 hover:text-yellow-400"
                      }`}
                      title={
                        favorites.has(item.id)
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                    >
                      ★
                    </button>
                  </div>

                  {/* Credentials */}
                  <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                    {/* Username */}
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Username
                      </label>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="flex-1 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 px-3 py-2 rounded font-mono break-all">
                          {item.username}
                        </code>
                        <button
                          onClick={() => handleCopyPassword(item.username)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                          title="Copy username"
                        >
                          <Copy className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        </button>
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Password
                      </label>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="flex-1 text-sm bg-slate-50 dark:bg-slate-900 px-3 py-2 rounded font-mono">
                          {showPassword === item.id
                            ? "••••••••••••" // In real app, show actual password
                            : "••••••••••••"}
                        </code>
                        <button
                          onClick={() =>
                            setShowPassword(
                              showPassword === item.id ? null : item.id,
                            )
                          }
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                          title="Toggle password visibility"
                        >
                          {showPassword === item.id ? (
                            <EyeOff className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                          ) : (
                            <Eye className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                          )}
                        </button>
                        <button
                          onClick={() => handleCopyPassword(item.password)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                          title="Copy password"
                        >
                          <Copy className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => console.log("edit", item.id)}
                    >
                      Edit
                    </Button>
                    <button
                      onClick={() => console.log("delete", item.id)}
                      className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors text-red-600 dark:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto mb-4 flex items-center justify-center">
              <Search className="w-8 h-8 text-slate-400 dark:text-slate-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
              No passwords found
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-4">
              {searchQuery
                ? "Try adjusting your search"
                : "Add your first password to get started"}
            </p>
            {!searchQuery && (
              <Button icon={<Plus className="w-5 h-5" />}>Add Password</Button>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
