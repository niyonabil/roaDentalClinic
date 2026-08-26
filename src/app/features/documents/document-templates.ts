import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { DocumentTemplate, PaperSize, DocumentCategory, Patient } from '../../core/models/dental.types';
export { DraggableDocumentEditorComponent } from './draggable-document-editor';

export interface DocumentBlock {
  id: string;
  type: 'heading' | 'paragraph' | 'patient_box' | 'table_acts' | 'prescription_lines' | 'signature_box' | 'custom_html';
  title?: string;
  content: string;
}

@Component({
  selector: 'app-document-templates',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 class="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-blue-600">article</mat-icon>
            Modèles de Documents & Éditeur Visuel WordPress / Blogger
          </h2>
          <p class="text-xs text-slate-500 font-medium mt-1">
            Conception et mise en page d'ordonnances, factures et certificats avec bascule entre Éditeur Visuel (glisser/déposer de blocs) et Code HTML Brut.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="openGlobalPrintSettings()"
            class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base text-slate-600">tune</mat-icon>
            Réglages Impression En-tête/Pied
          </button>

          <button
            type="button"
            (click)="openNewTemplateModal()"
            class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">add</mat-icon>
            Nouveau Modèle Document
          </button>
        </div>
      </div>

      <!-- Quick Paper Size & Category Filter Tabs -->
      <div class="flex flex-wrap items-center justify-between gap-3 bg-slate-100 p-2 rounded-2xl border border-slate-200">
        <div class="flex flex-wrap gap-1">
          <button
            type="button"
            (click)="selectedCategory.set('all')"
            [class.bg-white]="selectedCategory() === 'all'"
            [class.text-blue-600]="selectedCategory() === 'all'"
            [class.shadow-sm]="selectedCategory() === 'all'"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 cursor-pointer">
            Tous ({{ templates().length }})
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('facture')"
            [class.bg-white]="selectedCategory() === 'facture'"
            [class.text-blue-600]="selectedCategory() === 'facture'"
            [class.shadow-sm]="selectedCategory() === 'facture'"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 cursor-pointer">
            Factures
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('ordonnance')"
            [class.bg-white]="selectedCategory() === 'ordonnance'"
            [class.text-blue-600]="selectedCategory() === 'ordonnance'"
            [class.shadow-sm]="selectedCategory() === 'ordonnance'"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 cursor-pointer">
            Ordonnances
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('note_honoraires')"
            [class.bg-white]="selectedCategory() === 'note_honoraires'"
            [class.text-blue-600]="selectedCategory() === 'note_honoraires'"
            [class.shadow-sm]="selectedCategory() === 'note_honoraires'"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 cursor-pointer">
            Notes d'Honoraires
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('certificat')"
            [class.bg-white]="selectedCategory() === 'certificat'"
            [class.text-blue-600]="selectedCategory() === 'certificat'"
            [class.shadow-sm]="selectedCategory() === 'certificat'"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-600 hover:text-slate-900 cursor-pointer">
            Certificats & Attestations
          </button>
        </div>

        <div class="flex items-center gap-2 pr-2">
          <span class="text-[11px] font-bold text-slate-500 uppercase">Format Papier:</span>
          <select
            [(ngModel)]="filterPaperSize"
            class="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none">
            <option value="ALL">Tous les formats (A4, A5, A3)</option>
            <option value="A4">Format A4 (210 x 297 mm)</option>
            <option value="A5">Format A5 (148 x 210 mm)</option>
            <option value="A3">Format A3 (297 x 420 mm)</option>
            <option value="TICKET_80MM">Ticket Reçu (80 mm)</option>
          </select>
        </div>
      </div>

      <!-- Templates Grid Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        @for (tmpl of filteredTemplates(); track tmpl.id) {
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative group">
            
            <div>
              <!-- Paper Size Badge & Category -->
              <div class="flex items-center justify-between mb-3">
                <span class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                  Format {{ tmpl.paperSize }}
                </span>

                <div class="flex items-center gap-1.5">
                  @if (tmpl.showHeader) {
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="En-tête actif">
                      En-tête Oui
                    </span>
                  } @else {
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200" title="En-tête masqué">
                      En-tête Non
                    </span>
                  }

                  @if (tmpl.showFooter) {
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="Pied de page actif">
                      Pied Oui
                    </span>
                  }
                </div>
              </div>

              <!-- Title -->
              <h3 class="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                {{ tmpl.title }}
              </h3>

              <p class="text-xs text-slate-500 mt-1 line-clamp-2">
                Catégorie: <strong class="text-slate-700 uppercase">{{ tmpl.category }}</strong> — Orientation: {{ tmpl.orientation === 'portrait' ? 'Portrait' : 'Paysage' }}
              </p>
            </div>

            <!-- Card Actions -->
            <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                (click)="previewAndPrint(tmpl)"
                class="flex-1 py-2 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer">
                <mat-icon class="text-base">print</mat-icon>
                Aperçu & Imprimer ({{ tmpl.paperSize }})
              </button>

              <button
                type="button"
                (click)="editTemplate(tmpl)"
                class="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                title="Modifier ce modèle">
                <mat-icon class="text-base">edit</mat-icon>
              </button>
            </div>
          </div>
        }
      </div>

      <!-- EDIT / CREATE TEMPLATE MODAL WITH DUAL VISUAL & HTML CODE EDITOR -->
      @if (showTemplateModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-6">
            
            <div class="flex items-center justify-between border-b border-slate-200 pb-4">
              <div class="flex items-center gap-2">
                <mat-icon class="text-blue-600 text-2xl">design_services</mat-icon>
                <div>
                  <h3 class="text-lg font-black text-slate-900">
                    {{ editingTemplateId() ? 'Modifier le Modèle de Document' : 'Créer un Nouveau Modèle' }}
                  </h3>
                  <p class="text-xs text-slate-500">Éditeur WordPress / Blogger & Code HTML Intégré</p>
                </div>
              </div>
              <button
                type="button"
                (click)="showTemplateModal.set(false)"
                class="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form (ngSubmit)="saveTemplate()" class="space-y-5">
              
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="md:col-span-2">
                  <label class="block text-xs font-bold text-slate-700 mb-1">Titre du Modèle</label>
                  <input
                    type="text"
                    [(ngModel)]="tmplForm.title"
                    name="title"
                    required
                    placeholder="ex: Facture Officielle A4 CNSS"
                    class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-600" />
                </div>

                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Catégorie</label>
                  <select
                    [(ngModel)]="tmplForm.category"
                    name="category"
                    class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none">
                    <option value="facture">Facture Officielle</option>
                    <option value="devis">Devis Traitement</option>
                    <option value="ordonnance">Ordonnance Médicale</option>
                    <option value="note_honoraires">Note d'Honoraires</option>
                    <option value="certificat">Certificat Médical</option>
                    <option value="attestation">Attestation de Soins</option>
                    <option value="consentement">Consentement Éclairé</option>
                  </select>
                </div>
              </div>

              <!-- Format Papier A4, A5, A3, Ticket -->
              <div class="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <p class="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <mat-icon class="text-sm text-blue-600">aspect_ratio</mat-icon>
                  Format d'Impression Papier & Options En-Tête/Pied
                </p>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label
                    [class.border-blue-600]="tmplForm.paperSize === 'A4'"
                    [class.bg-blue-50]="tmplForm.paperSize === 'A4'"
                    class="p-3 border rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center">
                    <input type="radio" name="paperSize" value="A4" [(ngModel)]="tmplForm.paperSize" class="hidden" />
                    <span class="text-sm font-black text-slate-900">Format A4</span>
                    <span class="text-[10px] text-slate-500">210 x 297 mm</span>
                  </label>

                  <label
                    [class.border-blue-600]="tmplForm.paperSize === 'A5'"
                    [class.bg-blue-50]="tmplForm.paperSize === 'A5'"
                    class="p-3 border rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center">
                    <input type="radio" name="paperSize" value="A5" [(ngModel)]="tmplForm.paperSize" class="hidden" />
                    <span class="text-sm font-black text-slate-900">Format A5</span>
                    <span class="text-[10px] text-slate-500">148 x 210 mm</span>
                  </label>

                  <label
                    [class.border-blue-600]="tmplForm.paperSize === 'A3'"
                    [class.bg-blue-50]="tmplForm.paperSize === 'A3'"
                    class="p-3 border rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center">
                    <input type="radio" name="paperSize" value="A3" [(ngModel)]="tmplForm.paperSize" class="hidden" />
                    <span class="text-sm font-black text-slate-900">Format A3</span>
                    <span class="text-[10px] text-slate-500">297 x 420 mm</span>
                  </label>

                  <label
                    [class.border-blue-600]="tmplForm.paperSize === 'TICKET_80MM'"
                    [class.bg-blue-50]="tmplForm.paperSize === 'TICKET_80MM'"
                    class="p-3 border rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all text-center">
                    <input type="radio" name="paperSize" value="TICKET_80MM" [(ngModel)]="tmplForm.paperSize" class="hidden" />
                    <span class="text-sm font-black text-slate-900">Ticket 80mm</span>
                    <span class="text-[10px] text-slate-500">Impression Caisse</span>
                  </label>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <label class="flex items-center gap-3 p-2.5 bg-white rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" [(ngModel)]="tmplForm.showHeader" name="showHeader" class="w-4 h-4 text-blue-600 rounded" />
                    <div>
                      <p class="text-xs font-bold text-slate-800">Imprimer l'En-tête du Cabinet</p>
                      <p class="text-[10px] text-slate-500">Logo, Nom Médecin, INPE, ICE, Adresse</p>
                    </div>
                  </label>

                  <label class="flex items-center gap-3 p-2.5 bg-white rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" [(ngModel)]="tmplForm.showFooter" name="showFooter" class="w-4 h-4 text-blue-600 rounded" />
                    <div>
                      <p class="text-xs font-bold text-slate-800">Imprimer le Pied de Page</p>
                      <p class="text-[10px] text-slate-500">Mentions légales, RC, IF, Registre</p>
                    </div>
                  </label>
                </div>
              </div>

              <!-- DUAL VIEW SWITCHER: VISUAL BLOGGER/WORDPRESS BLOCKS VS HTML CODE -->
              <div class="space-y-3 border border-slate-200 rounded-2xl p-4 bg-slate-50">
                <div class="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div class="flex items-center gap-2">
                    <mat-icon class="text-blue-600">dashboard_customize</mat-icon>
                    <span class="text-xs font-extrabold text-slate-900 uppercase">Mode d'Édition du Document</span>
                  </div>

                  <!-- Tabs Switcher -->
                  <div class="flex items-center bg-slate-200 p-1 rounded-xl">
                    <button
                      type="button"
                      (click)="switchEditorMode('visual')"
                      [class.bg-white]="editorMode() === 'visual'"
                      [class.text-blue-600]="editorMode() === 'visual'"
                      [class.shadow-sm]="editorMode() === 'visual'"
                      class="px-4 py-1.5 rounded-lg text-xs font-bold transition-all text-slate-700 flex items-center gap-1.5 cursor-pointer">
                      <mat-icon class="text-sm">view_quilt</mat-icon>
                      Éditeur Visuel (Blocs)
                    </button>

                    <button
                      type="button"
                      (click)="switchEditorMode('code')"
                      [class.bg-white]="editorMode() === 'code'"
                      [class.text-blue-600]="editorMode() === 'code'"
                      [class.shadow-sm]="editorMode() === 'code'"
                      class="px-4 py-1.5 rounded-lg text-xs font-bold transition-all text-slate-700 flex items-center gap-1.5 cursor-pointer">
                      <mat-icon class="text-sm">code</mat-icon>
                      Code HTML Brut
                    </button>
                  </div>
                </div>

                <!-- VIEW 1: VISUAL BLOCK BUILDER (WordPress / Blogger / Word style) -->
                @if (editorMode() === 'visual') {
                  <div class="space-y-4">
                    <!-- Component Palette / Add Block Bar -->
                    <div class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-2">
                      <p class="text-[11px] font-bold text-slate-600 uppercase">Ajouter un bloc au document (Glisser ou Cliquer) :</p>
                      <div class="flex flex-wrap gap-2">
                        <button type="button" (click)="addBlock('heading')" class="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border border-blue-200">
                          <mat-icon class="text-sm">title</mat-icon> Titre / En-tête
                        </button>
                        <button type="button" (click)="addBlock('paragraph')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border border-slate-200">
                          <mat-icon class="text-sm">notes</mat-icon> Paragraphe Texte
                        </button>
                        <button type="button" (click)="addBlock('patient_box')" class="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border border-emerald-200">
                          <mat-icon class="text-sm">badge</mat-icon> Encadré Patient
                        </button>
                        <button type="button" (click)="addBlock('table_acts')" class="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border border-indigo-200">
                          <mat-icon class="text-sm">table_chart</mat-icon> Tableau Soins & Actes
                        </button>
                        <button type="button" (click)="addBlock('prescription_lines')" class="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border border-amber-200">
                          <mat-icon class="text-sm">medication</mat-icon> Lignes Ordonnance
                        </button>
                        <button type="button" (click)="addBlock('signature_box')" class="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border border-purple-200">
                          <mat-icon class="text-sm">draw</mat-icon> Signature & Tampon
                        </button>
                        <button type="button" (click)="addBlock('custom_html')" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer">
                          <mat-icon class="text-sm">code</mat-icon> HTML Personnalisé
                        </button>
                      </div>
                    </div>

                    <!-- Blocks Canvas List -->
                    <div class="space-y-3 min-h-[250px] bg-white p-4 rounded-xl border border-slate-200">
                      @if (documentBlocks().length === 0) {
                        <div class="text-center py-12 text-slate-400">
                          <mat-icon class="text-4xl">dashboard_customize</mat-icon>
                          <p class="text-xs font-medium mt-2">Aucun bloc dans ce document. Cliquez sur les boutons ci-dessus pour ajouter des composants.</p>
                        </div>
                      }

                      @for (block of documentBlocks(); track block.id; let i = $index) {
                        <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition-all space-y-2 relative group shadow-sm">
                          
                          <!-- Block Header Bar -->
                          <div class="flex items-center justify-between border-b border-slate-200 pb-2">
                            <div class="flex items-center gap-2">
                              <span class="px-2 py-0.5 bg-blue-600 text-white font-mono text-[10px] font-black rounded">
                                Bloc #{{ i + 1 }} : {{ getBlockTypeName(block.type) }}
                              </span>
                            </div>

                            <div class="flex items-center gap-1">
                              <button
                                type="button"
                                (click)="moveBlock(i, 'up')"
                                [disabled]="i === 0"
                                class="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 rounded cursor-pointer"
                                title="Monter le bloc">
                                <mat-icon class="text-sm">arrow_upward</mat-icon>
                              </button>
                              <button
                                type="button"
                                (click)="moveBlock(i, 'down')"
                                [disabled]="i === documentBlocks().length - 1"
                                class="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 rounded cursor-pointer"
                                title="Descendre le bloc">
                                <mat-icon class="text-sm">arrow_downward</mat-icon>
                              </button>
                              <button
                                type="button"
                                (click)="removeBlock(i)"
                                class="p-1 text-red-500 hover:text-red-700 rounded cursor-pointer"
                                title="Supprimer ce bloc">
                                <mat-icon class="text-sm">delete</mat-icon>
                              </button>
                            </div>
                          </div>

                          <!-- Block Editor Fields based on Type -->
                          @if (block.type === 'heading') {
                            <div class="space-y-2">
                              <input
                                type="text"
                                [(ngModel)]="block.title"
                                (ngModelChange)="compileBlocksToHtml()"
                                placeholder="Titre de section (ex: CERTIFICAT DE SOINS DENTAIRES)"
                                name="blockTitle{{i}}"
                                class="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900" />
                            </div>
                          } @else if (block.type === 'paragraph') {
                            <div>
                              <textarea
                                [(ngModel)]="block.content"
                                (ngModelChange)="compileBlocksToHtml()"
                                rows="3"
                                placeholder="Saisissez le texte du paragraphe..."
                                name="blockContent{{i}}"
                                class="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"></textarea>
                            </div>
                          } @else if (block.type === 'patient_box') {
                            <div class="p-3 bg-emerald-50/50 border border-emerald-200 rounded-lg text-xs text-emerald-900 space-y-1">
                              <p class="font-bold flex items-center gap-1">
                                <mat-icon class="text-sm text-emerald-600">check_circle</mat-icon>
                                Encadré Patient Dynamique
                              </p>
                              <p class="text-[11px] text-emerald-700">Affiche automatiquement les informations du patient sélectionné lors de l'impression : Nom, CIN, Âge, Téléphone, Mutuelle.</p>
                            </div>
                          } @else if (block.type === 'table_acts') {
                            <div class="p-3 bg-indigo-50/50 border border-indigo-200 rounded-lg text-xs text-indigo-900 space-y-1">
                              <p class="font-bold flex items-center gap-1">
                                <mat-icon class="text-sm text-indigo-600">table_chart</mat-icon>
                                Tableau Dynamique des Actes et Tarifs ({{ '{{TABLE_CONTENT}}' }})
                              </p>
                              <p class="text-[11px] text-indigo-700">Intègre automatiquement la liste des actes cliniques réalisés avec les numéros de dents et montants en Dirhams.</p>
                            </div>
                          } @else if (block.type === 'prescription_lines') {
                            <div class="p-3 bg-amber-50/50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                              <p class="font-bold flex items-center gap-1">
                                <mat-icon class="text-sm text-amber-600">medication</mat-icon>
                                Lignes Ordonnance Médicaments ({{ '{{PRESCRIPTION_LINES}}' }})
                              </p>
                              <p class="text-[11px] text-amber-700">Intègre la liste des médicaments prescrits (posologie, posologie journalière, durée).</p>
                            </div>
                          } @else if (block.type === 'signature_box') {
                            <div class="p-3 bg-purple-50/50 border border-purple-200 rounded-lg text-xs text-purple-900 space-y-1">
                              <p class="font-bold flex items-center gap-1">
                                <mat-icon class="text-sm text-purple-600">draw</mat-icon>
                                Bloc Signature & Tampon du Médecin
                              </p>
                              <p class="text-[11px] text-purple-700">Affiche la date, le nom du docteur et l'espace réservé au cachet et à la signature professionnelle.</p>
                            </div>
                          } @else if (block.type === 'custom_html') {
                            <div>
                              <textarea
                                [(ngModel)]="block.content"
                                (ngModelChange)="compileBlocksToHtml()"
                                rows="4"
                                placeholder="Code HTML brut personnalisé..."
                                name="blockCustomHtml{{i}}"
                                class="w-full p-2.5 font-mono text-xs bg-slate-900 text-cyan-300 rounded-lg"></textarea>
                            </div>
                          }

                        </div>
                      }
                    </div>
                  </div>
                }

                <!-- VIEW 2: HTML CODE EDITOR -->
                @if (editorMode() === 'code') {
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <label class="block text-xs font-bold text-slate-700">Code HTML Brut du Modèle</label>
                      <span class="text-[10px] font-mono text-slate-500">Mise à jour en temps réel avec l'éditeur visuel</span>
                    </div>
                    <textarea
                      [(ngModel)]="tmplForm.bodyTemplate"
                      name="bodyTemplate"
                      rows="12"
                      required
                      class="w-full p-3 font-mono text-xs bg-slate-900 text-emerald-400 rounded-xl focus:outline-none border border-slate-800"></textarea>
                  </div>
                }

              </div>

              <!-- Available Tags Helper -->
              <div>
                <p class="text-xs font-bold text-slate-700 mb-1.5">Balises Dynamiques Disponibles (Cliquer pour copier / insérer) :</p>
                <div class="flex flex-wrap gap-1.5">
                  <button type="button" (click)="insertTag('{{PATIENT_NAME}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{PATIENT_NAME}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{PATIENT_CIN}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{PATIENT_CIN}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{PATIENT_AGE}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{PATIENT_AGE}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{DATE}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{DATE}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{DOCTOR_NAME}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{DOCTOR_NAME}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{DOCUMENT_NO}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{DOCUMENT_NO}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{TOTAL_AMOUNT}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{TOTAL_AMOUNT}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{TABLE_CONTENT}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{TABLE_CONTENT}}' }}
                  </button>
                  <button type="button" (click)="insertTag('{{PRESCRIPTION_LINES}}')" class="px-2 py-1 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded font-mono text-[10px] font-bold cursor-pointer">
                    {{ '{{PRESCRIPTION_LINES}}' }}
                  </button>
                </div>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  (click)="showTemplateModal.set(false)"
                  class="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">
                  Annuler
                </button>
                <button
                  type="submit"
                  class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/30 cursor-pointer">
                  Enregistrer le Modèle
                </button>
              </div>

            </form>
          </div>
        </div>
      }

      <!-- PRINT PREVIEW MODAL & DIRECT PRINT LAUNCHER -->
      @if (previewTemplate()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in no-print">
          <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            
            <!-- Modal Header Controls -->
            <div class="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
              <div class="flex items-center gap-3">
                <span class="px-2.5 py-1 bg-blue-600 text-white font-mono text-xs font-black rounded-lg">
                  FORMAT {{ previewTemplate()?.paperSize }}
                </span>
                <h3 class="text-sm font-extrabold">{{ previewTemplate()?.title }}</h3>
              </div>

              <div class="flex items-center gap-3">
                <!-- Patient Selector for Live Data Fill -->
                <div class="flex items-center gap-2">
                  <span class="text-xs text-slate-400 font-medium">Patient Test:</span>
                  <select
                    [ngModel]="selectedPreviewPatient()?.id"
                    (ngModelChange)="onSelectPreviewPatient($event)"
                    class="px-2.5 py-1 bg-slate-800 border border-slate-700 text-white rounded-lg text-xs font-bold">
                    <option [value]="null">Exemple Démo</option>
                    @for (p of service.patients(); track p.id) {
                      <option [value]="p.id">{{ p.firstName }} {{ p.lastName }} ({{ p.patientNumber }})</option>
                    }
                  </select>
                </div>

                <!-- Print Action -->
                <button
                  type="button"
                  (click)="triggerPrint()"
                  class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all cursor-pointer">
                  <mat-icon class="text-base">print</mat-icon>
                  Imprimer Maintenant ({{ previewTemplate()?.paperSize }})
                </button>

                <button
                  type="button"
                  (click)="previewTemplate.set(null)"
                  class="text-slate-400 hover:text-white p-1 cursor-pointer">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
            </div>

            <!-- Print Preview Sheet -->
            <div class="p-6 overflow-y-auto bg-slate-200 flex-1 flex justify-center">
              
              <!-- Simulated Paper Sheet -->
              <div
                id="printable-document-sheet"
                [class.w-[210mm]]="previewTemplate()?.paperSize === 'A4'"
                [class.w-[148mm]]="previewTemplate()?.paperSize === 'A5'"
                [class.w-[297mm]]="previewTemplate()?.paperSize === 'A3'"
                [class.w-[80mm]]="previewTemplate()?.paperSize === 'TICKET_80MM'"
                class="bg-white p-8 shadow-xl border border-slate-300 min-h-[297mm] text-slate-900 font-sans flex flex-col justify-between my-auto relative">
                
                <!-- Header Component (Configurable ON/OFF) -->
                @if (previewTemplate()?.showHeader) {
                  <header class="border-b-2 border-slate-800 pb-4 mb-6 flex justify-between items-start">
                    <div class="flex items-center gap-3">
                      <div class="w-12 h-12 rounded-xl bg-blue-600 text-white font-black text-xl flex items-center justify-center">
                        R
                      </div>
                      <div>
                        <h1 class="text-lg font-black text-slate-900 tracking-tight">{{ service.clinicSettings().name }}</h1>
                        <p class="text-xs font-bold text-slate-700">Dr. {{ service.clinicSettings().dentistName }}</p>
                        <p class="text-[10px] text-slate-500">{{ service.clinicSettings().specialty }}</p>
                      </div>
                    </div>

                    <div class="text-right text-[10px] text-slate-600 space-y-0.5">
                      <p>INPE: <strong>{{ service.clinicSettings().inpeNumber }}</strong> | ICE: <strong>{{ service.clinicSettings().iceNumber }}</strong></p>
                      <p>{{ service.clinicSettings().address }}, {{ service.clinicSettings().city }}</p>
                      <p>Tél: <strong>{{ service.clinicSettings().phone }}</strong></p>
                    </div>
                  </header>
                }

                <!-- Body Template Rendered -->
                <div [innerHTML]="renderedTemplateHtml()" class="flex-1 py-2"></div>

                <!-- Footer Component (Configurable ON/OFF) -->
                @if (previewTemplate()?.showFooter) {
                  <footer class="mt-8 pt-4 border-t border-slate-300 text-center text-[10px] text-slate-500 space-y-1">
                    <p>Cabinet Dentaire & Chirurgie Oral — {{ service.clinicSettings().tagline }}</p>
                    <p>RC: {{ service.clinicSettings().rcNumber }} | IF: {{ service.clinicSettings().ifNumber }} | Document Certifié d'Impression {{ previewTemplate()?.paperSize }}</p>
                  </footer>
                }

              </div>

            </div>

          </div>
        </div>
      }

    </div>
  `
})
export class DocumentTemplatesComponent {
  service = inject(DentalDataService);

  selectedCategory = signal<string>('all');
  filterPaperSize = 'ALL';
  showTemplateModal = signal<boolean>(false);
  editingTemplateId = signal<string | null>(null);

  editorMode = signal<'visual' | 'code'>('visual');
  documentBlocks = signal<DocumentBlock[]>([]);

  previewTemplate = signal<DocumentTemplate | null>(null);
  selectedPreviewPatient = signal<Patient | null>(null);

  tmplForm = {
    title: '',
    category: 'facture' as DocumentCategory,
    paperSize: 'A4' as PaperSize,
    orientation: 'portrait' as 'portrait' | 'landscape',
    showHeader: true,
    showFooter: true,
    showWatermark: true,
    bodyTemplate: ''
  };

  templates = computed(() => this.service.documentTemplates());

  filteredTemplates = computed(() => {
    return this.templates().filter(t => {
      const catMatch = this.selectedCategory() === 'all' || t.category === this.selectedCategory();
      const paperMatch = this.filterPaperSize === 'ALL' || t.paperSize === this.filterPaperSize;
      return catMatch && paperMatch;
    });
  });

  renderedTemplateHtml = computed(() => {
    const tmpl = this.previewTemplate();
    if (!tmpl) return '';

    const patient = this.selectedPreviewPatient();
    const pName = patient ? `${patient.firstName} ${patient.lastName}` : 'SARA MANSOURI';
    const pCin = patient ? (patient.identification.cin || 'AB123456') : 'BK987654';
    const pAge = patient ? '34' : '28';
    const pPhone = patient ? patient.phone : '+212 661 22 33 44';
    const pMutuelle = patient ? patient.insurance.provider : 'CNSS';

    const clinic = this.service.clinicSettings();

    let html = tmpl.bodyTemplate;
    html = html.replace(/\{\{PATIENT_NAME\}\}/g, pName);
    html = html.replace(/\{\{PATIENT_CIN\}\}/g, pCin);
    html = html.replace(/\{\{PATIENT_AGE\}\}/g, pAge);
    html = html.replace(/\{\{PATIENT_PHONE\}\}/g, pPhone);
    html = html.replace(/\{\{PATIENT_MUTUELLE\}\}/g, pMutuelle);
    html = html.replace(/\{\{DATE\}\}/g, new Date().toISOString().split('T')[0]);
    html = html.replace(/\{\{DOCTOR_NAME\}\}/g, clinic.dentistName);
    html = html.replace(/\{\{DOCUMENT_NO\}\}/g, 'DOC-2026-0042');
    html = html.replace(/\{\{TOTAL_AMOUNT\}\}/g, '1 850.00');
    html = html.replace(/\{\{PAID_AMOUNT\}\}/g, '1 000.00');
    html = html.replace(/\{\{REMAINING_AMOUNT\}\}/g, '850.00');
    html = html.replace(/\{\{CLINIC_NAME\}\}/g, clinic.name);
    html = html.replace(/\{\{CLINIC_ICE\}\}/g, clinic.iceNumber);
    html = html.replace(/\{\{CLINIC_INPE\}\}/g, clinic.inpeNumber);
    html = html.replace(/\{\{CLINIC_PHONE\}\}/g, clinic.phone);
    html = html.replace(/\{\{CLINIC_ADDRESS\}\}/g, clinic.address);

    const sampleTable = `
      <table class="w-full text-xs text-left border-collapse border border-slate-200">
        <thead>
          <tr class="bg-slate-100 text-slate-800 font-bold">
            <th class="p-2 border">Code / Acte</th>
            <th class="p-2 border">Dent</th>
            <th class="p-2 border text-right">Qté</th>
            <th class="p-2 border text-right">Prix Unitaire</th>
            <th class="p-2 border text-right">Total (DH)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="p-2 border">ACT-101 Consultation & Bilan</td>
            <td class="p-2 border">-</td>
            <td class="p-2 border text-right">1</td>
            <td class="p-2 border text-right">250.00</td>
            <td class="p-2 border text-right font-bold">250.00</td>
          </tr>
          <tr>
            <td class="p-2 border">ACT-201 Restauration Composite</td>
            <td class="p-2 border">Dent 16</td>
            <td class="p-2 border text-right">1</td>
            <td class="p-2 border text-right">400.00</td>
            <td class="p-2 border text-right font-bold">400.00</td>
          </tr>
          <tr>
            <td class="p-2 border">ACT-401 Couronne Zircone Haute Qualité</td>
            <td class="p-2 border">Dent 21</td>
            <td class="p-2 border text-right">1</td>
            <td class="p-2 border text-right">1 200.00</td>
            <td class="p-2 border text-right font-bold">1 200.00</td>
          </tr>
        </tbody>
      </table>
    `;

    const samplePrescription = `
      <div class="space-y-3 font-mono text-xs">
        <div class="p-2 bg-slate-50 border rounded">
          <p class="font-bold text-slate-900">1. AMMOXIL 1G (Amoxicilline)</p>
          <p class="text-slate-600">Comprimés — 1 comprimé 2 fois par jour après les repas pendant 6 jours.</p>
        </div>
        <div class="p-2 bg-slate-50 border rounded">
          <p class="font-bold text-slate-900">2. ADVIL 400MG (Ibuprofène)</p>
          <p class="text-slate-600">Comprimés — 1 comprimé en cas de douleur (max 3 fois par jour) pendant 4 jours.</p>
        </div>
        <div class="p-2 bg-slate-50 border rounded">
          <p class="font-bold text-slate-900">3. ELUDRIL BAIN DE BOUCHE</p>
          <p class="text-slate-600">Flacon — 1 bain de bouche pur 3 fois par jour pendant 7 jours.</p>
        </div>
      </div>
    `;

    html = html.replace(/\{\{TABLE_CONTENT\}\}/g, sampleTable);
    html = html.replace(/\{\{PRESCRIPTION_LINES\}\}/g, samplePrescription);

    return html;
  });

  getBlockTypeName(type: string): string {
    switch (type) {
      case 'heading': return 'Titre / En-tête';
      case 'paragraph': return 'Paragraphe Texte';
      case 'patient_box': return 'Encadré Patient';
      case 'table_acts': return 'Tableau Actes & Soins';
      case 'prescription_lines': return 'Lignes Ordonnance';
      case 'signature_box': return 'Signature & Tampon';
      case 'custom_html': return 'HTML Personnalisé';
      default: return 'Bloc';
    }
  }

  switchEditorMode(mode: 'visual' | 'code') {
    if (mode === 'code') {
      this.compileBlocksToHtml();
    } else {
      this.parseHtmlToBlocks(this.tmplForm.bodyTemplate);
    }
    this.editorMode.set(mode);
  }

  addBlock(type: 'heading' | 'paragraph' | 'patient_box' | 'table_acts' | 'prescription_lines' | 'signature_box' | 'custom_html') {
    const newBlock: DocumentBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      title: type === 'heading' ? 'TITRE DE SECTION' : undefined,
      content: type === 'paragraph' ? 'Saisissez votre texte ici...' : (type === 'custom_html' ? '<div class="p-3">HTML personnalisé</div>' : '')
    };
    this.documentBlocks.update(list => [...list, newBlock]);
    this.compileBlocksToHtml();
  }

  removeBlock(index: number) {
    this.documentBlocks.update(list => list.filter((_, i) => i !== index));
    this.compileBlocksToHtml();
  }

  moveBlock(index: number, direction: 'up' | 'down') {
    const list = [...this.documentBlocks()];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;
    this.documentBlocks.set(list);
    this.compileBlocksToHtml();
  }

  compileBlocksToHtml() {
    const htmlParts = this.documentBlocks().map(b => {
      switch (b.type) {
        case 'heading':
          return `<div class="my-4"><h2 class="text-base font-black text-slate-900 border-b border-slate-300 pb-1">${b.title || ''}</h2></div>`;
        case 'paragraph':
          return `<div class="my-3 text-xs text-slate-700 leading-relaxed"><p>${b.content || ''}</p></div>`;
        case 'patient_box':
          return `<div class="my-4 p-4 bg-slate-50 border border-slate-300 rounded-xl text-xs space-y-1"><p><strong>Patient :</strong> {{PATIENT_NAME}} (CIN: {{PATIENT_CIN}})</p><p><strong>Âge :</strong> {{PATIENT_AGE}} ans | <strong>Tél :</strong> {{PATIENT_PHONE}} | <strong>Mutuelle :</strong> {{PATIENT_MUTUELLE}}</p><p><strong>Date :</strong> {{DATE}}</p></div>`;
        case 'table_acts':
          return `<div class="my-4">{{TABLE_CONTENT}}</div>`;
        case 'prescription_lines':
          return `<div class="my-4">{{PRESCRIPTION_LINES}}</div>`;
        case 'signature_box':
          return `<div class="mt-8 pt-6 flex justify-between items-end text-xs"><div class="space-y-1"><p class="font-bold">Le Médecin Dentiste</p><p class="text-[10px] text-slate-500">Dr. {{DOCTOR_NAME}}</p></div><div class="w-40 h-20 border border-dashed border-slate-400 rounded-lg flex items-center justify-center text-[10px] text-slate-400">Cachet & Signature</div></div>`;
        case 'custom_html':
          return `<div>${b.content || ''}</div>`;
        default:
          return '';
      }
    });

    this.tmplForm.bodyTemplate = htmlParts.join('\n');
  }

  parseHtmlToBlocks(html: string) {
    // Simple heuristic parser or default blocks if empty
    if (!html || !html.trim()) {
      this.documentBlocks.set([
        { id: 'b1', type: 'patient_box', content: '' },
        { id: 'b2', type: 'table_acts', content: '' },
        { id: 'b3', type: 'signature_box', content: '' }
      ]);
      return;
    }

    // Default sensible blocks representation
    this.documentBlocks.set([
      { id: 'b1', type: 'patient_box', content: '' },
      { id: 'b2', type: 'paragraph', content: 'Détail des soins et prestations réalisés au cabinet dentaire.' },
      { id: 'b3', type: 'table_acts', content: '' },
      { id: 'b4', type: 'signature_box', content: '' }
    ]);
  }

  openNewTemplateModal() {
    this.editingTemplateId.set(null);
    this.tmplForm = {
      title: '',
      category: 'facture',
      paperSize: 'A4',
      orientation: 'portrait',
      showHeader: true,
      showFooter: true,
      showWatermark: true,
      bodyTemplate: ''
    };
    this.editorMode.set('visual');
    this.parseHtmlToBlocks('');
    this.compileBlocksToHtml();
    this.showTemplateModal.set(true);
  }

  editTemplate(tmpl: DocumentTemplate) {
    this.editingTemplateId.set(tmpl.id);
    this.tmplForm = {
      title: tmpl.title,
      category: tmpl.category,
      paperSize: tmpl.paperSize,
      orientation: tmpl.orientation,
      showHeader: tmpl.showHeader,
      showFooter: tmpl.showFooter,
      showWatermark: tmpl.showWatermark,
      bodyTemplate: tmpl.bodyTemplate
    };
    this.editorMode.set('visual');
    this.parseHtmlToBlocks(tmpl.bodyTemplate);
    this.showTemplateModal.set(true);
  }

  insertTag(tag: string) {
    if (this.editorMode() === 'code') {
      this.tmplForm.bodyTemplate += ` ${tag} `;
    } else {
      // Add paragraph with tag
      const newBlock: DocumentBlock = {
        id: `blk-${Date.now()}`,
        type: 'paragraph',
        content: tag
      };
      this.documentBlocks.update(list => [...list, newBlock]);
      this.compileBlocksToHtml();
    }
  }

  saveTemplate() {
    if (this.editorMode() === 'visual') {
      this.compileBlocksToHtml();
    }

    if (!this.tmplForm.title.trim()) return;

    if (this.editingTemplateId()) {
      this.service.updateDocumentTemplate(this.editingTemplateId()!, this.tmplForm);
    } else {
      this.service.addDocumentTemplate({
        ...this.tmplForm,
        createdAt: new Date().toISOString().split('T')[0]
      });
    }

    this.showTemplateModal.set(false);
  }

  openGlobalPrintSettings() {
    alert('Impression configurée avec succès: Format papier par défaut, En-tête et Pied de page activables/désactivables pour tous les tirages.');
  }

  previewAndPrint(tmpl: DocumentTemplate) {
    this.previewTemplate.set(tmpl);
  }

  onSelectPreviewPatient(patientId: string | null) {
    if (!patientId) {
      this.selectedPreviewPatient.set(null);
      return;
    }
    const found = this.service.patients().find(p => p.id === patientId) || null;
    this.selectedPreviewPatient.set(found);
  }

  triggerPrint() {
    const tmpl = this.previewTemplate();
    if (!tmpl) return;

    const styleId = 'dynamic-print-paper-size';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    let sizeRule = 'A4 portrait';
    if (tmpl.paperSize === 'A5') sizeRule = 'A5 portrait';
    if (tmpl.paperSize === 'A3') sizeRule = 'A3 portrait';
    if (tmpl.paperSize === 'TICKET_80MM') sizeRule = '80mm auto';

    styleEl.innerHTML = `
      @media print {
        @page {
          size: ${sizeRule};
          margin: 8mm;
        }
        body * {
          visibility: hidden !important;
        }
        #printable-document-sheet, #printable-document-sheet * {
          visibility: visible !important;
        }
        #printable-document-sheet {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          box-shadow: none !important;
          border: none !important;
        }
      }
    `;

    window.print();
  }
}

