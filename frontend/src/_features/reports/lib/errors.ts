const FREE_MODEL_PATTERN =
  /unavailable for free[\s\S]*?slug instead:\s*([^\s]+)/i;

export function humanizeScheduleError(message: string): string {
  const freeModel = message.match(FREE_MODEL_PATTERN);
  if (freeModel?.[1]) {
    return `That model isn't on the free plan. Try ${freeModel[1]} instead, or switch to a paid model.`;
  }
  return message;
}
