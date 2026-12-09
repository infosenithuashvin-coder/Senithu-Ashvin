/**
 * System-Wide Microphone Permission & Audio Stream Controller
 * Provides standardized mic access request, state tracking, and diagnostic tests.
 */

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported' | 'requesting';

export interface MicDiagnostics {
  supported: boolean;
  state: MicPermissionState;
  deviceName?: string;
  errorMessage?: string;
}

class MicrophoneManager {
  private currentState: MicPermissionState = 'prompt';
  private currentStream: MediaStream | null = null;
  private listeners: Set<(state: MicPermissionState) => void> = new Set();

  constructor() {
    this.checkInitialState();
  }

  private async checkInitialState() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.currentState = 'unsupported';
      this.notifyListeners();
      return;
    }

    try {
      if (navigator.permissions && navigator.permissions.query) {
        const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        this.currentState = status.state as MicPermissionState;
        this.notifyListeners();

        status.onchange = () => {
          this.currentState = status.state as MicPermissionState;
          this.notifyListeners();
        };
      }
    } catch {
      // Some browsers (e.g. Firefox or Safari) don't support query for microphone
      this.currentState = 'prompt';
    }
  }

  public subscribe(callback: (state: MicPermissionState) => void): () => void {
    this.listeners.add(callback);
    callback(this.currentState);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners() {
    this.listeners.forEach(cb => {
      try {
        cb(this.currentState);
      } catch (e) {
        console.warn('Listener error in MicrophoneManager:', e);
      }
    });
  }

  public getState(): MicPermissionState {
    return this.currentState;
  }

  /**
   * Explicitly requests microphone access from the browser.
   * Resolves to { success: boolean; stream?: MediaStream; message: string }
   */
  public async requestAccess(): Promise<{ success: boolean; stream?: MediaStream; message: string }> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.currentState = 'unsupported';
      this.notifyListeners();
      return {
        success: false,
        message: 'Microphone hardware or getUserMedia API is not supported in this browser.',
      };
    }

    this.currentState = 'requesting';
    this.notifyListeners();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      this.currentStream = stream;
      this.currentState = 'granted';
      this.notifyListeners();

      const track = stream.getAudioTracks()[0];
      const deviceName = track ? track.label || 'Standard Audio Input' : 'Standard Microphone';

      return {
        success: true,
        stream,
        message: `Microphone access granted (${deviceName}). Audio sensors operational.`,
      };
    } catch (err: any) {
      this.currentState = 'denied';
      this.notifyListeners();

      let errorMsg = 'Microphone access was denied or dismissed.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMsg = 'Microphone permission was blocked. Please click the padlock or camera/mic icon in your browser address bar to allow microphone access.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMsg = 'No microphone device was detected on your hardware.';
      } else if (err.name === 'NotReadableError') {
        errorMsg = 'Microphone is currently in use by another application.';
      }

      return {
        success: false,
        message: errorMsg,
      };
    }
  }

  /**
   * Release active stream if not in use
   */
  public releaseStream() {
    if (this.currentStream) {
      this.currentStream.getTracks().forEach(track => track.stop());
      this.currentStream = null;
    }
  }
}

export const micManager = new MicrophoneManager();
