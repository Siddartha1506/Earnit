"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  MapPin,
  Navigation,
  Package,
  TrendingUp,
  Upload,
  Wrench,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "@/hooks/useLocation";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE, KORATLA_AREAS } from "@/lib/constants";
import { saveDemoListing } from "@/lib/demo-data";
import { formatRs } from "@/lib/format";
import { fetchCategories } from "@/lib/listings";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Category, ListingType } from "@/types/database";

export default function AddListingPage() {
  const router = useRouter();
  const { user, profile, isDemoMode, loading: authLoading } = useAuth();
  const { lat, lng, area, requestLocation, loading: locLoading } = useLocation();
  const { showToast } = useToast();

  const [type, setType] = useState<ListingType>("item");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryOverride, setCategoryOverride] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pricePerDay, setPricePerDay] = useState("500");
  const [offerWithOwner, setOfferWithOwner] = useState(false);
  const [priceWithOwner, setPriceWithOwner] = useState("");
  const [deposit, setDeposit] = useState("500");
  const [areaOverride, setAreaOverride] = useState<string | null>(null);
  const [coords, setCoords] = useState({ lat, lng });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [photoUrlFallback, setPhotoUrlFallback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories().then(setCategories);
  }, []);

  const listingArea = areaOverride ?? profile?.area ?? area ?? KORATLA_AREAS[0];

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const categoryId = useMemo(() => {
    if (
      categoryOverride !== null &&
      filteredCategories.some((c) => c.id === categoryOverride)
    ) {
      return categoryOverride;
    }
    return filteredCategories[0]?.id ?? "";
  }, [categoryOverride, filteredCategories]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      showToast("Please pick an image under 6 MB.", "error");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleRefreshGps = async () => {
    const res = await requestLocation();
    setCoords({ lat: res.lat, lng: res.lng });
    showToast(
      res.isGps ? "GPS location updated!" : "Using Koratla coordinates.",
      "info"
    );
  };

  const monthlyEstimate = Math.max(0, Number(pricePerDay || 0)) * 8;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!user) return;

    const basePrice = Number(pricePerDay);
    const withOwnerNum =
      offerWithOwner && priceWithOwner ? Number(priceWithOwner) : null;
    const depositNum = Number(deposit || 0);

    if (!title.trim()) {
      showToast("Please enter a clear title.", "error");
      return;
    }
    if (!basePrice || basePrice <= 0) {
      showToast("Daily price must be greater than ₹0.", "error");
      return;
    }
    if (offerWithOwner && (!withOwnerNum || withOwnerNum <= basePrice)) {
      showToast(
        '"With owner" price should be higher than the base daily price.',
        "error"
      );
      return;
    }

    setSubmitting(true);

    try {
      const readAsDataUrl = (file: File) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => resolve(FALLBACK_LISTING_IMAGE);
          reader.readAsDataURL(file);
        });

      const saveLocalDemo = async () => {
        const localPhoto = photoFile
          ? await readAsDataUrl(photoFile)
          : photoUrlFallback.trim() || FALLBACK_LISTING_IMAGE;
        const id = `demo-custom-${Date.now()}`;
        saveDemoListing({
          id,
          owner_id: user.id,
          category_id: categoryId ? Number(categoryId) : null,
          title: title.trim(),
          description: description.trim() || null,
          type,
          price_per_day: basePrice,
          price_with_owner: withOwnerNum,
          deposit: depositNum,
          photo_url: localPhoto,
          area: listingArea,
          lat: coords.lat,
          lng: coords.lng,
          is_active: true,
          created_at: new Date().toISOString(),
          owner: profile,
          category: categories.find((c) => c.id === categoryId) ?? null,
        });
        showToast("Your listing is live in Koratla!", "success");
        router.push(`/listings/${id}`);
      };

      if (isDemoMode || !supabase) {
        await saveLocalDemo();
        return;
      }

      let finalPhotoUrl = photoUrlFallback.trim() || null;

      if (photoFile) {
        const ext = photoFile.name.split(".").pop() || "jpg";
        const filePath = `listings/${user.id}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("photos")
          .upload(filePath, photoFile, { upsert: true });

        if (uploadError) {
          await saveLocalDemo();
          return;
        }

        const { data: pubData } = supabase.storage
          .from("photos")
          .getPublicUrl(filePath);
        finalPhotoUrl = pubData.publicUrl;
      }

      const { data: inserted, error: insertError } = await supabase
        .from("listings")
        .insert({
          owner_id: user.id,
          category_id: categoryId || null,
          title: title.trim(),
          description: description.trim() || null,
          type,
          price_per_day: basePrice,
          price_with_owner: withOwnerNum,
          deposit: depositNum,
          photo_url: finalPhotoUrl,
          area: listingArea,
          lat: coords.lat,
          lng: coords.lng,
          is_active: true,
        })
        .select("id")
        .single();

      if (insertError) {
        await saveLocalDemo();
        return;
      }

      showToast("Your listing is live in Koratla!", "success");
      router.push(`/listings/${inserted.id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not publish listing.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <EmptyState
          title="Sign in to start earning"
          description="List any idle item or local skill in 60 seconds and earn safely with Trust Shield."
          ctaLabel="Sign In / Sign Up"
          ctaHref="/login"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-8 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-[#2B2B2B]">
          List &amp; Start Earning
        </h1>
        <p className="text-sm text-[#5C5558]">
          Turn what you own or what you know into steady local income
        </p>
      </div>

      {/* Live Earnings Estimator */}
      <div className="flex items-center gap-3 rounded-2xl border border-[#F48FB1]/40 bg-[#FFE6EE]/55 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#8B1E3F] text-white">
          <TrendingUp className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#8B1E3F]">
            Live Earnings Estimate
          </p>
          <p className="text-sm font-semibold text-[#2B2B2B]">
            You could earn about{" "}
            <span className="text-base font-bold text-[#8B1E3F]">
              {formatRs(monthlyEstimate)}
            </span>{" "}
            per month{" "}
            <span className="text-xs font-normal text-[#5C5558]">
              ({formatRs(pricePerDay || 0)} × 8 days)
            </span>
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Item vs Skill */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#5C5558]">
                What are you offering?
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setType("item")}
                  className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-3 text-sm font-semibold transition-all cursor-pointer ${
                    type === "item"
                      ? "border-[#8B1E3F] bg-[#FFE6EE] text-[#8B1E3F]"
                      : "border-[#F48FB1]/40 bg-white text-[#5C5558]"
                  }`}
                >
                  <Package className="h-4 w-4" />
                  An Item I Own
                </button>
                <button
                  type="button"
                  onClick={() => setType("skill")}
                  className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-3 text-sm font-semibold transition-all cursor-pointer ${
                    type === "skill"
                      ? "border-[#8B1E3F] bg-[#FFE6EE] text-[#8B1E3F]"
                      : "border-[#F48FB1]/40 bg-white text-[#5C5558]"
                  }`}
                >
                  <Wrench className="h-4 w-4" />
                  A Skill I Have
                </button>
              </div>
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="listing-category"
                className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
              >
                Category
              </label>
              <select
                id="listing-category"
                value={categoryId}
                onChange={(e) => setCategoryOverride(Number(e.target.value))}
                className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white px-4 text-sm text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Title */}
            <div>
              <label
                htmlFor="listing-title"
                className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
              >
                Title *
              </label>
              <Input
                id="listing-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === "item"
                    ? "e.g. Maruti Swift Car, JBL Party Speaker"
                    : "e.g. Wedding & Event Photographer, Home Electrician"
                }
                required
              />
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="listing-desc"
                className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
              >
                Description
              </label>
              <Textarea
                id="listing-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Condition, accessories included, availability timings..."
                rows={3}
              />
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="listing-price"
                  className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Price per day (₹) *
                </label>
                <Input
                  id="listing-price"
                  type="number"
                  min={50}
                  value={pricePerDay}
                  onChange={(e) => setPricePerDay(e.target.value)}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="listing-deposit"
                  className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Refundable deposit (₹)
                </label>
                <Input
                  id="listing-deposit"
                  type="number"
                  min={0}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                />
              </div>
            </div>

            {/* Optional With Owner toggle */}
            <div className="rounded-2xl border border-[#F48FB1]/40 bg-[#FFF8FA] p-3.5">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div>
                  <span className="block text-sm font-semibold text-[#2B2B2B]">
                    Offer &ldquo;Item + Owner&rdquo; option?
                  </span>
                  <span className="block text-xs text-[#5C5558]">
                    Example: Car only ₹1,500 vs Car + Driver ₹2,500
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={offerWithOwner}
                  onChange={(e) => setOfferWithOwner(e.target.checked)}
                  className="h-5 w-5 accent-[#8B1E3F]"
                />
              </label>

              {offerWithOwner && (
                <div className="mt-3">
                  <label
                    htmlFor="listing-price-owner"
                    className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                  >
                    Price per day WITH you (₹) *
                  </label>
                  <Input
                    id="listing-price-owner"
                    type="number"
                    min={Number(pricePerDay) + 1}
                    value={priceWithOwner}
                    onChange={(e) => setPriceWithOwner(e.target.value)}
                    placeholder="e.g. 2500"
                    required
                  />
                </div>
              )}
            </div>

            {/* Photo Upload */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]">
                Photo (uploaded to Rent tree Storage)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-[#FFF8FA] p-4 text-center hover:border-[#8B1E3F] hover:bg-[#FFE6EE]/30">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Listing preview"
                    className="mb-2 h-40 w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE6EE] text-[#8B1E3F]">
                    <Camera className="h-5 w-5" />
                  </div>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B1E3F]">
                  <Upload className="h-3.5 w-3.5" />
                  {photoPreview ? "Change photo" : "Tap to upload photo"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <Input
                type="url"
                value={photoUrlFallback}
                onChange={(e) => setPhotoUrlFallback(e.target.value)}
                placeholder="Or paste an image URL (optional)"
                className="mt-2 h-9 text-xs"
              />
            </div>

            {/* Area & Location */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="listing-area"
                  className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Neighborhood
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#8B1E3F]" />
                  <select
                    id="listing-area"
                    value={listingArea}
                    onChange={(e) => setAreaOverride(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-[#F48FB1]/40 bg-white pl-10 pr-4 text-sm text-[#2B2B2B] focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]"
                  >
                    {KORATLA_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-end">
                <Button
                  type="button"
                  variant="soft"
                  className="w-full"
                  onClick={handleRefreshGps}
                  disabled={locLoading}
                >
                  <Navigation className="h-4 w-4" />
                  {locLoading
                    ? "Locating..."
                    : `GPS (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`}
                </Button>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? "Publishing listing..." : "Publish Listing"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-[#5C5558]">
        Need inspiration?{" "}
        <Link href="/dashboard" className="font-semibold text-[#8B1E3F] hover:underline">
          Open Owner Hub
        </Link>
      </p>
    </div>
  );
}
