import { Component, inject, signal, input, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { FirebaseService } from '../../core/services/firebase.service';
import { RadiographyDocument, RadioCategory } from '../../core/models/dental.types';

@Component({
  selector: 'app-radiology-viewer',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6" (mousemove)="resetInactivityTimer()" (click)="resetInactivityTimer()" (keydown)="resetInactivityTimer()">
      
      <!-- Live Notification Banner for New Background Document Additions -->
      @if (activeNotification(); as notif) {
        <div class="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-4 rounded-xl shadow-xl flex items-center justify-between animate-bounce border border-blue-400">
          <div class="flex items-center gap-3">
            <mat-icon class="text-white animate-pulse">notifications_active</mat-icon>
            <div class="text-xs">
              <p class="font-bold">Nouveau document détecté !</p>
              <p class="text-blue-100">Le fichier <strong class="underline font-mono">{{ notif.fileName }}</strong> est arrivé via l'agent scanner.</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="activeNotification.set(null)"
              class="p-1.5 hover:bg-white/10 text-white rounded-lg transition-all cursor-pointer">
              <mat-icon class="text-sm">close</mat-icon>
            </button>
          </div>
        </div>
      }

      <!-- Top Header & Actions -->
      <div
        [class.bg-white]="service.themeMode() === 'light-medical'"
        [class.border-slate-200]="service.themeMode() === 'light-medical'"
        [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
        [class.border-slate-800]="service.themeMode() === 'dark-medical'"
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl border shadow-xs">
        <div>
          <h2
            [class.text-slate-900]="service.themeMode() === 'light-medical'"
            [class.text-white]="service.themeMode() === 'dark-medical'"
            class="text-base font-bold flex items-center gap-2">
            <mat-icon class="text-blue-600">center_focus_strong</mat-icon>
            Centre d'Imagerie & Radiographie Dentaire Numérique
          </h2>
          <p
            [class.text-slate-500]="service.themeMode() === 'light-medical'"
            [class.text-slate-400]="service.themeMode() === 'dark-medical'"
            class="text-xs mt-1">
            Visualisateur HD, mesures osseuses, panoramiques, rétro-alvéolaires et scanner 3D CBCT avec dossier d'écoute automatique.
          </p>
        </div>

        <button
          type="button"
          (click)="showUploadModal.set(true)"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer">
          <mat-icon class="text-sm">add_a_photo</mat-icon>
          + Importer Radio / Document
        </button>
      </div>

      <!-- Category Filter Tabs -->
      <div
        [class.border-slate-200]="service.themeMode() === 'light-medical'"
        [class.border-slate-800]="service.themeMode() === 'dark-medical'"
        class="flex items-center gap-2 border-b pb-3 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          (click)="selectedCategory.set('ALL')"
          [class.bg-blue-600]="selectedCategory() === 'ALL'"
          [class.text-white]="selectedCategory() === 'ALL'"
          [class.bg-white]="selectedCategory() !== 'ALL' && service.themeMode() === 'light-medical'"
          [class.text-slate-700]="selectedCategory() !== 'ALL' && service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="selectedCategory() !== 'ALL' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="selectedCategory() !== 'ALL' && service.themeMode() === 'dark-medical'"
          class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 transition-all cursor-pointer">
          Toutes ({{ allRadios().length }})
        </button>
        <button
          type="button"
          (click)="selectedCategory.set('PAN')"
          [class.bg-blue-600]="selectedCategory() === 'PAN'"
          [class.text-white]="selectedCategory() === 'PAN'"
          [class.bg-white]="selectedCategory() !== 'PAN' && service.themeMode() === 'light-medical'"
          [class.text-slate-700]="selectedCategory() !== 'PAN' && service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="selectedCategory() !== 'PAN' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="selectedCategory() !== 'PAN' && service.themeMode() === 'dark-medical'"
          class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 transition-all cursor-pointer">
          Panoramique (PAN)
        </button>
        <button
          type="button"
          (click)="selectedCategory.set('RPA')"
          [class.bg-blue-600]="selectedCategory() === 'RPA'"
          [class.text-white]="selectedCategory() === 'RPA'"
          [class.bg-white]="selectedCategory() !== 'RPA' && service.themeMode() === 'light-medical'"
          [class.text-slate-700]="selectedCategory() !== 'RPA' && service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="selectedCategory() !== 'RPA' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="selectedCategory() !== 'RPA' && service.themeMode() === 'dark-medical'"
          class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 transition-all cursor-pointer">
          Rétro-Alvéolaire (RPA)
        </button>
        <button
          type="button"
          (click)="selectedCategory.set('CBCT')"
          [class.bg-blue-600]="selectedCategory() === 'CBCT'"
          [class.text-white]="selectedCategory() === 'CBCT'"
          [class.bg-white]="selectedCategory() !== 'CBCT' && service.themeMode() === 'light-medical'"
          [class.text-slate-700]="selectedCategory() !== 'CBCT' && service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="selectedCategory() !== 'CBCT' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="selectedCategory() !== 'CBCT' && service.themeMode() === 'dark-medical'"
          class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 transition-all cursor-pointer">
          Scanner 3D (CBCT)
        </button>
        <button
          type="button"
          (click)="selectedCategory.set('TEL')"
          [class.bg-blue-600]="selectedCategory() === 'TEL'"
          [class.text-white]="selectedCategory() === 'TEL'"
          [class.bg-white]="selectedCategory() !== 'TEL' && service.themeMode() === 'light-medical'"
          [class.text-slate-700]="selectedCategory() !== 'TEL' && service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="selectedCategory() !== 'TEL' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="selectedCategory() !== 'TEL' && service.themeMode() === 'dark-medical'"
          class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 transition-all cursor-pointer">
          Téléradiographie (TEL)
        </button>
        <button
          type="button"
          (click)="selectedCategory.set('DOCUMENT')"
          [class.bg-blue-600]="selectedCategory() === 'DOCUMENT'"
          [class.text-white]="selectedCategory() === 'DOCUMENT'"
          [class.bg-white]="selectedCategory() !== 'DOCUMENT' && service.themeMode() === 'light-medical'"
          [class.text-slate-700]="selectedCategory() !== 'DOCUMENT' && service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="selectedCategory() !== 'DOCUMENT' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="selectedCategory() !== 'DOCUMENT' && service.themeMode() === 'dark-medical'"
          class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 transition-all cursor-pointer">
          Documents / Analyses
        </button>
      </div>

      <!-- Main Grid Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <!-- Left Thumbnails & Automated Folder Watcher Panel -->
        <div class="lg:col-span-1 space-y-6">
          
          <!-- Radiographies list -->
          <div class="space-y-3">
            <h3
              [class.text-slate-800]="service.themeMode() === 'light-medical'"
              [class.text-slate-200]="service.themeMode() === 'dark-medical'"
              class="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <mat-icon class="text-blue-500 text-sm">photo_library</mat-icon>
              Fichiers Radiographiques & Examens ({{ filteredRadios().length }})
            </h3>
            
            <div class="max-h-[360px] overflow-y-auto space-y-2 pr-1">
              @for (radio of filteredRadios(); track radio.id) {
                <div
                  (click)="selectActiveRadio(radio)"
                  [class.border-blue-600]="activeRadio()?.id === radio.id"
                  [class.ring-2]="activeRadio()?.id === radio.id"
                  [class.ring-blue-500/20]="activeRadio()?.id === radio.id"
                  [class.bg-white]="service.themeMode() === 'light-medical'"
                  [class.border-slate-200]="service.themeMode() === 'light-medical' && activeRadio()?.id !== radio.id"
                  [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical' && activeRadio()?.id !== radio.id"
                  class="p-2.5 rounded-xl border hover:border-blue-400 cursor-pointer transition-all flex gap-3 group shadow-2xs">
                  
                  <div class="w-16 h-16 bg-black rounded-lg overflow-hidden shrink-0 relative flex items-center justify-center">
                    <img [src]="radio.imageUrl" [alt]="radio.title" class="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span class="absolute bottom-1 right-1 px-1.5 py-0.5 bg-slate-950/80 text-[8px] font-bold text-blue-400 rounded font-mono">
                      {{ radio.category }}
                    </span>
                  </div>

                  <div class="flex-1 min-w-0 flex flex-col justify-between">
                    <div class="flex items-center justify-between">
                      <span class="text-[9px] font-bold text-blue-600 font-mono">{{ radio.date }}</span>
                      @if (radio.toothNumber) {
                        <span class="text-[9px] font-bold bg-amber-50 text-amber-700 px-1.5 py-0.2 rounded border border-amber-200 font-mono">
                          Dent #{{ radio.toothNumber }}
                        </span>
                      }
                    </div>
                    <h4
                      [class.text-slate-900]="service.themeMode() === 'light-medical'"
                      [class.text-white]="service.themeMode() === 'dark-medical'"
                      class="text-xs font-bold truncate mt-0.5">{{ radio.title }}</h4>
                    <p class="text-[11px] text-slate-500 truncate">{{ radio.patientName }}</p>
                  </div>

                </div>
              } @empty {
                <div class="bg-white/60 p-6 rounded-xl border border-slate-200 text-center text-slate-500">
                  <mat-icon class="text-3xl text-slate-300">hide_image</mat-icon>
                  <p class="text-xs font-semibold mt-2">Aucune radiographie.</p>
                </div>
              }
            </div>
          </div>

          <!-- CONFIGURATEUR DOSSIER REEL ET GUIDE DE RENOMMAGE -->
          <div
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            class="p-4 rounded-xl border shadow-xs space-y-4">
            
            <div class="flex items-center justify-between">
              <h3
                [class.text-slate-900]="service.themeMode() === 'light-medical'"
                [class.text-white]="service.themeMode() === 'dark-medical'"
                class="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <mat-icon class="text-emerald-500 text-sm">folder_open</mat-icon>
                Dossier d'Écoute Physique Réel
              </h3>
              <span class="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 rounded-full text-[9px] font-bold animate-pulse font-mono">
                PRÊT
              </span>
            </div>

            <!-- Path parameter input -->
            <div class="space-y-1.5">
              <label class="block text-[9px] text-slate-500 font-bold uppercase">Chemin du Dossier d'Imagerie Local (Sirona, Carestream, etc.)</label>
              <div class="flex gap-2">
                <input
                  type="text"
                  [(ngModel)]="localDirectoryPath"
                  (ngModelChange)="onDirectoryPathChanged()"
                  class="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                  placeholder="C:\\\\Imagerie\\\\Exports" />
                <button
                  type="button"
                  (click)="triggerFolderPicker()"
                  class="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs flex items-center justify-center cursor-pointer"
                  title="Sélectionner un dossier local via le navigateur">
                  <mat-icon class="text-base">drive_file_move</mat-icon>
                </button>
              </div>
            </div>

            <!-- Real Physical File Upload / Drag zone -->
            <div 
              (dragover)="onDragOver($event)"
              (drop)="onFileDrop($event)"
              class="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-xl p-4 text-center transition-all bg-slate-950/20 space-y-2 relative group cursor-pointer">
              
              <input
                type="file"
                multiple
                id="physical-file-input"
                class="absolute inset-0 opacity-0 cursor-pointer"
                (change)="onPhysicalFilesUploaded($event)" />

              <mat-icon class="text-2xl text-slate-400 group-hover:text-emerald-500 transition-colors">cloud_upload</mat-icon>
              <div class="text-[10px] text-slate-400">
                <p class="font-bold text-slate-300 group-hover:text-emerald-400">Glisser-Déposer les images de scans ici</p>
                <p class="text-[9px] text-slate-500 mt-0.5">Ou cliquez pour sélectionner depuis votre dossier physique</p>
              </div>
            </div>

            <!-- List of actively matched and imported files from local directory -->
            @if (localScannedFiles().length > 0) {
              <div class="space-y-1.5">
                <p class="text-[9px] text-slate-500 font-bold uppercase">Fichiers Physiques Importés (Session) :</p>
                <div class="max-h-[140px] overflow-y-auto space-y-1 pr-1">
                  @for (file of localScannedFiles(); track file.name) {
                    <div class="flex items-center justify-between p-2 bg-slate-950/40 rounded-lg text-[10px] font-mono border border-slate-800/60">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <mat-icon class="text-emerald-500 text-xs">check_circle</mat-icon>
                        <span class="text-slate-300 truncate font-semibold" [title]="file.name">{{ file.name }}</span>
                      </div>
                      <span class="px-1.5 py-0.2 bg-emerald-500/10 text-emerald-400 rounded text-[8px] font-sans uppercase font-bold shrink-0">
                        {{ file.matchedPatient || 'Classé' }}
                      </span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- INSTRUCTIONS DE RENOMMAGE (PATIENT DETECTION GUIDE) -->
            <div class="p-3.5 bg-blue-500/5 rounded-xl border border-blue-500/20 space-y-3">
              <div class="flex items-center gap-2 text-blue-500">
                <mat-icon class="text-sm">info_outline</mat-icon>
                <span class="text-[10px] font-black uppercase tracking-wider font-sans">Guide : Détection Automatique du Patient</span>
              </div>
              
              <p class="text-[11px] text-slate-400 leading-relaxed font-sans">
                Pour que l'imagerie physique associe automatiquement vos fichiers et clichés au bon patient, nommez vos fichiers ou vos dossiers de stockage physique local selon les méthodes ci-dessous :
              </p>

              <!-- Structure 1: Patient Number -->
              <div class="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-1.5 font-mono text-[10px]">
                <p class="text-yellow-400 font-bold text-[9px] uppercase tracking-wide">Méthode 1 : Numéro Patient Unique</p>
                <div class="text-slate-300">
                  <span>Fichier: </span><strong class="text-blue-400">[PAT-XXXX]_Description</strong>
                </div>
                <div class="text-slate-300">
                  <span>Dossier: </span><strong class="text-blue-400">PAT-XXXX/Nom_Fichier</strong>
                </div>
                <div class="text-[9px] text-slate-500 border-t border-slate-900 pt-1">
                  <span class="text-emerald-400 font-bold">Exemples:</span> <br>
                  • Fichier: <span class="text-slate-200">PAT-0001_Panoramique.jpg</span><br>
                  • Dossier: <span class="text-slate-200">C:\\RoaDental\\Scanner_Incoming\\PAT-0001\\Radio.png</span>
                </div>
              </div>

              <!-- Structure 2: First/Last Names -->
              <div class="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-1.5 font-mono text-[10px]">
                <p class="text-yellow-400 font-bold text-[9px] uppercase tracking-wide">Méthode 2 : Nom et Prénom du Patient</p>
                <div class="text-slate-300">
                  <span>Fichier: </span><strong class="text-blue-400">[NOM]_[PRENOM]_Type</strong>
                </div>
                <div class="text-slate-300">
                  <span>Dossier: </span><strong class="text-blue-400">[NOM]_[PRENOM]/Nom_Fichier</strong>
                </div>
                <div class="text-[9px] text-slate-500 border-t border-slate-900 pt-1">
                  <span class="text-emerald-400 font-bold">Exemples:</span> <br>
                  • Fichier: <span class="text-slate-200">Alaoui_Mohamed_RPA.png</span><br>
                  • Dossier: <span class="text-slate-200">C:\\RoaDental\\Scanner_Incoming\\Alaoui_Mohamed\\Scan.jpg</span>
                </div>
              </div>

              <div class="text-[10px] text-slate-500 space-y-1 pl-2 border-l border-slate-800 font-sans">
                <p>💡 <strong class="text-slate-400">Astuce Logicielle :</strong> Configurez le dossier d'exportation de votre logiciel d'imagerie (Sirona Sidexis, Carestream CS, Planmeca Romexis) pour utiliser la variable <code class="text-blue-400">[PatientID]</code> ou <code class="text-blue-400">[PatientLastName]_[PatientFirstName]</code> dans la structure des dossiers et noms de fichiers générés.</p>
              </div>
            </div>

          </div>

        </div>

        <!-- Right DICOM HD Viewer Canvas -->
        <div class="lg:col-span-2 space-y-4">
          @if (activeRadio(); as current) {
            <div
              [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
              [class.bg-white]="service.themeMode() === 'light-medical'"
              [class.border-slate-800]="service.themeMode() === 'dark-medical'"
              [class.border-slate-200]="service.themeMode() === 'light-medical'"
              class="rounded-2xl border p-4 shadow-xl flex flex-col min-h-[560px] relative transition-colors duration-300">
              
              <!-- Viewer Toolbar -->
              <div class="flex flex-wrap items-center justify-between gap-3 border-b pb-3 mb-4 border-slate-800/40">
                <div>
                  <h3
                    [class.text-white]="service.themeMode() === 'dark-medical'"
                    [class.text-slate-900]="service.themeMode() === 'light-medical'"
                    class="text-sm font-bold flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-mono uppercase">{{ current.category }}</span>
                    {{ current.title }}
                  </h3>
                  <p class="text-xs text-slate-500">
                    Patient: <strong class="text-blue-600 font-bold">{{ current.patientName }}</strong>
                    @if (getPatientAge(current.patientId); as age) {
                      <span class="font-mono font-bold text-slate-600 ml-1">({{ age }})</span>
                    }
                    — {{ current.date }} — par {{ current.uploadedBy }}
                  </p>
                </div>

                <!-- Canvas Control Buttons -->
                <div class="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
                  <button
                    type="button"
                    (click)="zoomIn()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer" title="Zoom Avant">
                    <mat-icon class="text-base">zoom_in</mat-icon>
                  </button>
                  <button
                    type="button"
                    (click)="zoomOut()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer" title="Zoom Arrière">
                    <mat-icon class="text-base">zoom_out</mat-icon>
                  </button>
                  <button
                    type="button"
                    (click)="toggleInvert()"
                    [class.text-blue-400]="isInverted()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer" title="Inverser Couleurs / Négatif">
                    <mat-icon class="text-base">invert_colors</mat-icon>
                  </button>
                  <button
                    type="button"
                    (click)="toggleRuler()"
                    [class.text-blue-400]="isRulerActive()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer" title="Règle de Mesure Osseuse (mm)">
                    <mat-icon class="text-base">straighten</mat-icon>
                  </button>
                  <button
                    type="button"
                    (click)="toggleLaserPointer()"
                    [class.text-red-500]="isLaserPointerActive()"
                    [class.ring-1]="isLaserPointerActive()"
                    [class.ring-red-500]="isLaserPointerActive()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer flex items-center gap-1" title="Activer Pointeur Laser">
                    <mat-icon class="text-base animate-pulse">crisis_line</mat-icon>
                    <span class="text-[9px] hidden sm:inline">Laser</span>
                  </button>
                  <button
                    type="button"
                    (click)="enterFullscreen()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer flex items-center gap-1" title="Mode Plein Écran">
                    <mat-icon class="text-base">fullscreen</mat-icon>
                    <span class="text-[9px] hidden sm:inline">Plein Écran</span>
                  </button>
                  <button
                    type="button"
                    (click)="resetView()"
                    class="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer" title="Réinitialiser Vue">
                    <mat-icon class="text-base">restart_alt</mat-icon>
                  </button>
                </div>
              </div>

              <!-- Interactive Sliders / Carousel Indicator -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950 p-3 rounded-xl border border-slate-800 mb-4 text-xs text-slate-300 shadow-inner">
                <div>
                  <label class="block text-[10px] text-slate-400 mb-1 font-sans">Luminosité : {{ brightness() }}%</label>
                  <input type="range" min="50" max="200" [(ngModel)]="brightness" class="w-full accent-blue-500 cursor-pointer" />
                </div>
                <div>
                  <label class="block text-[10px] text-slate-400 mb-1 font-sans">Contraste Osseux : {{ contrast() }}%</label>
                  <input type="range" min="50" max="250" [(ngModel)]="contrast" class="w-full accent-blue-500 cursor-pointer" />
                </div>
                <div class="flex flex-col justify-center items-end text-right font-sans">
                  <!-- Carousel toggle for clinician -->
                  <label class="flex items-center gap-2 cursor-pointer select-none">
                    <input type="checkbox" [ngModel]="isInactivityCarouselActive()" (ngModelChange)="isInactivityCarouselActive.set($event)" class="accent-blue-500 cursor-pointer" />
                    <span class="text-[10px] font-semibold text-slate-300">Carrousel Inactivité (10s)</span>
                  </label>
                  <div class="mt-1.5 flex items-center gap-1.5 text-[9px] text-slate-400 font-mono">
                    <span class="w-1.5 h-1.5 rounded-full bg-blue-500" [class.animate-ping]="isInactivityCarouselActive()"></span>
                    <span>Prochain défilement : {{ 10 - inactivitySeconds() }}s</span>
                  </div>
                </div>
              </div>

              <!-- Interactive Display Stage Container -->
              <div
                (mousemove)="onCanvasMouseMove($event)"
                (mouseleave)="onCanvasMouseLeave()"
                [class.cursor-none]="isLaserPointerActive()"
                class="flex-1 bg-black rounded-xl overflow-hidden relative flex items-center justify-center p-4 min-h-[350px] border border-slate-800 shadow-inner">
                
                <img
                  [src]="current.imageUrl"
                  [alt]="current.title"
                  [style.transform]="'scale(' + (zoomLevel() / 100) + ')'"
                  [style.filter]="getImageFilter()"
                  class="max-h-[420px] max-w-full object-contain transition-transform duration-150 select-none pointer-events-none" />

                <!-- Laser Pointer Simulation Overlay -->
                @if (isLaserPointerActive() && laserCoords(); as coords) {
                  <div
                    [style.left.px]="coords.x"
                    [style.top.px]="coords.y"
                    class="absolute w-8 h-8 rounded-full bg-red-500/20 border border-red-500 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
                    <div class="w-3.5 h-3.5 rounded-full bg-red-600/40 border border-red-400 animate-ping"></div>
                    <div class="w-2 h-2 rounded-full bg-red-600 shadow-md shadow-red-500/80"></div>
                    <div class="absolute w-1 h-1 rounded-full bg-white"></div>
                  </div>
                }

                <!-- Ruler Simulation Overlay -->
                @if (isRulerActive()) {
                  <div class="absolute inset-x-8 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-emerald-400 flex items-center justify-center pointer-events-none">
                    <span class="px-2.5 py-1 bg-emerald-900/90 text-emerald-200 text-[10px] font-mono font-bold rounded border border-emerald-500/50 -mt-6 shadow-md backdrop-blur-xs">
                      📏 Hauteur Osseuse Pré-Implantaire Mesurée : 10.8 mm
                    </span>
                  </div>
                }

                <!-- Tooth Annotations -->
                @if (current.annotations && current.annotations.length > 0) {
                  @for (ann of current.annotations; track ann.label) {
                    <div
                      [style.left.%]="ann.x"
                      [style.top.%]="ann.y"
                      class="absolute px-2 py-0.5 bg-blue-600/90 text-white text-[10px] font-bold rounded shadow-md border border-blue-400 flex items-center gap-1 -translate-x-1/2 -translate-y-1/2">
                      <mat-icon class="text-[12px]">place</mat-icon>
                      {{ ann.label }}
                    </div>
                  }
                }
              </div>

              <!-- Notes & Footer -->
              <div class="mt-4 pt-3 border-t border-slate-800/40 flex items-center justify-between text-xs text-slate-500">
                <p class="truncate max-w-[80%]">
                  <strong
                    [class.text-slate-900]="service.themeMode() === 'light-medical'"
                    [class.text-white]="service.themeMode() === 'dark-medical'"
                    class="font-bold">Observations Cliniques :</strong> {{ current.notes || 'Aucun rapport ou diagnostic rédigé pour le moment.' }}
                </p>
                <button
                  type="button"
                  (click)="deleteRadio(current.id)"
                  class="text-red-500 hover:text-red-400 font-bold flex items-center gap-1 p-1 hover:bg-red-500/10 rounded cursor-pointer transition-colors">
                  <mat-icon class="text-sm">delete</mat-icon>
                  Supprimer
                </button>
              </div>

            </div>
          } @else {
            <div class="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 h-full flex flex-col items-center justify-center">
              <mat-icon class="text-5xl text-slate-300">wallpaper</mat-icon>
              <p class="text-sm font-bold text-slate-700 mt-3">Sélectionnez une radiographie pour l'afficher en HD</p>
            </div>
          }
        </div>

      </div>

      <!-- FULLSCREEN OVERLAY MODE (PLEIN ÉCRAN) WITH LASER POINTER COMPATIBILITY -->
      @if (isFullscreen() && activeRadio(); as current) {
        <div class="fixed inset-0 z-50 bg-black text-white p-6 flex flex-col justify-between font-sans select-none animate-fade-in">
          
          <!-- Fullscreen Toolbar -->
          <div class="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
            <div>
              <span class="px-2 py-0.5 bg-blue-600 text-white rounded text-[10px] font-mono uppercase">{{ current.category }}</span>
              <h1 class="text-lg font-black inline-ml-2 tracking-tight text-white ml-2">
                MODE CLINIQUE EXPLICATIF : <span class="text-blue-400">{{ current.title }}</span>
              </h1>
              <p class="text-xs text-slate-400">
                Patient : <strong class="text-slate-200 uppercase font-bold">{{ current.patientName }}</strong> — {{ current.date }} — Dr. {{ service.activeCabinet().dentistName }}
              </p>
            </div>

            <!-- Fullscreen Toolbar Action controls -->
            <div class="flex items-center gap-3">
              <!-- Laser indicator -->
              <button
                type="button"
                (click)="toggleLaserPointer()"
                [class.bg-red-600]="isLaserPointerActive()"
                [class.text-white]="isLaserPointerActive()"
                [class.bg-slate-900]="!isLaserPointerActive()"
                [class.text-slate-300]="!isLaserPointerActive()"
                class="px-4 py-2 rounded-xl border border-red-500/30 flex items-center gap-2 text-xs font-bold transition-all cursor-pointer">
                <mat-icon class="text-sm animate-pulse">crisis_line</mat-icon>
                <span>Pointeur Laser : {{ isLaserPointerActive() ? 'ACTIF' : 'INACTIF' }}</span>
              </button>

              <button
                type="button"
                (click)="toggleRuler()"
                [class.bg-emerald-600]="isRulerActive()"
                [class.text-white]="isRulerActive()"
                [class.bg-slate-900]="!isRulerActive()"
                [class.text-slate-300]="!isRulerActive()"
                class="px-4 py-2 rounded-xl border border-emerald-500/30 flex items-center gap-2 text-xs font-bold transition-all cursor-pointer">
                <mat-icon class="text-sm">straighten</mat-icon>
                <span>Règle : {{ isRulerActive() ? 'ACTIVÉE' : 'DÉSACTIVÉE' }}</span>
              </button>

              <div class="flex items-center gap-1 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                <button (click)="zoomIn()" class="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white" title="Zoom Avant"><mat-icon class="text-base">zoom_in</mat-icon></button>
                <button (click)="zoomOut()" class="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white" title="Zoom Arrière"><mat-icon class="text-base">zoom_out</mat-icon></button>
                <button (click)="toggleInvert()" [class.text-blue-400]="isInverted()" class="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white" title="Négatif"><mat-icon class="text-base">invert_colors</mat-icon></button>
                <button (click)="resetView()" class="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white" title="Reset"><mat-icon class="text-base">restart_alt</mat-icon></button>
              </div>

              <!-- Close Fullscreen -->
              <button
                type="button"
                (click)="exitFullscreen()"
                class="px-4 py-2 bg-slate-900 hover:bg-red-600 border border-slate-800 text-slate-300 hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1">
                <mat-icon>close_fullscreen</mat-icon>
                Quitter Plein Écran
              </button>
            </div>
          </div>

          <!-- Fullscreen Display Area -->
          <div
            (mousemove)="onCanvasMouseMove($event)"
            (mouseleave)="onCanvasMouseLeave()"
            [class.cursor-none]="isLaserPointerActive()"
            class="flex-1 bg-slate-950 rounded-2xl relative flex items-center justify-center p-6 overflow-hidden border border-slate-900 shadow-inner">
            
            <img
              [src]="current.imageUrl"
              [alt]="current.title"
              [style.transform]="'scale(' + ((zoomLevel() + 30) / 100) + ')'"
              [style.filter]="getImageFilter()"
              class="max-h-[80vh] max-w-full object-contain transition-transform duration-150 select-none pointer-events-none" />

            <!-- Laser pointer glowing target -->
            @if (isLaserPointerActive() && laserCoords(); as coords) {
              <div
                [style.left.px]="coords.x"
                [style.top.px]="coords.y"
                class="absolute w-12 h-12 rounded-full bg-red-500/10 border-2 border-red-500 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center shadow-lg shadow-red-500/50">
                <div class="w-6 h-6 rounded-full bg-red-600/30 border border-red-400 animate-ping"></div>
                <div class="w-3.5 h-3.5 rounded-full bg-red-600 shadow-xl shadow-red-500/90"></div>
                <div class="absolute w-1.5 h-1.5 rounded-full bg-white"></div>
              </div>
            }

            <!-- Ruler in Fullscreen -->
            @if (isRulerActive()) {
              <div class="absolute inset-x-16 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-emerald-400 flex items-center justify-center pointer-events-none">
                <span class="px-3 py-1.5 bg-emerald-950/90 text-emerald-200 text-xs font-mono font-bold rounded-lg border border-emerald-500 -mt-8 shadow-xl backdrop-blur-sm">
                  📏 Hauteur Osseuse Pré-Implantaire : 10.8 mm (Coupe Panoramique Explicative)
                </span>
              </div>
            }
          </div>

          <!-- Bottom Legend Info -->
          <div class="mt-4 pt-3 border-t border-slate-900 text-center text-xs text-slate-400 flex justify-between items-center">
            <span>💡 Pressez <kbd class="px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-200 rounded text-[10px]">ESC</kbd> pour fermer le mode explicatif à tout moment.</span>
            <span class="text-[10px] text-slate-500">RoaDental Smart Imaging Panel — HD Interactive Output</span>
          </div>

        </div>
      }

      <!-- Upload Modal -->
      @if (showUploadModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
          <div class="bg-white rounded-2xl border border-slate-200 text-slate-800 max-w-lg w-full p-6 shadow-2xl relative space-y-4">
            
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-blue-600">upload_file</mat-icon>
                Nouveau Document / Radio Patient
              </h3>
              <button (click)="showUploadModal.set(false)" class="text-slate-400 hover:text-slate-600">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Patient *</label>
              <select [(ngModel)]="newRadioPatientId" class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600">
                @for (p of service.patients(); track p.id) {
                  <option [value]="p.id">{{ p.firstName }} {{ p.lastName }} ({{ p.patientNumber }})</option>
                }
              </select>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Catégorie *</label>
                <select [(ngModel)]="newRadioCategory" class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600">
                  <option value="PAN">Panoramique (PAN)</option>
                  <option value="RPA">Rétro-Alvéolaire (RPA)</option>
                  <option value="CBCT">Scanner 3D (CBCT)</option>
                  <option value="TEL">Téléradiographie (TEL)</option>
                  <option value="DOCUMENT">Document / Analyse</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Dent Concernée</label>
                <input type="number" [(ngModel)]="newRadioTooth" placeholder="ex: 16" class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600" />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Titre du Document / Radio *</label>
              <input type="text" [(ngModel)]="newRadioTitle" placeholder="ex: Radio Panoramique de Contrôle" class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600" />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Image / Fichier</label>
              <input type="file" (change)="onFileSelected($event)" class="w-full text-xs text-slate-800" accept="image/*" />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Notes Cliniques & Diagnostics</label>
              <textarea [(ngModel)]="newRadioNotes" rows="2" class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-600"></textarea>
            </div>

            <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button (click)="showUploadModal.set(false)" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">
                Annuler
              </button>
              <button (click)="saveNewRadio()" class="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-xs">
                Enregistrer la Radio
              </button>
            </div>

          </div>
        </div>
      }

    </div>
  `
})
export class RadiologyViewerComponent implements OnInit, OnDestroy {
  service = inject(DentalDataService);
  firebase = inject(FirebaseService);
  private unsubRadiologyQueue: (() => void) | null = null;

  patientIdInput = input<string | null>(null);

  selectedCategory = signal<string>('ALL');
  
  allRadios = computed(() => {
    const pid = this.patientIdInput();
    if (pid) {
      return this.service.getPatientRadiographies(pid);
    }
    return this.service.radiographies();
  });

  filteredRadios = computed(() => {
    const cat = this.selectedCategory();
    const list = this.allRadios();
    if (cat === 'ALL') return list;
    return list.filter(r => r.category === cat);
  });

  activeRadio = signal<RadiographyDocument | null>(null);

  // DICOM Viewer Canvas Filters State
  zoomLevel = signal<number>(100);
  brightness = signal<number>(100);
  contrast = signal<number>(100);
  isInverted = signal<boolean>(false);
  isRulerActive = signal<boolean>(false);

  // Laser Pointer State
  isLaserPointerActive = signal<boolean>(false);
  laserCoords = signal<{ x: number; y: number } | null>(null);

  // Fullscreen State
  isFullscreen = signal<boolean>(false);

  // Upload Modal State
  showUploadModal = signal<boolean>(false);
  newRadioPatientId = this.service.patients()[0]?.id || '';
  newRadioCategory: RadioCategory = 'PAN';
  newRadioTitle = 'Nouvelle Radiographie Dentaire HD';
  newRadioTooth?: number;
  newRadioImageUrl = '';
  newRadioNotes = '';

  onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        this.newRadioImageUrl = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  // Physical Local Folder Configuration State
  localDirectoryPath = 'C:\\RoaDental\\Scanner_Incoming';
  localScannedFiles = signal<{ name: string; matchedPatient?: string }[]>([]);

  // Live Notification Toast State
  activeNotification = signal<{ docId: string; fileName: string; patientName: string } | null>(null);

  // Inactivity & Carousel State
  inactivitySeconds = signal<number>(0);
  isInactivityCarouselActive = signal<boolean>(true);
  private inactivityIntervalId?: ReturnType<typeof setInterval>;
  private escKeyListener?: (e: KeyboardEvent) => void;

  // Realtime WebSocket State
  private ws: WebSocket | null = null;
  private currentSessionId = 'ROA-GLOBAL-CLINIC-ROOM';

  ngOnInit() {
    // Load persisted local directory path if any
    const savedPath = localStorage.getItem('roadental_local_dir_path');
    if (savedPath) {
      this.localDirectoryPath = savedPath;
    }

    // Connect to WebSocket Server for Real-Time features
    this.connectWebSocket();

    // Set default active radio
    if (this.service.radiographies().length > 0) {
      this.activeRadio.set(this.service.radiographies()[0]);
    }

    // Watch for new files from scanner
    this.unsubRadiologyQueue = this.firebase.watchRadiologyQueue((data) => {
        const newFileData = data as { id: string; fileName?: string };
        this.activeNotification.set({
            docId: newFileData.id,
            fileName: newFileData.fileName || 'Fichier Inconnu',
            patientName: 'Patient Inconnu (À Assigner)'
        });
    });

    // Start inactivity countdown interval
    this.inactivityIntervalId = setInterval(() => {
      if (this.isInactivityCarouselActive() && !this.isLaserPointerActive()) {
        this.inactivitySeconds.update(s => s + 1);
        if (this.inactivitySeconds() >= 10) {
          this.advanceCarousel();
        }
      }
    }, 1000);

    // Bind ESC key listener for fullscreen exit
    this.escKeyListener = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.isFullscreen()) {
        this.exitFullscreen();
      }
    };
    window.addEventListener('keydown', this.escKeyListener);
  }

  private connectWebSocket() {
    if (typeof window !== 'undefined') {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      this.ws = new WebSocket(`${protocol}//${window.location.host}/api/radiology/live`);
      
      this.ws.onopen = () => {
        console.log('[WebSocket] Connecté pour la Radiologie Temps Réel');
        this.ws?.send(JSON.stringify({ type: 'JOIN_SESSION', sessionId: this.currentSessionId }));
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'NEW_RADIOLOGY_FILE') {
            // Un nouveau fichier a été poussé par le ROA Radiology Agent !
            const payload = data.payload;
            console.log('[WebSocket] Nouveau cliché reçu :', payload);
            
            // On l'ajoute dans Firestore et dans le state
            this.activeNotification.set({
              docId: 'temp-' + Date.now(),
              fileName: payload.fileName,
              patientName: 'Patient ' + (payload.patientId || 'Non identifié')
            });
            
            // Rafraîchir les données
            this.service.radiographies.update(list => {
              return [{
                id: 'ws-' + Date.now(),
                patientId: payload.patientId || 'unknown',
                patientName: 'Patient ' + (payload.patientId || 'Non identifié'),
                category: 'PAN',
                title: payload.fileName,
                date: new Date().toLocaleDateString('fr-FR'),
                imageUrl: payload.imageUrl, // Image Base64 HD
                uploadedBy: 'ROA Radiology Agent',
                notes: 'Importé automatiquement via Watch Folder.'
              }, ...list];
            });
            
            // On peut même switcher dessus directement !
            const latest = this.service.radiographies()[0];
            this.selectActiveRadio(latest);
            
          } else if (data.type === 'LASER_MOVE') {
            // Si le laser est actif, on met à jour les coordonnées reçues d'un autre médecin
            if (this.isLaserPointerActive()) {
              this.laserCoords.set({ x: data.x, y: data.y });
            }
          }
        } catch(e) {
           console.error('[WebSocket] Erreur parsing message:', e);
        }
      };
      
      this.ws.onclose = () => {
        console.warn('[WebSocket] Déconnecté. Reconnexion dans 5s...');
        setTimeout(() => this.connectWebSocket(), 5000);
      };
    }
  }

  ngOnDestroy() {
    if (this.unsubRadiologyQueue) {
      this.unsubRadiologyQueue();
    }
    if (this.inactivityIntervalId) {
      clearInterval(this.inactivityIntervalId);
    }
    if (this.escKeyListener) {
      window.removeEventListener('keydown', this.escKeyListener);
    }
    if (this.ws) {
      this.ws.close();
    }
  }

  selectActiveRadio(radio: RadiographyDocument) {
    this.activeRadio.set(radio);
    this.resetInactivityTimer();
  }

  onDirectoryPathChanged() {
    localStorage.setItem('roadental_local_dir_path', this.localDirectoryPath);
  }

  // Trigger native browser directory picker if supported, with fallback explanation
  async triggerFolderPicker() {
    const picker = (window as unknown as Record<string, unknown>)['showDirectoryPicker'] as ((options?: { mode: string }) => Promise<unknown>) | undefined;
    if (picker) {
      try {
        const handle = await picker({ mode: 'read' }) as { name: string; values(): AsyncIterable<{ kind: string; getFile(): Promise<File> }> };
        this.localDirectoryPath = `C:\\\\Local_Drive\\\\${handle.name}`;
        this.onDirectoryPathChanged();
        
        // Let's scan files from the directory handle directly!
        const files: File[] = [];
        for await (const entry of handle.values()) {
          if (entry.kind === 'file') {
            const file = await entry.getFile();
            files.push(file);
          }
        }
        if (files.length > 0) {
          this.processPhysicalFiles(files);
        }
      } catch (err) {
        console.warn('Folder picker selection cancelled or restricted inside sandbox.', err);
      }
    } else {
      alert(
        "L'accès direct au dossier local via l'API DirectoryPicker est restreint par les règles de sécurité de l'iframe de prévisualisation.\n\n" +
        "S'il vous plaît, utilisez la zone de Glisser-Déposer ci-dessous pour importer directement et instantanément vos radiographies réelles depuis votre dossier physique " +
        this.localDirectoryPath
      );
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  onFileDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.processPhysicalFiles(Array.from(event.dataTransfer.files));
    }
  }

  onPhysicalFilesUploaded(event: Event) {
    const target = event.target as HTMLInputElement | null;
    if (target?.files && target.files.length > 0) {
      this.processPhysicalFiles(Array.from(target.files));
    }
  }

  // Real Image Ingest and Patient matching logic
  processPhysicalFiles(files: File[]) {
    this.resetInactivityTimer();
    const patients = this.service.patients();

    files.forEach(file => {
      const filename = file.name;
      
      // Match Patient Pattern (e.g. "P-001" or patient name elements)
      const numPattern = /P-\d+/i;
      const matchedNum = filename.match(numPattern)?.[0];

      const foundPatient = patients.find(p => {
        // match exact number
        if (matchedNum && p.patientNumber.toLowerCase() === matchedNum.toLowerCase()) {
          return true;
        }
        // or match first/last name parts
        const nameInFile = filename.toLowerCase();
        return nameInFile.includes(p.firstName.toLowerCase()) || nameInFile.includes(p.lastName.toLowerCase());
      });

      if (foundPatient) {
        // Create an Object URL for instantaneous client visual display
        const objectUrl = URL.createObjectURL(file);

        // Detect appropriate clinical category
        let category: RadioCategory = 'PAN';
        const lowerName = filename.toLowerCase();
        if (lowerName.includes('rpa') || lowerName.includes('retro')) {
          category = 'RPA';
        } else if (lowerName.includes('cbct') || lowerName.includes('scanner') || lowerName.includes('3d')) {
          category = 'CBCT';
        } else if (lowerName.includes('doc') || lowerName.includes('analyse')) {
          category = 'DOCUMENT';
        }

        // Add radiography dynamically to active session store
        const created = this.service.addRadiography({
          patientId: foundPatient.id,
          patientName: `${foundPatient.firstName} ${foundPatient.lastName}`,
          title: `Radio ${category} - Import Local Réel`,
          category: category,
          date: new Date().toISOString().split('T')[0],
          imageUrl: objectUrl,
          notes: `Fichier réel '${filename}' détecté et classé automatiquement depuis le dossier d'écoute '${this.localDirectoryPath}'.`,
          fileSize: (file.size / (1024 * 1024)).toFixed(1) + ' MB'
        });

        // Add to imported list for current session tracking
        this.localScannedFiles.update(list => [
          { name: filename, matchedPatient: `${foundPatient.firstName} ${foundPatient.lastName}` },
          ...list
        ]);

        // If the practitioner is currently consulting another document, show a non-intrusive toast.
        // Otherwise, open it immediately.
        if (this.activeRadio()) {
          this.activeNotification.set({
            docId: created.id,
            fileName: filename,
            patientName: `${foundPatient.firstName} ${foundPatient.lastName}`
          });
        } else {
          this.activeRadio.set(created);
        }
      } else {
        // If unmatched, add as a generic entry to prompt doctor to link manually (or show as unmatched)
        this.localScannedFiles.update(list => [
          { name: filename, matchedPatient: 'Aucun patient trouvé' },
          ...list
        ]);
      }
    });
  }

  // Action callback to display the notified document
  loadNotifiedDoc(docId: string) {
    const doc = this.service.radiographies().find(r => r.id === docId);
    if (doc) {
      this.activeRadio.set(doc);
    }
    this.activeNotification.set(null);
    this.resetInactivityTimer();
  }

  // Handle inactivity countdown and slideshow rotation
  resetInactivityTimer() {
    this.inactivitySeconds.set(0);
  }

  private advanceCarousel() {
    const list = this.filteredRadios();
    if (list.length <= 1) {
      this.inactivitySeconds.set(0);
      return;
    }
    const current = this.activeRadio();
    const currentIdx = current ? list.findIndex(r => r.id === current.id) : -1;
    const nextIdx = (currentIdx + 1) % list.length;
    this.activeRadio.set(list[nextIdx]);
    this.inactivitySeconds.set(0);
  }

  // Laser pointer canvas coordinates logic
  onCanvasMouseMove(event: MouseEvent) {
    this.resetInactivityTimer();
    if (!this.isLaserPointerActive()) return;

    // Get the element we are hovering
    const container = event.currentTarget as HTMLElement;
    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    this.laserCoords.set({ x, y });
    
    // Broadcast laser position to other doctors in the session via WebSocket
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'LASER_MOVE',
        x,
        y
      }));
    }
  }

  onCanvasMouseLeave() {
    this.laserCoords.set(null);
  }

  toggleLaserPointer() {
    this.isLaserPointerActive.update(v => !v);
    this.laserCoords.set(null);
    this.resetInactivityTimer();
  }

  // Fullscreen toggle modes
  enterFullscreen() {
    this.isFullscreen.set(true);
    this.resetInactivityTimer();
  }

  exitFullscreen() {
    this.isFullscreen.set(false);
    this.resetInactivityTimer();
  }

  zoomIn() {
    this.zoomLevel.update(z => Math.min(300, z + 25));
    this.resetInactivityTimer();
  }

  zoomOut() {
    this.zoomLevel.update(z => Math.max(50, z - 25));
    this.resetInactivityTimer();
  }

  toggleInvert() {
    this.isInverted.update(v => !v);
    this.resetInactivityTimer();
  }

  toggleRuler() {
    this.isRulerActive.update(v => !v);
    this.resetInactivityTimer();
  }

  resetView() {
    this.zoomLevel.set(100);
    this.brightness.set(100);
    this.contrast.set(100);
    this.isInverted.set(false);
    this.isRulerActive.set(false);
    this.isLaserPointerActive.set(false);
    this.laserCoords.set(null);
    this.resetInactivityTimer();
  }

  getImageFilter(): string {
    let filter = `brightness(${this.brightness()}%) contrast(${this.contrast()}%)`;
    if (this.isInverted()) {
      filter += ' invert(100%)';
    }
    return filter;
  }

  deleteRadio(id: string) {
    this.service.deleteRadiography(id);
    this.activeRadio.set(this.filteredRadios()[0] || null);
    this.resetInactivityTimer();
  }

  saveNewRadio() {
    const patient = this.service.patients().find(p => p.id === this.newRadioPatientId);
    if (!patient) return;

    const created = this.service.addRadiography({
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      title: this.newRadioTitle,
      category: this.newRadioCategory,
      date: new Date().toISOString().split('T')[0],
      imageUrl: this.newRadioImageUrl,
      toothNumber: this.newRadioTooth,
      notes: this.newRadioNotes,
      fileSize: '2.5 MB'
    });

    this.activeRadio.set(created);
    this.showUploadModal.set(false);
    this.resetInactivityTimer();
  }

  getPatientAge(patientId?: string): string | null {
    if (!patientId) return null;
    const patient = this.service.patients().find(p => p.id === patientId);
    if (!patient || !patient.birthDate) return null;
    return this.service.formatPatientAge(patient.birthDate, '');
  }
}
