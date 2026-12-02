import { z } from "zod";

const optionalTrimmed = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .optional();

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  tenant_identifier: optionalTrimmed,
});

export const signupSchema = z.object({
  organization_name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(255, "Organization name must be at most 255 characters"),
  subdomain: z
    .string()
    .trim()
    .max(63, "Subdomain must be at most 63 characters")
    .regex(/^[a-z0-9-]*$/, "Subdomain can contain only lowercase letters, numbers, and hyphens")
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  admin_email: z.string().trim().min(1, "Admin email is required").email("Enter a valid email address"),
  admin_username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be at most 50 characters"),
  admin_password: z.string().min(8, "Password must be at least 8 characters"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;

export type FieldErrors<T extends string> = Partial<Record<T | "form", string>>;

export function zodFieldErrors<T extends string>(error: z.ZodError): FieldErrors<T> {
  const fieldErrors: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key as T]) {
      fieldErrors[key as T] = issue.message;
    }
  }
  return fieldErrors;
}
