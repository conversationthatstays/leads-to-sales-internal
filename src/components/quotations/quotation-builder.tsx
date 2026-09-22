"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { createQuotation, type QuotationLineItemInput } from "@/lib/actions/quotations";
import type { Lead, Product } from "@/types/database";
import { formatInrFull } from "@/lib/format";
import { toast } from "sonner";

let itemKeyCounter = 0;

export function QuotationBuilder({ leads, products }: { leads: Lead[]; products: Product[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [leadId, setLeadId] = useState<string>("");
  const [contactPerson, setContactPerson] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [validityDate, setValidityDate] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("50% advance, 50% on delivery");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<(QuotationLineItemInput & { key: number })[]>([
    { key: itemKeyCounter++, description: "", quantity: 1, unit_rate: 0, discount_percent: 0, tax_percent: 18 },
  ]);

  function addItem() {
    setItems((prev) => [...prev, { key: itemKeyCounter++, description: "", quantity: 1, unit_rate: 0, discount_percent: 0, tax_percent: 18 }]);
  }

  function removeItem(key: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.key !== key) : prev));
  }

  function updateItem(key: number, patch: Partial<QuotationLineItemInput>) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  function applyProduct(key: number, productId: string) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    updateItem(key, { product_id: product.id, description: product.name, unit_rate: product.unit_rate, tax_percent: product.tax_rate });
  }

  const totals = useMemo(() => {
    let subtotal = 0, discount = 0, tax = 0;
    for (const item of items) {
      const gross = item.quantity * item.unit_rate;
      const d = gross * (item.discount_percent / 100);
      const taxable = gross - d;
      const t = taxable * (item.tax_percent / 100);
      subtotal += gross;
      discount += d;
      tax += t;
    }
    return { subtotal, discount, tax, grandTotal: subtotal - discount + tax };
  }, [items]);

  function handleSelectLead(id: string) {
    setLeadId(id);
    const lead = leads.find((l) => l.id === id);
    if (lead) {
      setContactPerson(lead.customer_name);
      setBillingAddress([lead.company_name, lead.location].filter(Boolean).join(", "));
    }
  }

  function handleSubmit() {
    const validItems = items.filter((i) => i.description.trim());
    if (validItems.length === 0) {
      toast.error("Add at least one line item with a description.");
      return;
    }
    startTransition(async () => {
      const result = await createQuotation({
        lead_id: leadId || undefined,
        contact_person: contactPerson || undefined,
        billing_address: billingAddress || undefined,
        validity_date: validityDate || undefined,
        payment_terms: paymentTerms || undefined,
        notes: notes || undefined,
        items: validItems.map(({ ...rest }) => rest),
      });
      if (result.error) toast.error(result.error);
      else {
        toast.success("Quotation created");
        router.push(`/quotations/${result.data!.id}`);
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle className="text-base">Customer Details</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Lead (optional)</Label>
            <Select value={leadId} onValueChange={(v) => handleSelectLead(v ?? "")}>
              <SelectTrigger><SelectValue placeholder="Link to a lead" /></SelectTrigger>
              <SelectContent>
                {leads.map((l) => <SelectItem key={l.id} value={l.id}>{l.customer_name} — {l.company_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Contact person</Label>
            <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Billing address</Label>
            <Textarea rows={2} value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Validity date</Label>
            <Input type="date" value={validityDate} onChange={(e) => setValidityDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Payment terms</Label>
            <Input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Line Items</CardTitle>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={addItem}><Plus className="h-3.5 w-3.5" /> Add item</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.map((item) => (
            <div key={item.key} className="rounded-lg border border-border p-3 space-y-2.5">
              <div className="flex items-center gap-2">
                <Select value={item.product_id ?? ""} onValueChange={(v) => v && applyProduct(item.key, v)}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="Pick a product (optional)" /></SelectTrigger>
                  <SelectContent>
                    {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input
                  className="flex-1"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateItem(item.key, { description: e.target.value })}
                />
                <Button variant="ghost" size="icon-sm" onClick={() => removeItem(item.key)}><Trash2 className="h-3.5 w-3.5 text-danger" /></Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <LabeledNumber label="Qty" value={item.quantity} onChange={(v) => updateItem(item.key, { quantity: v })} />
                <LabeledNumber label="Rate (₹)" value={item.unit_rate} onChange={(v) => updateItem(item.key, { unit_rate: v })} />
                <LabeledNumber label="Discount %" value={item.discount_percent} onChange={(v) => updateItem(item.key, { discount_percent: v })} />
                <LabeledNumber label="Tax %" value={item.tax_percent} onChange={(v) => updateItem(item.key, { tax_percent: v })} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
        <CardContent>
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional terms or notes" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-5 space-y-1.5">
          <Row label="Subtotal" value={totals.subtotal} />
          <Row label="Discount" value={-totals.discount} />
          <Row label="Tax" value={totals.tax} />
          <div className="border-t border-border pt-2 mt-2">
            <Row label="Grand Total" value={totals.grandTotal} bold />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={pending}>{pending ? "Creating…" : "Create Quotation"}</Button>
      </div>
    </div>
  );
}

function LabeledNumber({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input type="number" min={0} value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: number; bold?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? "font-semibold text-base" : "text-muted-foreground"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{formatInrFull(value)}</span>
    </div>
  );
}
