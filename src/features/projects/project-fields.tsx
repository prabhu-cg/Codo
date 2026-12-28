import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProjectIcon } from "./project-icon";
import { PROJECT_COLORS } from "./schema";

/** The fields of a project, for creating and editing one. */
export function ProjectFields({
  name = "",
  description = "",
  color = "amber",
  error,
}: {
  name?: string;
  description?: string;
  color?: string;
  error?: string;
}) {
  return (
    <>
      <FormField label="Project name" htmlFor="project-name" error={error}>
        <Input
          id="project-name"
          name="name"
          defaultValue={name}
          maxLength={80}
          required
        />
      </FormField>
      <FormField label="Description (optional)" htmlFor="project-description">
        <Textarea
          id="project-description"
          name="description"
          rows={3}
          defaultValue={description}
          maxLength={500}
        />
      </FormField>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Icon colour</legend>
        <div className="flex flex-wrap gap-2">
          {PROJECT_COLORS.map((option) => (
            <label
              key={option}
              className="has-checked:border-foreground has-focus-visible:ring-ring relative rounded-full border-2 border-transparent p-0.5 has-focus-visible:ring-2"
            >
              <input
                type="radio"
                name="color"
                value={option}
                defaultChecked={option === color}
                aria-label={option[0].toUpperCase() + option.slice(1)}
                className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none"
              />
              <ProjectIcon color={option} />
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
