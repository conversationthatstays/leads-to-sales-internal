"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateLead } from "@/lib/actions/leads";
import type { Lead, LeadPriority, LeadSource, Product, Profile } from "@/types/database";
import { toast } from "sonner";
import { Pencil } from "lucide-react";

const CATEGORY_ORDER = [
  "Telecom Network Implementation",
  "IT and Network Infrastructure",
  "Managed Services",
  "Staffing and Resource Management",
  "Project Management & Professional Services",
  "Other / Custom Product or Service",
];

interface EditLeadDialogProps {
  lead: Lead;
  sources: LeadSource[];
  products: Product[];
  profiles: Profile[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function EditLeadDialog({
  lead,
  sources,
  products,
  profiles,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: EditLeadDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? controlledOnOpenChange! : setInternalOpen;

  const [pending, startTransition] = useTransition();

  // Form states initialized with lead data
  const [customerName, setCustomerName] = useState(lead.customer_name ?? "");
  const [companyName, setCompanyName] = useState(lead.company_name ?? "");
  const [designation, setDesignation] = useState(lead.designation ?? "");
  const [phone, setPhone] = useState(lead.phone ?? "");
  const [alternatePhone, setAlternatePhone] = useState(lead.alternate_phone ?? "");
  const [email, setEmail] = useState(lead.email ?? "");
  const [location, setLocation] = useState(lead.location ?? "");
  const [leadSourceId, setLeadSourceId] = useState(lead.lead_source_id ?? "");
  const [productId, setProductId] = useState(lead.product_id ?? "");
  const [customProductName, setCustomProductName] = useState(lead.custom_product_name ?? "");
  const [estimatedDealValue, setEstimatedDealValue] = useState(
    lead.estimated_deal_value !== null ? String(lead.estimated_deal_value) : ""
  );
  const [budget, setBudget] = useState(lead.budget !== null ? String(lead.budget) : "");
  const [priority, setPriority] = useState<LeadPriority>(lead.priority ?? "medium");
  const [assignedTo, setAssignedTo] = useState(lead.assigned_to ?? "");
  const [expectedClosingDate, setExpectedClosingDate] = useState(
    lead.expected_closing_date ? lead.expected_closing_date.slice(0, 10) : ""
  );
  const [requirement, setRequirement] = useState(lead.requirement ?? "");
  const [notes, setNotes] = useState(lead.notes ?? "");

  const groupedProducts = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const cat of CATEGORY_ORDER) {
      map.set(cat, []);
    }
    for (const p of products) {
      const cat = p.category && map.has(p.category) ? p.category : "Other / Custom Product or Service";
      map.get(cat)?.push(p);
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [products]);

  const isCustomProduct = useMemo(() => {
    const p = products.find((prod) => prod.id === productId);
    return (
      !!p &&
      (p.sku === "CUST-OTHER" ||
        p.name.toLowerCase().includes("other / custom") ||
        (p.category ?? "").toLowerCase().includes("other"))
    );
  }, [products, productId]);

  function handleReset() {
    setCustomerName(lead.customer_name ?? "");
    setCompanyName(lead.company_name ?? "");
    setDesignation(lead.designation ?? "");
    setPhone(lead.phone ?? "");
    setAlternatePhone(lead.alternate_phone ?? "");
    setEmail(lead.email ?? "");
    setLocation(lead.location ?? "");
    setLeadSourceId(lead.lead_source_id ?? "");
    setProductId(lead.product_id ?? "");
    setCustomProductName(lead.custom_product_name ?? "");
    setEstimatedDealValue(lead.estimated_deal_value !== null ? String(lead.estimated_deal_value) : "");
    setBudget(lead.budget !== null ? String(lead.budget) : "");
    setPriority(lead.priority ?? "medium");
    setAssignedTo(lead.assigned_to ?? "");
    setExpectedClosingDate(lead.expected_closing_date ? lead.expected_closing_date.slice(0, 10) : "");
    setRequirement(lead.requirement ?? "");
    setNotes(lead.notes ?? "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!customerName.trim()) {
      toast.error("Contact name is required");
      return;
    }

    if (isCustomProduct && !customProductName.trim()) {
      toast.error("Product / Service name is required for custom services");
      return;
    }

    startTransition(async () => {
      const patch: Record<string, unknown> = {
        customer_name: customerName.trim(),
        company_name: companyName.trim() || null,
        designation: designation.trim() || null,
        phone: phone.trim() || null,
        alternate_phone: alternatePhone.trim() || null,
        email: email.trim() || null,
        location: location.trim() || null,
        lead_source_id: leadSourceId || null,
        product_id: productId || null,
        custom_product_name: isCustomProduct ? customProductName.trim() || null : null,
        estimated_deal_value: estimatedDealValue ? Number(estimatedDealValue) : null,
        budget: budget ? Number(budget) : null,
        priority,
        assigned_to: assignedTo || null,
        expected_closing_date: expectedClosingDate || null,
        requirement: requirement.trim() || null,
        notes: notes.trim() || null,
      };

      const result = await updateLead(lead.id, patch);

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Lead updated successfully");
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (val) handleReset();
        setOpen(val);
      }}
    >
      {!isControlled && (
        trigger ? (
          <span onClick={() => setOpen(true)} className="inline-flex cursor-pointer">
            {trigger}
          </span>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
            <Pencil className="h-3.5 w-3.5" />
            Edit Lead
          </Button>
        )
      )}

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-4.5 w-4.5 text-primary" />
            Edit Lead — {lead.lead_code || lead.customer_name}
          </DialogTitle>
          <DialogDescription>
            Update contact info, deal value, requirements, and assignees.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="customer_name">
                Contact Name <span className="text-danger">*</span>
              </Label>
              <Input
                id="customer_name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                placeholder="e.g. Rajesh Kumar"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company_name">Company Name</Label>
              <Input
                id="company_name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Telecom Ltd"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="designation">Designation</Label>
              <Input
                id="designation"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. CTO / Director"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="alternate_phone">Alternate Phone</Label>
              <Input
                id="alternate_phone"
                value={alternatePhone}
                onChange={(e) => setAlternatePhone(e.target.value)}
                placeholder="+91 98765 00000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location">Location / City</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mumbai, Maharashtra"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Lead Source</Label>
              <Select value={leadSourceId} onValueChange={(val) => setLeadSourceId(val || "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select lead source" />
                </SelectTrigger>
                <SelectContent>
                  {sources.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Product / Service</Label>
              <Select value={productId} onValueChange={(val) => setProductId(val || "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select product or service" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {groupedProducts.map(([category, items]) => (
                    <SelectGroup key={category}>
                      <SelectLabel className="text-[11px] font-semibold text-primary px-2 py-1 uppercase tracking-wider">
                        {category}
                      </SelectLabel>
                      {items.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isCustomProduct && (
            <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
              <Label htmlFor="custom_product_name" className="text-xs font-semibold text-primary">
                Enter Product / Service Name <span className="text-danger">*</span>
              </Label>
              <Input
                id="custom_product_name"
                value={customProductName}
                onChange={(e) => setCustomProductName(e.target.value)}
                placeholder="Type custom service title..."
                required
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="estimated_deal_value">Estimated Value (₹)</Label>
              <Input
                id="estimated_deal_value"
                type="number"
                min="0"
                value={estimatedDealValue}
                onChange={(e) => setEstimatedDealValue(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget">Budget (₹)</Label>
              <Input
                id="budget"
                type="number"
                min="0"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(val) => setPriority(val as LeadPriority)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Select value={assignedTo} onValueChange={(val) => setAssignedTo(val || "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name} ({p.role.replace("_", " ")})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="expected_closing_date">Expected Closing Date</Label>
              <Input
                id="expected_closing_date"
                type="date"
                value={expectedClosingDate}
                onChange={(e) => setExpectedClosingDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="requirement">Requirement Details</Label>
            <Textarea
              id="requirement"
              rows={2}
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              placeholder="Describe client requirements, scope, deliverables..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Internal Notes</Label>
            <Textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal notes or context for the sales team..."
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving Changes…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
