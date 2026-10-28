"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useQuickAddStore } from "@/hooks/use-quick-add-store";
import { createLead, checkDuplicateLead } from "@/lib/actions/leads";
import { createCustomer } from "@/lib/actions/customers";
import { createTask } from "@/lib/actions/tasks";
import { createOpportunity } from "@/lib/actions/opportunities";
import type { LeadSource, PipelineStage, Product, Profile } from "@/types/database";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

const TITLES: Record<string, string> = {
  lead: "New Lead",
  customer: "New Customer",
  task: "New Task",
  opportunity: "New Opportunity",
  quotation: "New Quotation",
};

const CATEGORY_ORDER = [
  "Telecom Network Implementation",
  "IT and Network Infrastructure",
  "Managed Services",
  "Staffing and Resource Management",
  "Project Management & Professional Services",
  "Other / Custom Product or Service",
];

export function QuickAddDialog({
  sources, stages, products, profiles,
}: {
  sources: LeadSource[];
  stages: PipelineStage[];
  products: Product[];
  profiles: Profile[];
}) {
  const { type, close } = useQuickAddStore();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [selectedLeadProductId, setSelectedLeadProductId] = useState<string>("");
  const [selectedOppProductId, setSelectedOppProductId] = useState<string>("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset transient warning and custom inputs when switching type
    setDuplicateWarning(null);
    setSelectedLeadProductId("");
    setSelectedOppProductId("");
  }, [type]);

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

  const isLeadCustomProduct = useMemo(() => {
    const p = products.find((prod) => prod.id === selectedLeadProductId);
    return !!p && (p.sku === "CUST-OTHER" || p.name.toLowerCase().includes("other / custom") || (p.category ?? "").toLowerCase().includes("other"));
  }, [products, selectedLeadProductId]);

  const isOppCustomProduct = useMemo(() => {
    const p = products.find((prod) => prod.id === selectedOppProductId);
    return !!p && (p.sku === "CUST-OTHER" || p.name.toLowerCase().includes("other / custom") || (p.category ?? "").toLowerCase().includes("other"));
  }, [products, selectedOppProductId]);

  if (!type) return null;

  async function handleLeadSubmit(formData: FormData) {
    const phone = String(formData.get("phone") ?? "");
    const email = String(formData.get("email") ?? "");
    const company = String(formData.get("company_name") ?? "");
    const productId = selectedLeadProductId || String(formData.get("product_id") ?? "") || undefined;
    const customProductName = String(formData.get("custom_product_name") ?? "").trim() || undefined;

    if (isLeadCustomProduct && !customProductName) {
      toast.error("Enter Product / Service Name is required for custom services");
      return;
    }

    const dup = await checkDuplicateLead(phone, email, company);
    if (dup.hasDuplicate && !duplicateWarning) {
      setDuplicateWarning(
        `Possible duplicate: ${dup.matches.map((m) => m.customer_name).join(", ")}. Submit again to create anyway.`
      );
      return;
    }

    startTransition(async () => {
      const result = await createLead({
        customer_name: String(formData.get("customer_name") ?? ""),
        company_name: company || undefined,
        phone: phone || undefined,
        email: email || undefined,
        location: String(formData.get("location") ?? "") || undefined,
        lead_source_id: String(formData.get("lead_source_id") ?? "") || undefined,
        product_id: productId,
        custom_product_name: customProductName,
        requirement: String(formData.get("requirement") ?? "") || undefined,
        estimated_deal_value: Number(formData.get("estimated_deal_value") ?? 0) || undefined,
        priority: (String(formData.get("priority") ?? "medium")) as "low" | "medium" | "high" | "urgent",
        assigned_to: String(formData.get("assigned_to") ?? "") || undefined,
        stage_id: stages.find((s) => s.key === "new")?.id,
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Lead created");
        close();
        router.push(`/leads/${result.data!.id}`);
      }
    });
  }

  async function handleCustomerSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createCustomer({
        company_name: String(formData.get("company_name") ?? ""),
        primary_contact_name: String(formData.get("primary_contact_name") ?? ""),
        phone: String(formData.get("phone") ?? "") || undefined,
        email: String(formData.get("email") ?? "") || undefined,
        location: String(formData.get("location") ?? "") || undefined,
      });
      if (result.error) toast.error(result.error);
      else {
        toast.success("Customer created");
        close();
        router.push(`/customers/${result.data!.id}`);
      }
    });
  }

  async function handleTaskSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createTask({
        title: String(formData.get("title") ?? ""),
        assigned_to: String(formData.get("assigned_to") ?? "") || undefined,
        priority: (String(formData.get("priority") ?? "medium")) as "low" | "medium" | "high" | "urgent",
        due_date: String(formData.get("due_date") ?? "") || undefined,
        notes: String(formData.get("notes") ?? "") || undefined,
      });
      if (result.error) toast.error(result.error);
      else {
        toast.success("Task created");
        close();
        router.push("/tasks");
      }
    });
  }

  async function handleOpportunitySubmit(formData: FormData) {
    const productId = selectedOppProductId || String(formData.get("product_id") ?? "") || undefined;
    const customProductName = String(formData.get("custom_product_name") ?? "").trim() || undefined;

    if (isOppCustomProduct && !customProductName) {
      toast.error("Enter Product / Service Name is required for custom services");
      return;
    }

    startTransition(async () => {
      const result = await createOpportunity({
        deal_name: String(formData.get("deal_name") ?? ""),
        expected_value: Number(formData.get("expected_value") ?? 0),
        product_id: productId,
        custom_product_name: customProductName,
        salesperson_id: String(formData.get("salesperson_id") ?? "") || undefined,
        expected_closing_date: String(formData.get("expected_closing_date") ?? "") || undefined,
      });
      if (result.error) toast.error(result.error);
      else {
        toast.success("Opportunity created");
        close();
        router.push("/opportunities");
      }
    });
  }

  return (
    <Dialog open={!!type} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{TITLES[type]}</DialogTitle>
        </DialogHeader>

        {duplicateWarning && (
          <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-warning" />
            <span>{duplicateWarning}</span>
          </div>
        )}

        {type === "lead" && (
          <form action={handleLeadSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Customer name" name="customer_name" required />
              <Field label="Company" name="company_name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone" name="phone" />
              <Field label="Email" name="email" type="email" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Location" name="location" />
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select name="priority" defaultValue="medium">
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Lead source</Label>
                <Select name="lead_source_id">
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select source" /></SelectTrigger>
                  <SelectContent>
                    {sources.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Product / service</Label>
                <Select
                  name="product_id"
                  value={selectedLeadProductId}
                  onValueChange={(val) => setSelectedLeadProductId(val ?? "")}
                >
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select product / service" /></SelectTrigger>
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

            {isLeadCustomProduct && (
              <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <Label htmlFor="custom_product_name" className="text-xs font-semibold text-primary">
                  Enter Product / Service Name <span className="text-danger">*</span>
                </Label>
                <Input
                  id="custom_product_name"
                  name="custom_product_name"
                  placeholder="Type your required product or service..."
                  required
                  autoFocus
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label="Estimated value (₹)" name="estimated_deal_value" type="number" />
              <div className="space-y-1.5">
                <Label>Assign to</Label>
                <Select name="assigned_to">
                  <SelectTrigger className="w-full"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Requirement</Label>
              <Textarea name="requirement" rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Lead"}</Button>
            </DialogFooter>
          </form>
        )}

        {type === "customer" && (
          <form action={handleCustomerSubmit} className="space-y-3">
            <Field label="Company name" name="company_name" required />
            <Field label="Primary contact" name="primary_contact_name" required />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone" name="phone" />
              <Field label="Email" name="email" type="email" />
            </div>
            <Field label="Location" name="location" />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Customer"}</Button>
            </DialogFooter>
          </form>
        )}

        {type === "task" && (
          <form action={handleTaskSubmit} className="space-y-3">
            <Field label="Task title" name="title" required />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Assign to</Label>
                <Select name="assigned_to">
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select user" /></SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select name="priority" defaultValue="medium">
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Field label="Due date" name="due_date" type="datetime-local" />
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea name="notes" rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Task"}</Button>
            </DialogFooter>
          </form>
        )}

        {type === "opportunity" && (
          <form action={handleOpportunitySubmit} className="space-y-3">
            <Field label="Deal name" name="deal_name" required />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Expected value (₹)" name="expected_value" type="number" />
              <Field label="Expected closing" name="expected_closing_date" type="date" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Product / Service</Label>
                <Select
                  name="product_id"
                  value={selectedOppProductId}
                  onValueChange={(val) => setSelectedOppProductId(val ?? "")}
                >
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select product / service" /></SelectTrigger>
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
              <div className="space-y-1.5">
                <Label>Salesperson</Label>
                <Select name="salesperson_id">
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select user" /></SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isOppCustomProduct && (
              <div className="space-y-1.5 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <Label htmlFor="opp_custom_product_name" className="text-xs font-semibold text-primary">
                  Enter Product / Service Name <span className="text-danger">*</span>
                </Label>
                <Input
                  id="opp_custom_product_name"
                  name="custom_product_name"
                  placeholder="Type your required product or service..."
                  required
                  autoFocus
                />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Opportunity"}</Button>
            </DialogFooter>
          </form>
        )}

        {type === "quotation" && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Quotations need line items, so they open in the full builder.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button onClick={() => { close(); router.push("/quotations/new"); }}>Open Quotation Builder</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label, name, type = "text", required = false,
}: { label: string; name: string; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}{required && <span className="text-danger"> *</span>}</Label>
      <Input id={name} name={name} type={type} required={required} />
    </div>
  );
}
