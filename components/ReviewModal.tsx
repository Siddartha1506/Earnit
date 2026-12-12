"use client";

import { useState } from "react";
import { Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { addDemoReview } from "@/lib/demo-data";

interface ReviewModalProps {
  open: boolean;
  bookingItemId: string;
  revieweeId: string;
  listingTitle: string;
  ownerName: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ReviewModal({
  open,
  bookingItemId,
  revieweeId,
  listingTitle,
  ownerName,
  onClose,
  onSubmitted,
}: ReviewModalProps) {
  const { profile, isDemoMode } = useAuth();
  const { showToast } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (isDemoMode || bookingItemId.startsWith("demo-")) {
        addDemoReview(
          bookingItemId,
          profile || {
            id: "demo-user-suresh",
            full_name: "Suresh Reddy",
            phone: null,
            area: "Gandhi Nagar, Koratla",
            lat: 18.8154,
            lng: 78.7142,
            is_verified: true,
            created_at: new Date().toISOString(),
          },
          revieweeId,
          rating,
          comment.trim()
        );
        showToast("Thanks for reviewing your neighbor!", "success");
        onSubmitted();
        onClose();
        return;
      }

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_item_id: bookingItemId,
          reviewee_id: revieweeId,
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit review");
      }
      showToast("Thanks for reviewing your neighbor!", "success");
      onSubmitted();
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to submit review",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl animate-fade-up">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="review-modal-title"
              className="text-lg font-bold text-[#2B2B2B]"
            >
              Rate your experience
            </h2>
            <p className="text-xs text-[#5C5558]">
              {listingTitle} · Owner: {ownerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="rounded-xl p-1 text-gray-400 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5C5558]">
              Tap to rate (1 to 5 stars)
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  className="rounded-xl p-2 transition-transform hover:scale-110 cursor-pointer"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= rating
                        ? "fill-[#8B1E3F] text-[#8B1E3F]"
                        : "text-[#F48FB1]/50"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="mb-1.5 block text-xs font-semibold text-[#2B2B2B]"
            >
              Share feedback for other neighbors
            </label>
            <Textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Was pickup smooth? Was the item or service great?"
              rows={3}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Submitting review..." : "Submit Review"}
          </Button>
        </form>
      </div>
    </div>
  );
}
