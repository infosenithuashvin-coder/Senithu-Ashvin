/**
 * J.A.R.V.I.S. Autonomous Voice Announcer Utility
 * Ensures J.A.R.V.I.S. speaks aloud to confirm all user actions throughout the day.
 */

export function speakJarvisAloud(text: string): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 0.95; // Distinct refined British butler tone

    const voices = window.speechSynthesis.getVoices();
    const britishVoice = voices.find(v => 
      (v.lang.includes('en-GB') || v.name.includes('British') || v.name.includes('UK') || v.name.includes('Daniel') || v.name.includes('Oliver') || v.name.includes('George'))
    ) || voices.find(v => v.lang.startsWith('en'));

    if (britishVoice) {
      utterance.voice = britishVoice;
    }

    // Broadcast event for J.A.R.V.I.S. HUD visualizer to pulse and log
    const event = new CustomEvent('jarvis-speech-event', { detail: { text } });
    window.dispatchEvent(event);

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    console.warn('J.A.R.V.I.S. speech notice:', err);
  }
}
