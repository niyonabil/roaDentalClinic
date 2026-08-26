import { Component, inject, signal, computed, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { VoiceCallService } from '../../core/services/voice-call.service';
import { Appointment, AppointmentStatus } from '../../core/models/dental.types';

@Component({
  selector: 'app-waiting-room',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div
      [class.bg-slate-950]="service.themeMode() === 'dark-medical'"
      [class.text-white]="service.themeMode() === 'dark-medical'"
      [class.bg-slate-50]="service.themeMode() === 'light-medical'"
      [class.text-slate-800]="service.themeMode() === 'light-medical'"
      class="min-h-screen p-6 font-sans flex flex-col justify-between select-none transition-colors duration-300">
      
      <!-- Top Screen Header for Standalone Waiting Room TV Display -->
      <header
        [class.border-slate-800]="service.themeMode() === 'dark-medical'"
        [class.border-slate-200]="service.themeMode() === 'light-medical'"
        class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b">
        
        <!-- Cabinet Brand & RETURN TO DASHBOARD BUTTON -->
        <div class="flex items-center gap-4">
          <!-- Prominent Back Button to return to Dashboard -->
          <button
            type="button"
            (click)="exitWaitingRoom.emit()"
            [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            [class.text-blue-400]="service.themeMode() === 'dark-medical'"
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            [class.text-blue-600]="service.themeMode() === 'light-medical'"
            class="px-4 py-2.5 hover:bg-blue-600 text-blue-400 hover:text-white rounded-2xl border hover:border-blue-500 flex items-center gap-2.5 font-bold text-xs transition-all cursor-pointer shadow-lg group shrink-0"
            title="Retourner au Tableau de Bord">
            <mat-icon class="text-xl group-hover:-translate-x-1 transition-transform">arrow_back</mat-icon>
            <span class="tracking-wide">Retour au Tableau de Bord</span>
          </button>

          <div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-blue-500 font-black text-xl flex items-center justify-center shadow-lg shadow-blue-600/30 shrink-0 text-white">
            R
          </div>
          <div>
            <h1
              [class.text-white]="service.themeMode() === 'dark-medical'"
              [class.text-slate-900]="service.themeMode() === 'light-medical'"
              class="text-xl lg:text-2xl font-black tracking-tight flex items-center gap-2">
              {{ service.clinicSettings().name }}
              <span class="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-extrabold border border-blue-500/30 uppercase tracking-widest hidden sm:inline-block">
                Écran Salle d'Attente TV
              </span>
            </h1>
            <p
              [class.text-slate-400]="service.themeMode() === 'dark-medical'"
              [class.text-slate-500]="service.themeMode() === 'light-medical'"
              class="text-xs mt-0.5">
              {{ service.clinicSettings().tagline }} — Dr. {{ service.activeCabinet().dentistName }}
            </p>
          </div>
        </div>

        <!-- Live Clock & Firestore Connection Indicator -->
        <div
          [class.bg-slate-900/90]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-slate-200]="service.themeMode() === 'light-medical'"
          class="flex items-center gap-5 border px-5 py-2.5 rounded-2xl shrink-0 shadow-xs">
          <div class="text-right">
            <p class="text-2xl font-black font-mono text-blue-500 tracking-wider leading-none">
              {{ currentTime() }}
            </p>
            <p
              [class.text-slate-400]="service.themeMode() === 'dark-medical'"
              [class.text-slate-500]="service.themeMode() === 'light-medical'"
              class="text-[11px] font-medium mt-1">
              {{ currentDate() }}
            </p>
          </div>
          <div
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            [class.border-slate-100]="service.themeMode() === 'light-medical'"
            class="flex items-center gap-2 pl-3 border-l">
            <div class="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" title="Firestore En Direct"></div>
            <span class="text-[10px] font-bold text-emerald-500 uppercase tracking-wider hidden sm:inline">Firestore Direct</span>
          </div>
        </div>

      </header>

      <!-- Active Patient Call Banner Overlay -->
      @if (service.activeWaitingCall(); as call) {
        <div class="my-6 bg-gradient-to-r from-blue-700 via-indigo-600 to-blue-800 p-6 rounded-3xl border-2 border-blue-400 shadow-2xl shadow-blue-600/40 animate-bounce flex items-center justify-between">
          <div class="flex items-center gap-5">
            <div class="w-16 h-16 rounded-2xl bg-white text-blue-700 font-black text-2xl flex items-center justify-center shrink-0 shadow-lg">
              <mat-icon class="text-3xl">volume_up</mat-icon>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="px-3 py-1 bg-white/20 text-white rounded-full text-xs font-black uppercase font-mono tracking-wider">
                  TICKET {{ call.ticket }}
                </span>
                <span class="text-blue-200 text-xs font-bold uppercase">PATIENT APPELÉ EN CONSULTATION</span>
              </div>
              <h2 class="text-2xl sm:text-3xl font-black text-white mt-1 uppercase tracking-tight">
                {{ call.patientName }}
              </h2>
              <p class="text-sm font-semibold text-blue-100 mt-0.5">
                Veuillez vous diriger vers le <strong class="text-yellow-300 font-bold underline">{{ call.location }}</strong> avec {{ call.doctorName }}
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="service.activeWaitingCall.set(null)"
            class="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl backdrop-blur-xs transition-all cursor-pointer">
            Fermer l'Appel
          </button>
        </div>
      }

      <!-- Main Queue Board Display Grid -->
      <main class="my-6 flex-1 space-y-6">
        
        <!-- Live Firestore Queue Summary Cards Bar -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            [class.bg-slate-900/80]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            class="border p-4 rounded-2xl flex items-center justify-between shadow-xs">
            <div>
              <p
                [class.text-slate-400]="service.themeMode() === 'dark-medical'"
                [class.text-slate-500]="service.themeMode() === 'light-medical'"
                class="text-[11px] font-bold uppercase tracking-wider">En Salle d'Attente</p>
              <p class="text-2xl font-black text-blue-500 mt-0.5">{{ waitingCount() }}</p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center animate-pulse">
              <mat-icon>airline_seat_recline_normal</mat-icon>
            </div>
          </div>

          <div
            [class.bg-slate-900/80]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            class="border p-4 rounded-2xl flex items-center justify-between shadow-xs">
            <div>
              <p
                [class.text-slate-400]="service.themeMode() === 'dark-medical'"
                [class.text-slate-500]="service.themeMode() === 'light-medical'"
                class="text-[11px] font-bold uppercase tracking-wider">Au Fauteuil (En Soins)</p>
              <p class="text-2xl font-black text-emerald-500 mt-0.5">{{ inConsultationCount() }}</p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <mat-icon>airline_seat_recline_extra</mat-icon>
            </div>
          </div>

          <div
            [class.bg-slate-900/80]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            class="border p-4 rounded-2xl flex items-center justify-between shadow-xs">
            <div>
              <p
                [class.text-slate-400]="service.themeMode() === 'dark-medical'"
                [class.text-slate-500]="service.themeMode() === 'light-medical'"
                class="text-[11px] font-bold uppercase tracking-wider">Soins Terminés Aujourd'hui</p>
              <p
                [class.text-slate-300]="service.themeMode() === 'dark-medical'"
                [class.text-slate-700]="service.themeMode() === 'light-medical'"
                class="text-2xl font-black mt-0.5">{{ completedCount() }}</p>
            </div>
            <div
              [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
              [class.text-slate-400]="service.themeMode() === 'dark-medical'"
              [class.bg-slate-100]="service.themeMode() === 'light-medical'"
              [class.text-slate-500]="service.themeMode() === 'light-medical'"
              class="w-10 h-10 rounded-xl flex items-center justify-center">
              <mat-icon>task_alt</mat-icon>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <h3
            [class.text-slate-300]="service.themeMode() === 'dark-medical'"
            [class.text-slate-800]="service.themeMode() === 'light-medical'"
            class="text-sm font-extrabold uppercase tracking-wider flex items-center gap-2">
            <mat-icon class="text-blue-500">groups</mat-icon>
            File d'Attente & Consultation du Jour ({{ todayQueue().length }})
          </h3>

          <!-- Control Bar for Staff -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="callNextPatientInQueue()"
              class="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer">
              <mat-icon class="text-base">campaign</mat-icon>
              Appeler Suivant (Vocal)
            </button>
          </div>
        </div>

        <!-- Queue Cards List -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (appt of todayQueue(); track appt.id; let idx = $index) {
            <div
              [class.border-blue-500]="appt.status === 'en_consultation'"
              [class.bg-blue-950/40]="appt.status === 'en_consultation' && service.themeMode() === 'dark-medical'"
              [class.bg-blue-50/70]="appt.status === 'en_consultation' && service.themeMode() === 'light-medical'"
              [class.ring-2]="appt.status === 'en_consultation'"
              [class.ring-blue-500/40]="appt.status === 'en_consultation'"
              [class.bg-slate-900]="appt.status !== 'en_consultation' && service.themeMode() === 'dark-medical'"
              [class.bg-white]="appt.status !== 'en_consultation' && service.themeMode() === 'light-medical'"
              [class.border-slate-800]="service.themeMode() === 'dark-medical'"
              [class.border-slate-200]="service.themeMode() === 'light-medical'"
              class="p-5 rounded-2xl border shadow-lg flex flex-col justify-between gap-4 transition-all hover:border-blue-400">
              
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                  <div
                    [class.bg-slate-800]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-700]="service.themeMode() === 'dark-medical'"
                    [class.bg-slate-100]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    class="w-12 h-12 rounded-xl border font-bold text-lg font-mono text-blue-500 flex items-center justify-center shrink-0">
                    #A{{ idx + 1 < 10 ? '0' + (idx + 1) : idx + 1 }}
                  </div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <h4
                        [class.text-white]="service.themeMode() === 'dark-medical'"
                        [class.text-slate-900]="service.themeMode() === 'light-medical'"
                        class="text-base font-extrabold leading-tight uppercase truncate">
                        {{ appt.patientName }}
                      </h4>
                      @if (getPatientAgeLabel(appt.patientId); as age) {
                        <span
                          [class.bg-blue-900/60]="service.themeMode() === 'dark-medical'"
                          [class.text-blue-300]="service.themeMode() === 'dark-medical'"
                          [class.bg-blue-50]="service.themeMode() === 'light-medical'"
                          [class.text-blue-700]="service.themeMode() === 'light-medical'"
                          class="px-2 py-0.5 rounded text-[10px] font-bold font-mono border border-blue-500/30 shrink-0">
                          {{ age }}
                        </span>
                      }
                    </div>
                    <p
                      [class.text-slate-400]="service.themeMode() === 'dark-medical'"
                      [class.text-slate-500]="service.themeMode() === 'light-medical'"
                      class="text-xs font-medium mt-0.5">
                      RDV à <strong class="text-blue-500 font-mono">{{ appt.startTime }}</strong> — {{ appt.reason }}
                    </p>
                  </div>
                </div>

                <span
                  [class]="getStatusBadgeClass(appt.status)"
                  class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0">
                  {{ getStatusLabel(appt.status) }}
                </span>
              </div>

              <!-- Location & Doctor -->
              <div
                [class.border-slate-800/80]="service.themeMode() === 'dark-medical'"
                [class.border-slate-100]="service.themeMode() === 'light-medical'"
                class="flex items-center justify-between text-xs pt-3 border-t">
                <span
                  [class.text-slate-300]="service.themeMode() === 'dark-medical'"
                  [class.text-slate-600]="service.themeMode() === 'light-medical'"
                  class="flex items-center gap-1 font-medium">
                  <mat-icon class="text-sm text-blue-500">chair</mat-icon>
                  {{ appt.chairId === 'fauteuil_1' ? 'Fauteuil 1 (Chirurgie)' : (appt.chairId === 'fauteuil_2' ? 'Fauteuil 2 (Soins)' : "Salle d'Attente") }}
                </span>
                <span
                  [class.text-slate-200]="service.themeMode() === 'dark-medical'"
                  [class.text-slate-700]="service.themeMode() === 'light-medical'"
                  class="font-bold">
                  {{ appt.dentistName }}
                </span>
              </div>

              <!-- Action Controls for Receptionist / Dentist -->
              <div class="flex items-center gap-1.5 pt-2">
                <button
                  type="button"
                  (click)="callSpecificPatient(appt)"
                  class="flex-1 py-1.5 bg-blue-600/20 hover:bg-blue-600 text-blue-500 hover:text-white rounded-lg text-[11px] font-bold border border-blue-500/30 flex items-center justify-center gap-1 transition-all cursor-pointer">
                  <mat-icon class="text-xs">volume_up</mat-icon>
                  Appeler
                </button>
                <button
                  type="button"
                  (click)="updateStatus(appt.id, 'en_consultation')"
                  class="p-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-500 hover:text-white rounded-lg text-[11px] font-bold border border-emerald-500/30 transition-all cursor-pointer" title="Passer au Fauteuil">
                  <mat-icon class="text-xs">airline_seat_recline_extra</mat-icon>
                </button>
                <button
                  type="button"
                  (click)="updateStatus(appt.id, 'termine')"
                  [class.bg-slate-800]="service.themeMode() === 'dark-medical'"
                  [class.text-slate-300]="service.themeMode() === 'dark-medical'"
                  [class.bg-slate-100]="service.themeMode() === 'light-medical'"
                  [class.text-slate-600]="service.themeMode() === 'light-medical'"
                  class="p-1.5 hover:bg-slate-700 hover:text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer" title="Marquer Terminé">
                  <mat-icon class="text-xs">check</mat-icon>
                </button>
              </div>

            </div>
          } @empty {
            <div
              [class.bg-slate-900/60]="service.themeMode() === 'dark-medical'"
              [class.border-slate-800]="service.themeMode() === 'dark-medical'"
              [class.bg-white]="service.themeMode() === 'light-medical'"
              [class.border-slate-200]="service.themeMode() === 'light-medical'"
              class="col-span-full p-12 rounded-2xl border text-center text-slate-500 shadow-xs">
              <mat-icon class="text-5xl text-slate-400">airline_seat_recline_normal</mat-icon>
              <p
                [class.text-slate-300]="service.themeMode() === 'dark-medical'"
                [class.text-slate-800]="service.themeMode() === 'light-medical'"
                class="text-sm font-bold mt-3">Aucun patient actuellement en salle d'attente</p>
              <p class="text-xs text-slate-500 mt-1">Tous les rendez-vous de la journée sont terminés ou à venir.</p>
            </div>
          }
        </div>

      </main>

      <!-- Bottom Marquee Ticker -->
      <footer
        [class.border-slate-800]="service.themeMode() === 'dark-medical'"
        [class.bg-slate-900/90]="service.themeMode() === 'dark-medical'"
        [class.border-slate-200]="service.themeMode() === 'light-medical'"
        [class.bg-white]="service.themeMode() === 'light-medical'"
        class="pt-4 border-t overflow-hidden rounded-2xl p-3 border shadow-xs">
        <div class="flex items-center gap-3 text-xs">
          <span class="px-2.5 py-1 bg-blue-600 text-white font-bold rounded-lg shrink-0 uppercase tracking-wider text-[10px]">
            Information Patient :
          </span>
          <div
            [class.text-slate-300]="service.themeMode() === 'dark-medical'"
            [class.text-slate-700]="service.themeMode() === 'light-medical'"
            class="truncate font-medium">
            Bienvenue au {{ service.clinicSettings().name }}. Veuillez présenter votre carte CIN et attestation d'assurance AMO (CNSS/CNOPS) à l'accueil lors de votre arrivée.
          </div>
        </div>
      </footer>

    </div>
  `
})
export class WaitingRoomComponent implements OnInit, OnDestroy {
  @Output() exitWaitingRoom = new EventEmitter<void>();

  service = inject(DentalDataService);
  voiceCall = inject(VoiceCallService);

  currentTime = signal<string>('');
  currentDate = signal<string>('');
  private timerInterval?: number;

  todayQueue = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    // Exclude 'annule' and 'termine' from the active room queue
    return this.service.appointments().filter(a => a.date === today && a.status !== 'annule' && a.status !== 'termine');
  });

  // Calculate completedCount independently from todayQueue since we excluded 'termine'
  completedCount = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.service.appointments().filter(a => a.date === today && a.status === 'termine').length;
  });

  waitingCount = computed(() => this.todayQueue().filter(a => a.status === 'arrive').length);
  inConsultationCount = computed(() => this.todayQueue().filter(a => a.status === 'en_consultation').length);

  ngOnInit() {
    this.updateClock();
    this.timerInterval = window.setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  private updateClock() {
    const now = new Date();
    this.currentTime.set(now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    this.currentDate.set(now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  }

  getStatusBadgeClass(status: AppointmentStatus): string {
    switch (status) {
      case 'en_consultation':
        return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
      case 'arrive':
        return 'bg-blue-500/20 text-blue-400 border border-blue-500/40';
      case 'confirme':
        return 'bg-amber-500/20 text-amber-400 border border-amber-500/40';
      case 'termine':
        return 'bg-slate-800 text-slate-400 border border-slate-700';
      default:
        return 'bg-slate-800 text-slate-300 border border-slate-700';
    }
  }

  getStatusLabel(status: AppointmentStatus): string {
    switch (status) {
      case 'en_consultation': return 'Au Fauteuil';
      case 'arrive': return 'Salle d\'Attente';
      case 'confirme': return 'Confirmé';
      case 'termine': return 'Terminé';
      case 'prevu': return 'Prévu';
      default: return status;
    }
  }

  callNextPatientInQueue() {
    const next = this.todayQueue().find(a => a.status === 'arrive' || a.status === 'confirme' || a.status === 'prevu');
    if (next) {
      this.callSpecificPatient(next);
    }
  }

  callSpecificPatient(appt: Appointment) {
    const locationName = appt.chairId === 'fauteuil_1' ? 'Fauteuil 1 (Chirurgie)' : 'Fauteuil 2 (Soins)';
    const ticketStr = appt.appointmentNumber.replace('RDV-', '');
    this.service.announcePatientCall(
      appt.patientName,
      ticketStr,
      appt.dentistName,
      locationName
    );
    this.voiceCall.announcePatient(appt.patientName, locationName, 'fr');
  }

  updateStatus(apptId: string, status: AppointmentStatus) {
    this.service.updateAppointmentStatus(apptId, status);
  }

  getPatientAgeLabel(patientId?: string): string | null {
    if (!patientId) return null;
    const patient = this.service.patients().find(p => p.id === patientId);
    if (!patient || !patient.birthDate) return null;
    return this.service.formatPatientAge(patient.birthDate, '');
  }
}
