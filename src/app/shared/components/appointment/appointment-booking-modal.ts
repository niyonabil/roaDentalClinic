import { Component, input, output, inject, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../../core/services/dental-data.service';
import { Appointment, AppointmentStatus } from '../../../core/models/dental.types';

@Component({
  selector: 'app-appointment-booking-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div
      (click)="closeModal.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div
        (click)="$event.stopPropagation()"
        class="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative my-6 font-sans max-h-[90vh] overflow-y-auto border border-slate-200">
        
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <mat-icon class="text-2xl">event_available</mat-icon>
            </div>
            <div>
              <h2 class="text-lg font-bold text-slate-900 leading-tight">
                Prendre un Rendez-vous Dentaire
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                Planifier une consultation ou un soin sur les fauteuils opératoires
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="closeModal.emit()"
            class="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Fermer">
            <mat-icon class="text-lg">close</mat-icon>
          </button>
        </div>

        <!-- Booking Form Content -->
        <div class="space-y-4 text-xs">
          
          <!-- 1. Patient Selection -->
          <div class="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2">
            <div class="flex items-center justify-between">
              <label class="font-bold text-slate-800 flex items-center gap-1.5">
                <mat-icon class="text-sm text-blue-600">person</mat-icon>
                1. Sélectionner le Patient *
              </label>
              @if (selectedPatient(); as p) {
                <span class="text-[11px] font-semibold text-blue-700 font-mono">
                  {{ p.patientNumber }} • {{ p.phone }}
                </span>
              }
            </div>

            <!-- Patient search or dropdown -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div class="sm:col-span-2">
                <select
                  [(ngModel)]="selectedPatientId"
                  (ngModelChange)="onPatientChange($event)"
                  class="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-medium">
                  <option value="">-- Choisir dans le répertoire --</option>
                  @for (p of service.patients(); track p.id) {
                    <option [value]="p.id">
                      {{ p.firstName }} {{ p.lastName }} ({{ p.patientNumber }} - CIN: {{ p.identification.cin || 'N/A' }} - {{ p.phone }})
                    </option>
                  }
                </select>
              </div>

              <div>
                <input
                  type="text"
                  [(ngModel)]="patientSearchQuery"
                  placeholder="Filtrer nom / tél..."
                  class="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
              </div>
            </div>

            <!-- Quick search matching pill tags -->
            @if (patientSearchQuery.trim() && filteredPatients().length > 0) {
              <div class="flex flex-wrap gap-1.5 pt-1">
                @for (p of filteredPatients().slice(0, 4); track p.id) {
                  <button
                    type="button"
                    (click)="selectedPatientId = p.id; onPatientChange(p.id)"
                    class="px-2.5 py-1 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-800 font-semibold text-[11px] transition-colors cursor-pointer flex items-center gap-1">
                    <mat-icon class="text-xs">check</mat-icon>
                    {{ p.firstName }} {{ p.lastName }}
                  </button>
                }
              </div>
            }

            @if (selectedPatient(); as p) {
              <div class="p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center justify-between text-[11px]">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-slate-900">{{ p.firstName }} {{ p.lastName }}</span>
                  <span class="text-slate-500">({{ service.formatPatientAge(p.birthDate) }})</span>
                  @if (p.medicalHistory.hasDiabetes || p.medicalHistory.takingAnticoagulants || p.medicalHistory.hasHypertension) {
                    <span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px] flex items-center gap-0.5">
                      <mat-icon class="text-[12px]">warning</mat-icon> Antécédents médicaux
                    </span>
                  }
                </div>
                @if (p.balance > 0) {
                  <span class="font-bold text-amber-700 font-mono">
                    Solde dû : {{ p.balance }} DH
                  </span>
                }
              </div>
            }
          </div>

          <!-- 2. Fauteuil & Praticien -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <mat-icon class="text-sm text-blue-600">chair</mat-icon>
                2. Fauteuil Opératoire *
              </label>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                @for (chair of service.clinicSettings().chairs; track chair.id) {
                  <button
                    type="button"
                    (click)="selectedChairId = chair.id"
                    [class.bg-blue-600]="selectedChairId === chair.id"
                    [class.text-white]="selectedChairId === chair.id"
                    [class.border-blue-600]="selectedChairId === chair.id"
                    [class.bg-white]="selectedChairId !== chair.id"
                    [class.text-slate-700]="selectedChairId !== chair.id"
                    [class.border-slate-200]="selectedChairId !== chair.id"
                    class="p-2 rounded-xl border text-left font-bold transition-all cursor-pointer flex flex-col justify-between shadow-2xs">
                    <span class="text-xs">{{ chair.name }}</span>
                    <span class="text-[9px] font-normal opacity-80 mt-1">Actif</span>
                  </button>
                }
              </div>
            </div>

            <div>
              <label class="block font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <mat-icon class="text-sm text-blue-600">badge</mat-icon>
                Praticien Responsable
              </label>
              <select
                [(ngModel)]="selectedDentistName"
                class="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-medium">
                <option value="Dr. Amine Berrada">Dr. Amine Berrada (Chirurgien-Dentiste)</option>
                <option value="Dr. Sarah Mansouri">Dr. Sarah Mansouri (Orthodontiste / Pédodontie)</option>
                <option value="Dr. Mehdi Bennani">Dr. Mehdi Bennani (Implantologue)</option>
              </select>
            </div>
          </div>

          <!-- 3. Date & Créneau Horaire -->
          <div class="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-3">
            <div class="flex items-center justify-between">
              <label class="font-bold text-slate-800 flex items-center gap-1.5">
                <mat-icon class="text-sm text-blue-600">calendar_today</mat-icon>
                3. Date & Heure du Rendez-vous *
              </label>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  (click)="setDatePreset(0)"
                  class="px-2 py-0.5 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer">
                  Aujourd'hui
                </button>
                <button
                  type="button"
                  (click)="setDatePreset(1)"
                  class="px-2 py-0.5 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer">
                  Demain
                </button>
                <button
                  type="button"
                  (click)="setDatePreset(2)"
                  class="px-2 py-0.5 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer">
                  +2 jours
                </button>
                <button
                  type="button"
                  (click)="setDatePreset(7)"
                  class="px-2 py-0.5 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer">
                  +1 semaine
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  [(ngModel)]="selectedDate"
                  class="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-mono font-bold" />
              </div>

              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Heure de début</label>
                <input
                  type="time"
                  [(ngModel)]="startTime"
                  (ngModelChange)="recalculateEndTime()"
                  class="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-mono font-bold" />
              </div>

              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Durée prévue</label>
                <select
                  [(ngModel)]="durationMinutes"
                  (ngModelChange)="recalculateEndTime()"
                  class="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-medium">
                  <option [value]="15">15 min (Contrôle / Urgence)</option>
                  <option [value]="30">30 min (Consultation standard)</option>
                  <option [value]="45">45 min (Soins / Détartrage)</option>
                  <option [value]="60">60 min (Endo / Chirurgie)</option>
                  <option [value]="90">90 min (Pose Implant / Complexe)</option>
                </select>
              </div>
            </div>

            <!-- Quick Time Slot Chips -->
            <div>
              <span class="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Créneaux fréquents :</span>
              <div class="flex flex-wrap gap-1.5">
                @for (slot of quickSlots; track slot) {
                  <button
                    type="button"
                    (click)="setTimeSlot(slot)"
                    [class.bg-blue-600]="startTime === slot"
                    [class.text-white]="startTime === slot"
                    [class.border-blue-600]="startTime === slot"
                    [class.bg-white]="startTime !== slot"
                    [class.text-slate-700]="startTime !== slot"
                    [class.border-slate-200]="startTime !== slot"
                    class="px-2.5 py-1 rounded-md border font-mono text-[11px] font-bold transition-all cursor-pointer shadow-2xs">
                    {{ slot }}
                  </button>
                }
              </div>
            </div>

            <div class="text-[11px] text-slate-500 font-mono bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between">
              <span>Créneau réservé : <strong class="text-blue-700">{{ startTime }} ➔ {{ endTime }}</strong> ({{ durationMinutes }} min)</span>
              <span>Fauteuil : <strong class="text-slate-800">{{ getChairName(selectedChairId) }}</strong></span>
            </div>
          </div>

          <!-- 4. Motif & Acte Dentaire Prévu -->
          <div class="space-y-2">
            <label class="block font-bold text-slate-800 flex items-center gap-1.5">
              <mat-icon class="text-sm text-blue-600">medical_services</mat-icon>
              4. Motif & Acte Dentaire Prévu *
            </label>

            <!-- Quick Act Chips -->
            <div class="flex flex-wrap gap-1.5">
              @for (m of quickMotifs; track m) {
                <button
                  type="button"
                  (click)="reason = m"
                  [class.bg-blue-50]="reason === m"
                  [class.text-blue-700]="reason === m"
                  [class.border-blue-300]="reason === m"
                  [class.font-bold]="reason === m"
                  [class.bg-slate-50]="reason !== m"
                  [class.text-slate-600]="reason !== m"
                  [class.border-slate-200]="reason !== m"
                  class="px-2.5 py-1 rounded-lg border text-[11px] transition-all cursor-pointer hover:border-blue-300">
                  {{ m }}
                </button>
              }
            </div>

            <input
              type="text"
              [(ngModel)]="reason"
              placeholder="Ex: Soin carie composite molaire 16 ou Consultation de contrôle"
              class="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-medium" />
          </div>

          <!-- 5. Statut & Rappel SMS / WhatsApp -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Statut Initial</label>
              <select
                [(ngModel)]="appointmentStatus"
                class="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                <option value="confirme">Confirmé (Patient validé)</option>
                <option value="prevu">Prévu (En attente confirmation)</option>
              </select>
            </div>

            <div class="flex items-center gap-3 pt-4">
              <label class="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  [(ngModel)]="sendReminder"
                  class="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4" />
                <span>Envoyer rappel SMS / WhatsApp (24h avant)</span>
              </label>
            </div>
          </div>

        </div>

        <!-- Modal Actions Footer -->
        <div class="flex items-center justify-between pt-5 border-t border-slate-100 mt-6">
          <button
            type="button"
            (click)="closeModal.emit()"
            class="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg cursor-pointer">
            Annuler
          </button>

          <button
            type="button"
            (click)="saveAppointment()"
            [disabled]="!selectedPatientId || !reason"
            class="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">check</mat-icon>
            Confirmer & Enregistrer le Rendez-vous
          </button>
        </div>

      </div>
    </div>
  `
})
export class AppointmentBookingModalComponent implements OnInit {
  service = inject(DentalDataService);

  initialPatientId = input<string | null>(null);
  initialChairId = input<string | null>(null);
  initialDate = input<string | null>(null);

  closeModal = output<void>();
  appointmentCreated = output<Appointment>();

  selectedPatientId = '';
  patientSearchQuery = '';
  selectedChairId = 'f1';
  selectedDentistName = 'Dr. Amine Berrada';
  selectedDate = new Date().toISOString().split('T')[0];
  startTime = '10:00';
  endTime = '10:30';
  durationMinutes = 30;
  reason = 'Consultation & Bilan Dentaire';
  appointmentStatus: AppointmentStatus = 'confirme';
  sendReminder = true;

  quickSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
  ];

  quickMotifs = [
    'Consultation & Bilan Dentaire',
    'Détartrage & Polissage',
    'Soin Carie Composite',
    'Dévitalisation & Endodontie',
    'Extraction Chirurgicale',
    'Pose Implant Dentaire',
    'Prothèse / Couronne Zircone',
    'Urgence Algique / Douleur',
    'Contrôle Orthodontique',
    'Blanchiment au Fauteuil'
  ];

  selectedPatient = computed(() => {
    return this.service.patients().find(p => p.id === this.selectedPatientId) || null;
  });

  filteredPatients = computed(() => {
    const q = this.patientSearchQuery.toLowerCase().trim();
    if (!q) return this.service.patients();
    return this.service.patients().filter(p =>
      `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      (p.identification.cin && p.identification.cin.toLowerCase().includes(q))
    );
  });

  ngOnInit() {
    if (this.initialPatientId()) {
      this.selectedPatientId = this.initialPatientId()!;
    } else if (this.service.patients().length > 0) {
      this.selectedPatientId = this.service.patients()[0].id;
    }

    if (this.initialChairId()) {
      this.selectedChairId = this.initialChairId()!;
    }

    if (this.initialDate()) {
      this.selectedDate = this.initialDate()!;
    }

    this.recalculateEndTime();
  }

  onPatientChange(patientId: string) {
    this.selectedPatientId = patientId;
  }

  setDatePreset(daysAhead: number) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    this.selectedDate = d.toISOString().split('T')[0];
  }

  setTimeSlot(slot: string) {
    this.startTime = slot;
    this.recalculateEndTime();
  }

  recalculateEndTime() {
    const [hStr, mStr] = this.startTime.split(':');
    const h = parseInt(hStr, 10) || 10;
    const m = parseInt(mStr, 10) || 0;
    const totalMinutes = h * 60 + m + Number(this.durationMinutes);
    const endH = Math.floor(totalMinutes / 60);
    const endM = totalMinutes % 60;
    this.endTime = `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
  }

  getChairName(chairId: string): string {
    const chair = this.service.clinicSettings().chairs.find(c => c.id === chairId);
    return chair ? chair.name : 'Fauteuil 1';
  }

  saveAppointment() {
    const pat = this.selectedPatient();
    if (!pat) return;

    const newAppt: Omit<Appointment, 'id' | 'appointmentNumber'> = {
      patientId: pat.id,
      patientName: `${pat.firstName} ${pat.lastName}`,
      patientPhone: pat.phone,
      dentistId: 'usr-1',
      dentistName: this.selectedDentistName,
      chairId: this.selectedChairId,
      date: this.selectedDate,
      startTime: this.startTime,
      endTime: this.endTime,
      reason: this.reason,
      status: this.appointmentStatus,
      sendReminder: this.sendReminder
    };

    this.service.addAppointment(newAppt);

    const created = this.service.appointments().find(a =>
      a.patientId === pat.id && a.date === this.selectedDate && a.startTime === this.startTime
    ) || ({ ...newAppt, id: 'temp-' + Date.now(), appointmentNumber: 'RDV-TEMP' } as Appointment);

    this.appointmentCreated.emit(created);
    this.closeModal.emit();
  }
}
