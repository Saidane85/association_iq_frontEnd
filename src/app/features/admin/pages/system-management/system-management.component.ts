import { Component } from '@angular/core';

@Component({
  selector: 'app-system-management',
  templateUrl: './system-management.component.html',
  styleUrls: ['./system-management.component.scss']
})
export class SystemManagementComponent {
  navLinks = [
    { path: './categories', label: 'التصنيفات', icon: 'category' },
    { path: './levels', label: 'المستويات', icon: 'stacked_bar_chart' },
    { path: './rooms', label: 'القاعات', icon: 'meeting_room' },
    { path: './time-slots', label: 'فترات الوقت', icon: 'schedule' }
  ];

    activeTab: 'classes' | 'students' = 'classes';
  currentAction: 'list' | 'form' | 'delete' = 'list';
  selectedId: number | null = null;

  setActiveTab(tab: 'classes' | 'students') {
    this.activeTab = tab;
    this.resetState();}

     handleEdit(id: number) {
    this.currentAction = 'form';
    this.selectedId = id;
  }

  handleDelete(id: number) {
    this.currentAction = 'delete';
    this.selectedId = id;
  }

  resetState() {
    this.currentAction = 'list';
    this.selectedId = null;
  }
} 