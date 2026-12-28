"use server";

import { Resend } from "resend";
import { type ActionResult, invalid } from "@/lib/action-result";
import { getEmailEnv } from "@/lib/env/server";
import { logger } from "@/server/logger";
import { clientFingerprint, withinRateLimit } from "@/server/rate-limit";
import { type ContactInput, contactSchema } from "./schema";

const HOUR = 60 * 60 * 1000;
const FAILED: ActionResult = {
  success: false,
  error: "Your message couldn't be sent. Please try again later.",
};

export async function sendContactMessage(
  input: ContactInput,
): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { name, email, message, website } = parsed.data;
  if (website) return { success: true };

  const env = getEmailEnv();
  if (!env) {
    return { success: false, error: "Messages can't be sent from here yet." };
  }

  try {
    // Per caller, then a ceiling on everyone so the inbox can't be flooded.
    const allowed =
      (await withinRateLimit(
        `contact:${await clientFingerprint()}`,
        5,
        HOUR,
      )) && (await withinRateLimit("contact:all", 60, HOUR));
    if (!allowed) {
      return {
        success: false,
        error: "Too many messages just now. Please try again in an hour.",
      };
    }

    const { error } = await new Resend(env.apiKey).emails.send({
      from: env.from,
      to: env.to,
      replyTo: email,
      subject: `Codo contact form: ${name.replace(/\s+/g, " ")}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    });
    // Resend reports failures in the result rather than by throwing.
    if (error) {
      logger.error("contact.send_failed", { reason: error.name });
      return FAILED;
    }
  } catch (error) {
    logger.error("contact.send_failed", { error });
    return FAILED;
  }
  return { success: true };
}
