"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Camera,
  Check,
  Clock,
  IndianRupee,
  MapPin,
  Navigation,
  PackageCheck,
  Power,
  ShieldAlert,
  Star,
  Truck,
  UserPlus,
  X,
} from "lucide-react";
import { DeliveryTracker } from "@/components/DeliveryTracker";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { FALLBACK_LISTING_IMAGE } from "@/lib/constants";
import {
  agentAcceptDelivery,
  agentRejectDelivery,
  getAgentByUserId,
  getDeliveryAgents,
  getDeliveryRequests,
  toggleAgentAvailability,
  updateDeliveryStage,
} from "@/lib/ecosystem";
import { formatRs } from "@/lib/format";
import type { DeliveryAgent, DeliveryRequest } from "@/types/database";

export default function DeliveryAgentDashboardPage() {
  const { user, enterDemoAccount } = useAuth();
  const { showToast } = useToast();

  const [agent, setAgent] = useState<DeliveryAgent | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryRequest[]>([]);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [proofPhotos, setProofPhotos] = useState<Record<string, string>>({});

  const reload = useCallback(() => {
    const allAgents = getDeliveryAgents();
    const matched = user ? getAgentByUserId(user.id) : undefined;
    setAgent(matched ?? null);
    setDeliveries(getDeliveryRequests());
    void allAgents;
  }, [user]);

  useEffect(() => {
    const t = setTimeout(reload, 0);
    window.addEventListener("earnit-ecosystem-updated", reload);
    window.addEventListener("storage", reload);
    return () => {
      clearTimeout(t);
      window.removeEventListener("earnit-ecosystem-updated", reload);
      window.removeEventListener("storage", reload);
    };
  }, [reload]);

  const handleSwitchDemoAgent = () => {
    const vikram = getDeliveryAgents().find((a) => a.id === "agent-vikram");
    if (!vikram) return;
    enterDemoAccount(
      {
        id: vikram.user_id,
        full_name: vikram.full_name,
        phone: vikram.phone,
        area: vikram.area,
        lat: vikram.lat,
        lng: vikram.lng,
        is_verified: true,
        role: "agent",
        created_at: vikram.created_at,
      },
      vikram.email
    );
    showToast("Entered Ikshana Go as Vikram Nayak (Approved Agent)!", "success");
  };

  const handleProofUpload = (
    requestId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProofPhotos((prev) => ({
        ...prev,
        [requestId]: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  };

  if (!agent) {
    return (
      <div className="mx-auto max-w-xl space-y-5 py-6 animate-fade-up">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8B1E3F] text-white">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-[#2B2B2B]">
              Ikshana Go · Delivery Hub
            </h1>
            <p className="text-xs text-[#5C5558]">
              Earn per local delivery across Koratla neighborhoods
            </p>
          </div>
        </div>

        <EmptyState
          icon={<Truck className="h-7 w-7" />}
          title="Register as an Ikshana Go Delivery Partner"
          description="Apply with your vehicle and Government ID, get Admin approval, and start accepting nearby rental pickups."
          ctaLabel="Register as Delivery Agent"
          ctaHref="/delivery/register"
        />

        <Card className="border-[#8B1E3F]/25 bg-[#FFE6EE]/45">
          <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">
                Hackathon Demo: Instant Agent View
              </p>
              <p className="text-xs text-[#5C5558]">
                Test accepting deliveries &amp; OTP completion as approved agent
                Vikram Nayak.
              </p>
            </div>
            <Button size="sm" onClick={handleSwitchDemoAgent}>
              <UserPlus className="h-4 w-4" />
              Enter as Demo Agent
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const nearbyRequests = deliveries.filter(
    (d) =>
      (d.stage === "delivery_requested" || d.stage === "finding_agents") &&
      !d.assigned_agent_id &&
      !d.rejected_agent_ids.includes(agent.id)
  );

  const activeDeliveries = deliveries.filter(
    (d) =>
      d.assigned_agent_id === agent.id &&
      d.stage !== "completed" &&
      d.stage !== "cancelled"
  );

  const completedDeliveries = deliveries.filter(
    (d) => d.assigned_agent_id === agent.id && d.stage === "completed"
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10 animate-fade-up">
      {/* Header & Availability Toggle */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <img
              src={agent.photo_url || FALLBACK_LISTING_IMAGE}
              alt={agent.full_name}
              className="h-12 w-12 rounded-2xl object-cover"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-[#2B2B2B]">
                  {agent.full_name}
                </h1>
                {agent.approval_status === "approved" ? (
                  <Badge variant="default">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Approved Partner
                  </Badge>
                ) : agent.approval_status === "pending" ? (
                  <Badge variant="amber">
                    <Clock className="h-3.5 w-3.5" />
                    Pending Admin Approval
                  </Badge>
                ) : (
                  <Badge variant="danger">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {agent.approval_status}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#5C5558]">
                {agent.vehicle_type} · {agent.area} · ID {agent.gov_id_masked}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={
              agent.availability_status === "available" ? "default" : "outline"
            }
            disabled={agent.approval_status !== "approved"}
            onClick={() => {
              toggleAgentAvailability(agent.id);
              reload();
              showToast(
                agent.availability_status === "available"
                  ? "You are now Unavailable"
                  : "You are now Available for nearby deliveries!",
                "info"
              );
            }}
          >
            <Power className="h-4 w-4" />
            {agent.availability_status === "available"
              ? "Available"
              : "Unavailable"}
          </Button>
        </CardContent>
      </Card>

      {agent.approval_status !== "approved" && (
        <div className="rounded-2xl border border-[#F48FB1]/45 bg-[#FFE6EE] p-4 text-xs font-medium text-[#8B1E3F]">
          Your Ikshana Go application is currently{" "}
          <strong>{agent.approval_status}</strong>. An administrator must approve
          your account in{" "}
          <Link href="/admin/delivery" className="font-bold underline">
            Admin Delivery Management
          </Link>{" "}
          before you can accept delivery requests.
        </div>
      )}

      {/* Earnings & Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-[#8B1E3F]/20 bg-[#FFE6EE]/45">
          <CardContent className="p-4">
            <div className="flex items-center gap-1 text-xs font-semibold text-[#8B1E3F]">
              <IndianRupee className="h-3.5 w-3.5" />
              Total Earnings
            </div>
            <p className="mt-1 text-xl font-bold text-[#2B2B2B]">
              {formatRs(agent.total_earnings)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1 text-xs font-semibold text-[#5C5558]">
              <PackageCheck className="h-3.5 w-3.5 text-[#8B1E3F]" />
              Completed
            </div>
            <p className="mt-1 text-xl font-bold text-[#2B2B2B]">
              {agent.completed_deliveries}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1 text-xs font-semibold text-[#5C5558]">
              <Star className="h-3.5 w-3.5 text-[#F48FB1]" />
              Rating
            </div>
            <p className="mt-1 text-xl font-bold text-[#2B2B2B]">
              {agent.rating.toFixed(1)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active Deliveries */}
      {activeDeliveries.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-bold text-[#2B2B2B]">
            Active Deliveries ({activeDeliveries.length})
          </h2>

          {activeDeliveries.map((req) => (
            <Card key={req.id} className="border-[#8B1E3F]/30">
              <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#2B2B2B]">
                      {req.item_summary}
                    </h3>
                    <p className="text-xs text-[#5C5558]">
                      Pickup: <strong>{req.pickup_area}</strong> ({req.owner_name}
                      ) → Drop-off: <strong>{req.dropoff_address}</strong>
                      {req.dropoff_landmark ? ` (${req.dropoff_landmark})` : ""}
                    </p>
                    <p className="mt-1 text-xs text-[#5C5558]">
                      Customer: {req.customer_name} ({req.customer_phone_masked}) ·{" "}
                      {req.distance_km} km
                    </p>
                  </div>

                  <span className="rounded-xl bg-[#FFE6EE] px-3 py-1.5 text-sm font-bold text-[#8B1E3F]">
                    Earn {formatRs(req.agent_payout)}
                  </span>
                </div>

                <DeliveryTracker stage={req.stage} />

                {/* Stage Action Controls */}
                {(req.stage === "agent_accepted" ||
                  req.stage === "owner_notified") && (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-[#FFE6EE] px-3 py-2 text-xs text-[#8B1E3F]">
                      {req.owner_handover_confirmed
                        ? "Owner confirmed item handover! Tap below once collected."
                        : "Owner notified. Collect the item from owner and confirm."}
                    </div>
                    <Button
                      className="w-full"
                      onClick={() => {
                        const res = updateDeliveryStage(
                          req.id,
                          "item_collected"
                        );
                        if (!res.ok) showToast(res.error!, "error");
                        else
                          showToast("Marked: Item collected from owner!", "success");
                        reload();
                      }}
                    >
                      <PackageCheck className="h-4 w-4" />
                      Confirm Item Collected
                    </Button>
                  </div>
                )}

                {req.stage === "item_collected" && (
                  <Button
                    className="w-full"
                    onClick={() => {
                      updateDeliveryStage(req.id, "in_transit");
                      showToast("Marked: Item in transit!", "success");
                      reload();
                    }}
                  >
                    <Navigation className="h-4 w-4" />
                    Start Transit to Customer
                  </Button>
                )}

                {req.stage === "in_transit" && (
                  <Button
                    className="w-full"
                    variant="accent"
                    onClick={() => {
                      updateDeliveryStage(req.id, "reached_customer");
                      showToast(
                        "Marked: Reached customer! Ask for their 4-digit OTP.",
                        "info"
                      );
                      reload();
                    }}
                  >
                    <MapPin className="h-4 w-4" />
                    Mark Reached Customer
                  </Button>
                )}

                {req.stage === "reached_customer" && (
                  <div className="space-y-3 rounded-2xl border border-[#8B1E3F]/25 bg-[#FFE6EE]/45 p-4">
                    <p className="text-xs font-bold text-[#8B1E3F]">
                      Step 8 &amp; 9: Verify Customer OTP &amp; Capture Delivery
                      Proof Photo
                    </p>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#2B2B2B]">
                          4-Digit Customer OTP *
                        </label>
                        <Input
                          value={otpInputs[req.id] || ""}
                          onChange={(e) =>
                            setOtpInputs((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          placeholder="Enter 4-digit OTP"
                          maxLength={4}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#2B2B2B]">
                          Delivery Proof Photo *
                        </label>
                        <label className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#F48FB1]/40 bg-white px-3 text-xs font-semibold text-[#8B1E3F] hover:bg-gray-50">
                          <Camera className="h-4 w-4" />
                          {proofPhotos[req.id]
                            ? "Proof Photo Ready ✓"
                            : "Take / Upload Photo"}
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => handleProofUpload(req.id, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <Button
                      className="w-full"
                      onClick={() => {
                        const res = updateDeliveryStage(req.id, "otp_verified", {
                          otpInput: otpInputs[req.id] || "",
                          proofPhotoUrl: proofPhotos[req.id],
                        });
                        if (!res.ok) {
                          showToast(res.error!, "error");
                          return;
                        }
                        showToast(
                          `OTP verified & delivery completed! Earned ${formatRs(
                            req.agent_payout
                          )}.`,
                          "success"
                        );
                        reload();
                      }}
                    >
                      <Check className="h-4 w-4" />
                      Verify OTP &amp; Complete Delivery
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Nearby Available Delivery Requests */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#2B2B2B]">
          Nearby Delivery Requests ({nearbyRequests.length})
        </h2>

        {nearbyRequests.length === 0 ? (
          <EmptyState
            title="No pending delivery requests nearby"
            description="When customers choose Request a Delivery Agent at checkout, jobs appear here immediately."
          />
        ) : (
          nearbyRequests.map((req) => (
            <Card key={req.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#2B2B2B]">
                      {req.item_summary}
                    </h3>
                    <p className="mt-1 text-xs text-[#5C5558]">
                      <strong>Pickup:</strong> {req.pickup_area}
                    </p>
                    <p className="text-xs text-[#5C5558]">
                      <strong>Drop-off:</strong> {req.dropoff_address}
                      {req.dropoff_landmark ? ` (${req.dropoff_landmark})` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold text-[#8B1E3F]">
                      {formatRs(req.agent_payout)}
                    </span>
                    <p className="text-xs text-[#5C5558]">
                      {req.distance_km} km est.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    onClick={() => {
                      agentRejectDelivery(req.id, agent.id);
                      reload();
                      showToast("Request skipped.", "info");
                    }}
                  >
                    <X className="h-4 w-4 text-[#DC2626]" />
                    Reject
                  </Button>
                  <Button
                    disabled={
                      agent.approval_status !== "approved" ||
                      agent.availability_status !== "available"
                    }
                    onClick={() => {
                      const res = agentAcceptDelivery(req.id, agent.id);
                      if (!res.ok) {
                        showToast(res.error!, "error");
                        return;
                      }
                      showToast(
                        "Delivery accepted! Owner has been notified for pickup.",
                        "success"
                      );
                      reload();
                    }}
                  >
                    <Check className="h-4 w-4" />
                    Accept Job
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Completed Deliveries */}
      {completedDeliveries.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-bold text-[#2B2B2B]">
            Completed Deliveries ({completedDeliveries.length})
          </h2>
          {completedDeliveries.map((req) => (
            <Card key={req.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-bold text-[#2B2B2B]">
                    {req.item_summary}
                  </p>
                  <p className="text-xs text-[#5C5558]">
                    {req.pickup_area} → {req.dropoff_address} ({req.distance_km}{" "}
                    km)
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-[#8B1E3F]">
                    +{formatRs(req.agent_payout)}
                  </span>
                  <p className="text-[11px] text-[#5C5558]">Completed</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
