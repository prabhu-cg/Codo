"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveProfile } from "./actions";
import {
  AI_MODE,
  EXPERIENCE,
  PRIMARY_USE,
  type ProfileInput,
  profileSchema,
} from "./schema";

const CHOICES = [
  ["primaryUse", "What will you mostly use Codo for?", PRIMARY_USE],
  ["experience", "Your experience", EXPERIENCE],
  ["aiMode", "Preferred AI mode", AI_MODE],
] as const;

export function ProfileForm({
  defaults,
  next,
}: {
  defaults: ProfileInput;
  /** Where to go after saving; stays put when absent. */
  next?: string;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput, unknown, unknown>({
    resolver: zodResolver(profileSchema),
    defaultValues: defaults,
  });

  return (
    <form
      noValidate
      className="space-y-4"
      // The server validates again, so send the raw field values.
      onSubmit={(event) => {
        const raw = Object.fromEntries(
          new FormData(event.currentTarget),
        ) as ProfileInput;
        void handleSubmit(async () => {
          const result = await saveProfile(raw);
          if (!result.success) toast.error(result.error);
          else if (next) router.push(next);
          else toast.success("Saved");
        })(event);
      }}
    >
      <FormField
        label="Display name"
        htmlFor="displayName"
        error={errors.displayName?.message}
      >
        <Input
          id="displayName"
          autoComplete="name"
          aria-invalid={!!errors.displayName}
          {...register("displayName")}
        />
      </FormField>
      {CHOICES.map(([name, label, options]) => (
        <FormField key={name} label={`${label} (optional)`} htmlFor={name}>
          <select
            id={name}
            className="border-input bg-card h-10 w-full rounded-lg border text-sm"
            {...register(name)}
          >
            <option value="">No preference</option>
            {Object.entries(options).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </FormField>
      ))}
      <p className="text-muted-foreground text-xs">
        This preference doesn&rsquo;t change which AI is used; choose that on
        the Providers page.
      </p>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
