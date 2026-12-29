import { ApiError } from "./api";

export type FeedbackTone = "success" | "warning" | "error" | "unconfirmed";

export type Feedback = {
  message: string;
  tone: FeedbackTone;
};

export function successFeedback(message: string): Feedback {
  return { message, tone: "success" };
}

// The user can fix this and carry on, like choosing a product first.
export function warningFeedback(message: string): Feedback {
  return { message, tone: "warning" };
}

export function errorFeedback(message: string): Feedback {
  return { message, tone: "error" };
}

export function failureFeedback(error: unknown, fallback: string): Feedback {
  if (!(error instanceof ApiError)) return errorFeedback(fallback);

  // The connection dropped, so the action may still have been saved.
  const unconfirmed =
    [0, 502, 504].includes(error.status) ||
    error.code === "OUTCOME_UNCONFIRMED";

  if (unconfirmed) return { message: error.message, tone: "unconfirmed" };

  // "Internal server error" does not help the user, so show the page's message.
  return errorFeedback(error.status >= 500 ? fallback : error.message);
}
