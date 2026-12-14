// تحليلات بسيطة مبنية على فترات نشاط الصوت التي يرصدها المتصفح.
export function summarizeSpeaking(speakingSeconds) {
  const entries = Object.entries(speakingSeconds || {});
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  return entries.map(([name, seconds]) => ({
    name, seconds: Math.round(seconds), share: total ? Math.round(seconds / total * 100) : 0
  })).sort((a, b) => b.seconds - a.seconds);
}
