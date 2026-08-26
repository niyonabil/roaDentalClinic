import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { DocumentCategory, PaperSize } from '../../core/models/dental.types';

export interface PageBuilderBlock {
  id: string;
  type: 'header' | 'patient_info' | 'table' | 'signature' | 'paragraph' | 'custom_html' | 'teeth_chart';
  title?: string;
  content: string;
}

@Component({
  selector: 'app-draggable-document-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      <!-- Header bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 class="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-blue-600">view_quilt</mat-icon>
            DraggableDocumentEditorComponent - Éditeur Page Builder Pro
          </h2>
          <p class="text-xs text-slate-500 mt-1">
            Approche à double vue : Éditeur de code source HTML et Canevas Glisser-Déposer (Drag-and-Drop) avec composants modulaires (Header, Signature, Table, PatientInfo).
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="toggleViewMode()"
            class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base text-blue-600">
              {{ viewMode() === 'builder' ? 'code' : 'dashboard' }}
            </mat-icon>
            {{ viewMode() === 'builder' ? 'Basculer en Mode Code Source' : 'Basculer en Mode Canevas Visuel' }}
          </button>

          <button
            type="button"
            (click)="saveDocumentTemplate()"
            class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-blue-600/25 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">save</mat-icon>
            Enregistrer le Modèle
          </button>
        </div>
      </div>

      <!-- Main Two-View Workspace -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <!-- Sidebar Palette of Draggable / Clickable Components -->
        <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div class="border-b border-slate-100 pb-3">
            <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <mat-icon class="text-blue-600">widgets</mat-icon>
              Composants du Page Builder
            </h3>
            <p class="text-[11px] text-slate-500 mt-0.5">Cliquez ou glissez pour ajouter au canevas d'impression.</p>
          </div>

          <div class="space-y-2.5">
            <div
              (click)="addComponentBlock('header')"
              class="p-3 bg-blue-50/70 hover:bg-blue-100 border border-blue-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-blue-600 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">subtitles</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 group-hover:text-blue-700">En-tête Cabinet (Header)</h4>
                  <p class="text-[10px] text-slate-500">Logo, Raison sociale, INPE, ICE, Adresse</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-blue-600 text-sm">add_circle</mat-icon>
            </div>

            <div
              (click)="addComponentBlock('patient_info')"
              class="p-3 bg-emerald-50/70 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-emerald-600 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">badge</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 group-hover:text-emerald-700">Fiche Patient (PatientInfo)</h4>
                  <p class="text-[10px] text-slate-500">Nom, CIN, Âge, Téléphone, Mutuelle</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-emerald-600 text-sm">add_circle</mat-icon>
            </div>

            <div
              (click)="addComponentBlock('table')"
              class="p-3 bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-indigo-600 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">table_chart</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 group-hover:text-indigo-700">Tableau des Soins (Table)</h4>
                  <p class="text-[10px] text-slate-500">Actes dentaires, Dents, Tarifs & Totaux</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-indigo-600 text-sm">add_circle</mat-icon>
            </div>

            <div
              (click)="addComponentBlock('signature')"
              class="p-3 bg-purple-50/70 hover:bg-purple-100 border border-purple-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-purple-600 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">draw</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 group-hover:text-purple-700">Signature & Tampon (Signature)</h4>
                  <p class="text-[10px] text-slate-500">Cachet médecin et date d'émission</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-purple-600 text-sm">add_circle</mat-icon>
            </div>

            <div
              (click)="addComponentBlock('paragraph')"
              class="p-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-slate-700 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">notes</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900">Paragraphe / Texte Libre</h4>
                  <p class="text-[10px] text-slate-500">Texte personnalisable et ordonnance</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-slate-700 text-sm">add_circle</mat-icon>
            </div>

            <div
              (click)="addComponentBlock('custom_html')"
              class="p-3 bg-amber-50/70 hover:bg-amber-100 border border-amber-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-amber-600 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">code</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 group-hover:text-amber-700">HTML / CSS Personnalisé</h4>
                  <p class="text-[10px] text-slate-500">Bloc HTML brut avec balises dynamiques</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-amber-600 text-sm">add_circle</mat-icon>
            </div>

            <div
              (click)="addComponentBlock('teeth_chart')"
              class="p-3 bg-teal-50/70 hover:bg-teal-100 border border-teal-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group">
              <div class="flex items-center gap-2.5">
                <div class="p-2 bg-teal-600 text-white rounded-lg shadow-xs">
                  <mat-icon class="text-base">grid_view</mat-icon>
                </div>
                <div>
                  <h4 class="text-xs font-bold text-slate-900 group-hover:text-teal-700">Schéma Dentaire (TeethChart)</h4>
                  <p class="text-[10px] text-slate-500">Odontogramme FDI (Arcades dentaires)</p>
                </div>
              </div>
              <mat-icon class="text-slate-400 group-hover:text-teal-600 text-sm">add_circle</mat-icon>
            </div>
          </div>

          <!-- Document Properties Form -->
          <div class="pt-4 border-t border-slate-100 space-y-3">
            <h4 class="text-xs font-extrabold text-slate-800 uppercase">Paramètres du Document</h4>
            
            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Titre du Modèle</label>
              <input type="text" [(ngModel)]="documentTitle" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold" />
            </div>

            <div class="grid grid-cols-3 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">Format</label>
                <select [(ngModel)]="paperSize" (ngModelChange)="updateSourceCode()" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
                  <option value="A4">A4 (210x297)</option>
                  <option value="A5">A5 (148x210)</option>
                  <option value="A3">A3</option>
                  <option value="TICKET_80MM">Ticket</option>
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">Orientation</label>
                <select [(ngModel)]="paperOrientation" (ngModelChange)="updateSourceCode()" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Paysage</option>
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">Catégorie</label>
                <select [(ngModel)]="documentCategory" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold">
                  <option value="facture">Facture</option>
                  <option value="ordonnance">Ordonnance</option>
                  <option value="certificat">Certificat</option>
                  <option value="devis">Devis</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- Main View Area: Canvas Builder OR Source Code Editor -->
        <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          
          @if (viewMode() === 'builder') {
            <!-- Drag and Drop Canvas Workspace -->
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div class="flex items-center gap-2">
                <mat-icon class="text-blue-600">dashboard_customize</mat-icon>
                <span class="text-xs font-extrabold text-slate-900 uppercase">Canevas d'Impression (Glisser & Réordonner)</span>
              </div>
              <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold">
                {{ blocks().length }} Bloc(s) Actifs
              </span>
            </div>

            <div class="min-h-[480px] bg-slate-100 p-6 rounded-2xl border-2 border-dashed border-slate-300 space-y-4">
              @if (blocks().length === 0) {
                <div class="text-center py-20 text-slate-400 space-y-2">
                  <mat-icon class="text-5xl">drag_indicator</mat-icon>
                  <p class="text-sm font-bold text-slate-700">Votre canevas est vide</p>
                  <p class="text-xs text-slate-500">Cliquez sur les composants dans la barre latérale pour concevoir votre document professionnel.</p>
                </div>
              }

              @for (blk of blocks(); track blk.id; let idx = $index) {
                <div class="bg-white rounded-xl border border-slate-300 p-4 shadow-sm space-y-3 relative group">
                  
                  <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span class="px-2 py-0.5 bg-slate-900 text-white text-[10px] font-mono font-bold rounded">
                      #{{ idx + 1 }} - {{ blk.type.toUpperCase() }}
                    </span>

                    <div class="flex items-center gap-1">
                      <button type="button" (click)="moveBlock(idx, 'up')" [disabled]="idx === 0" class="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 cursor-pointer">
                        <mat-icon class="text-sm">arrow_upward</mat-icon>
                      </button>
                      <button type="button" (click)="moveBlock(idx, 'down')" [disabled]="idx === blocks().length - 1" class="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30 cursor-pointer">
                        <mat-icon class="text-sm">arrow_downward</mat-icon>
                      </button>
                      <button type="button" (click)="removeBlock(idx)" class="p-1 text-red-500 hover:text-red-700 cursor-pointer">
                        <mat-icon class="text-sm">delete</mat-icon>
                      </button>
                    </div>
                  </div>

                  <!-- Block Content / Customizer -->
                  @if (blk.type === 'header') {
                    <div class="p-3 bg-blue-50/50 rounded-lg border border-blue-200 text-xs text-blue-900 space-y-1">
                      <p class="font-bold flex items-center gap-1">
                        <mat-icon class="text-sm">subtitles</mat-icon> En-tête Cabinet (Généré Dynamiquement)
                      </p>
                      <p class="text-[11px] text-slate-600">Affiche le logo du cabinet, la Raison Sociale, le N° INPE, l'ICE et l'adresse officielle.</p>
                    </div>
                  } @else if (blk.type === 'patient_info') {
                    <div class="p-3 bg-emerald-50/50 rounded-lg border border-emerald-200 text-xs text-emerald-900 space-y-1">
                      <p class="font-bold flex items-center gap-1">
                        <mat-icon class="text-sm">badge</mat-icon> Fiche Patient Active (PatientInfo)
                      </p>
                      <p class="text-[11px] text-slate-600">{{ '{{PATIENT_NAME}}' }} - CIN: {{ '{{PATIENT_CIN}}' }} - Tél: {{ '{{PATIENT_PHONE}}' }}</p>
                    </div>
                  } @else if (blk.type === 'table') {
                    <div class="p-3 bg-indigo-50/50 rounded-lg border border-indigo-200 text-xs text-indigo-900 space-y-1">
                      <p class="font-bold flex items-center gap-1">
                        <mat-icon class="text-sm">table_chart</mat-icon> Tableau des Soins & Tarifs (Table)
                      </p>
                      <p class="text-[11px] text-slate-600">{{ '{{TABLE_CONTENT}}' }} - Insère automatiquement les actes et montants en MAD.</p>
                    </div>
                  } @else if (blk.type === 'signature') {
                    <div class="p-3 bg-purple-50/50 rounded-lg border border-purple-200 text-xs text-purple-900 space-y-1">
                      <p class="font-bold flex items-center gap-1">
                        <mat-icon class="text-sm">draw</mat-icon> Bloc Signature & Tampon (Signature)
                      </p>
                      <p class="text-[11px] text-slate-600">Emplacement de signature et cachet professionnel du Dr. {{ '{{DOCTOR_NAME}}' }}.</p>
                    </div>
                  } @else if (blk.type === 'paragraph') {
                    <div>
                      <textarea [(ngModel)]="blk.content" rows="3" placeholder="Saisissez votre texte personnalisé..." class="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"></textarea>
                    </div>
                  } @else if (blk.type === 'custom_html') {
                    <div>
                      <textarea [(ngModel)]="blk.content" rows="4" placeholder="Code HTML brut personnalisé..." class="w-full p-2.5 bg-slate-900 text-cyan-300 font-mono text-xs rounded-lg"></textarea>
                    </div>
                  } @else if (blk.type === 'teeth_chart') {
                    <div class="p-3 bg-teal-50/50 rounded-lg border border-teal-200 text-xs text-teal-900 space-y-1">
                      <p class="font-bold flex items-center gap-1">
                        <mat-icon class="text-sm">grid_view</mat-icon> Schéma Dentaire Odontogramme (TeethChart)
                      </p>
                      <p class="text-[11px] text-slate-600">{{ '{{TEETH_CHART_VISUAL}}' }} - Représentation graphique des arcades dentaires permanentes et temporaires.</p>
                    </div>
                  }

                </div>
              }
            </div>
          } @else {
            <!-- Source Code Editor View (Monaco style) -->
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div class="flex items-center gap-2">
                <mat-icon class="text-blue-600">code</mat-icon>
                <span class="text-xs font-extrabold text-slate-900 uppercase">Éditeur de Code Source HTML / CSS (Généré automatiquement par le Page Builder)</span>
              </div>
              <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                HTML Valide pour Impression ({{ paperSize }})
              </span>
            </div>

            <div>
              <textarea
                [(ngModel)]="sourceCodeHtml"
                rows="18"
                class="w-full p-4 font-mono text-xs bg-slate-950 text-emerald-400 rounded-2xl border border-slate-800 focus:outline-none leading-relaxed"></textarea>
            </div>
          }

        </div>

      </div>
    </div>
  `,
})
export class DraggableDocumentEditorComponent {
  private service = inject(DentalDataService);

  viewMode = signal<'builder' | 'code'>('builder');
  documentTitle = 'Nouveau Modèle Professionnel';
  paperSize: PaperSize = 'A4';
  paperOrientation: 'portrait' | 'landscape' = 'portrait';
  documentCategory: DocumentCategory = 'facture';

  blocks = signal<PageBuilderBlock[]>([
    { id: 'b-1', type: 'header', content: '' },
    { id: 'b-2', type: 'patient_info', content: '' },
    { id: 'b-3', type: 'table', content: '' },
    { id: 'b-4', type: 'signature', content: '' }
  ]);

  sourceCodeHtml = '';

  constructor() {
    this.updateSourceCode();
  }

  toggleViewMode() {
    if (this.viewMode() === 'builder') {
      this.updateSourceCode();
      this.viewMode.set('code');
    } else {
      this.viewMode.set('builder');
    }
  }

  addComponentBlock(type: PageBuilderBlock['type']) {
    const newBlock: PageBuilderBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type,
      content: type === 'paragraph' ? 'Saisissez votre texte ici...' : (type === 'custom_html' ? '<div class="p-3">HTML personnalisé</div>' : '')
    };
    this.blocks.update(list => [...list, newBlock]);
    this.updateSourceCode();
  }

  removeBlock(index: number) {
    this.blocks.update(list => list.filter((_, i) => i !== index));
    this.updateSourceCode();
  }

  moveBlock(index: number, direction: 'up' | 'down') {
    const list = [...this.blocks()];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;
    this.blocks.set(list);
    this.updateSourceCode();
  }

  updateSourceCode() {
    const htmlParts = this.blocks().map(b => {
      switch (b.type) {
        case 'header':
          return `<div class="border-b-2 border-teal-600 pb-4 mb-4"><h1 class="text-lg font-black text-slate-900">{{CABINET_NAME}}</h1><p class="text-xs text-slate-600">Tél: {{CABINET_PHONE}} | INPE: {{INPE_NO}} | ICE: {{ICE_NO}}</p></div>`;
        case 'patient_info':
          return `<div class="p-4 bg-slate-50 border border-slate-300 rounded-xl mb-4 text-xs space-y-1"><p><strong>Patient :</strong> {{PATIENT_NAME}} (CIN: {{PATIENT_CIN}})</p><p><strong>Téléphone :</strong> {{PATIENT_PHONE}} | <strong>Date :</strong> {{DATE}}</p></div>`;
        case 'table':
          return `<div class="my-4">{{TABLE_CONTENT}}</div>`;
        case 'signature':
          return `<div class="mt-8 pt-6 flex justify-between items-end text-xs"><div class="space-y-1"><p class="font-bold">Le Médecin Dentiste</p><p class="text-[10px] text-slate-500">Dr. {{DOCTOR_NAME}}</p></div><div class="w-40 h-20 border border-dashed border-slate-400 rounded-lg flex items-center justify-center text-[10px] text-slate-400">Cachet & Signature</div></div>`;
        case 'paragraph':
          return `<div class="my-3 text-xs text-slate-800"><p>${b.content}</p></div>`;
        case 'custom_html':
          return `<div>${b.content}</div>`;
        case 'teeth_chart':
          return `<div class="my-4 p-4 border border-teal-200 bg-teal-50/30 rounded-xl"><h3 class="font-bold text-teal-900 text-xs mb-2">Schéma Dentaire / Odontogramme</h3>{{TEETH_CHART_VISUAL}}</div>`;
        default:
          return '';
      }
    });

    this.sourceCodeHtml = `<!-- Format: ${this.paperSize} (${this.paperOrientation}) -->\n<div class="document-container p-6 ${this.paperOrientation === 'landscape' ? 'landscape-mode' : 'portrait-mode'}">\n` + htmlParts.join('\n') + `\n</div>`;
  }

  saveDocumentTemplate() {
    this.updateSourceCode();
    this.service.addDocumentTemplate({
      title: this.documentTitle,
      category: this.documentCategory,
      paperSize: this.paperSize,
      orientation: this.paperOrientation,
      showHeader: true,
      showFooter: true,
      showWatermark: true,
      bodyTemplate: this.sourceCodeHtml,
      createdAt: new Date().toISOString().split('T')[0]
    });
    alert(`Modèle "${this.documentTitle}" enregistré avec succès dans la base de données RoaDental !`);
  }
}
