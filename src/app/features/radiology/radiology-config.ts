import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DentalDataService } from '../../core/services/dental-data.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-radiology-config',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="p-6 max-w-4xl mx-auto space-y-6">
      <h2 class="text-xl font-bold">Configuration Watch Folders</h2>
      
      <div class="bg-white p-6 rounded-xl border border-slate-200">
        <label class="block text-sm font-bold mb-2">Chemin du dossier à surveiller</label>
        <div class="flex gap-4">
          <input 
            type="text" 
            [(ngModel)]="newFolderPath"
            placeholder="Ex: \\\\SERVER\\Radiology\\Incoming\\"
            class="flex-1 p-3 rounded-lg border border-slate-300 focus:outline-none"
          />
          <button 
            (click)="validateAndSave()"
            class="px-6 py-3 bg-teal-600 text-white font-bold rounded-lg hover:bg-teal-700"
          >
            Valider & Activer
          </button>
        </div>
        @if (statusMessage()) {
          <p class="mt-4 text-sm" [class.text-red-600]="isError()" [class.text-green-600]="!isError()">
            {{ statusMessage() }}
          </p>
        }
      </div>
    </div>
  `
})
export class RadiologyConfigComponent {
  service = inject(DentalDataService);
  newFolderPath = '';
  statusMessage = signal('');
  isError = signal(false);

  async validateAndSave() {
    this.statusMessage.set('Vérification en cours...');
    this.isError.set(false);
    
    try {
      const response = await this.service.validateWatchFolder(this.newFolderPath);
      if (response.valid) {
        await this.service.saveWatchFolder({
          folderPath: this.newFolderPath,
          isActive: true,
          status: 'watching'
        });
        this.statusMessage.set('Configuration sauvegardée et dossier actif.');
      } else {
        this.isError.set(true);
        this.statusMessage.set('Erreur: ' + response.message);
      }
    } catch (e) {
      this.isError.set(true);
      this.statusMessage.set('Erreur serveur lors de la validation.');
    }
  }
}
