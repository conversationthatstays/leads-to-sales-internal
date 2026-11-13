"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deleteLead } from "@/lib/actions/leads";
import { toast } from "sonner";
import { Trash2, AlertTriangle } from "lucide-react";

interface DeleteLeadDialogProps {
  leadId: string;
  leadName: string;
  leadCode?: string | null;
  redirectOnDelete?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function DeleteLeadDialog({
  leadId,
  leadName,
  leadCode,
  redirectOnDelete = false,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  trigger,
}: DeleteLeadDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? controlledOnOpenChange! : setInternalOpen;

  const [pending, startTransition] = useTransition();

  async function handleDelete() {
    startTransition(async () => {
      const result = await deleteLead(leadId);

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(`Lead ${leadCode || leadName} deleted successfully`);
        setOpen(false);
        if (redirectOnDelete) {
          router.push("/leads");
        } else {
          router.refresh();
        }
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        trigger ? (
          <span onClick={() => setOpen(true)} className="inline-flex cursor-pointer">
            {trigger}
          </span>
        ) : (
          <Button variant="destructive" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
            <Trash2 className="h-3.5 w-3.5" />
            Delete Lead
          </Button>
        )
      )}

      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-danger">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-lg">Delete Lead</DialogTitle>
          </div>
          <DialogDescription className="pt-2 text-sm leading-relaxed text-muted-foreground">
            Are you sure you want to permanently delete{" "}
            <span className="font-semibold text-foreground">
              {leadName} {leadCode ? `(${leadCode})` : ""}
            </span>
            ?
            <br />
            <br />
            This action <span className="font-medium text-danger">cannot be undone</span>. All associated
            activities, notes, and scheduled follow-ups will be permanently deleted from the workspace.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={pending}
            className="gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {pending ? "Deleting…" : "Permanently Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
