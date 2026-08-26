import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { Appointment, AppointmentStatus } from '../../core/models/dental.types';
import { AppointmentBookingModalComponent } from '../../shared/components/appointment/appointment-booking-modal';

@Component({
  selector: 'app-appointment-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, AppointmentBookingModalComponent],
  template: `
    <div class="space-y-6">
      
      <!-- Top Calendar Header -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 class="text-lg font-bold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-blue-600">calendar_month</mat-icon>
            Agenda Clinique & Gestion des Fauteuils
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Planning en temps réel pour {{ service.clinicSettings().chairs.length }} fauteuil(s) opératoires
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              (click)="changeDateOffset(-1)"
              class="p-1 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer">
              <mat-icon class="text-base">chevron_left</mat-icon>
            </button>
            <button
              type="button"
              (click)="setToday()"
              class="px-2.5 py-1 text-xs font-bold text-slate-700 hover:text-blue-600 cursor-pointer">
              Aujourd'hui
            </button>
            <button
              type="button"
              (click)="changeDateOffset(1)"
              class="p-1 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer">
              <mat-icon class="text-base">chevron_right</mat-icon>
            </button>
          </div>

          <input
            type="date"
            [ngModel]="selectedDate()"
            (ngModelChange)="selectedDate.set($event)"
            class="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-mono font-bold shadow-2xs" />

          <button
            type="button"
            (click)="openBookingModal(null)"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/25 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">add</mat-icon>
            + Prendre Rendez-vous
          </button>
        </div>
      </div>

      <!-- Chairs Grid View (Fauteuil 1, Fauteuil 2, etc.) -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        @for (chair of service.clinicSettings().chairs; track chair.id) {
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between min-h-[420px]">
            
            <div>
              <!-- Chair Header -->
              <div class="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div class="flex items-center gap-2">
                  <div class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <h3 class="font-bold text-slate-900 text-sm">{{ chair.name }}</h3>
                </div>
                <button
                  type="button"
                  (click)="openBookingModal(chair.id)"
                  class="text-[11px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1">
                  <mat-icon class="text-xs">add</mat-icon>
                  Ajouter RDV
                </button>
              </div>

              <!-- Time Slots list for this Chair -->
              <div class="space-y-3">
                @for (appt of getAppointmentsForChair(chair.id); track appt.id) {
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-400 transition-all text-xs">
                    <div class="flex items-center justify-between text-slate-500 mb-2">
                      <span class="font-mono font-bold text-blue-600 flex items-center gap-1">
                        <mat-icon class="text-xs text-blue-600">schedule</mat-icon>
                        {{ appt.startTime }} - {{ appt.endTime }}
                      </span>
                      
                      <!-- Status selector dropdown -->
                      <select
                        [ngModel]="appt.status"
                        (ngModelChange)="updateStatus(appt, $event)"
                        class="text-[10px] font-bold uppercase bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-slate-700 focus:outline-none focus:border-blue-500">
                        <option value="prevu">Prévu</option>
                        <option value="confirme">Confirmé</option>
                        <option value="arrive">Arrivé (Attente)</option>
                        <option value="en_consultation">En Consultation</option>
                        <option value="termine">Terminé</option>
                        <option value="annule">Annulé</option>
                      </select>
                    </div>

                    <h4 class="font-bold text-slate-900 text-sm">{{ appt.patientName }}</h4>
                    <p class="text-slate-600 text-[11px] mt-0.5 font-medium">{{ appt.reason }}</p>
                    <div class="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/60 text-slate-400 text-[10px]">
                      <span>Prat: {{ appt.dentistName }}</span>
                      <button
                        type="button"
                        (click)="deleteAppointment(appt.id)"
                        class="text-rose-500 hover:text-rose-700 cursor-pointer p-0.5"
                        title="Annuler/Supprimer ce rendez-vous">
                        <mat-icon class="text-xs">delete_outline</mat-icon>
                      </button>
                    </div>
                  </div>
                } @empty {
                  <div class="p-10 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-2">
                    <mat-icon class="text-3xl text-slate-300">event_available</mat-icon>
                    <span>Aucun rendez-vous sur ce fauteuil pour cette date.</span>
                    <button
                      type="button"
                      (click)="openBookingModal(chair.id)"
                      class="mt-1 text-xs font-bold text-blue-600 hover:underline cursor-pointer">
                      + Réserver un créneau
                    </button>
                  </div>
                }
              </div>
            </div>

            <!-- Chair Footer Quick Count -->
            <div class="pt-3 mt-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
              <span>{{ getAppointmentsForChair(chair.id).length }} patient(s) planifié(s)</span>
              <span class="font-mono">{{ selectedDate() }}</span>
            </div>

          </div>
        }
      </div>

      <!-- FULL APPOINTMENT BOOKING MODAL -->
      @if (showBookingModal()) {
        <app-appointment-booking-modal
          [initialChairId]="selectedChairForModal()"
          [initialDate]="selectedDate()"
          (closeModal)="showBookingModal.set(false)">
        </app-appointment-booking-modal>
      }

    </div>
  `
})
export class AppointmentCalendarComponent {
  service = inject(DentalDataService);

  selectedDate = signal<string>(new Date().toISOString().split('T')[0]);
  showBookingModal = signal<boolean>(false);
  selectedChairForModal = signal<string | null>(null);

  setToday() {
    this.selectedDate.set(new Date().toISOString().split('T')[0]);
  }

  changeDateOffset(days: number) {
    const curr = new Date(this.selectedDate());
    curr.setDate(curr.getDate() + days);
    this.selectedDate.set(curr.toISOString().split('T')[0]);
  }

  openBookingModal(chairId: string | null) {
    this.selectedChairForModal.set(chairId);
    this.showBookingModal.set(true);
  }

  getAppointmentsForChair(chairId: string): Appointment[] {
    const d = this.selectedDate();
    return this.service.appointments().filter(a => a.chairId === chairId && a.date === d);
  }

  updateStatus(appt: Appointment, status: AppointmentStatus) {
    this.service.appointments.update(list =>
      list.map(a => a.id === appt.id ? { ...a, status } : a)
    );
  }

  deleteAppointment(apptId: string) {
    if (confirm('Voulez-vous supprimer ce rendez-vous ?')) {
      this.service.appointments.update(list => list.filter(a => a.id !== apptId));
    }
  }
}
