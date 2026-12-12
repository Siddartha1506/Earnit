"use client";

import { useEffect, useState } from "react";
import { Clock, Plus, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import {
  addOwnedPrivateItem,
  getSleepingInventory,
  listSleepingInventoryItem,
} from "@/lib/ecosystem";
import { formatRs } from "@/lib/format";
import type { OwnedInventoryItem } from "@/types/database";

export function SleepingInventoryCard() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<OwnedInventoryItem[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Vehicles");
  const [newPrice, setNewPrice] = useState("250");
  const [newIdleDays, setNewIdleDays] = useState("60");

  const reload = () => {
    const owned = user ? getSleepingInventory(user.id) : getSleepingInventory();
    setItems(owned);
  };

  useEffect(() => {
    const t = setTimeout(reload, 0);
    window.addEventListener("earnit-ecosystem-updated", reload);
    return () => {
      clearTimeout(t);
      window.removeEventListener("earnit-ecosystem-updated", reload);
    };
  }, [user?.id]);

  const handlePublish = (item: OwnedInventoryItem) => {
    const listingId = listSleepingInventoryItem(item.id);
    if (listingId) {
      showToast(
        `"${item.title}" is now listed for local rentals in Koratla!`,
        "success"
      );
      reload();
    }
  };

  const handleAddPrivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      showToast("Please sign in to register household items.", "info");
      return;
    }
    if (!newTitle.trim()) {
      showToast("Enter the item name.", "error");
      return;
    }
    addOwnedPrivateItem({
      owner: profile,
      title: newTitle.trim(),
      categoryName: newCategory,
      description: `Owned by ${profile.full_name || "Neighbor"}. Available on local request.`,
      estimatedDailyPrice: Number(newPrice) || 250,
      idleDays: Number(newIdleDays) || 45,
    });
    setNewTitle("");
    setShowAddForm(false);
    showToast(
      "Saved to your private inventory! Sleeping detection & Reverse Search can now match it.",
      "success"
    );
    reload();
  };

  return (
    <Card className="border-[#F48FB1]/45 bg-[#FFE6EE]/45">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F48FB1] text-[#8B1E3F]">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#2B2B2B]">
                Sleeping Inventory Detection
              </h2>
              <p className="text-xs text-[#5C5558]">
                Idle household items detected (30–60+ days unused) ready to earn
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowAddForm((v) => !v)}
          >
            <Plus className="h-3.5 w-3.5" />
            Track Private Item
          </Button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddPrivate}
            className="space-y-2.5 rounded-2xl border border-[#F48FB1]/40 bg-white p-3.5"
          >
            <p className="text-xs font-semibold text-[#2B2B2B]">
              Add an unlisted item you own (searchable by Reverse Availability)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Hero Bicycle, Projector"
                required
              />
              <Input
                type="number"
                min={50}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Est. ₹/day"
              />
              <Input
                type="number"
                min={1}
                value={newIdleDays}
                onChange={(e) => setNewIdleDays(e.target.value)}
                placeholder="Days unused"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-10 rounded-xl border border-[#F48FB1]/45 bg-white px-3 text-xs font-medium text-[#2B2B2B]"
              >
                <option value="Vehicles">Vehicles</option>
                <option value="Party & Decoration">Party &amp; Decoration</option>
                <option value="Cameras">Cameras</option>
                <option value="Tools">Tools</option>
                <option value="Speakers & Sound">Speakers &amp; Sound</option>
              </select>
              <Button type="submit" size="sm">
                Save Item
              </Button>
            </div>
          </form>
        )}

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-4 text-xs text-[#6B7280]">
            No sleeping items detected for your account right now — all your
            tracked items are actively earning!
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F48FB1]/35 bg-white p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={item.photo_url || FALLBACK_LISTING_IMAGE}
                    alt={item.title}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-[#2B2B2B]">
                        {item.title}
                      </span>
                      <span className="rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[11px] font-semibold text-[#8B1E3F]">
                        Unused {item.idle_days} days
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5C5558]">
                      Your {item.title.toLowerCase()} hasn&apos;t been rented for{" "}
                      <strong>{item.idle_days} days</strong>. List it for local
                      rentals.
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E3F]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Est. {formatRs(item.estimated_daily_price)}/day · ~
                      {formatRs(item.estimated_daily_price * 8)}/month
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  className="shrink-0"
                  onClick={() => handlePublish(item)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  List for Local Rentals
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
