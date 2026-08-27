import { Component, input, output, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Patient, Invoice, Consultation, DentalAct, RadiographyDocument, RadioCategory } from '../../core/models/dental.types';
import { DentalDataService } from '../../core/services/dental-data.service';
import { DatabaseConfigService } from '../../core/services/database-config.service';
import { OdontogramComponent } from '../../shared/components/odontogram/odontogram';
import { ToothDetailModalComponent } from '../../shared/components/odontogram/tooth-detail-modal';
import { FeuilleSoinsModalComponent } from '../../shared/components/feuille-soins/feuille-soins-modal';
import { OrdonnanceModalComponent } from '../../shared/components/ordonnance/ordonnance-modal';
import { InvoiceModalComponent } from '../../shared/components/devis-invoice/invoice-modal';

import { NoteHonoraire } from '../../core/models/dental.types';

import { PatientFormComponent } from './patient-form';
import { PatientSituationPrintComponent } from '../../shared/components/devis-invoice/patient-situation-print';
import { InvoiceCreatorComponent } from '../invoicing/invoice-creator';
import { NoteHonoraireCreatorComponent } from '../invoicing/note-honoraire-creator';
import { AppointmentBookingModalComponent } from '../../shared/components/appointment/appointment-booking-modal';

@Component({
  selector: 'app-patient-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    OdontogramComponent,
    ToothDetailModalComponent,
    FeuilleSoinsModalComponent,
    OrdonnanceModalComponent,
    InvoiceModalComponent,
    PatientFormComponent,
    PatientSituationPrintComponent,
    InvoiceCreatorComponent,
    NoteHonoraireCreatorComponent,
    AppointmentBookingModalComponent
  ],
  host: {
    '(window:keydown.escape)': 'onEscapePressed()'
  },
  template: `
    @let p = activePatient();
    @if (p) {
      <div class="space-y-6">
        
        <!-- Patient Overview Top Card -->
        <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative overflow-hidden">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            <!-- Patient Avatar & Identity -->
            <div class="flex items-center gap-4">
              <button
                type="button"
                (click)="backToList.emit()"
                class="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors mr-1 cursor-pointer">
                <mat-icon>arrow_back</mat-icon>
              </button>

              <div class="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 overflow-hidden flex items-center justify-center text-blue-700 font-bold text-2xl shrink-0 shadow-xs">
                @if (p.photoUrl) {
                  <img [src]="p.photoUrl" class="w-full h-full object-cover" alt="patient photo" />
                } @else {
                  {{ p.firstName[0] }}{{ p.lastName[0] }}
                }
              </div>

              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h1 class="text-xl font-bold text-slate-900">
                    {{ p.firstName }} {{ p.lastName }}
                  </h1>
                  @if (p.arabicFirstName) {
                    <span class="text-xs text-slate-500 font-arabic">({{ p.arabicFirstName }} {{ p.arabicLastName }})</span>
                  }
                  <span class="px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                    {{ p.patientNumber }}
                  </span>
                  @if (p.dentitionType === 'pediatric') {
                    <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Pédiatrique (Enfant)
                    </span>
                  }
                </div>

                <div class="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1.5">
                  <span class="font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200/60 font-mono">
                    {{ service.formatPatientAge(p.birthDate) }}
                  </span>
                  <span>({{ p.birthDate }})</span>
                  <span>•</span>
                  <span>{{ p.gender === 'M' ? 'Homme' : 'Femme' }}</span>
                  <span>•</span>
                  @if (p.identification.type === 'minor') {
                    <span class="text-amber-800 font-semibold">Massar: {{ p.identification.massarCode || 'Non renseigné' }}</span>
                  } @else if (p.identification.type === 'foreign') {
                    <span class="text-slate-800 font-mono">Passeport: {{ p.identification.passportNumber || 'N/A' }}</span>
                  } @else {
                    <span class="text-slate-800 font-mono font-semibold">CIN: {{ p.identification.cin || 'Non renseigné' }}</span>
                  }
                  <span>•</span>
                  <span class="font-mono text-slate-700 font-semibold">{{ p.phone }}</span>
                  @if (p.profession) {
                    <span>•</span>
                    <span class="text-slate-500 italic">{{ p.profession }}</span>
                  }
                </div>
              </div>
            </div>

            <!-- Financial Status & Quick Actions -->
            <div class="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
              <div class="text-right">
                <span class="block text-[10px] font-bold uppercase text-slate-400">Solde Compte</span>
                <span
                  class="text-xl font-bold font-mono"
                  [class.text-amber-700]="p.balance > 0"
                  [class.text-emerald-600]="p.balance <= 0">
                  {{ p.balance > 0 ? '+ ' + p.balance + ' DH' : '0 DH (À jour)' }}
                </span>
                <span class="block text-[10px] text-slate-500 mt-0.5">
                  Assurance: <strong class="text-slate-800">{{ p.insurance.provider }}</strong>
                </span>
              </div>

              <div class="flex flex-col gap-2">
                <button
                  type="button"
                  (click)="showAppointmentModal.set(true)"
                  class="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
                  <mat-icon class="text-sm">event_available</mat-icon>
                  + Prendre RDV
                </button>
                <button
                  type="button"
                  (click)="showFeuilleSoinsModal.set(true)"
                  class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
                  <mat-icon class="text-sm">verified</mat-icon>
                  Feuille Soins CNSS
                </button>
                <button
                  type="button"
                  (click)="showOrdonnanceModal.set(true)"
                  class="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
                  <mat-icon class="text-sm">description</mat-icon>
                  + Ordonnance
                </button>
                <button
                  type="button"
                  (click)="showEditModal.set(true)"
                  class="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
                  <mat-icon class="text-sm">edit</mat-icon>
                  Modifier la Fiche
                </button>
              </div>
            </div>

          </div>
        </div>

        <!-- Medical Warning Alerts (Diabetes, Anticoagulants, Allergies, Hypertension) -->
        @if (hasMedicalAlerts()) {
          <div class="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-950 text-xs flex items-start gap-3 shadow-xs">
            <div class="p-2 bg-red-100 text-red-700 rounded-xl shrink-0">
              <mat-icon>warning</mat-icon>
            </div>
            <div>
              <h4 class="font-bold text-red-900 text-xs uppercase tracking-wider">Vigilance Médicale & Précautions Cliniques</h4>
              <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
                @if (p.medicalHistory.hasDiabetes) {
                  <span class="font-bold bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 rounded-md">Diabète (Risque infectieux & cicatrisation)</span>
                }
                @if (p.medicalHistory.hasHypertension) {
                  <span class="font-bold bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 rounded-md">Hypertension (Vigilance vasoconstricteur)</span>
                }
                @if (p.medicalHistory.takingAnticoagulants) {
                  <span class="font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md">Anticoagulants / Antiagrégants (Risque hémorragique)</span>
                }
                @if (p.medicalHistory.hasHeartDisease) {
                  <span class="font-bold bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 rounded-md">Cardiopathie (Prophylaxie endocardite)</span>
                }
                @if (p.medicalHistory.allergies && p.medicalHistory.allergies.length > 0) {
                  <span class="font-bold bg-purple-100 text-purple-900 border border-purple-300 px-2 py-0.5 rounded-md">
                    Allergies: {{ p.medicalHistory.allergies.join(', ') }}
                  </span>
                }
                @if (p.medicalHistory.hasHepatitis) {
                  <span class="font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md">Hépatite</span>
                }
                @if (p.medicalHistory.isPregnant) {
                  <span class="font-bold bg-pink-100 text-pink-900 border border-pink-300 px-2 py-0.5 rounded-md">Femme Enceinte (Rayons X / Médicaments)</span>
                }
              </div>
            </div>
          </div>
        }

        <!-- NAVIGATION TABS FOR PATIENT PROFILE -->
        <div class="flex border-b border-slate-200 gap-2 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            (click)="currentTab = 'odontogram'"
            [class.border-blue-600]="currentTab === 'odontogram'"
            [class.text-blue-600]="currentTab === 'odontogram'"
            [class.border-transparent]="currentTab !== 'odontogram'"
            [class.text-slate-500]="currentTab !== 'odontogram'"
            class="pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">medical_information</mat-icon>
            Odontogramme Interactif
          </button>

          <button
            type="button"
            (click)="currentTab = 'medical_record'"
            [class.border-blue-600]="currentTab === 'medical_record'"
            [class.text-blue-600]="currentTab === 'medical_record'"
            [class.border-transparent]="currentTab !== 'medical_record'"
            [class.text-slate-500]="currentTab !== 'medical_record'"
            class="pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">health_and_safety</mat-icon>
            Antécédents & Dossier Médical
          </button>

          <button
            type="button"
            (click)="currentTab = 'consultations'"
            [class.border-blue-600]="currentTab === 'consultations'"
            [class.text-blue-600]="currentTab === 'consultations'"
            [class.border-transparent]="currentTab !== 'consultations'"
            [class.text-slate-500]="currentTab !== 'consultations'"
            class="pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">clinical_notes</mat-icon>
            Consultations & Soins ({{ patientConsultations().length }})
          </button>

          <button
            type="button"
            (click)="currentTab = 'invoices'"
            [class.border-blue-600]="currentTab === 'invoices'"
            [class.text-blue-600]="currentTab === 'invoices'"
            [class.border-transparent]="currentTab !== 'invoices'"
            [class.text-slate-500]="currentTab !== 'invoices'"
            class="pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">receipt_long</mat-icon>
            Factures & Règlement ({{ patientInvoices().length }})
          </button>

          <button
            type="button"
            (click)="currentTab = 'prescriptions'"
            [class.border-blue-600]="currentTab === 'prescriptions'"
            [class.text-blue-600]="currentTab === 'prescriptions'"
            [class.border-transparent]="currentTab !== 'prescriptions'"
            [class.text-slate-500]="currentTab !== 'prescriptions'"
            class="pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">description</mat-icon>
            Ordonnances ({{ patientPrescriptions().length }})
          </button>

          <button
            type="button"
            (click)="currentTab = 'documents'"
            [class.border-blue-600]="currentTab === 'documents'"
            [class.text-blue-600]="currentTab === 'documents'"
            [class.border-transparent]="currentTab !== 'documents'"
            [class.text-slate-500]="currentTab !== 'documents'"
            class="pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">folder_open</mat-icon>
            Documents & Radiographies ({{ patientDocuments().length }})
          </button>
        </div>

        <!-- TAB CONTENT 1: ODONTOGRAM -->
        @if (currentTab === 'odontogram') {
          <app-odontogram
            [teethData]="p.teeth"
            [dentistMode]="p.dentitionType === 'pediatric' ? 'pediatric' : 'adult'"
            (toothSelected)="onToothSelected($event)">
          </app-odontogram>
        }

        <!-- TAB CONTENT 2: DOSSIER MÉDICAL & ANTÉCÉDENTS -->
        @if (currentTab === 'medical_record') {
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <!-- Left 2 Cols: Pathologies, Habits, Dental History -->
            <div class="md:col-span-2 space-y-6">
              <!-- Pathologies Générales -->
              <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <mat-icon class="text-blue-600">monitor_heart</mat-icon>
                  Pathologies & Alertes Systémiques
                </h3>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-red-50]="p.medicalHistory.hasDiabetes" [class.border-red-200]="p.medicalHistory.hasDiabetes"
                    [class.bg-slate-50]="!p.medicalHistory.hasDiabetes" [class.border-slate-200]="!p.medicalHistory.hasDiabetes">
                    <span class="font-medium text-slate-800">Diabète</span>
                    <span class="font-bold" [class.text-red-700]="p.medicalHistory.hasDiabetes" [class.text-slate-400]="!p.medicalHistory.hasDiabetes">
                      {{ p.medicalHistory.hasDiabetes ? 'OUI' : 'NON' }}
                    </span>
                  </div>

                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-red-50]="p.medicalHistory.hasHypertension" [class.border-red-200]="p.medicalHistory.hasHypertension"
                    [class.bg-slate-50]="!p.medicalHistory.hasHypertension" [class.border-slate-200]="!p.medicalHistory.hasHypertension">
                    <span class="font-medium text-slate-800">Hypertension Artérielle (HTA)</span>
                    <span class="font-bold" [class.text-red-700]="p.medicalHistory.hasHypertension" [class.text-slate-400]="!p.medicalHistory.hasHypertension">
                      {{ p.medicalHistory.hasHypertension ? 'OUI' : 'NON' }}
                    </span>
                  </div>

                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-amber-50]="p.medicalHistory.takingAnticoagulants" [class.border-amber-200]="p.medicalHistory.takingAnticoagulants"
                    [class.bg-slate-50]="!p.medicalHistory.takingAnticoagulants" [class.border-slate-200]="!p.medicalHistory.takingAnticoagulants">
                    <span class="font-medium text-slate-800">Anticoagulants / Antiagrégants</span>
                    <span class="font-bold" [class.text-amber-800]="p.medicalHistory.takingAnticoagulants" [class.text-slate-400]="!p.medicalHistory.takingAnticoagulants">
                      {{ p.medicalHistory.takingAnticoagulants ? 'OUI' : 'NON' }}
                    </span>
                  </div>

                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-red-50]="p.medicalHistory.hasHeartDisease" [class.border-red-200]="p.medicalHistory.hasHeartDisease"
                    [class.bg-slate-50]="!p.medicalHistory.hasHeartDisease" [class.border-slate-200]="!p.medicalHistory.hasHeartDisease">
                    <span class="font-medium text-slate-800">Cardiopathie / Valvulopathie</span>
                    <span class="font-bold" [class.text-red-700]="p.medicalHistory.hasHeartDisease" [class.text-slate-400]="!p.medicalHistory.hasHeartDisease">
                      {{ p.medicalHistory.hasHeartDisease ? 'OUI' : 'NON' }}
                    </span>
                  </div>

                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-amber-50]="p.medicalHistory.hasAsthma" [class.border-amber-200]="p.medicalHistory.hasAsthma"
                    [class.bg-slate-50]="!p.medicalHistory.hasAsthma" [class.border-slate-200]="!p.medicalHistory.hasAsthma">
                    <span class="font-medium text-slate-800">Asthme / Allergies Respiratoires</span>
                    <span class="font-bold" [class.text-amber-800]="p.medicalHistory.hasAsthma" [class.text-slate-400]="!p.medicalHistory.hasAsthma">
                      {{ p.medicalHistory.hasAsthma ? 'OUI' : 'NON' }}
                    </span>
                  </div>

                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-amber-50]="p.medicalHistory.hasHepatitis" [class.border-amber-200]="p.medicalHistory.hasHepatitis"
                    [class.bg-slate-50]="!p.medicalHistory.hasHepatitis" [class.border-slate-200]="!p.medicalHistory.hasHepatitis">
                    <span class="font-medium text-slate-800">Hépatite B / C</span>
                    <span class="font-bold" [class.text-amber-800]="p.medicalHistory.hasHepatitis" [class.text-slate-400]="!p.medicalHistory.hasHepatitis">
                      {{ p.medicalHistory.hasHepatitis ? 'OUI' : 'NON' }}
                    </span>
                  </div>

                  <div class="p-3 rounded-xl border flex items-center justify-between"
                    [class.bg-pink-50]="p.medicalHistory.isPregnant" [class.border-pink-200]="p.medicalHistory.isPregnant"
                    [class.bg-slate-50]="!p.medicalHistory.isPregnant" [class.border-slate-200]="!p.medicalHistory.isPregnant">
                    <span class="font-medium text-slate-800">Grossesse en cours</span>
                    <span class="font-bold" [class.text-pink-700]="p.medicalHistory.isPregnant" [class.text-slate-400]="!p.medicalHistory.isPregnant">
                      {{ p.medicalHistory.isPregnant ? 'OUI' : 'NON' }}
                    </span>
                  </div>
                </div>

                @if (p.medicalHistory.allergies && p.medicalHistory.allergies.length > 0) {
                  <div class="mt-4 p-3 bg-purple-50 rounded-xl border border-purple-200 text-xs">
                    <span class="font-bold text-purple-900">Allergies déclarées :</span>
                    <span class="text-purple-800 ml-2 font-medium">{{ p.medicalHistory.allergies.join(', ') }}</span>
                  </div>
                }
              </div>

              <!-- Habitudes Bucco-dentaires & Vie -->
              <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <mat-icon class="text-blue-600">psychology</mat-icon>
                  Habitudes de Vie & Hygiène
                </h3>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span class="block text-[11px] text-slate-500">Tabagisme</span>
                    <span class="font-bold text-slate-800 mt-1 block">
                      {{ (p.medicalHistory.smoker || p.medicalHistory.habits?.smoker) ? 'Fumeur' : 'Non-fumeur' }}
                    </span>
                  </div>

                  <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span class="block text-[11px] text-slate-500">Bruxisme (Grincement)</span>
                    <span class="font-bold text-slate-800 mt-1 block">
                      {{ p.medicalHistory.dentalHistory?.hasBruxism ? 'Présent' : 'Non' }}
                    </span>
                  </div>

                  <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span class="block text-[11px] text-slate-500">Brossage</span>
                    <span class="font-bold text-slate-800 mt-1 block">
                      {{ p.medicalHistory.habits?.brushingFrequency ? p.medicalHistory.habits?.brushingFrequency + 'x / jour' : '2x / jour' }}
                    </span>
                  </div>

                  <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span class="block text-[11px] text-slate-500">Saignements Gencives</span>
                    <span class="font-bold text-slate-800 mt-1 block">
                      {{ p.medicalHistory.dentalHistory?.hasBleedingGums ? 'Oui (Fréquent)' : 'Non' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right 1 Col: Emergency Contact, Guardian & Notes -->
            <div class="space-y-6">
              <!-- Contact d'Urgence -->
              <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <mat-icon class="text-red-600">contact_phone</mat-icon>
                  Personne à Prévenir en Urgence
                </h3>

                @if (p.emergencyContact?.name) {
                  <div class="space-y-2 text-xs text-slate-700">
                    <div>
                      <span class="text-slate-400 block text-[11px]">Nom complet</span>
                      <span class="font-bold text-slate-900">{{ p.emergencyContact?.name }}</span>
                    </div>
                    <div>
                      <span class="text-slate-400 block text-[11px]">Téléphone d'urgence</span>
                      <span class="font-mono font-bold text-blue-600">{{ p.emergencyContact?.phone }}</span>
                    </div>
                    <div>
                      <span class="text-slate-400 block text-[11px]">Lien de parenté</span>
                      <span class="text-slate-800 font-medium">{{ p.emergencyContact?.relation || 'Famille proche' }}</span>
                    </div>
                  </div>
                } @else {
                  <p class="text-xs text-slate-400 italic">Aucun contact d'urgence renseigné.</p>
                }
              </div>

              <!-- Tuteur Légal si Mineur -->
              @if (p.dentitionType === 'pediatric' || p.identification.type === 'minor') {
                <div class="bg-amber-50/70 rounded-2xl border border-amber-200 p-6 shadow-xs">
                  <h3 class="text-sm font-bold text-amber-900 flex items-center gap-2 mb-3">
                    <mat-icon class="text-amber-700">escalator_warning</mat-icon>
                    Tuteur Légal (Mineur)
                  </h3>

                  <div class="space-y-2 text-xs text-amber-950">
                    <div>
                      <span class="text-amber-700 block text-[11px]">Code Massar</span>
                      <span class="font-mono font-bold">{{ p.identification.massarCode || 'Non renseigné' }}</span>
                    </div>
                    <div>
                      <span class="text-amber-700 block text-[11px]">Nom du tuteur</span>
                      <span class="font-bold">{{ p.guardian?.firstName }} {{ p.guardian?.lastName }}</span>
                    </div>
                    <div>
                      <span class="text-amber-700 block text-[11px]">CIN du tuteur</span>
                      <span class="font-mono font-bold">{{ p.guardian?.cin || 'N/A' }}</span>
                    </div>
                    <div>
                      <span class="text-amber-700 block text-[11px]">Téléphone du tuteur</span>
                      <span class="font-mono font-bold">{{ p.guardian?.phone || 'N/A' }}</span>
                    </div>
                  </div>
                </div>
              }

              <!-- Remarques Médicales -->
              @if (p.medicalHistory.generalNotes) {
                <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <h3 class="text-sm font-bold text-slate-900 mb-2">Observations Cliniques</h3>
                  <p class="text-xs text-slate-600 whitespace-pre-wrap">{{ p.medicalHistory.generalNotes }}</p>
                </div>
              }
            </div>

          </div>
        }

        <!-- TAB CONTENT 3: CONSULTATIONS & CLINICAL TIMELINE -->
        @if (currentTab === 'consultations') {
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-xs">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 class="text-sm font-bold text-slate-900">Historique des consultations & Actes Cliniques</h3>
                <p class="text-xs text-slate-500">Traitements réalisés, cotes CNSS & diagnostics</p>
              </div>
              <button
                type="button"
                (click)="showNewConsultationModal.set(true)"
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer">
                <mat-icon class="text-sm">add</mat-icon>
                + Nouvelle Consultation
              </button>
            </div>

            <div class="space-y-4">
              @for (c of patientConsultations(); track c.id) {
                <div class="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                  <div class="flex flex-wrap justify-between items-center text-slate-500 mb-3 gap-2">
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-blue-600 font-mono text-sm">{{ c.consultationNumber }}</span>
                      <span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold text-[10px]">
                        {{ c.dentistName }}
                      </span>
                    </div>
                    <span class="font-medium text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                      {{ c.date }}
                    </span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                    <div>
                      <span class="text-slate-400 text-[11px] block">Motif de consultation :</span>
                      <p class="text-slate-900 font-semibold mt-0.5">{{ c.chiefComplaint }}</p>
                    </div>
                    <div>
                      <span class="text-slate-400 text-[11px] block">Diagnostic posé :</span>
                      <p class="text-slate-800 mt-0.5">{{ c.diagnosis }}</p>
                    </div>
                  </div>

                  <!-- Actes Réalisés -->
                  <div class="pt-3 border-t border-slate-200/60">
                    <span class="text-slate-500 text-[11px] font-bold uppercase tracking-wider block mb-2">
                      Actes Réalisés & Tarification :
                    </span>
                    <div class="flex flex-wrap gap-2">
                      @for (act of c.acts; track act.actCode) {
                        <span class="px-3 py-1.5 bg-white border border-slate-200 text-slate-800 font-semibold rounded-xl text-[11px] shadow-2xs flex items-center gap-2">
                          <span class="text-blue-600 font-mono font-bold">{{ act.actCode }}</span>
                          <span>{{ act.actName }}</span>
                          <span class="text-emerald-700 font-mono font-bold">({{ act.price }} DH)</span>
                        </span>
                      }
                    </div>
                  </div>
                </div>
              } @empty {
                <div class="p-12 text-center text-slate-400">
                  <mat-icon class="text-4xl text-slate-300 mb-2">clinical_notes</mat-icon>
                  <p class="text-xs font-semibold text-slate-600">Aucune consultation enregistrée pour ce patient.</p>
                  <p class="text-[11px] text-slate-400 mt-1">Cliquez sur "+ Nouvelle Consultation" pour ouvrir la première séance clinique.</p>
                </div>
              }
            </div>
          </div>
        }

        <!-- TAB CONTENT 4: INVOICES & PAYMENTS -->
        @if (currentTab === 'invoices') {
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 class="text-sm font-bold text-slate-900">Compte Financier & Factures Émises</h3>
                <p class="text-xs text-slate-500">Historique des devis, factures et règlements patients</p>
              </div>
              
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="showPatientSituation.set(true)"
                  class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer">
                  <mat-icon class="text-sm">print</mat-icon>
                  Situation Solde
                </button>
                <button
                  type="button"
                  (click)="showNewNoteModal.set(true)"
                  class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer">
                  <mat-icon class="text-sm">assignment</mat-icon>
                  + Note d'Honoraires
                </button>
                <button
                  type="button"
                  (click)="showNewInvoiceModal.set(true)"
                  class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer">
                  <mat-icon class="text-sm">add</mat-icon>
                  + Nouvelle Facture
                </button>
              </div>

            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs text-slate-700">
                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                  <tr>
                    <th class="p-3">Facture N°</th>
                    <th class="p-3">Date</th>
                    <th class="p-3 text-right">Montant Total</th>
                    <th class="p-3 text-right">Déjà Réglé</th>
                    <th class="p-3 text-right">Reste à Payer</th>
                    <th class="p-3 text-center">Statut</th>
                    <th class="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (inv of patientInvoices(); track inv.id) {
                    <tr class="hover:bg-slate-50/60">
                      <td class="p-3 font-mono font-bold text-blue-600">{{ inv.invoiceNumber }}</td>
                      <td class="p-3">{{ inv.date }}</td>
                      <td class="p-3 text-right font-mono text-slate-900 font-bold">{{ inv.total }} DH</td>
                      <td class="p-3 text-right font-mono text-emerald-600 font-semibold">{{ inv.paidAmount }} DH</td>
                      <td class="p-3 text-right font-mono font-bold text-amber-700">{{ inv.remainingAmount }} DH</td>
                      <td class="p-3 text-center">
                        <span
                          class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border"
                          [class.bg-emerald-50]="inv.status === 'payee'"
                          [class.text-emerald-700]="inv.status === 'payee'"
                          [class.border-emerald-200]="inv.status === 'payee'"
                          [class.bg-amber-50]="inv.status === 'partiellement_payee'"
                          [class.text-amber-800]="inv.status === 'partiellement_payee'"
                          [class.border-amber-200]="inv.status === 'partiellement_payee'"
                          [class.bg-slate-50]="inv.status === 'validee'"
                          [class.text-slate-700]="inv.status === 'validee'"
                          [class.border-slate-200]="inv.status === 'validee'">
                          {{ inv.status.replace('_', ' ') }}
                        </span>
                      </td>
                      <td class="p-3 text-center flex items-center justify-center gap-2">
                        <button
                          type="button"
                          (click)="selectedInvoice.set(inv)"
                          class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer">
                          Voir / Imprimer
                        </button>
                        @if (inv.remainingAmount > 0) {
                          <button
                            type="button"
                            (click)="recordPaymentForInvoice(inv)"
                            class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shadow-xs transition-colors cursor-pointer">
                            Encaisser
                          </button>
                        }
                        <button
                          type="button"
                          (click)="deleteInvoice(inv.id)"
                          class="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                          title="Supprimer la facture">
                          <mat-icon class="text-sm">delete</mat-icon>
                        </button>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="7" class="p-8 text-center text-slate-400 italic">Aucune facture émise pour ce patient.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- TAB CONTENT 5: PRESCRIPTIONS -->
        @if (currentTab === 'prescriptions') {
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 class="text-sm font-bold text-slate-900">Ordonnances Médicales Émises</h3>
                <p class="text-xs text-slate-500">Prescriptions certifiées avec posologie marocaine</p>
              </div>
              <button
                type="button"
                (click)="showOrdonnanceModal.set(true)"
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer">
                <mat-icon class="text-sm">add</mat-icon>
                + Nouvelle Ordonnance
              </button>
            </div>

            <div class="space-y-3">
              @for (ord of patientPrescriptions(); track ord.id) {
                <div class="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span class="font-bold text-blue-600 font-mono">{{ ord.prescriptionNumber }}</span>
                    <span class="text-slate-500 ml-2">Émise le {{ ord.date }} par {{ ord.dentistName }}</span>
                    <p class="text-slate-700 mt-1 font-medium">
                      {{ ord.lines.length }} médicament(s) prescrit(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="showOrdonnanceModal.set(true)"
                    class="px-3.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer">
                    Imprimer / Revoir
                  </button>
                </div>
              } @empty {
                <div class="p-8 text-center text-slate-400 italic">Aucune ordonnance émise pour le moment.</div>
              }
            </div>
          </div>
        }

        @if (currentTab === 'documents') {
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-xs animate-fade-in">
            <div class="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-2">
              <div>
                <h3 class="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <mat-icon class="text-blue-600">folder_shared</mat-icon>
                  Documents, Scanners & Imagerie du Patient
                </h3>
                <p class="text-xs text-slate-500">Rattachez des radiographies panoramiques, bilans, ordonnances externes, ou scans 3D</p>
              </div>
              <button
                type="button"
                (click)="showAddDocForm.set(!showAddDocForm())"
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer">
                <mat-icon class="text-sm">{{ showAddDocForm() ? 'remove_circle' : 'add' }}</mat-icon>
                {{ showAddDocForm() ? 'Fermer' : '+ Nouveau Document' }}
              </button>
            </div>

            <!-- Formulaire d'ajout de document -->
            @if (showAddDocForm()) {
              <div class="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-4 animate-slide-up">
                <div class="flex items-center gap-1.5 text-xs font-bold text-slate-800 pb-2 border-b border-slate-200">
                  <mat-icon class="text-blue-600 text-sm">upload_file</mat-icon>
                  <span>Formulaire Nouveau Document</span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div class="md:col-span-2">
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Titre / Nom du Document *</label>
                    <input
                      type="text"
                      [(ngModel)]="newDocTitle"
                      placeholder="Ex: Scanner Maxillaire 3D, Analyse Sanguine post-op..."
                      class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                  </div>

                  <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Catégorie *</label>
                    <select
                      [(ngModel)]="newDocCategory"
                      class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                      <option value="DOCUMENT">Document Clinique / Scan</option>
                      <option value="PAN">Radio Panoramique (PAN)</option>
                      <option value="CBCT">Scanner 3D CBCT</option>
                      <option value="RPA">Rétro-Alvéolaire (RPA)</option>
                      <option value="ANALYSE">Analyse Biologique / Labo</option>
                      <option value="CERTIFICAT">Certificat Médical</option>
                      <option value="TEL">Téléradiographie (TEL)</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Numéro de Dent (Optionnel)</label>
                    <input
                      type="number"
                      [(ngModel)]="newDocToothNumber"
                      placeholder="Ex: 16, 46, 38..."
                      class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                  </div>

                  <div class="md:col-span-2">
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Notes Cliniques / Observations</label>
                    <input
                      type="text"
                      [(ngModel)]="newDocNotes"
                      placeholder="Ex: Patient présente une résorption osseuse au niveau apical..."
                      class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                  </div>
                </div>

                <!-- Zone de Fichier & Drag and Drop -->
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Fichier / Image du Scanner *</label>
                  
                  <div class="border-2 border-dashed border-slate-200 hover:border-blue-500 bg-white rounded-2xl p-6 text-center transition-all cursor-pointer relative">
                    <input
                      type="file"
                      accept="image/*"
                      class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      (change)="onDocFileChange($event)" />
                    
                    <div class="space-y-2">
                      <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center mx-auto text-blue-600">
                        <mat-icon>cloud_upload</mat-icon>
                      </div>
                      
                      @if (newDocImageBase64) {
                        <div class="text-xs font-semibold text-blue-600">Image chargée avec succès</div>
                        <img [src]="newDocImageBase64" class="max-h-24 mx-auto object-contain rounded-lg border border-slate-200 p-1" referrerpolicy="no-referrer" />
                      } @else {
                        <div class="text-xs font-semibold text-slate-700">Glissez-déposez l'image du document ou cliquez ici</div>
                        <p class="text-[10px] text-slate-400">Formats acceptés : JPG, PNG, GIF, WebP. Taille max : 5 Mo</p>
                      }
                    </div>
                  </div>
                </div>

                <!-- Preset Radiography Options for Easy Seeding -->
                <div class="bg-blue-50/50 p-3 rounded-xl border border-blue-100 flex flex-wrap gap-2 items-center">
                  <span class="text-[10px] font-bold text-blue-800">Modèles d'exemples cliniques rapides :</span>
                  <button type="button" (click)="newDocImageBase64 = 'https://picsum.photos/seed/radio1/1000/600'; newDocTitle = 'Radio Panoramique Complète'; newDocCategory = 'PAN'" class="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-600 font-medium cursor-pointer">
                     Panoramique Dentaire
                  </button>
                  <button type="button" (click)="newDocImageBase64 = 'https://picsum.photos/seed/radio2/1000/600'; newDocTitle = 'Scanner Intra-oral 3D CBCT'; newDocCategory = 'CBCT'" class="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-600 font-medium cursor-pointer">
                     Scanner 3D CBCT
                  </button>
                  <button type="button" (click)="newDocImageBase64 = 'https://picsum.photos/seed/radio3/1000/600'; newDocTitle = 'Bilan Biologique Post-Implantaire'; newDocCategory = 'ANALYSE'" class="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-600 font-medium cursor-pointer">
                     Bilan Biologique
                  </button>
                </div>

                <div class="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    (click)="showAddDocForm.set(false)"
                    class="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer">
                    Annuler
                  </button>
                  <button
                    type="button"
                    (click)="addPatientDocument(p)"
                    class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer">
                    Enregistrer le Document
                  </button>
                </div>
              </div>
            }

            <!-- Liste des documents -->
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              @for (doc of patientDocuments(); track doc.id) {
                <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden hover:shadow-xs hover:border-blue-200 transition-all flex flex-col group">
                  <!-- Aperçu Document -->
                  <div class="aspect-video bg-slate-900 flex items-center justify-center relative overflow-hidden group/img">
                    <img
                      [src]="doc.imageUrl"
                      class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                      alt="Document patient"
                      referrerpolicy="no-referrer" />
                    
                    <div class="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent flex flex-col justify-between p-3 opacity-0 group-hover/img:opacity-100 transition-opacity duration-200">
                      <button
                        type="button"
                        (click)="deletePatientDocument(doc.id)"
                        class="self-end p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-colors cursor-pointer"
                        title="Supprimer ce document">
                        <mat-icon class="text-sm w-4 h-4 flex items-center justify-center">delete</mat-icon>
                      </button>
                      
                      <button
                        type="button"
                        (click)="selectedDocForViewer.set(doc)"
                        class="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer">
                        <mat-icon class="text-xs">zoom_in</mat-icon>
                        Ouvrir le visualisateur HD
                      </button>
                    </div>

                    <!-- Category tag -->
                    <div class="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider text-white shadow-xs"
                      [ngClass]="{
                        'bg-teal-500': doc.category === 'PAN',
                        'bg-purple-500': doc.category === 'DOCUMENT',
                        'bg-blue-500': doc.category === 'CBCT',
                        'bg-rose-500': doc.category === 'RPA',
                        'bg-amber-500': doc.category === 'ANALYSE',
                        'bg-emerald-500': doc.category === 'CERTIFICAT',
                        'bg-slate-500': doc.category === 'TEL'
                      }">
                      {{ doc.category }}
                    </div>
                  </div>

                  <!-- Details -->
                  <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h4 class="font-bold text-slate-800 text-xs line-clamp-1" [title]="doc.title">
                        {{ doc.title }}
                      </h4>
                      <p class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                        <mat-icon class="text-[11px] w-3 h-3 flex items-center justify-center text-slate-400">calendar_month</mat-icon>
                        {{ doc.date }}
                        @if (doc.toothNumber) {
                          <span>• Dent : {{ doc.toothNumber }}</span>
                        }
                      </p>

                      @if (doc.notes) {
                        <p class="text-[10px] text-slate-600 mt-2 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          {{ doc.notes }}
                        </p>
                      }
                    </div>

                    <div class="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px]">
                      <span class="text-slate-400 font-medium">Par {{ doc.uploadedBy || 'Docteur' }}</span>
                      
                      <button
                        type="button"
                        (click)="selectedDocForViewer.set(doc)"
                        class="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-0.5 cursor-pointer">
                        Visualiser
                        <mat-icon class="text-xs w-3 h-3 flex items-center justify-center">chevron_right</mat-icon>
                      </button>
                    </div>
                  </div>
                </div>
              } @empty {
                <div class="col-span-full py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-2 w-full">
                  <mat-icon class="text-4xl text-slate-300">folder_open</mat-icon>
                  <div>
                    <p class="text-xs font-semibold text-slate-600">Aucun document rattaché à ce patient</p>
                    <p class="text-[10px] text-slate-400 mt-0.5">Cliquez sur "+ Nouveau Document" ci-dessus pour ajouter des radiographies, scanners, etc.</p>
                  </div>
                </div>
              }
            </div>
          </div>
        }

      </div>

      <!-- MODAL: NEW CONSULTATION CREATION -->
      @if (showNewConsultationModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div class="bg-white border border-slate-200 text-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">
            
            <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-4 shrink-0">
              <div>
                <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
                  <mat-icon class="text-blue-600">clinical_notes</mat-icon>
                  Nouvelle Consultation & Actes Cliniques
                </h3>
                <p class="text-xs text-slate-500">Patient : {{ p.firstName }} {{ p.lastName }} ({{ p.patientNumber }})</p>
              </div>
              <button
                type="button"
                (click)="showNewConsultationModal.set(false)"
                class="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="overflow-y-auto pr-1 space-y-4 flex-1 text-xs">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Motif de consultation *</label>
                  <input
                    type="text"
                    [(ngModel)]="newConsultChiefComplaint"
                    placeholder="Ex: Douleur vive molaire droite, contrôle semestriel..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Praticien traitant</label>
                  <input
                    type="text"
                    [(ngModel)]="newConsultDentistName"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Diagnostic clinique posé</label>
                <textarea
                  [(ngModel)]="newConsultDiagnosis"
                  rows="2"
                  placeholder="Ex: Pulpite aiguë sur 16, carie occlusale profonde, parodontite localisée..."
                  class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-600"></textarea>
              </div>

              <!-- Acts Selection from Nomenclature with Search -->
              <div>
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <label class="block font-bold text-slate-700">Sélection des Actes Réalisés (Nomenclature CNSS) :</label>
                  <div class="relative flex items-center min-w-[200px]">
                    <span class="absolute left-2.5 text-slate-400">
                      <mat-icon class="text-xs">search</mat-icon>
                    </span>
                    <input
                      type="text"
                      [ngModel]="consultActSearchQuery()"
                      (ngModelChange)="consultActSearchQuery.set($event)"
                      placeholder="Rechercher un acte..."
                      class="w-full pl-8 pr-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600" />
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto border border-slate-200 p-2 rounded-xl bg-slate-50/50">
                  @for (act of filteredDentalActsForConsult(); track act.code) {
                    <button
                      type="button"
                      (click)="toggleConsultationAct(act)"
                      [class.bg-blue-50]="isActSelected(act.code)"
                      [class.border-blue-300]="isActSelected(act.code)"
                      [class.text-blue-900]="isActSelected(act.code)"
                      [class.bg-white]="!isActSelected(act.code)"
                      [class.border-slate-200]="!isActSelected(act.code)"
                      class="p-2 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer">
                      <div class="pr-2">
                        <span class="font-bold font-mono text-blue-600 block text-[11px]">{{ act.code }}</span>
                        <span class="font-semibold text-slate-800 text-[11px] block leading-tight">{{ act.name }}</span>
                      </div>
                      <span class="font-mono font-bold text-emerald-700 text-xs shrink-0">{{ getActDisplayPrice(act) }} DH</span>
                    </button>
                  } @empty {
                    <div class="col-span-2 text-center py-4 text-xs text-slate-500">Aucun acte trouvé pour cette recherche</div>
                  }
                </div>
              </div>

              <!-- Total Selected Acts Summary -->
              <div class="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                <span class="font-bold text-blue-900">Total honoraires consultation :</span>
                <span class="font-mono font-bold text-base text-blue-700">{{ getNewConsultTotal() }} DH</span>
              </div>

              <!-- Consommables Consommés d'Office (Gestion de Stock Automatique) -->
              <div class="p-3 bg-teal-50/50 border border-teal-200 rounded-xl">
                <div class="flex items-center gap-1.5 mb-2 text-teal-900 font-bold">
                  <mat-icon class="text-base text-teal-600">inventory_2</mat-icon>
                  <span>Consommables & Matériaux consommés d'office :</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  @for (c of getAutoConsumedProductsList(); track c.designation) {
                    <span class="inline-flex items-center gap-1 bg-white border border-teal-150 px-2.5 py-1 rounded-full font-semibold text-slate-700 text-[11px] shadow-xs">
                      <span class="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                      {{ c.designation }} 
                      <span class="font-bold text-teal-700 font-mono">x{{ c.quantity }} {{ c.unit }}</span>
                    </span>
                  } @empty {
                    <span class="text-[11px] text-slate-500 italic">Aucun consommable d'office détecté</span>
                  }
                </div>
                <p class="text-[10px] text-teal-700 italic mt-1.5">
                  Ces produits seront déduits de votre stock en temps réel et créés automatiquement s'ils n'existent pas encore.
                </p>
              </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-4 mt-4 border-t border-slate-100 shrink-0">
              <button
                type="button"
                (click)="showNewConsultationModal.set(false)"
                class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
                Annuler
              </button>
              <button
                type="button"
                (click)="saveNewConsultation()"
                class="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5 cursor-pointer">
                <mat-icon class="text-base">save</mat-icon>
                Enregistrer Consultation & Créer Facture
              </button>
            </div>

          </div>
        </div>
      }

      <!-- MODALS -->
      @if (selectedToothNumber()) {
        <app-tooth-detail-modal
          [patientId]="p.id"
          [toothNumber]="selectedToothNumber()!"
          [toothData]="p.teeth[selectedToothNumber()!]"
          (closeModal)="selectedToothNumber.set(null)">
        </app-tooth-detail-modal>
      }

      @if (showFeuilleSoinsModal()) {
        <app-feuille-soins-modal
          [patient]="p"
          (close)="showFeuilleSoinsModal.set(false)">
        </app-feuille-soins-modal>
      }

      @if (showOrdonnanceModal()) {
        <app-ordonnance-modal
          [patient]="p"
          (close)="showOrdonnanceModal.set(false)">
        </app-ordonnance-modal>
      }

      @if (selectedInvoice()) {
        <app-invoice-modal
          [invoice]="selectedInvoice()!"
          [patient]="p"
          (close)="selectedInvoice.set(null)">
        </app-invoice-modal>
      }

      <!-- MODAL: DOCUMENT VISUALIZER LIGHTBOX -->
      @if (selectedDocForViewer()) {
        @let doc = selectedDocForViewer()!;
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div class="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-5xl w-full p-6 shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">
            
            <div class="flex items-center justify-between border-b border-slate-800 pb-4 mb-4 shrink-0 flex-wrap gap-2">
              <div>
                <h3 class="text-base font-bold text-white flex items-center gap-2">
                  <mat-icon class="text-blue-500">center_focus_strong</mat-icon>
                  {{ doc.title }}
                </h3>
                <p class="text-xs text-slate-400">Ajouté le {{ doc.date }} par {{ doc.uploadedBy || 'Docteur' }} • Catégorie: {{ doc.category }}</p>
              </div>
              <button
                type="button"
                (click)="selectedDocForViewer.set(null)"
                class="p-2 hover:bg-slate-800 rounded-full transition-colors cursor-pointer text-slate-400 hover:text-white">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="flex-1 overflow-auto grid grid-cols-1 md:grid-cols-3 gap-6 min-h-0">
              <!-- High-res Viewer Area (2 cols) -->
              <div class="md:col-span-2 bg-black rounded-xl border border-slate-800 flex items-center justify-center relative p-2 overflow-hidden group">
                <img
                  [src]="doc.imageUrl"
                  class="max-w-full max-h-[60vh] object-contain select-none transition-transform duration-300"
                  alt="HD view"
                  referrerpolicy="no-referrer" />
                
                <div class="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-slate-950/80 px-4 py-2 rounded-xl flex items-center gap-4 text-xs backdrop-blur-xs border border-slate-800">
                  <span class="text-slate-300 font-mono">Format HD</span>
                  <span class="text-slate-500">|</span>
                  <span class="text-slate-300">Catégorie: <b class="text-blue-400 font-bold">{{ doc.category }}</b></span>
                  @if (doc.toothNumber) {
                    <span class="text-slate-500">|</span>
                    <span class="text-slate-300">Dent: <b class="text-blue-400 font-bold">{{ doc.toothNumber }}</b></span>
                  }
                </div>
              </div>

              <!-- Metadata Panel (1 col) -->
              <div class="space-y-4 text-xs flex flex-col justify-between h-full">
                <div class="space-y-4">
                  <div class="p-3 bg-slate-800/50 rounded-xl border border-slate-800">
                    <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Détails du Document</span>
                    <div class="space-y-2 mt-1">
                      <div class="flex justify-between py-1 border-b border-slate-800">
                        <span class="text-slate-400">Date d'importation :</span>
                        <span class="font-bold text-slate-200">{{ doc.date }}</span>
                      </div>
                      <div class="flex justify-between py-1 border-b border-slate-800">
                        <span class="text-slate-400">Type de document :</span>
                        <span class="font-bold text-blue-400">{{ doc.category }}</span>
                      </div>
                      @if (doc.toothNumber) {
                        <div class="flex justify-between py-1 border-b border-slate-800">
                          <span class="text-slate-400">Secteur dentaire :</span>
                          <span class="font-bold text-amber-400">Dent {{ doc.toothNumber }}</span>
                        </div>
                      }
                      <div class="flex justify-between py-1">
                        <span class="text-slate-400">Importé par :</span>
                        <span class="font-bold text-slate-200">{{ doc.uploadedBy || 'Administrateur' }}</span>
                      </div>
                    </div>
                  </div>

                  @if (doc.notes) {
                    <div class="p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                      <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Rapport & Notes Cliniques</span>
                      <p class="text-slate-300 leading-relaxed italic mt-1 font-medium">
                        " {{ doc.notes }} "
                      </p>
                    </div>
                  } @else {
                    <div class="p-3 bg-slate-800/10 rounded-xl border border-slate-800/50 border-dashed text-center text-slate-500 italic">
                      Aucune note clinique renseignée.
                    </div>
                  }
                </div>

                <div class="space-y-2 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    (click)="selectedDocForViewer.set(null)"
                    class="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl font-bold transition-all cursor-pointer text-center">
                    Fermer le Visualisateur
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        @if (showEditModal()) {
          <app-patient-form
            [patientToEdit]="p"
            (closeModal)="showEditModal.set(false)"
            (patientUpdated)="save($event)">
          </app-patient-form>
        }
        @if (showPatientSituation()) {
          <app-patient-situation-print
            [patient]="p"
            [invoices]="patientInvoices()"
            (closeModal)="showPatientSituation.set(false)">
          </app-patient-situation-print>
        }

        @if (showNewInvoiceModal()) {
          <app-invoice-creator
            [patientId]="p.id"
            [patientName]="p.firstName + ' ' + p.lastName"
            [patientCin]="p.identification.cin"
            (closeModal)="showNewInvoiceModal.set(false)">
          </app-invoice-creator>
        }

        @if (showNewNoteModal()) {
          <app-note-honoraire-creator
            [patientId]="p.id"
            [patientName]="p.firstName + ' ' + p.lastName"
            (closeModal)="showNewNoteModal.set(false)">
          </app-note-honoraire-creator>
        }

        @if (showAppointmentModal()) {
          <app-appointment-booking-modal
            [initialPatientId]="p.id"
            (closeModal)="showAppointmentModal.set(false)">
          </app-appointment-booking-modal>
        }

        @if (showOrdonnanceModal()) {
          <app-ordonnance-modal
            [patient]="p"
            (closeModal)="showOrdonnanceModal.set(false)">
          </app-ordonnance-modal>
        }

        @if (showFeuilleSoinsModal()) {
          <app-feuille-soins-modal
            [patient]="p"
            (closeModal)="showFeuilleSoinsModal.set(false)">
          </app-feuille-soins-modal>
        }
      }
    }
  `
})
export class PatientDetailComponent {
  service = inject(DentalDataService);
  dbConfigService = inject(DatabaseConfigService);

  onEscapePressed() {
    this.selectedToothNumber.set(null);
    this.showEditModal.set(false);
    this.showAppointmentModal.set(false);
    this.showFeuilleSoinsModal.set(false);
    this.showOrdonnanceModal.set(false);
    this.showNewConsultationModal.set(false);
    this.selectedInvoice.set(null);
    this.showNewInvoiceModal.set(false);
    this.showNewNoteModal.set(false);
    this.showPatientSituation.set(false);
    this.selectedNote.set(null);
  }

  patientId = input.required<string>();
  backToList = output<void>();

  save(patient: Patient) {
    const cabinetId = this.dbConfigService.activeCabinetId();

    const updatedPatient: Patient & { cabinetId: string } = {
      ...patient,
      cabinetId: (patient as Patient & { cabinetId?: string }).cabinetId || cabinetId,
      updatedAt: new Date().toISOString().split('T')[0]
    };

    this.service.update(updatedPatient);
    this.showEditModal.set(false);
  }

  savePatient(patient: Patient) {
    this.save(patient);
  }

  deleteInvoice(id: string) {
    if (confirm('Voulez-vous vraiment supprimer cette facture ? Le solde lié sera automatiquement mis à jour.')) {
      this.service.deleteInvoice(id);
    }
  }

  currentTab: 'odontogram' | 'medical_record' | 'consultations' | 'invoices' | 'prescriptions' | 'documents' = 'odontogram';

  selectedToothNumber = signal<number | null>(null);
  showEditModal = signal<boolean>(false);
  showAppointmentModal = signal<boolean>(false);
  showFeuilleSoinsModal = signal<boolean>(false);
  showOrdonnanceModal = signal<boolean>(false);
  showNewConsultationModal = signal<boolean>(false);
  selectedInvoice = signal<Invoice | null>(null);

  showNewInvoiceModal = signal<boolean>(false);
  showNewNoteModal = signal<boolean>(false);
  showPatientSituation = signal<boolean>(false);
  selectedNote = signal<NoteHonoraire | null>(null);

  patientNotesHonoraire = computed(() => {
    return this.service.notesHonoraire().filter(n => n.patientId === this.patientId());
  });


  // New consultation fields
  newConsultChiefComplaint = '';
  newConsultDiagnosis = '';
  newConsultDentistName = 'Dr. Amine Berrada';
  selectedConsultActs = signal<DentalAct[]>([]);
  consultActSearchQuery = signal<string>('');
  filteredDentalActsForConsult = computed(() => {
    const query = this.consultActSearchQuery().toLowerCase().trim();
    const acts = this.service.dentalActs();
    if (!query) return acts;
    return acts.filter(a => 
      a.code.toLowerCase().includes(query) || 
      (a.codeNGAP && a.codeNGAP.toLowerCase().includes(query)) ||
      a.name.toLowerCase().includes(query) || 
      a.category.toLowerCase().includes(query)
    );
  });

  // Document management fields
  showAddDocForm = signal<boolean>(false);
  newDocTitle = '';
  newDocCategory: RadioCategory = 'DOCUMENT';
  newDocToothNumber: number | undefined = undefined;
  newDocNotes = '';
  newDocImageBase64 = '';
  selectedDocForViewer = signal<RadiographyDocument | null>(null);

  activePatient = computed(() => {
    return this.service.patients().find(p => p.id === this.patientId());
  });

  patientConsultations = computed(() => {
    return this.service.consultations().filter(c => c.patientId === this.patientId());
  });

  patientInvoices = computed(() => {
    return this.service.invoices().filter(i => i.patientId === this.patientId());
  });

  patientPrescriptions = computed(() => {
    return this.service.prescriptions().filter(o => o.patientId === this.patientId());
  });

  patientDocuments = computed(() => {
    return this.service.radiographies().filter(r => r.patientId === this.patientId());
  });

  hasMedicalAlerts(): boolean {
    const p = this.activePatient();
    if (!p) return false;
    const mh = p.medicalHistory;
    return !!(mh.hasDiabetes || mh.hasHypertension || mh.takingAnticoagulants || mh.hasHeartDisease || mh.hasHepatitis || mh.isPregnant || (mh.allergies && mh.allergies.length > 0));
  }

  getPatientAge(): number {
    const p = this.activePatient();
    if (!p) return 0;
    return this.service.calculateAge(p.birthDate) ?? 0;
  }

  getActDisplayPrice(act: DentalAct): number {
    return act.clinicPrice || act.tnrPrice || act.priceDefault || 200;
  }

  onToothSelected(num: number) {
    this.selectedToothNumber.set(num);
  }

  toggleConsultationAct(act: DentalAct) {
    const current = this.selectedConsultActs();
    const exists = current.some(a => a.code === act.code);
    if (exists) {
      this.selectedConsultActs.set(current.filter(a => a.code !== act.code));
    } else {
      this.selectedConsultActs.set([...current, act]);
    }
  }

  isActSelected(code: string): boolean {
    return this.selectedConsultActs().some(a => a.code === code);
  }

  getNewConsultTotal(): number {
    return this.selectedConsultActs().reduce((sum, a) => sum + this.getActDisplayPrice(a), 0);
  }

  getAutoConsumedProductsList() {
    const acts = this.selectedConsultActs().map(a => ({ actCode: a.code, actName: a.name }));
    if (acts.length === 0) {
      acts.push({ actCode: 'ACT-101', actName: 'Consultation & Bilan Bucco-Dentaire' });
    }
    return this.service.getConsumablesForActs(acts);
  }

  saveNewConsultation() {
    const p = this.activePatient();
    if (!p) return;

    if (!this.newConsultChiefComplaint.trim()) {
      alert('Veuillez renseigner le motif de consultation.');
      return;
    }

    const count = this.service.consultations().length + 1;
    const acts = this.selectedConsultActs().map(a => ({
      actCode: a.code,
      actName: a.name,
      price: this.getActDisplayPrice(a),
      status: 'non_facture' as const
    }));

    if (acts.length === 0) {
      acts.push({
        actCode: 'ACT-101',
        actName: 'Consultation & Bilan Bucco-Dentaire',
        price: 200, status: "non_facture" as const
      });
    }



    const newConsult: Consultation = {
      id: `CONS-${Date.now()}`,
      consultationNumber: `CONS-2026-${count.toString().padStart(4, '0')}`,
      patientId: p.id,
      dentistId: 'usr-1',
      dentistName: this.newConsultDentistName || 'Dr. Amine Berrada',
      date: new Date().toISOString().split('T')[0],
      chiefComplaint: this.newConsultChiefComplaint,
      diagnosis: this.newConsultDiagnosis || 'Examen clinique',
      treatedTeeth: [],
      acts
    };

    // Save consultation with Firestore sync
    this.service.addConsultation(newConsult);

    // AUTOMATIC STOCK DEDUCTION AND CONSUMABLES CREATION
    this.service.autoConsumeConsumablesForActs(acts, p.id, `${p.firstName} ${p.lastName}`, newConsult.id);

    // Create corresponding invoice automatically with Firestore sync
    
    // Reset and close
    this.newConsultChiefComplaint = '';
    this.newConsultDiagnosis = '';
    this.selectedConsultActs.set([]);
    this.showNewConsultationModal.set(false);
  }



  recordPaymentForInvoice(inv: Invoice) {
    const p = this.activePatient();
    if (!p) return;

    const amount = prompt(`Entrez le montant du versement pour la facture ${inv.invoiceNumber} (DH):`, inv.remainingAmount.toString());
    if (!amount) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    this.service.addPayment({
      invoiceId: inv.id,
      patientId: p.id,
      patientName: `${p.firstName} ${p.lastName}`,
      date: new Date().toISOString().split('T')[0],
      amount: numAmount,
      method: 'especes',
      receivedBy: this.service.currentUser().name
    });
  }

  onDocFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.newDocImageBase64 = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  addPatientDocument(p: Patient) {
    if (!this.newDocTitle.trim()) {
      alert('Veuillez renseigner un titre pour le document.');
      return;
    }
    const finalImage = this.newDocImageBase64 || 'https://picsum.photos/seed/radio_fallback/800/500';
    
    this.service.addRadiography({
      patientId: p.id,
      patientName: `${p.firstName} ${p.lastName}`,
      title: this.newDocTitle.trim(),
      category: this.newDocCategory,
      date: new Date().toISOString().split('T')[0],
      imageUrl: finalImage,
      toothNumber: this.newDocToothNumber || undefined,
      notes: this.newDocNotes.trim() || undefined
    });

    // Reset form fields
    this.newDocTitle = '';
    this.newDocCategory = 'DOCUMENT';
    this.newDocToothNumber = undefined;
    this.newDocNotes = '';
    this.newDocImageBase64 = '';
    this.showAddDocForm.set(false);
  }

  deletePatientDocument(id: string) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce document définitivement ?')) {
      this.service.deleteRadiography(id);
      if (this.selectedDocForViewer()?.id === id) {
        this.selectedDocForViewer.set(null);
      }
    }
  }
}
