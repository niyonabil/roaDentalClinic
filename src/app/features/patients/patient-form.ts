import { Component, output, inject, input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Patient, PatientType, PatientInsurance } from '../../core/models/dental.types';
import { DentalDataService } from '../../core/services/dental-data.service';

@Component({
  selector: 'app-patient-form',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div
      (click)="closeModal.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div
        (click)="$event.stopPropagation()"
        class="bg-white border border-slate-200 text-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl relative my-8 max-h-[90vh] flex flex-col">
        
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-4 shrink-0">
          <div class="flex items-center gap-3">
            <div class="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <mat-icon>person_add</mat-icon>
            </div>
            <div>
              <h3 class="text-base font-black text-slate-900">
                @if (patientToEdit()) {
                  Modifier le Dossier Patient Électronique
                } @else {
                  Nouveau Dossier Patient Électronique
                }
              </h3>
              <p class="text-xs text-slate-500">
                @if (patientToEdit()) {
                  Mise à jour conforme aux normes CNSS / CNOPS & déontologie médicale
                } @else {
                  Création conforme aux normes CNSS / CNOPS & déontologie médicale
                }
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="closeModal.emit()"
            class="text-slate-400 hover:text-slate-600 p-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        @if (validationError) {
          <div class="p-3 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <mat-icon class="text-sm shrink-0">error</mat-icon>
            <span>{{ validationError }}</span>
          </div>
        }

        <!-- Section Tabs Navigation -->
        <div class="flex border-b border-slate-200 mb-4 gap-1 text-xs font-semibold overflow-x-auto shrink-0">
          <button
            type="button"
            (click)="activeTab = 'identity'"
            [class.border-blue-600]="activeTab === 'identity'"
            [class.text-blue-600]="activeTab === 'identity'"
            [class.border-transparent]="activeTab !== 'identity'"
            [class.text-slate-500]="activeTab !== 'identity'"
            class="pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">badge</mat-icon>
            1. Identité & Contact
          </button>

          <button
            type="button"
            (click)="activeTab = 'identification'"
            [class.border-blue-600]="activeTab === 'identification'"
            [class.text-blue-600]="activeTab === 'identification'"
            [class.border-transparent]="activeTab !== 'identification'"
            [class.text-slate-500]="activeTab !== 'identification'"
            class="pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">fingerprint</mat-icon>
            2. CIN / Massar / Tuteur
          </button>

          <button
            type="button"
            (click)="activeTab = 'insurance'"
            [class.border-blue-600]="activeTab === 'insurance'"
            [class.text-blue-600]="activeTab === 'insurance'"
            [class.border-transparent]="activeTab !== 'insurance'"
            [class.text-slate-500]="activeTab !== 'insurance'"
            class="pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">health_and_safety</mat-icon>
            3. Assurance AMO & Mutuelle
          </button>

          <button
            type="button"
            (click)="activeTab = 'medical'"
            [class.border-blue-600]="activeTab === 'medical'"
            [class.text-blue-600]="activeTab === 'medical'"
            [class.border-transparent]="activeTab !== 'medical'"
            [class.text-slate-500]="activeTab !== 'medical'"
            class="pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <mat-icon class="text-base">medical_information</mat-icon>
            4. Antécédents Médicaux
          </button>
        </div>

        <div class="overflow-y-auto flex-1 pr-1 space-y-4">
          <!-- TAB 1: IDENTITY & CONTACT -->
          @if (activeTab === 'identity') {
            <div class="space-y-4">
              <!-- Photo du Patient -->
              <div class="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-4 items-center">
                <div class="relative w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 overflow-hidden shrink-0 shadow-sm">
                  @if (photoUrl) {
                    <img [src]="photoUrl" class="w-full h-full object-cover" alt="Patient Preview" />
                    <button type="button" (click)="photoUrl = ''" class="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 shadow-sm transition-all cursor-pointer">
                      <mat-icon class="text-xs w-4 h-4 flex items-center justify-center">delete</mat-icon>
                    </button>
                  } @else {
                    <mat-icon class="text-4xl text-slate-300">account_circle</mat-icon>
                  }
                </div>

                <div class="flex-1 space-y-1.5 text-center md:text-left">
                  <span class="text-xs font-bold text-slate-800">Photo du Patient</span>
                  <p class="text-[10px] text-slate-500">Ajoutez une photo pour faciliter l'identification dans la salle d'attente et sur les ordonnances.</p>
                  
                  <div class="flex flex-wrap gap-1.5 justify-center md:justify-start">
                    <label class="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold shadow-xs cursor-pointer flex items-center gap-1">
                      <mat-icon class="text-xs">photo_camera</mat-icon>
                      <span>Parcourir...</span>
                      <input type="file" accept="image/*" class="hidden" (change)="onFileChange($event)" />
                    </label>

                    <!-- Predefined Clinical Avatars for Quick Setup -->
                    <button type="button" (click)="selectPresetAvatar('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150')" class="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[10px] text-slate-600 font-semibold cursor-pointer">
                      👨 Homme
                    </button>
                    <button type="button" (click)="selectPresetAvatar('https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150')" class="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[10px] text-slate-600 font-semibold cursor-pointer">
                      👩 Femme
                    </button>
                    <button type="button" (click)="selectPresetAvatar('https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150')" class="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[10px] text-slate-600 font-semibold cursor-pointer">
                      👦 Enfant G
                    </button>
                    <button type="button" (click)="selectPresetAvatar('https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150')" class="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[10px] text-slate-600 font-semibold cursor-pointer">
                      👧 Enfant F
                    </button>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Type de Dossier *</label>
                  <select
                    [(ngModel)]="patientType"
                    (change)="onPatientTypeChange()"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="adult">Adulte (CIN / CNIE)</option>
                    <option value="minor">Mineur / Enfant (Code Massar / Pédiatrique)</option>
                    <option value="foreign">Patient Étranger (Passeport / Résidence)</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Prénom (Français) *</label>
                  <input
                    type="text"
                    [(ngModel)]="firstName"
                    placeholder="Ex: Yassine"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Nom (Français) *</label>
                  <input
                    type="text"
                    [(ngModel)]="lastName"
                    placeholder="Ex: Alaoui"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">الاسم الشخصي (بالعربية)</label>
                  <input
                    type="text"
                    dir="rtl"
                    [(ngModel)]="arabicFirstName"
                    placeholder="ياسين"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-arabic" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">الاسم العائلي (بالعربية)</label>
                  <input
                    type="text"
                    dir="rtl"
                    [(ngModel)]="arabicLastName"
                    placeholder="العلوي"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-arabic" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Sexe & Civilité *</label>
                  <select
                    [(ngModel)]="gender"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="M">Homme / Masculin (M)</option>
                    <option value="F">Femme / Féminin (F)</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <label class="block text-xs font-semibold text-slate-700">Date de Naissance *</label>
                    @if (birthDate) {
                      <span class="text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded-full font-mono">
                        {{ getCalculatedAgeLabel() }}
                      </span>
                    }
                  </div>
                  <input
                    type="date"
                    [(ngModel)]="birthDate"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Profession</label>
                  <input
                    type="text"
                    [(ngModel)]="profession"
                    placeholder="Ex: Ingénieur, Enseignant..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Nationalité</label>
                  <input
                    type="text"
                    [(ngModel)]="nationality"
                    placeholder="Marocaine"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Téléphone Principal *</label>
                  <input
                    type="tel"
                    [(ngModel)]="phone"
                    placeholder="+212 661 00 00 00"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">WhatsApp / 2ème Tél</label>
                  <input
                    type="tel"
                    [(ngModel)]="whatsApp"
                    placeholder="+212 661 00 00 00"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    [(ngModel)]="email"
                    placeholder="patient@email.ma"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Adresse Domicile</label>
                  <input
                    type="text"
                    [(ngModel)]="address"
                    placeholder="Ex: 12 Boulevard Anfa, Résidence Al Manar"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Ville</label>
                  <input
                    type="text"
                    [(ngModel)]="city"
                    placeholder="Casablanca"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <!-- Emergency Contact Section -->
              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <h5 class="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                  <mat-icon class="text-sm text-red-500">contact_emergency</mat-icon>
                  Personne à contacter en cas d'urgence
                </h5>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <input
                      type="text"
                      [(ngModel)]="emergencyContactName"
                      placeholder="Nom complet"
                      class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <input
                      type="text"
                      [(ngModel)]="emergencyContactRelation"
                      placeholder="Lien (Conjoint, Frère, Ami...)"
                      class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <input
                      type="tel"
                      [(ngModel)]="emergencyContactPhone"
                      placeholder="Téléphone d'urgence"
                      class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                  </div>
                </div>
              </div>
            </div>
          }

          <!-- TAB 2: IDENTIFICATION & GUARDIAN -->
          @if (activeTab === 'identification') {
            <div class="space-y-4">
              @if (patientType === 'adult') {
                <div class="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <h4 class="text-xs font-bold text-blue-600 mb-3 uppercase flex items-center gap-1.5">
                    <mat-icon class="text-sm">badge</mat-icon>
                    Identification Adulte (CIN / CNIE Marocaine)
                  </h4>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">N° CIN / CNIE *</label>
                      <input
                        type="text"
                        [(ngModel)]="cin"
                        placeholder="Ex: BE892014"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">Date de Délivrance CIN</label>
                      <input
                        type="date"
                        [(ngModel)]="cinDeliveryDate"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                    </div>
                  </div>
                </div>
              } @else if (patientType === 'minor') {
                <div class="p-4 bg-amber-50/70 rounded-xl border border-amber-200 space-y-4">
                  <div class="flex items-center gap-2 text-amber-900 text-xs font-bold uppercase">
                    <mat-icon class="text-sm text-amber-600">child_care</mat-icon>
                    Identification Enfant / Mineur (Massar & Acte de Naissance)
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">Code Massar (Élève)</label>
                      <input
                        type="text"
                        [(ngModel)]="massarCode"
                        placeholder="Ex: G139281745"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">N° Acte de Naissance / Registre</label>
                      <input
                        type="text"
                        [(ngModel)]="birthCertificateNo"
                        placeholder="Ex: 4821/2016"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                    </div>
                  </div>

                  <div class="border-t border-amber-200 pt-3">
                    <h5 class="text-xs font-bold text-slate-900 mb-3">Rattachement au Parent / Tuteur Légal</h5>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-600 mb-1">Lien de Parenté</label>
                        <select
                          [(ngModel)]="guardianRelation"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                          <option value="father">Père</option>
                          <option value="mother">Mère</option>
                          <option value="tuteur_legal">Tuteur Légal</option>
                        </select>
                      </div>

                      <div>
                        <label class="block text-[11px] font-semibold text-slate-600 mb-1">Prénom Parent</label>
                        <input
                          type="text"
                          [(ngModel)]="guardianFirstName"
                          placeholder="Ahmed"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                      </div>

                      <div>
                        <label class="block text-[11px] font-semibold text-slate-600 mb-1">Nom Parent</label>
                        <input
                          type="text"
                          [(ngModel)]="guardianLastName"
                          placeholder="Alaoui"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-600 mb-1">CIN Parent / Tuteur</label>
                        <input
                          type="text"
                          [(ngModel)]="guardianCin"
                          placeholder="BE892014"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-600 mb-1">Téléphone Parent</label>
                        <input
                          type="tel"
                          [(ngModel)]="guardianPhone"
                          placeholder="+212 661 00 00 00"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                      </div>
                    </div>
                  </div>
                </div>
              } @else {
                <div class="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <h4 class="text-xs font-bold text-blue-600 mb-3 uppercase flex items-center gap-1.5">
                    <mat-icon class="text-sm">public</mat-icon>
                    Patient Étranger / Non-Résident
                  </h4>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">N° Passeport</label>
                      <input
                        type="text"
                        [(ngModel)]="passportNumber"
                        placeholder="Ex: 18A92817"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">Carte de Séjour Maroc</label>
                      <input
                        type="text"
                        [(ngModel)]="residenceCard"
                        placeholder="Ex: CS-283921"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                    </div>
                  </div>
                </div>
              }
            </div>
          }

          <!-- TAB 3: INSURANCE AMO (CNSS / CNOPS) -->
          @if (activeTab === 'insurance') {
            <div class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Organisme d'Assurance *</label>
                  <select
                    [(ngModel)]="insuranceProvider"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="CNSS">CNSS (Caisse Nationale de Sécurité Sociale - AMO)</option>
                    <option value="CNOPS">CNOPS (Secteur Public - AMO)</option>
                    <option value="SAHAM_SANLAM">Saham / Sanlam Assurance</option>
                    <option value="RMA">RMA Watanya</option>
                    <option value="WAFA_ASSURANCE">Wafa Assurance</option>
                    <option value="MUTUELLE_GENERALE">Mutuelle Générale (MGPAP)</option>
                    <option value="AUTRE">Autre Mutuelle Privée</option>
                    <option value="AUCUNE">Aucune (Paiement Direct / Privé)</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Statut Bénéficiaire</label>
                  <select
                    [(ngModel)]="beneficiaryType"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="assure_principal">Assuré Principal (Adhérent direct)</option>
                    <option value="conjoint">Conjoint (Ayant-droit)</option>
                    <option value="enfant">Enfant (Ayant-droit)</option>
                  </select>
                </div>
              </div>

              @if (insuranceProvider !== 'AUCUNE') {
                <div class="p-4 bg-blue-50/50 rounded-xl border border-blue-100 space-y-4">
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">N° Immatriculation AMO</label>
                      <input
                        type="text"
                        [(ngModel)]="immatriculation"
                        placeholder="Ex: 982736410"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 font-mono placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                    </div>

                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">N° Police / Affiliation</label>
                      <input
                        type="text"
                        [(ngModel)]="policyNumber"
                        placeholder="Ex: 109283746"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 font-mono placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                    </div>

                    <div>
                      <label class="block text-xs font-semibold text-slate-700 mb-1">Taux Couverture (%)</label>
                      <input
                        type="number"
                        [(ngModel)]="coveragePercentage"
                        min="0"
                        max="100"
                        class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-mono" />
                    </div>
                  </div>

                  @if (beneficiaryType !== 'assure_principal') {
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-blue-200/60 pt-3">
                      <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Nom Complet Assuré Principal</label>
                        <input
                          type="text"
                          [(ngModel)]="primaryHolderName"
                          placeholder="Ex: Ahmed Alaoui"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                      </div>
                      <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">CIN Assuré Principal</label>
                        <input
                          type="text"
                          [(ngModel)]="primaryHolderCin"
                          placeholder="Ex: BE892014"
                          class="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 uppercase placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono" />
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }

          <!-- TAB 4: MEDICAL HISTORY & ALLERGIES -->
          @if (activeTab === 'medical') {
            <div class="space-y-4">
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-red-600 uppercase flex items-center gap-1">
                  <mat-icon class="text-sm">warning</mat-icon>
                  Alertes Médicales & Contre-indications
                </span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-700">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasDiabetes" class="rounded text-blue-600 border-slate-300" />
                  <span>Diabète</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasHypertension" class="rounded text-blue-600 border-slate-300" />
                  <span>Hypertension</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasHeartDisease" class="rounded text-blue-600 border-slate-300" />
                  <span>Cardiopathie</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasCoagulationDisorder" class="rounded text-blue-600 border-slate-300" />
                  <span>Troubles Coagulation</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="takingAnticoagulants" class="rounded text-blue-600 border-slate-300" />
                  <span class="text-red-600 font-bold">Anticoagulants (Sintrom)</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasAsthma" class="rounded text-blue-600 border-slate-300" />
                  <span>Asthme</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasHepatitis" class="rounded text-blue-600 border-slate-300" />
                  <span>Hépatite</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasEpilepsy" class="rounded text-blue-600 border-slate-300" />
                  <span>Épilepsie</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="isPregnant" class="rounded text-blue-600 border-slate-300" />
                  <span>Grossesse</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="isImmunocompromised" class="rounded text-blue-600 border-slate-300" />
                  <span>Immunodéprimé</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="smoker" class="rounded text-blue-600 border-slate-300" />
                  <span>Fumeur (Tabac)</span>
                </label>

                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="hasBruxism" class="rounded text-blue-600 border-slate-300" />
                  <span>Bruxisme</span>
                </label>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Allergies Médicamenteuses & Matériaux
                  </label>
                  <input
                    type="text"
                    [(ngModel)]="allergiesText"
                    placeholder="Ex: Pénicilline, Latex, Anesthésiques locaux (Lidocaïne)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Traitements Médicamenteux en cours
                  </label>
                  <input
                    type="text"
                    [(ngModel)]="medicationsText"
                    placeholder="Ex: Sintrom, Amlor, Glucophage, Kardegic..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Chirurgies & Hospitalisations Antérieures</label>
                  <input
                    type="text"
                    [(ngModel)]="surgeriesText"
                    placeholder="Ex: Pontage coronarien (2021), Appendicectomie..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Observations Médicales Générales</label>
                  <input
                    type="text"
                    [(ngModel)]="generalNotes"
                    placeholder="Notes du praticien lors de la première consultation..."
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Footer Buttons -->
        <div class="flex items-center justify-between pt-4 border-t border-slate-100 mt-4 shrink-0">
          <button
            type="button"
            (click)="closeModal.emit()"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer">
            Annuler
          </button>

          <button
            type="button"
            (click)="submitForm()"
            class="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">check_circle</mat-icon>
            @if (patientToEdit()) {
              Enregistrer les Modifications
            } @else {
              Créer Dossier Patient
            }
          </button>
        </div>

      </div>
    </div>
  `
})
export class PatientFormComponent implements OnInit {
  service = inject(DentalDataService);
  private dentalService = this.service;

  closeModal = output<void>();
  patientCreated = output<Patient>();
  patientUpdated = output<Patient>();
  patientToEdit = input<Patient | null>(null);

  ngOnInit() {
    const p = this.patientToEdit();
    if (p) {
      this.firstName = p.firstName || '';
      this.lastName = p.lastName || '';
      this.arabicFirstName = p.arabicFirstName || '';
      this.arabicLastName = p.arabicLastName || '';
      this.gender = p.gender || 'M';
      this.birthDate = p.birthDate || '1990-01-01';
      this.nationality = p.nationality || 'Marocaine';
      this.profession = p.profession || '';
      this.phone = p.phone || '';
      this.whatsApp = p.whatsApp || '';
      this.email = p.email || '';
      this.address = p.address || '';
      this.city = p.city || 'Casablanca';
      this.photoUrl = p.photoUrl || '';
      this.patientType = p.identification?.type || 'adult';

      if (p.emergencyContact) {
        this.emergencyContactName = p.emergencyContact.name || '';
        this.emergencyContactRelation = p.emergencyContact.relation || '';
        this.emergencyContactPhone = p.emergencyContact.phone || '';
      }

      if (p.identification) {
        this.cin = p.identification.cin || '';
        this.cinDeliveryDate = p.identification.cinDeliveryDate || '';
        this.massarCode = p.identification.massarCode || '';
        this.birthCertificateNo = p.identification.birthCertificateNo || '';
        this.passportNumber = p.identification.passportNumber || '';
        this.residenceCard = p.identification.residenceCard || '';
      }

      if (p.guardian) {
        this.guardianFirstName = p.guardian.firstName || '';
        this.guardianLastName = p.guardian.lastName || '';
        this.guardianRelation = p.guardian.relation || 'father';
        this.guardianCin = p.guardian.cin || '';
        this.guardianPhone = p.guardian.phone || '';
      }

      if (p.insurance) {
        this.insuranceProvider = p.insurance.provider || 'CNSS';
        this.beneficiaryType = p.insurance.beneficiaryType || 'assure_principal';
        this.primaryHolderName = p.insurance.primaryHolderName || '';
        this.primaryHolderCin = p.insurance.primaryHolderCin || '';
        this.immatriculation = p.insurance.immatriculation || '';
        this.policyNumber = p.insurance.policyNumber || '';
        this.coveragePercentage = p.insurance.coveragePercentage || 80;
      }

      if (p.medicalHistory) {
        this.hasDiabetes = p.medicalHistory.hasDiabetes || false;
        this.hasHypertension = p.medicalHistory.hasHypertension || false;
        this.hasHeartDisease = p.medicalHistory.hasHeartDisease || false;
        this.hasCoagulationDisorder = p.medicalHistory.hasCoagulationDisorder || false;
        this.takingAnticoagulants = p.medicalHistory.takingAnticoagulants || false;
        this.hasAsthma = p.medicalHistory.hasAsthma || false;
        this.hasHepatitis = p.medicalHistory.hasHepatitis || false;
        this.hasEpilepsy = p.medicalHistory.hasEpilepsy || false;
        this.isPregnant = p.medicalHistory.isPregnant || false;
        this.isImmunocompromised = p.medicalHistory.isImmunocompromised || false;
        this.smoker = p.medicalHistory.smoker || false;
        this.hasBruxism = p.medicalHistory.dentalHistory?.hasBruxism || false;
        this.allergiesText = p.medicalHistory.allergies?.join(', ') || '';
        this.medicationsText = p.medicalHistory.currentMedications?.join(', ') || '';
        this.surgeriesText = p.medicalHistory.surgeries?.join(', ') || '';
        this.generalNotes = p.medicalHistory.generalNotes || '';
      }
    }
  }

  activeTab: 'identity' | 'identification' | 'insurance' | 'medical' = 'identity';
  validationError: string | null = null;
  photoUrl = '';

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.photoUrl = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  selectPresetAvatar(url: string) {
    this.photoUrl = url;
  }

  patientType: PatientType = 'adult';
  firstName = '';
  lastName = '';
  arabicFirstName = '';
  arabicLastName = '';
  gender: 'M' | 'F' = 'M';
  birthDate = '1990-01-01';
  nationality = 'Marocaine';
  profession = '';
  phone = '';
  whatsApp = '';
  email = '';
  address = '';
  city = 'Casablanca';

  // Emergency contact
  emergencyContactName = '';
  emergencyContactRelation = '';
  emergencyContactPhone = '';

  // Identification
  cin = '';
  cinDeliveryDate = '';
  massarCode = '';
  birthCertificateNo = '';
  passportNumber = '';
  residenceCard = '';

  // Guardian
  guardianFirstName = '';
  guardianLastName = '';
  guardianRelation: 'father' | 'mother' | 'tuteur_legal' | 'autre' = 'father';
  guardianCin = '';
  guardianPhone = '';

  // Insurance
  insuranceProvider: PatientInsurance['provider'] = 'CNSS';
  beneficiaryType: PatientInsurance['beneficiaryType'] = 'assure_principal';
  primaryHolderName = '';
  primaryHolderCin = '';
  immatriculation = '';
  policyNumber = '';
  coveragePercentage = 80;

  // Medical
  hasDiabetes = false;
  hasHypertension = false;
  hasHeartDisease = false;
  hasCoagulationDisorder = false;
  takingAnticoagulants = false;
  hasAsthma = false;
  hasHepatitis = false;
  hasEpilepsy = false;
  isPregnant = false;
  isImmunocompromised = false;
  smoker = false;
  hasBruxism = false;
  allergiesText = '';
  medicationsText = '';
  surgeriesText = '';
  generalNotes = '';

  onPatientTypeChange() {
    if (this.patientType === 'minor') {
      this.birthDate = '2016-05-10';
      this.beneficiaryType = 'enfant';
    } else {
      this.beneficiaryType = 'assure_principal';
    }
  }

  getCalculatedAgeLabel(): string {
    return this.service.formatPatientAge(this.birthDate, 'Âge non calculé');
  }

  submitForm() {
    this.validationError = null;

    if (!this.firstName.trim() || !this.lastName.trim()) {
      this.validationError = 'Le nom et le prénom du patient sont obligatoires.';
      this.activeTab = 'identity';
      return;
    }

    if (!this.phone.trim()) {
      this.validationError = 'Le numéro de téléphone du patient ou du tuteur est obligatoire.';
      this.activeTab = 'identity';
      return;
    }

    if (this.patientType === 'adult' && !this.cin.trim()) {
      this.validationError = 'Le numéro de CIN/CNIE est requis pour un patient adulte au Maroc.';
      this.activeTab = 'identification';
      return;
    }

    const p = this.patientToEdit();
    if (p) {
      const updatedPat: Patient = {
        ...p,
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        arabicFirstName: this.arabicFirstName.trim(),
        arabicLastName: this.arabicLastName.trim(),
        gender: this.gender,
        birthDate: this.birthDate,
        nationality: this.nationality.trim() || 'Marocaine',
        profession: this.profession.trim(),
        phone: this.phone.trim(),
        whatsApp: this.whatsApp.trim() || this.phone.trim(),
        email: this.email.trim(),
        address: this.address.trim(),
        city: this.city.trim() || 'Casablanca',
        dentitionType: this.patientType === 'minor' ? 'pediatric' : 'adult',
        photoUrl: this.photoUrl || undefined,
        emergencyContact: this.emergencyContactName.trim() ? {
          name: this.emergencyContactName.trim(),
          relation: this.emergencyContactRelation.trim(),
          phone: this.emergencyContactPhone.trim()
        } : undefined,
        identification: {
          type: this.patientType,
          cin: this.cin.trim(),
          cinDeliveryDate: this.cinDeliveryDate,
          massarCode: this.massarCode.trim(),
          birthCertificateNo: this.birthCertificateNo.trim(),
          passportNumber: this.passportNumber.trim(),
          residenceCard: this.residenceCard.trim()
        },
        guardian: this.patientType === 'minor' ? {
          id: p.guardian?.id || `guard-${Date.now()}`,
          firstName: this.guardianFirstName.trim(),
          lastName: this.guardianLastName.trim(),
          relation: this.guardianRelation,
          cin: this.guardianCin.trim(),
          phone: this.guardianPhone.trim(),
          consentSigned: p.guardian?.consentSigned ?? true
        } : undefined,
        insurance: {
          provider: this.insuranceProvider,
          policyNumber: this.policyNumber.trim(),
          immatriculation: this.immatriculation.trim(),
          beneficiaryType: this.beneficiaryType,
          primaryHolderName: this.primaryHolderName.trim(),
          primaryHolderCin: this.primaryHolderCin.trim(),
          coveragePercentage: this.coveragePercentage || 80
        },
        medicalHistory: {
          chronicDiseases: p.medicalHistory?.chronicDiseases || [],
          allergies: this.allergiesText.trim() ? this.allergiesText.split(',').map(s => s.trim()) : [],
          currentMedications: this.medicationsText.trim() ? this.medicationsText.split(',').map(s => s.trim()) : [],
          surgeries: this.surgeriesText.trim() ? [this.surgeriesText.trim()] : [],
          hasDiabetes: this.hasDiabetes,
          hasHypertension: this.hasHypertension,
          hasHeartDisease: this.hasHeartDisease,
          hasCoagulationDisorder: this.hasCoagulationDisorder,
          takingAnticoagulants: this.takingAnticoagulants,
          hasAsthma: this.hasAsthma,
          hasHepatitis: this.hasHepatitis,
          hasEpilepsy: this.hasEpilepsy,
          isPregnant: this.isPregnant,
          isImmunocompromised: this.isImmunocompromised,
          smoker: this.smoker,
          dentalHistory: {
            hasBruxism: this.hasBruxism
          },
          generalNotes: this.generalNotes.trim()
        }
      };

      this.dentalService.updatePatient(p.id, updatedPat);
      this.patientUpdated.emit(updatedPat);
      this.closeModal.emit();
      return;
    }

    const newPat = this.dentalService.addPatient({
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      arabicFirstName: this.arabicFirstName.trim(),
      arabicLastName: this.arabicLastName.trim(),
      gender: this.gender,
      birthDate: this.birthDate,
      nationality: this.nationality.trim() || 'Marocaine',
      profession: this.profession.trim(),
      phone: this.phone.trim(),
      whatsApp: this.whatsApp.trim() || this.phone.trim(),
      email: this.email.trim(),
      address: this.address.trim(),
      city: this.city.trim() || 'Casablanca',
      dentitionType: this.patientType === 'minor' ? 'pediatric' : 'adult',
      status: 'actif',
      photoUrl: this.photoUrl || undefined,
      emergencyContact: this.emergencyContactName.trim() ? {
        name: this.emergencyContactName.trim(),
        relation: this.emergencyContactRelation.trim(),
        phone: this.emergencyContactPhone.trim()
      } : undefined,
      identification: {
        type: this.patientType,
        cin: this.cin.trim(),
        cinDeliveryDate: this.cinDeliveryDate,
        massarCode: this.massarCode.trim(),
        birthCertificateNo: this.birthCertificateNo.trim(),
        passportNumber: this.passportNumber.trim(),
        residenceCard: this.residenceCard.trim()
      },
      guardian: this.patientType === 'minor' ? {
        id: `guard-${Date.now()}`,
        firstName: this.guardianFirstName.trim(),
        lastName: this.guardianLastName.trim(),
        relation: this.guardianRelation,
        cin: this.guardianCin.trim(),
        phone: this.guardianPhone.trim(),
        consentSigned: true
      } : undefined,
      insurance: {
        provider: this.insuranceProvider,
        policyNumber: this.policyNumber.trim(),
        immatriculation: this.immatriculation.trim(),
        beneficiaryType: this.beneficiaryType,
        primaryHolderName: this.primaryHolderName.trim(),
        primaryHolderCin: this.primaryHolderCin.trim(),
        coveragePercentage: this.coveragePercentage || 80
      },
      medicalHistory: {
        chronicDiseases: [],
        allergies: this.allergiesText.trim() ? this.allergiesText.split(',').map(s => s.trim()) : [],
        currentMedications: this.medicationsText.trim() ? this.medicationsText.split(',').map(s => s.trim()) : [],
        surgeries: this.surgeriesText.trim() ? [this.surgeriesText.trim()] : [],
        hasDiabetes: this.hasDiabetes,
        hasHypertension: this.hasHypertension,
        hasHeartDisease: this.hasHeartDisease,
        hasCoagulationDisorder: this.hasCoagulationDisorder,
        takingAnticoagulants: this.takingAnticoagulants,
        hasAsthma: this.hasAsthma,
        hasHepatitis: this.hasHepatitis,
        hasEpilepsy: this.hasEpilepsy,
        isPregnant: this.isPregnant,
        isImmunocompromised: this.isImmunocompromised,
        smoker: this.smoker,
        dentalHistory: {
          hasBruxism: this.hasBruxism
        },
        generalNotes: this.generalNotes.trim()
      }
    });

    this.patientCreated.emit(newPat);
    this.closeModal.emit();
  }
}

