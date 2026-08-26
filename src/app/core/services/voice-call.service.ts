import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class VoiceCallService {
  readonly isSpeaking = signal<boolean>(false);
  readonly isMicActive = signal<boolean>(false);
  readonly lastAnnouncement = signal<string | null>(null);

  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private micSourceNode: MediaStreamAudioSourceNode | null = null;

  // --- PLAY CLINIC CHIME TONE ---
  playClinicChime(): Promise<void> {
    return new Promise((resolve) => {
      try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) {
          resolve();
          return;
        }

        const ctx = new AudioContextClass();
        const now = ctx.currentTime;

        // First Tone (G5 - 783.99 Hz)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(783.99, now);
        gain1.gain.setValueAtTime(0, now);
        gain1.gain.linearRampToValueAtTime(0.3, now + 0.05);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.6);

        // Second Tone (C6 - 1046.50 Hz)
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1046.50, now + 0.3);
        gain2.gain.setValueAtTime(0, now + 0.3);
        gain2.gain.linearRampToValueAtTime(0.4, now + 0.35);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.3);
        osc2.stop(now + 1.2);

        setTimeout(() => {
          ctx.close();
          resolve();
        }, 1100);
      } catch (err) {
        console.warn('AudioContext chime error:', err);
        resolve();
      }
    });
  }

  // --- AUTOMATIC VOICE ANNOUNCEMENT (TEXT-TO-SPEECH) ---
  async announcePatient(patientName: string, locationOrChair = 'Fauteuil 1', lang: 'fr' | 'ar' = 'fr') {
    if (!('speechSynthesis' in window)) {
      alert('La synthèse vocale n\'est pas supportée par votre navigateur.');
      return;
    }

    // Play ding-dong chime first
    await this.playClinicChime();

    // Prepare text
    let message = '';
    if (lang === 'ar') {
      message = `تنبيه من فضلك. المريض ${patientName}. مدعو إلى ${locationOrChair}`;
    } else {
      message = `S'il vous plaît. Le patient ${patientName} est appelé en ${locationOrChair}.`;
    }

    this.lastAnnouncement.set(message);
    this.isSpeaking.set(true);

    window.speechSynthesis.cancel(); // Stop current speech

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = lang === 'ar' ? 'ar-MA' : 'fr-FR';
    utterance.rate = 0.9; // Slightly slower for crisp clarity
    utterance.pitch = 1.0;

    utterance.onend = () => {
      this.isSpeaking.set(false);
    };

    utterance.onerror = () => {
      this.isSpeaking.set(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  // --- MICROPHONE BROADCAST MODE ---
  async startMicrophoneBroadcast(): Promise<boolean> {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('L\'accès au microphone n\'est pas disponible sur cet appareil.');
        return false;
      }

      await this.playClinicChime();

      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
      
      this.micSourceNode = this.audioCtx.createMediaStreamSource(this.micStream);
      this.micSourceNode.connect(this.audioCtx.destination);

      this.isMicActive.set(true);
      return true;
    } catch (err) {
      console.error('Error enabling microphone broadcast:', err);
      alert('Impossible d\'activer le microphone. Veuillez autoriser la permission micro dans le navigateur.');
      this.isMicActive.set(false);
      return false;
    }
  }

  stopMicrophoneBroadcast() {
    if (this.micStream) {
      this.micStream.getTracks().forEach(track => track.stop());
      this.micStream = null;
    }
    if (this.micSourceNode) {
      this.micSourceNode.disconnect();
      this.micSourceNode = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.isMicActive.set(false);
  }
}
