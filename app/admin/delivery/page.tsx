"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Check,
  Clock,
  FileCheck2,
  IndianRupee,
  Lock,
  MessageSquareWarning,
  ShieldCheck,
  Truck,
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
import {
  adminUpdateAgentStatus,
  adminUpdateComplaint,
  getDeliveryAgents,
  getDeliveryComplaints,
  getDeliveryPricing,
  getDeliveryRequests,
  updateDeliveryPricing,
} from "@/lib/ecosystem";
import { formatRs } from "@/lib/format";
import {
  adminReviewPropertyVerification,
  getVerificationSubmissions,
} from "@/lib/properties-data";
import type {
  DeliveryAgent,
  DeliveryComplaint,
  DeliveryPricingConfig,
  DeliveryRequest,
  PropertyVerificationSubmission,
} from "@/types/database";

type AdminTab = "agents" | "deliveries" | "pricing" | "complaints" | "property_docs";

export default function AdminDeliveryPage() {
  const { profile, enterDemoAccount } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>("agents");
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryRequest[]>([]);
  const [complaints, setComplaints] = useState<DeliveryComplaint[]>([]);
  const [propVerifications, setPropVerifications] = useState<
    PropertyVerificationSubmission[]
  >([]);
  const [pricing, setPricing] = useState<DeliveryPricingConfig>(() =>
    getDeliveryPricing()
  );
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

  const isAdmin =
    profile?.role === "admin" || profile?.id === "demo-admin";

  const reload = useCallback(() => {
    setAgents(getDeliveryAgents());
    setDeliveries(getDeliveryRequests());
    setComplaints(getDeliveryComplaints());
    setPropVerifications(getVerificationSubmissions());
    setPricing(getDeliveryPricing());
  }, []);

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

  const handleEnterAdminDemo = () => {
    enterDemoAccount(
      {
        id: "demo-admin",
        full_name: "Rent tree Admin",
        phone: "+91 98480 00000",
        area: "Koratla HQ",
        lat: 18.8167,
        lng: 78.7167,
        is_verified: true,
        role: "admin",
        created_at: new Date().toISOString(),
      },
      "admin@earnit.demo"
    );
    showToast("Entered Admin Delivery Management view!", "success");
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg space-y-5 py-10 animate-fade-up">
        <EmptyState
          icon={<Lock className="h-7 w-7" />}
          title="Administrator Access Required"
          description="Only Rent tree administrators can approve delivery agents, modify delivery charges, and resolve complaints."
        />
        <Card className="border-[#8B1E3F]/25 bg-[#FFE6EE]/45">
          <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#2B2B2B]">
                Hackathon Demo: Admin Access
              </p>
              <p className="text-xs text-[#5C5558]">
                Switch to Demo Admin role to test agent approvals &amp; pricing.
              </p>
            </div>
            <Button size="sm" onClick={handleEnterAdminDemo}>
              <ShieldCheck className="h-4 w-4" />
              Enter Admin Mode
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const pendingAgentsCount = agents.filter(
    (a) => a.approval_status === "pending"
  ).length;
  const activeDeliveriesCount = deliveries.filter(
    (d) => d.stage !== "completed" && d.stage !== "cancelled"
  ).length;
  const openComplaintsCount = complaints.filter(
    (c) => c.status === "open"
  ).length;

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/delivery/pricing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pricing),
    }).catch(() => null);
    updateDeliveryPricing(pricing);
    showToast("Ikshana Go delivery charges updated!", "success");
    reload();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            Ikshana Go · Admin Management
          </h1>
          <p className="text-xs text-[#5C5558]">
            Approve partners, monitor live deliveries, adjust fees, and resolve
            complaints
          </p>
        </div>
        <Badge variant="solidGreen">Admin Role Active</Badge>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-[#5C5558]">
              Pending Agents
            </p>
            <p className="mt-1 text-2xl font-bold text-[#F48FB1]">
              {pendingAgentsCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-[#5C5558]">
              Active Deliveries
            </p>
            <p className="mt-1 text-2xl font-bold text-[#8B1E3F]">
              {activeDeliveriesCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-[#5C5558]">
              Total Deliveries
            </p>
            <p className="mt-1 text-2xl font-bold text-[#2B2B2B]">
              {deliveries.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-[#5C5558]">
              Open Complaints
            </p>
            <p className="mt-1 text-2xl font-bold text-[#DC2626]">
              {openComplaintsCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Admin Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#F48FB1]/40 bg-white p-1.5 sm:grid-cols-5">
        {(
          [
            { id: "agents", label: `Agents (${agents.length})` },
            { id: "deliveries", label: `Deliveries (${deliveries.length})` },
            { id: "pricing", label: "Delivery Charges" },
            { id: "complaints", label: `Complaints (${openComplaintsCount})` },
            {
              id: "property_docs",
              label: `Property Docs (${
                propVerifications.filter((v) => v.status === "pending").length
              })`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
              tab === item.id
                ? "bg-[#8B1E3F] text-white"
                : "text-[#5C5558] hover:text-[#2B2B2B]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Agents Tab */}
      {tab === "agents" && (
        <div className="space-y-3">
          {agents.map((agent) => (
            <Card key={agent.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-[#2B2B2B]">
                      {agent.full_name}
                    </span>
                    <Badge
                      variant={
                        agent.approval_status === "approved"
                          ? "default"
                          : agent.approval_status === "pending"
                          ? "amber"
                          : "danger"
                      }
                    >
                      {agent.approval_status}
                    </Badge>
                    <Badge variant="neutral">
                      {agent.availability_status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#5C5558]">
                    {agent.vehicle_type} · {agent.area} · Gov ID (
                    {agent.gov_id_type}):{" "}
                    <strong className="text-[#2B2B2B]">
                      {agent.gov_id_masked}
                    </strong>
                  </p>
                  <p className="text-xs text-[#5C5558]">
                    Areas: {agent.service_areas.join(", ")} · Completed:{" "}
                    {agent.completed_deliveries} · Earned:{" "}
                    {formatRs(agent.total_earnings)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {agent.approval_status === "pending" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          adminUpdateAgentStatus(agent.id, "rejected");
                          reload();
                          showToast(`Rejected ${agent.full_name}.`, "info");
                        }}
                      >
                        <X className="h-3.5 w-3.5 text-[#DC2626]" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          adminUpdateAgentStatus(agent.id, "approved");
                          reload();
                          showToast(`Approved ${agent.full_name}!`, "success");
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                    </>
                  )}

                  {agent.approval_status === "approved" && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        adminUpdateAgentStatus(agent.id, "suspended");
                        reload();
                        showToast(`Suspended ${agent.full_name}.`, "info");
                      }}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Suspend
                    </Button>
                  )}

                  {(agent.approval_status === "suspended" ||
                    agent.approval_status === "rejected") && (
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => {
                        adminUpdateAgentStatus(agent.id, "approved");
                        reload();
                        showToast(`Reactivated ${agent.full_name}!`, "success");
                      }}
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Approve / Reactivate
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Deliveries Monitor & History Tab */}
      {tab === "deliveries" && (
        <div className="space-y-3">
          {deliveries.length === 0 ? (
            <EmptyState
              icon={<Truck className="h-7 w-7" />}
              title="No delivery requests yet"
              description="Active and completed Ikshana Go deliveries will appear here."
            />
          ) : (
            deliveries.map((del) => (
              <Card key={del.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#2B2B2B]">
                        {del.item_summary}
                      </h3>
                      <p className="text-xs text-[#5C5558]">
                        {del.owner_name} ({del.pickup_area}) →{" "}
                        {del.customer_name} ({del.dropoff_address})
                      </p>
                      <p className="mt-0.5 text-xs text-[#5C5558]">
                        Agent:{" "}
                        <strong>
                          {del.assigned_agent?.full_name || "Searching..."}
                        </strong>{" "}
                        · {del.distance_km} km · Fee{" "}
                        <strong className="text-[#8B1E3F]">
                          {formatRs(del.delivery_fee)}
                        </strong>{" "}
                        (Agent payout {formatRs(del.agent_payout)})
                      </p>
                    </div>
                    <Badge
                      variant={
                        del.stage === "completed"
                          ? "solidGreen"
                          : del.stage === "cancelled"
                          ? "danger"
                          : "amber"
                      }
                    >
                      {del.stage.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <DeliveryTracker stage={del.stage} compact />
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Delivery Charges Tab */}
      {tab === "pricing" && (
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#2B2B2B]">
              <IndianRupee className="h-4 w-4 text-[#8B1E3F]" />
              Manage Ikshana Go Delivery Charges
            </h2>
            <form onSubmit={handleSavePricing} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2B2B2B]">
                    Base Fee (₹)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={pricing.base_fee}
                    onChange={(e) =>
                      setPricing({
                        ...pricing,
                        base_fee: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2B2B2B]">
                    Per-km Rate (₹/km)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={pricing.per_km_rate}
                    onChange={(e) =>
                      setPricing({
                        ...pricing,
                        per_km_rate: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2B2B2B]">
                    Minimum Delivery Charge (₹)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={pricing.min_fee}
                    onChange={(e) =>
                      setPricing({
                        ...pricing,
                        min_fee: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2B2B2B]">
                    Agent Payout Share (0.50 – 1.00)
                  </label>
                  <Input
                    type="number"
                    min={0.5}
                    max={1}
                    step={0.05}
                    value={pricing.agent_payout_ratio}
                    onChange={(e) =>
                      setPricing({
                        ...pricing,
                        agent_payout_ratio: Number(e.target.value) || 0.85,
                      })
                    }
                  />
                </div>
              </div>
              <Button type="submit">Save Delivery Charges</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Complaints Tab */}
      {tab === "complaints" && (
        <div className="space-y-3">
          {complaints.length === 0 ? (
            <EmptyState
              icon={<MessageSquareWarning className="h-7 w-7" />}
              title="No delivery complaints"
              description="All Ikshana Go deliveries are running smoothly."
            />
          ) : (
            complaints.map((comp) => (
              <Card key={comp.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-[#F48FB1]" />
                        <h3 className="text-sm font-bold text-[#2B2B2B]">
                          {comp.subject}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-[#5C5558]">
                        Reported by <strong>{comp.reporter_name}</strong> ·
                        Delivery ID: {comp.delivery_request_id}
                      </p>
                      <p className="mt-1.5 text-sm text-[#2B2B2B]">
                        {comp.description}
                      </p>
                    </div>
                    <Badge
                      variant={
                        comp.status === "open"
                          ? "danger"
                          : comp.status === "resolved"
                          ? "default"
                          : "neutral"
                      }
                    >
                      {comp.status}
                    </Badge>
                  </div>

                  {comp.status === "open" ? (
                    <div className="flex flex-col gap-2 border-t border-[#FFE6EE] pt-3 sm:flex-row">
                      <Input
                        value={adminNotes[comp.id] || ""}
                        onChange={(e) =>
                          setAdminNotes((prev) => ({
                            ...prev,
                            [comp.id]: e.target.value,
                          }))
                        }
                        placeholder="Resolution note..."
                      />
                      <div className="flex gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            adminUpdateComplaint(
                              comp.id,
                              "dismissed",
                              adminNotes[comp.id] || "Dismissed by admin"
                            );
                            reload();
                            showToast("Complaint dismissed.", "info");
                          }}
                        >
                          Dismiss
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            adminUpdateComplaint(
                              comp.id,
                              "resolved",
                              adminNotes[comp.id] || "Resolved by admin"
                            );
                            reload();
                            showToast("Complaint resolved!", "success");
                          }}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Mark Resolved
                        </Button>
                      </div>
                    </div>
                  ) : (
                    comp.admin_note && (
                      <p className="rounded-xl bg-gray-50 px-3 py-2 text-xs text-[#5C5558]">
                        <strong>Admin note:</strong> {comp.admin_note}
                      </p>
                    )
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Property Document Verification Tab */}
      {tab === "property_docs" && (
        <div className="space-y-3">
          {propVerifications.length === 0 ? (
            <EmptyState
              icon={<FileCheck2 className="h-7 w-7" />}
              title="No property verification requests"
              description="Submitted ownership documents, sale deeds, ECs, and land records appear here for review."
            />
          ) : (
            propVerifications.map((sub) => (
              <Card key={sub.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#2B2B2B]">
                        {sub.property_title}
                      </h3>
                      <p className="text-xs text-[#5C5558]">
                        Owner: <strong>{sub.owner_name}</strong> · Submitted{" "}
                        {sub.documents.length} private document(s)
                      </p>
                    </div>
                    <Badge
                      variant={
                        sub.status === "approved"
                          ? "solidGreen"
                          : sub.status === "rejected"
                          ? "danger"
                          : "amber"
                      }
                    >
                      {sub.status.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  <div className="rounded-2xl bg-[#FFF8FA] p-3 text-xs space-y-1">
                    {sub.documents.map((doc, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-[#2B2B2B]"
                      >
                        <span>
                          • <strong>{doc.label}</strong> ({doc.file_name})
                        </span>
                        <span className="font-mono text-[11px] text-[#8B1E3F]">
                          {doc.reference_masked}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={adminNotes[sub.id] || ""}
                      onChange={(e) =>
                        setAdminNotes((prev) => ({
                          ...prev,
                          [sub.id]: e.target.value,
                        }))
                      }
                      placeholder="Verification review note (optional for approve, required for request docs)..."
                    />
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const note =
                            adminNotes[sub.id] ||
                            "Please upload clear EC and latest Property Tax Receipt.";
                          await fetch("/api/properties/verify", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              submission_id: sub.id,
                              property_id: sub.property_id,
                              decision: "more_docs_requested",
                              admin_note: note,
                            }),
                          }).catch(() => null);
                          adminReviewPropertyVerification(
                            sub.id,
                            "more_docs_requested",
                            note
                          );
                          reload();
                          showToast("Requested additional documents.", "info");
                        }}
                      >
                        Request Docs
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={async () => {
                          const note =
                            adminNotes[sub.id] || "Documents could not be verified.";
                          await fetch("/api/properties/verify", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              submission_id: sub.id,
                              property_id: sub.property_id,
                              decision: "rejected",
                              admin_note: note,
                            }),
                          }).catch(() => null);
                          adminReviewPropertyVerification(
                            sub.id,
                            "rejected",
                            note
                          );
                          reload();
                          showToast("Verification rejected.", "info");
                        }}
                      >
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={async () => {
                          const note =
                            adminNotes[sub.id] || "All ownership documents verified.";
                          await fetch("/api/properties/verify", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              submission_id: sub.id,
                              property_id: sub.property_id,
                              decision: "approved",
                              admin_note: note,
                            }),
                          }).catch(() => null);
                          adminReviewPropertyVerification(
                            sub.id,
                            "approved",
                            note
                          );
                          reload();
                          showToast(
                            "Property approved! Verified badge is now live.",
                            "success"
                          );
                        }}
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Approve &amp; Verify
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
