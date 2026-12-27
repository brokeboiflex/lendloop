"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLendLoop } from "@/lib/lendloop-context";
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type AuthenticatedToolItem,
  type ToolCategory,
  type ToolCondition,
} from "@/lib/lendloop-types";

interface ToolFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTool?: AuthenticatedToolItem | null;
}

const ALL_CONDITIONS: ToolCondition[] = ["new", "good", "fair"];

export function ToolFormDialog({
  open,
  onOpenChange,
  editingTool = null,
}: ToolFormDialogProps) {
  const { createTool, updateTool } = useLendLoop();

  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<ToolCategory>("power-tools");
  const [condition, setCondition] = React.useState<ToolCondition>("good");
  const [description, setDescription] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    if (editingTool) {
      setName(editingTool.name);
      setCategory(editingTool.category);
      setCondition(editingTool.condition);
      setDescription(editingTool.description);
      setImageUrl(editingTool.imageUrl ?? "");
    } else {
      setName("");
      setCategory("power-tools");
      setCondition("good");
      setDescription("");
      setImageUrl("");
    }
  }, [open, editingTool]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedImageUrl = imageUrl.trim();

    if (!trimmedName) {
      toast.error("Please enter a tool name.");
      return;
    }
    if (!trimmedDescription) {
      toast.error("Please add a short description for neighbors.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingTool) {
        await updateTool(editingTool._id, {
          name: trimmedName,
          category,
          condition,
          description: trimmedDescription,
          imageUrl: trimmedImageUrl || undefined,
        });
        toast.success(`Updated "${trimmedName}"`);
      } else {
        await createTool({
          name: trimmedName,
          category,
          condition,
          description: trimmedDescription,
          imageUrl: trimmedImageUrl || undefined,
        });
        toast.success(`Listed "${trimmedName}" for neighbors`);
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save tool listing."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold">
            {editingTool ? "Edit tool listing" : "List a tool"}
          </DialogTitle>
          <DialogDescription>
            {editingTool
              ? "Update the details neighbors see on this listing."
              : "Share a tool you are happy to lend to nearby neighbors."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="tool-name">Tool name</FieldLabel>
              <Input
                id="tool-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. DeWalt 20V Max Cordless Drill"
                maxLength={80}
                required
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="tool-category">Category</FieldLabel>
                <Select
                  value={category}
                  onValueChange={(val) => {
                    if (val) setCategory(val as ToolCategory);
                  }}
                >
                  <SelectTrigger id="tool-category" className="w-full">
                    <SelectValue>{CATEGORY_LABELS[category]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ALL_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tool-condition">Condition</FieldLabel>
                <Select
                  value={condition}
                  onValueChange={(val) => {
                    if (val) setCondition(val as ToolCondition);
                  }}
                >
                  <SelectTrigger id="tool-condition" className="w-full">
                    <SelectValue>{CONDITION_LABELS[condition]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ALL_CONDITIONS.map((cond) => (
                        <SelectItem key={cond} value={cond}>
                          {CONDITION_LABELS[cond]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="tool-image">Photo URL (optional)</FieldLabel>
              <Input
                id="tool-image"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="e.g. /tools/drill.jpg or https://..."
                maxLength={300}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="tool-description">Description</FieldLabel>
              <Textarea
                id="tool-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mention included accessories, batteries, or pickup notes."
                rows={3}
                maxLength={400}
                required
              />
              <FieldDescription>
                Shown only to signed-in neighbors.
              </FieldDescription>
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingTool
                  ? "Save changes"
                  : "Publish listing"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
