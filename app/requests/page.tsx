"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  Calendar,
  Check,
  EyeOff,
  MapPin,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  createReverseRequest,
  getReverseRequests,
  pingOwnerForReverseMatch,
  respondToReversePing,
} from "@/lib/ecosystem";
import { formatDistance, formatRs, getTomorrowISO } from "@/lib/format";
import type { ReverseRequest } from "@/types/database";

export default function ReverseRequestsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [requests, setRequests] = useState<ReverseRequest[]>([]);
  const [itemQuery, setItemQuery] = useState("");
  const [neededDate, setNeededDate] = useState(getTomorrowISO);
  const [maxBudget, setMaxBudget] = useState("1000");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reload = () => {
    setRequests(getReverseRequests());
  };

  useEffect(() => {
    const t = setTimeout(reload, 0);
    window.addEventListener("earnit-ecosystem-updated", reload);
    window.addEventListener("storage", reload);
    return () => {
      clearTimeout(t);
      window.removeEventListener("earnit-ecosystem-updated", reload);
      window.removeEventListener("storage", reload);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      showToast("Please sign in to post a reverse availability request.", "info");
      return;
    }
    if (itemQuery.trim().length < 3) {
      showToast("Describe what you need (e.g. Projector tomorrow).", "error");
      return;
    }

    setSubmitting(true);
    try {
      // Persist to backend API when Supabase tables exist
      await fetch("/api/reverse-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_query: itemQuery.trim(),
          needed_date: neededDate,
          max_budget_per_day: Number(maxBudget) || 1000,
          notes: notes.trim(),
          area: profile.area || "Koratla",
          lat: profile.lat ?? 18.8167,
          lng: profile.lng ?? 78.7167,
        }),
      }).catch(() => null);

      const created = createReverseRequest({
        customer: profile,
        itemQuery: itemQuery.trim(),
        neededDate,
        maxBudgetPerDay: Number(maxBudget) || 1000,
        notes: notes.trim(),
      });

      setItemQuery("");
      setNotes("");
      reload();
      showToast(
        created.matches.length > 0
          ? `Found ${created.matches.length} nearby owner(s) with matching items!`
          : "Request posted! Nearby Koratla owners can now respond.",
        "success"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const incomingPings = user
    ? requests.flatMap((req) =>
        req.matches
          .filter((m) => m.owner_id === user.id)
          .map((match) => ({ req, match }))
      )
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            Reverse Availability Search
          </h1>
          <p className="text-sm text-[#5C5558]">
            Post what you need — Rent tree matches nearby owners even if their item
            isn&apos;t listed publicly yet.
          </p>
        </div>
        <Link href="/search">
          <Button variant="outline" size="sm">
            <Search className="h-4 w-4" />
            Browse Public Feed
          </Button>
        </Link>
      </div>

      {/* Post Need Form */}
      <Card className="border-[#8B1E3F]/25">
        <CardContent className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#2B2B2B]">
            <Sparkles className="h-4 w-4 text-[#8B1E3F]" />
            Post What You Need
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="rev-query"
                className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
              >
                What item do you need? *
              </label>
              <Input
                id="rev-query"
                value={itemQuery}
                onChange={(e) => setItemQuery(e.target.value)}
                placeholder="e.g. Need a projector tomorrow, or bicycle for weekend"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="rev-date"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Needed Date *
                </label>
                <Input
                  id="rev-date"
                  type="date"
                  value={neededDate}
                  onChange={(e) => setNeededDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="rev-budget"
                  className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
                >
                  Max Budget / day (₹)
                </label>
                <Input
                  id="rev-budget"
                  type="number"
                  min={50}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="rev-notes"
                className="mb-1 block text-xs font-semibold text-[#2B2B2B]"
              >
                Details for nearby owners (optional)
              </label>
              <Textarea
                id="rev-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Timing, purpose, pickup or Ikshana Go delivery preference..."
                rows={2}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {["Projector", "Bicycle", "Camping Tent", "Car Inflator"].map(
                  (sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setItemQuery(`Need a ${sample} tomorrow`)}
                      className="rounded-full bg-[#FFE6EE] px-2.5 py-1 text-[11px] font-semibold text-[#8B1E3F] hover:bg-[#fbd4e1] cursor-pointer"
                    >
                      Try: {sample}
                    </button>
                  )
                )}
              </div>

              <Button type="submit" disabled={submitting}>
                <Search className="h-4 w-4" />
                {submitting ? "Searching owners..." : "Find Nearby Owners"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Owner Inbox for Incoming Reverse Pings */}
      {incomingPings.length > 0 && (
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#2B2B2B]">
            <BellRing className="h-4 w-4 text-[#F48FB1]" />
            Requests Matching Items You Own ({incomingPings.length})
          </h2>
          {incomingPings.map(({ req, match }) => (
            <Card key={match.id} className="border-[#F48FB1]/45 bg-[#FFE6EE]/40">
              <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#2B2B2B]">
                      {req.customer_name} needs: &ldquo;{req.item_query}&rdquo;
                    </span>
                    <Badge variant="amber">{match.status.replace("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#5C5558]">
                    Matched your item: <strong>{match.item_title}</strong> · Date:{" "}
                    {req.needed_date} · Budget: {formatRs(req.max_budget_per_day)}/day
                  </p>
                </div>

                {match.status === "pinged" || match.status === "matched" ? (
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        respondToReversePing(req.id, match.id, "owner_declined");
                        reload();
                        showToast("Declined request.", "info");
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        respondToReversePing(
                          req.id,
                          match.id,
                          "owner_accepted",
                          "Happy to rent this out!"
                        );
                        reload();
                        showToast("Accepted! Customer notified.", "success");
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept &amp; Share
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Active Reverse Requests & Matches */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#2B2B2B]">
          Recent Local Requests &amp; Owner Matches ({requests.length})
        </h2>

        {requests.length === 0 ? (
          <EmptyState
            title="No reverse availability requests yet"
            description="Need something specific tomorrow? Post a request above to discover nearby owners."
          />
        ) : (
          requests.map((req) => (
            <Card key={req.id}>
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#2B2B2B]">
                      {req.item_query}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5C5558]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#8B1E3F]" />
                        Needed: {req.needed_date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#8B1E3F]" />
                        {req.area}
                      </span>
                      <span className="font-semibold text-[#8B1E3F]">
                        Up to {formatRs(req.max_budget_per_day)}/day
                      </span>
                    </div>
                    {req.notes && (
                      <p className="mt-1.5 text-xs text-[#5C5558]">{req.notes}</p>
                    )}
                  </div>
                  <Badge
                    variant={
                      req.status === "fulfilled"
                        ? "solidGreen"
                        : req.matches.length > 0
                        ? "default"
                        : "neutral"
                    }
                  >
                    {req.matches.length} nearby{" "}
                    {req.matches.length === 1 ? "owner" : "owners"}
                  </Badge>
                </div>

                {req.matches.length > 0 ? (
                  <div className="space-y-2 border-t border-[#FFE6EE] pt-3">
                    {req.matches.map((match) => (
                      <div
                        key={match.id}
                        className="flex flex-col justify-between gap-2 rounded-2xl bg-[#FFF8FA] p-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-[#2B2B2B]">
                              {match.item_title}
                            </span>
                            {match.is_unlisted_inventory && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE6EE] px-2 py-0.5 text-[10px] font-bold text-[#8B1E3F]">
                                <EyeOff className="h-3 w-3" />
                                Private / Unlisted Item
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#5C5558]">
                            Owner: <strong>{match.owner_name}</strong> ·{" "}
                            {formatDistance(match.distance_km)} · Est.{" "}
                            <span className="font-semibold text-[#8B1E3F]">
                              {formatRs(match.suggested_price)}/day
                            </span>
                          </p>
                        </div>

                        <div className="shrink-0">
                          {match.status === "matched" ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                pingOwnerForReverseMatch(req.id, match.id);
                                reload();
                                showToast(
                                  `Pinged ${match.owner_name}! They will be notified.`,
                                  "success"
                                );
                              }}
                            >
                              <Send className="h-3.5 w-3.5" />
                              Ping Owner
                            </Button>
                          ) : match.status === "pinged" ? (
                            <Badge variant="amber">Ping sent · Waiting</Badge>
                          ) : match.status === "owner_accepted" ? (
                            <Badge variant="solidGreen">
                              Accepted · Ready to share
                            </Badge>
                          ) : (
                            <Badge variant="danger">Unavailable</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="border-t border-[#FFE6EE] pt-2.5 text-xs text-[#5C5558]">
                    No automatic inventory match yet — nearby Koratla owners
                    can still see and respond to your post.
                  </p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
